import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { handleApiError, unauthorized } from "@/lib/api-helpers";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return unauthorized();
    }

    const userId = (session.user as any).id;

  const [
    totalOrders,
    pendingOrders,
    inTransitOrders,
    deliveredOrders,
    returnedOrders,
    shipments,
    allOrders,
  ] = await Promise.all([
    prisma.order.count({ where: { userId } }),
    prisma.order.count({ where: { userId, status: "pending" } }),
    prisma.order.count({ where: { userId, status: { in: ["shipped", "in_transit", "out_for_delivery"] } } }),
    prisma.order.count({ where: { userId, status: "delivered" } }),
    prisma.order.count({ where: { userId, status: "returned" } }),
    prisma.shipment.findMany({
      where: { order: { userId } },
      include: { order: true },
    }),
    prisma.order.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  // Today's delivered
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const deliveredToday = shipments.filter(s => {
    if (!s.deliveredAt) return false;
    const delivered = new Date(s.deliveredAt);
    return delivered >= today;
  }).length;

  // Weekly shipment data for bar chart
  const weeklyData = [];
  for (let i = 6; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    const dayStart = new Date(date);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(date);
    dayEnd.setHours(23, 59, 59, 999);

    const dayOrders = allOrders.filter(o => {
      const created = new Date(o.createdAt);
      return created >= dayStart && created <= dayEnd;
    });

    weeklyData.push({
      day: date.toLocaleDateString("en-IN", { weekday: "short" }),
      date: date.toLocaleDateString("en-IN", { day: "2-digit", month: "short" }),
      orders: dayOrders.length,
      shipped: dayOrders.filter(o => o.status !== "pending" && o.status !== "cancelled").length,
    });
  }

  // Courier distribution for pie chart
  const courierCounts: Record<string, number> = {};
  shipments.forEach(s => {
    courierCounts[s.courier] = (courierCounts[s.courier] || 0) + 1;
  });

  const courierDistribution = Object.entries(courierCounts).map(([courier, count]) => ({
    courier,
    count,
    percentage: shipments.length > 0 ? parseFloat(((count / shipments.length) * 100).toFixed(1)) : 0,
  }));

  // Recent shipments
  const recentShipments = shipments
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 10)
    .map(s => ({
      id: s.id,
      awbNumber: s.awbNumber,
      courier: s.courier,
      status: s.currentStatus,
      customerName: s.order.customerName,
      destination: (() => {
        try {
          const addr = JSON.parse(s.order.shippingAddress);
          return addr.city;
        } catch {
          return "N/A";
        }
      })(),
      rate: s.rate,
      createdAt: s.createdAt,
    }));

  // Total shipping cost
  const totalShippingCost = shipments.reduce((sum, s) => sum + s.rate, 0);

  // COD vs Prepaid
  const codOrders = allOrders.filter(o => o.codAmount > 0).length;
  const prepaidOrders = allOrders.filter(o => o.codAmount === 0).length;

    return NextResponse.json({
      stats: {
        totalOrders,
        pendingOrders,
        inTransitOrders,
        deliveredOrders,
        returnedOrders,
        deliveredToday,
        totalShippingCost,
      },
      weeklyData,
      courierDistribution,
      recentShipments,
      codVsPrepaid: { cod: codOrders, prepaid: prepaidOrders },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
