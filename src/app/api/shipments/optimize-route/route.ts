import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { optimizeRoute, type RouteStop } from "@/lib/mock-ai";
import { handleApiError, unauthorized } from "@/lib/api-helpers";

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return unauthorized();
    }

  const body = await req.json();
  const { shipmentIds, stops } = body;

  // If stops are provided directly, use them
  if (stops && Array.isArray(stops)) {
    const result = optimizeRoute(stops);
    return NextResponse.json({
      optimizedRoute: result,
      originalOrder: stops.map((s: RouteStop) => s.id),
      optimizedOrder: result.stops.map((s: RouteStop) => s.id),
    });
  }

  // If shipmentIds are provided, build stops from shipment data
  if (shipmentIds && Array.isArray(shipmentIds)) {
    const shipments = await prisma.shipment.findMany({
      where: {
        id: { in: shipmentIds },
        order: { userId: (session.user as any).id },
      },
      include: { order: true },
    });

    if (shipments.length === 0) {
      return NextResponse.json({ error: "No valid shipments found" }, { status: 404 });
    }

    const routeStops: RouteStop[] = shipments.map((s) => {
      let address: any = {};
      try {
        address = JSON.parse(s.order.shippingAddress);
      } catch {}

      return {
        id: s.id,
        address: address.line1 || "",
        city: address.city || "",
        pincode: address.pincode || "110001",
      };
    });

    const result = optimizeRoute(routeStops);

    return NextResponse.json({
      optimizedRoute: result,
      originalOrder: routeStops.map((s) => s.id),
      optimizedOrder: result.stops.map((s) => s.id),
      shipmentDetails: result.stops.map((stop) => {
        const shipment = shipments.find((s) => s.id === stop.id);
        return {
          id: stop.id,
          awbNumber: shipment?.awbNumber,
          customerName: shipment?.order.customerName,
          city: stop.city,
          pincode: stop.pincode,
          address: stop.address,
        };
      }),
    });
  }

    return NextResponse.json(
      { error: "Provide either 'stops' array or 'shipmentIds' array" },
      { status: 400 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
