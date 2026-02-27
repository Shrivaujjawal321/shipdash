import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateMockOrders } from "@/lib/mock-data";
import { handleApiError, unauthorized } from "@/lib/api-helpers";

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return unauthorized();
    }

  const body = await req.json().catch(() => ({}));
  const storeId = body.storeId;
  const count = Math.floor(Math.random() * 6) + 5; // 5-10 orders

  const userId = (session.user as any).id;

  // Get user's stores if no storeId provided
  let targetStoreId = storeId;
  if (!targetStoreId) {
    const stores = await prisma.store.findMany({
      where: { userId },
      take: 1,
    });
    if (stores.length > 0) {
      targetStoreId = stores[0].id;
    }
  }

  const mockOrders = generateMockOrders(count);

  const created = await Promise.all(
    mockOrders.map((order) =>
      prisma.order.create({
        data: {
          ...order,
          userId,
          storeId: targetStoreId || null,
        },
      })
    )
  );

    return NextResponse.json({
      message: `Synced ${created.length} orders from store`,
      count: created.length,
      orders: created,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
