import { NextRequest, NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-helpers";

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Mock label - return a placeholder response
    return NextResponse.json({
      message: "Mock shipping label",
      orderId: params.id,
      labelUrl: "https://via.placeholder.com/400x600.png?text=Shipping+Label",
      format: "PDF",
      note: "This is a mock label. In production, this would generate a real shipping label PDF.",
    });
  } catch (error) {
    return handleApiError(error);
  }
}
