import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { handleApiError, unauthorized } from "@/lib/api-helpers";

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return unauthorized();
    }

  const shipment = await prisma.shipment.findUnique({
    where: { id: params.id },
    include: { order: true },
  });

  if (!shipment) {
    return NextResponse.json({ error: "Shipment not found" }, { status: 404 });
  }

  if (shipment.order.userId !== (session.user as any).id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const trackingEvents = JSON.parse(shipment.trackingEvents || "[]");
  let address: any = {};
  try {
    address = JSON.parse(shipment.order.shippingAddress);
  } catch {}

  // Build timeline with status descriptions
  const statusDescriptions: Record<string, string> = {
    booked: "Shipment booked and AWB generated",
    picked_up: "Package picked up from seller",
    in_transit: "Package in transit to destination hub",
    out_for_delivery: "Package out for delivery",
    delivered: "Package delivered to customer",
    returned: "Package returned to seller",
    cancelled: "Shipment cancelled",
  };

  const timeline = trackingEvents.map((event: any) => ({
    ...event,
    statusLabel: event.status.replace(/_/g, " ").replace(/\b\w/g, (c: string) => c.toUpperCase()),
  }));

    return NextResponse.json({
      shipmentId: shipment.id,
      awbNumber: shipment.awbNumber,
      courier: shipment.courier,
      currentStatus: shipment.currentStatus,
      estimatedDelivery: shipment.estimatedDelivery,
      deliveredAt: shipment.deliveredAt,
      createdAt: shipment.createdAt,
      customer: {
        name: shipment.order.customerName,
        phone: shipment.order.customerPhone,
        email: shipment.order.customerEmail,
      },
      destination: {
        city: address.city,
        state: address.state,
        pincode: address.pincode,
      },
      timeline,
      statusFlow: [
        { status: "booked", label: "Booked", description: statusDescriptions.booked },
        { status: "picked_up", label: "Picked Up", description: statusDescriptions.picked_up },
        { status: "in_transit", label: "In Transit", description: statusDescriptions.in_transit },
        { status: "out_for_delivery", label: "Out for Delivery", description: statusDescriptions.out_for_delivery },
        { status: "delivered", label: "Delivered", description: statusDescriptions.delivered },
      ],
    });
  } catch (error) {
    return handleApiError(error);
  }
}
