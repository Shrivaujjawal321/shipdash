import { NextRequest, NextResponse } from "next/server";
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

    const returns = await prisma.order.findMany({
      where: {
        userId: (session.user as any).id,
        status: "returned",
      },
      include: {
        shipment: true,
        store: true,
      },
      orderBy: { updatedAt: "desc" },
    });

    return NextResponse.json(returns);
  } catch (error) {
    return handleApiError(error);
  }
}
