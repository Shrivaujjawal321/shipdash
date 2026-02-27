import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { handleApiError, unauthorized } from "@/lib/api-helpers";

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return unauthorized();
    }

  const body = await req.json();
  const { orderId, reason } = body;

  if (!orderId) {
    return NextResponse.json({ error: "orderId is required" }, { status: 400 });
  }

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { shipment: true },
  });

  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  // Update order status to returned
  await prisma.order.update({
    where: { id: orderId },
    data: { status: "returned" },
  });

  // Update shipment status if exists
  if (order.shipment) {
    const events = JSON.parse(order.shipment.trackingEvents || "[]");
    events.push({
      status: "returned",
      location: "Origin",
      timestamp: new Date().toISOString(),
      description: reason || "Return initiated by seller",
    });

    await prisma.shipment.update({
      where: { id: order.shipment.id },
      data: {
        currentStatus: "returned",
        trackingEvents: JSON.stringify(events),
      },
    });
  }

    return NextResponse.json({ message: "Return created successfully", orderId });
  } catch (error) {
    return handleApiError(error);
  }
}
