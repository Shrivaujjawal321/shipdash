import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { handleApiError, unauthorized } from "@/lib/api-helpers";

const validStatuses = ["booked", "picked_up", "in_transit", "out_for_delivery", "delivered", "returned", "cancelled"];

const statusLocations: Record<string, string[]> = {
  booked: ["Mumbai Hub", "Delhi Hub", "Bangalore Hub"],
  picked_up: ["Seller Location", "Pickup Point", "Collection Center"],
  in_transit: ["Regional Sorting Hub", "Transit Hub", "Distribution Center"],
  out_for_delivery: ["Local Delivery Station", "Last Mile Hub", "Area Post Office"],
  delivered: ["Customer Address"],
  returned: ["Return Hub", "Seller Address"],
  cancelled: ["System"],
};

const statusMessages: Record<string, string> = {
  booked: "Shipment booked and AWB generated",
  picked_up: "Package picked up by courier executive",
  in_transit: "Package is in transit to destination city",
  out_for_delivery: "Package out for delivery to customer",
  delivered: "Package successfully delivered to customer",
  returned: "Package is being returned to seller",
  cancelled: "Shipment has been cancelled",
};

export async function PUT(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return unauthorized();
    }

  const body = await req.json();
  const { status, location, description } = body;

  if (!status || !validStatuses.includes(status)) {
    return NextResponse.json(
      { error: `Invalid status. Must be one of: ${validStatuses.join(", ")}` },
      { status: 400 }
    );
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

  // Parse existing tracking events
  const trackingEvents = JSON.parse(shipment.trackingEvents || "[]");

  // Determine location
  const locations = statusLocations[status] || ["Unknown"];
  const eventLocation = location || locations[Math.floor(Math.random() * locations.length)];

  // Add new tracking event
  const newEvent = {
    status,
    location: eventLocation,
    timestamp: new Date().toISOString(),
    description: description || statusMessages[status] || `Status updated to ${status}`,
  };
  trackingEvents.push(newEvent);

  // Update shipment
  const updateData: any = {
    currentStatus: status,
    trackingEvents: JSON.stringify(trackingEvents),
  };

  // Set deliveredAt if delivered
  if (status === "delivered") {
    updateData.deliveredAt = new Date();
  }

  const updatedShipment = await prisma.shipment.update({
    where: { id: params.id },
    data: updateData,
  });

  // Update order status to match shipment status
  const orderStatusMap: Record<string, string> = {
    booked: "shipped",
    picked_up: "shipped",
    in_transit: "in_transit",
    out_for_delivery: "out_for_delivery",
    delivered: "delivered",
    returned: "returned",
    cancelled: "cancelled",
  };

  if (orderStatusMap[status]) {
    await prisma.order.update({
      where: { id: shipment.orderId },
      data: { status: orderStatusMap[status] },
    });
  }

    return NextResponse.json({
      shipment: updatedShipment,
      newEvent,
      message: `Status updated to ${status}`,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
