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

    const stores = await prisma.store.findMany({
      where: { userId: (session.user as any).id },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(stores);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return unauthorized();
    }

    const body = await req.json();
    const { platform, storeUrl, apiKey } = body;

    const store = await prisma.store.create({
      data: {
        userId: (session.user as any).id,
        platform,
        storeUrl,
        apiKey: apiKey || null,
        status: "connected",
      },
    });

    return NextResponse.json(store);
  } catch (error) {
    return handleApiError(error);
  }
}
