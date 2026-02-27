import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateAWB } from "@/lib/mock-data";
import { handleApiError, unauthorized } from "@/lib/api-helpers";

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return unauthorized();
    }

  const body = await req.json();
  const { orderId, courier, rate, aiRecommended } = body;

  if (!orderId || !courier) {
    return NextResponse.json({ error: "orderId and courier are required" }, { status: 400 });
  }

  // Check order exists and belongs to user
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { shipment: true },
  });

  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  if (order.userId !== (session.user as any).id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (order.shipment) {
    return NextResponse.json({ error: "Order already has a shipment" }, { status: 400 });
  }

  const awbNumber = generateAWB(courier);
  const estDays: Record<string, number> = {
    delhivery: 5,
    bluedart: 3,
    dtdc: 4,
    ecom_express: 6,
  };
  const estimatedDelivery = new Date(Date.now() + (estDays[courier] || 5) * 24 * 60 * 60 * 1000);

  const address = JSON.parse(order.shippingAddress);

  const trackingEvents = JSON.stringify([
    {
      status: "booked",
      location: "Mumbai",
      timestamp: new Date().toISOString(),
      description: "Shipment booked and AWB generated",
    },
  ]);

  const shipment = await prisma.shipment.create({
    data: {
      orderId,
      courier,
      awbNumber,
      rate: rate || 0,
      aiRecommended: aiRecommended || false,
      labelUrl: `/api/ship/${orderId}/label`,
      currentStatus: "booked",
      estimatedDelivery,
      trackingEvents,
    },
  });

  // Update order status
  await prisma.order.update({
    where: { id: orderId },
    data: { status: "shipped" },
  });

    return NextResponse.json({
      shipment,
      awbNumber,
      message: `Shipment created with ${courier}. AWB: ${awbNumber}`,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
