import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { calculateRates, getAiRecommendation } from "@/lib/mock-data";
import { handleApiError, unauthorized } from "@/lib/api-helpers";

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return unauthorized();
    }

    const body = await req.json();
    const { orderId } = body;

    if (!orderId) {
      return NextResponse.json({ error: "orderId is required" }, { status: 400 });
    }

    const order = await prisma.order.findUnique({
      where: { id: orderId },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const address = JSON.parse(order.shippingAddress);
    const originPincode = "400001"; // Default origin (Mumbai warehouse)
    const destPincode = address.pincode || "110001";

    const rates = calculateRates(
      order.weightKg,
      originPincode,
      destPincode,
      order.codAmount
    );

    const ratesWithRecommendation = getAiRecommendation(rates, order.codAmount > 0);

    return NextResponse.json({
      orderId: order.id,
      rates: ratesWithRecommendation,
      origin: originPincode,
      destination: destPincode,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
