import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { handleApiError } from "@/lib/api-helpers";

export async function GET(
  req: NextRequest,
  { params }: { params: { awb: string } }
) {
  try {
    const shipment = await prisma.shipment.findUnique({
      where: { awbNumber: params.awb },
      include: {
        order: true,
      },
    });

    if (!shipment) {
      return NextResponse.json({ error: "Shipment not found" }, { status: 404 });
    }

    const trackingEvents = JSON.parse(shipment.trackingEvents || "[]");
    const address = JSON.parse(shipment.order.shippingAddress);

    return NextResponse.json({
      awbNumber: shipment.awbNumber,
      courier: shipment.courier,
      currentStatus: shipment.currentStatus,
      estimatedDelivery: shipment.estimatedDelivery,
      deliveredAt: shipment.deliveredAt,
      customerName: shipment.order.customerName,
      destination: `${address.city}, ${address.state}`,
      trackingEvents,
      createdAt: shipment.createdAt,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
