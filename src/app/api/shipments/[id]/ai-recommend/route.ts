import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { recommendCourier, predictDeliveryTime, detectFraudRisk } from "@/lib/mock-ai";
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

  const order = await prisma.order.findUnique({
    where: { id: params.id },
    include: { shipment: true },
  });

  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  if (order.userId !== (session.user as any).id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let address: any = {};
  try {
    address = JSON.parse(order.shippingAddress);
  } catch {}

  const destPincode = address.pincode || "110001";
  const originPincode = "400001"; // Default warehouse: Mumbai

  // Get AI recommendations
  const recommendations = recommendCourier({
    weightKg: order.weightKg,
    destination: `${address.city || ""}, ${address.state || ""}`,
    destPincode,
    originPincode,
    codAmount: order.codAmount,
    orderValue: order.orderValue,
  });

  // Get ETA prediction for top recommendation
  const topPick = recommendations[0];
  const etaPrediction = predictDeliveryTime(originPincode, destPincode, topPick.courier);

  // Run fraud check if COD
  const fraudRisk = order.codAmount > 0
    ? detectFraudRisk({
        codAmount: order.codAmount,
        orderValue: order.orderValue,
        customerPhone: order.customerPhone || undefined,
        customerEmail: order.customerEmail || undefined,
        shippingAddress: order.shippingAddress,
        customerName: order.customerName,
      })
    : null;

    return NextResponse.json({
      orderId: order.id,
      recommendations,
      topRecommendation: {
        ...topPick,
        etaPrediction,
      },
      fraudRisk,
      origin: originPincode,
      destination: destPincode,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
