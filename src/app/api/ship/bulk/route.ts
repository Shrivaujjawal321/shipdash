import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { calculateRates, getAiRecommendation, generateAWB } from "@/lib/mock-data";
import { handleApiError, unauthorized } from "@/lib/api-helpers";

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return unauthorized();
    }

  const body = await req.json();
  const { orderIds, assignments } = body;

  // If assignments provided, ship them
  if (assignments && Array.isArray(assignments)) {
    const results = [];
    for (const assignment of assignments) {
      const { orderId, courier, rate, aiRecommended } = assignment;

      try {
        const awbNumber = generateAWB(courier);
        const estDays: Record<string, number> = {
          delhivery: 5, bluedart: 3, dtdc: 4, ecom_express: 6,
        };
        const estimatedDelivery = new Date(
          Date.now() + (estDays[courier] || 5) * 24 * 60 * 60 * 1000
        );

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

        await prisma.order.update({
          where: { id: orderId },
          data: { status: "shipped" },
        });

        results.push({ orderId, success: true, awbNumber, courier });
      } catch (error: any) {
        results.push({ orderId, success: false, error: error.message });
      }
    }

    return NextResponse.json({ results, total: results.length });
  }

  // If orderIds provided, get AI recommendations for each
  if (orderIds && Array.isArray(orderIds)) {
    const recommendations = [];
    for (const orderId of orderIds) {
      const order = await prisma.order.findUnique({
        where: { id: orderId },
      });

      if (!order) continue;

      const address = JSON.parse(order.shippingAddress);
      const rates = calculateRates(order.weightKg, "400001", address.pincode || "110001", order.codAmount);
      const recommended = getAiRecommendation(rates, order.codAmount > 0);
      const aiPick = recommended.find(r => r.isAiRecommended);

      recommendations.push({
        orderId: order.id,
        externalOrderId: order.externalOrderId,
        customerName: order.customerName,
        courier: aiPick?.courier || "delhivery",
        courierName: aiPick?.courierName || "Delhivery",
        rate: aiPick?.rate || 0,
        estimatedDays: aiPick?.estimatedDays || 5,
        reason: aiPick?.reason || "AI selected",
        aiRecommended: true,
      });
    }

    return NextResponse.json({ recommendations });
  }

    return NextResponse.json({ error: "Provide orderIds or assignments" }, { status: 400 });
  } catch (error) {
    return handleApiError(error);
  }
}
