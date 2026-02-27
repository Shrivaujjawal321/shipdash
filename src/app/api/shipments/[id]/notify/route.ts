import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getNotificationTemplate } from "@/lib/email-templates";
import { handleApiError, unauthorized } from "@/lib/api-helpers";

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return unauthorized();
    }

  const body = await req.json();
  const { type, delayReason } = body;

  const validTypes = ["booked", "out_for_delivery", "delivered", "delay"];
  if (!type || !validTypes.includes(type)) {
    return NextResponse.json(
      { error: `Invalid notification type. Must be one of: ${validTypes.join(", ")}` },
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

  let address: any = {};
  try {
    address = JSON.parse(shipment.order.shippingAddress);
  } catch {}

  const courierNames: Record<string, string> = {
    delhivery: "Delhivery",
    bluedart: "BlueDart",
    dtdc: "DTDC",
    ecom_express: "Ecom Express",
  };

  const trackingUrl = `${req.nextUrl.origin}/track/${shipment.awbNumber}`;

  const template = getNotificationTemplate(type, {
    customerName: shipment.order.customerName,
    awbNumber: shipment.awbNumber,
    courier: shipment.courier,
    courierName: courierNames[shipment.courier] || shipment.courier,
    orderNumber: shipment.order.externalOrderId,
    destination: `${address.city || ""}, ${address.state || ""}`,
    estimatedDelivery: shipment.estimatedDelivery
      ? new Date(shipment.estimatedDelivery).toLocaleDateString("en-IN", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        })
      : undefined,
    trackingUrl,
    delayReason: delayReason || undefined,
    deliveredAt: shipment.deliveredAt
      ? new Date(shipment.deliveredAt).toLocaleString("en-IN", {
          day: "2-digit",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        })
      : undefined,
  });

  // Mock sending - in production this would call an email service
  const notificationResult = {
    success: true,
    type,
    recipient: {
      name: shipment.order.customerName,
      email: shipment.order.customerEmail || "customer@example.com",
      phone: shipment.order.customerPhone || null,
    },
    template: {
      subject: template.subject,
      preview: template.text.substring(0, 200) + "...",
    },
    sentAt: new Date().toISOString(),
    messageId: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    channels: ["email"],
    note: "This is a mock notification. In production, this would send a real email via SES/SendGrid.",
  };

    return NextResponse.json(notificationResult);
  } catch (error) {
    return handleApiError(error);
  }
}
