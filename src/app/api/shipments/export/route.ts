import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { handleApiError, unauthorized } from "@/lib/api-helpers";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return unauthorized();
    }

    const userId = (session.user as any).id;
  const { searchParams } = new URL(req.url);
  const format = searchParams.get("format") || "csv";
  const status = searchParams.get("status");
  const courier = searchParams.get("courier");
  const from = searchParams.get("from");
  const to = searchParams.get("to");

  // Build query
  const where: any = { userId };

  if (status && status !== "all") {
    where.status = status;
  }

  if (from || to) {
    where.createdAt = {};
    if (from) where.createdAt.gte = new Date(from);
    if (to) where.createdAt.lte = new Date(to);
  }

  const orders = await prisma.order.findMany({
    where,
    include: {
      shipment: true,
      store: true,
    },
    orderBy: { createdAt: "desc" },
    take: 5000, // limit for safety
  });

  // Filter by courier if specified
  let filteredOrders = orders;
  if (courier && courier !== "all") {
    filteredOrders = orders.filter((o) => o.shipment?.courier === courier);
  }

  if (format === "json") {
    const jsonData = filteredOrders.map((order) => {
      let address: any = {};
      try { address = JSON.parse(order.shippingAddress); } catch {}

      return {
        orderId: order.id,
        externalOrderId: order.externalOrderId,
        customerName: order.customerName,
        customerPhone: order.customerPhone,
        customerEmail: order.customerEmail,
        city: address.city || "",
        state: address.state || "",
        pincode: address.pincode || "",
        weightKg: order.weightKg,
        orderValue: order.orderValue,
        codAmount: order.codAmount,
        paymentType: order.codAmount > 0 ? "COD" : "Prepaid",
        status: order.status,
        courier: order.shipment?.courier || "",
        awbNumber: order.shipment?.awbNumber || "",
        shippingRate: order.shipment?.rate || 0,
        shipmentStatus: order.shipment?.currentStatus || "",
        estimatedDelivery: order.shipment?.estimatedDelivery || "",
        deliveredAt: order.shipment?.deliveredAt || "",
        createdAt: order.createdAt,
        updatedAt: order.updatedAt,
      };
    });

    return NextResponse.json({
      total: jsonData.length,
      exportedAt: new Date().toISOString(),
      data: jsonData,
    });
  }

  // CSV format
  const csvHeaders = [
    "Order ID",
    "External Order ID",
    "Customer Name",
    "Phone",
    "Email",
    "City",
    "State",
    "Pincode",
    "Weight (kg)",
    "Order Value (INR)",
    "COD Amount (INR)",
    "Payment Type",
    "Order Status",
    "Courier",
    "AWB Number",
    "Shipping Rate (INR)",
    "Shipment Status",
    "Estimated Delivery",
    "Delivered At",
    "Created At",
  ];

  const csvRows = filteredOrders.map((order) => {
    let address: any = {};
    try { address = JSON.parse(order.shippingAddress); } catch {}

    return [
      order.id,
      order.externalOrderId,
      escapeCSV(order.customerName),
      order.customerPhone || "",
      order.customerEmail || "",
      address.city || "",
      address.state || "",
      address.pincode || "",
      order.weightKg,
      order.orderValue,
      order.codAmount,
      order.codAmount > 0 ? "COD" : "Prepaid",
      order.status,
      order.shipment?.courier || "",
      order.shipment?.awbNumber || "",
      order.shipment?.rate || 0,
      order.shipment?.currentStatus || "",
      order.shipment?.estimatedDelivery
        ? new Date(order.shipment.estimatedDelivery).toLocaleDateString("en-IN")
        : "",
      order.shipment?.deliveredAt
        ? new Date(order.shipment.deliveredAt).toLocaleDateString("en-IN")
        : "",
      new Date(order.createdAt).toLocaleDateString("en-IN"),
    ].join(",");
  });

  const csvContent = [csvHeaders.join(","), ...csvRows].join("\n");

    return new NextResponse(csvContent, {
      headers: {
        "Content-Type": "text/csv",
        "Content-Disposition": `attachment; filename="shipdash-export-${new Date().toISOString().split("T")[0]}.csv"`,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

function escapeCSV(value: string): string {
  if (value.includes(",") || value.includes('"') || value.includes("\n")) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}
