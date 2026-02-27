import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateAWB } from "@/lib/mock-data";
import { handleApiError, unauthorized } from "@/lib/api-helpers";

interface BulkShipmentInput {
  externalOrderId: string;
  customerName: string;
  customerPhone?: string;
  customerEmail?: string;
  shippingAddress: string | {
    line1: string;
    line2?: string;
    city: string;
    state: string;
    pincode: string;
    country?: string;
  };
  weightKg: number;
  dimensions?: string | { length: number; width: number; height: number };
  codAmount?: number;
  orderValue: number;
  courier?: string;
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return unauthorized();
    }

    const userId = (session.user as any).id;
    const contentType = req.headers.get("content-type") || "";

  let shipments: BulkShipmentInput[] = [];

  // Handle JSON input
  if (contentType.includes("application/json")) {
    const body = await req.json();

    if (body.shipments && Array.isArray(body.shipments)) {
      shipments = body.shipments;
    } else if (Array.isArray(body)) {
      shipments = body;
    } else {
      return NextResponse.json(
        { error: "Expected JSON with 'shipments' array or a direct array" },
        { status: 400 }
      );
    }
  }
  // Handle CSV input (text/csv or multipart form)
  else if (contentType.includes("text/csv") || contentType.includes("text/plain")) {
    const csvText = await req.text();
    shipments = parseCSV(csvText);
  }
  // Handle form data with file upload
  else if (contentType.includes("multipart/form-data")) {
    const formData = await req.formData();
    const file = formData.get("file") as File;

    if (!file) {
      return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
    }

    const text = await file.text();
    const fileName = file.name.toLowerCase();

    if (fileName.endsWith(".csv")) {
      shipments = parseCSV(text);
    } else if (fileName.endsWith(".json")) {
      try {
        const parsed = JSON.parse(text);
        shipments = Array.isArray(parsed) ? parsed : parsed.shipments || [];
      } catch {
        return NextResponse.json({ error: "Invalid JSON file" }, { status: 400 });
      }
    } else {
      return NextResponse.json(
        { error: "Unsupported file format. Use CSV or JSON." },
        { status: 400 }
      );
    }
  } else {
    return NextResponse.json(
      { error: "Unsupported content type. Use application/json, text/csv, or multipart/form-data" },
      { status: 400 }
    );
  }

  if (shipments.length === 0) {
    return NextResponse.json({ error: "No shipments to create" }, { status: 400 });
  }

  if (shipments.length > 100) {
    return NextResponse.json(
      { error: "Maximum 100 shipments per bulk request" },
      { status: 400 }
    );
  }

  // Validate and create shipments
  const results: {
    index: number;
    success: boolean;
    orderId?: string;
    awbNumber?: string;
    externalOrderId: string;
    error?: string;
  }[] = [];

  for (let i = 0; i < shipments.length; i++) {
    const input = shipments[i];

    try {
      // Validate required fields
      if (!input.customerName || !input.shippingAddress || !input.weightKg || !input.orderValue) {
        results.push({
          index: i,
          success: false,
          externalOrderId: input.externalOrderId || `row-${i + 1}`,
          error: "Missing required fields: customerName, shippingAddress, weightKg, orderValue",
        });
        continue;
      }

      // Normalize address to JSON string
      const addressStr =
        typeof input.shippingAddress === "string"
          ? input.shippingAddress
          : JSON.stringify(input.shippingAddress);

      // Normalize dimensions
      const dimensionsStr = input.dimensions
        ? typeof input.dimensions === "string"
          ? input.dimensions
          : JSON.stringify(input.dimensions)
        : JSON.stringify({ length: 20, width: 15, height: 10 });

      const externalOrderId =
        input.externalOrderId || `BULK-${Date.now()}-${i}`;

      // Create order
      const order = await prisma.order.create({
        data: {
          userId,
          externalOrderId,
          customerName: input.customerName,
          customerPhone: input.customerPhone || null,
          customerEmail: input.customerEmail || null,
          shippingAddress: addressStr,
          weightKg: input.weightKg,
          dimensions: dimensionsStr,
          codAmount: input.codAmount || 0,
          orderValue: input.orderValue,
          status: "pending",
        },
      });

      // If courier specified, auto-create shipment
      if (input.courier) {
        const courier = input.courier;
        const awbNumber = generateAWB(courier);
        const estDays: Record<string, number> = {
          delhivery: 5,
          bluedart: 3,
          dtdc: 4,
          ecom_express: 6,
        };
        const estimatedDelivery = new Date(
          Date.now() + (estDays[courier] || 5) * 24 * 60 * 60 * 1000
        );

        const trackingEvents = JSON.stringify([
          {
            status: "booked",
            location: "Mumbai Hub",
            timestamp: new Date().toISOString(),
            description: "Shipment booked via bulk upload",
          },
        ]);

        await prisma.shipment.create({
          data: {
            orderId: order.id,
            courier,
            awbNumber,
            rate: 0,
            aiRecommended: false,
            currentStatus: "booked",
            estimatedDelivery,
            trackingEvents,
          },
        });

        await prisma.order.update({
          where: { id: order.id },
          data: { status: "shipped" },
        });

        results.push({
          index: i,
          success: true,
          orderId: order.id,
          awbNumber,
          externalOrderId,
        });
      } else {
        results.push({
          index: i,
          success: true,
          orderId: order.id,
          externalOrderId,
        });
      }
    } catch (error: any) {
      results.push({
        index: i,
        success: false,
        externalOrderId: input.externalOrderId || `row-${i + 1}`,
        error: error.message || "Failed to create",
      });
    }
  }

  const successCount = results.filter((r) => r.success).length;
  const failCount = results.filter((r) => !r.success).length;

    return NextResponse.json({
      total: shipments.length,
      success: successCount,
      failed: failCount,
      results,
      message: `Created ${successCount} of ${shipments.length} shipments${
        failCount > 0 ? ` (${failCount} failed)` : ""
      }`,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

function parseCSV(csv: string): BulkShipmentInput[] {
  const lines = csv.split("\n").map((l) => l.trim()).filter(Boolean);
  if (lines.length < 2) return [];

  const headers = lines[0].split(",").map((h) => h.trim().toLowerCase().replace(/['"]/g, ""));
  const shipments: BulkShipmentInput[] = [];

  for (let i = 1; i < lines.length; i++) {
    const values = parseCSVLine(lines[i]);
    if (values.length < headers.length) continue;

    const row: Record<string, string> = {};
    headers.forEach((header, idx) => {
      row[header] = (values[idx] || "").trim().replace(/^["']|["']$/g, "");
    });

    shipments.push({
      externalOrderId: row.externalorderid || row.order_id || row.orderid || `CSV-${Date.now()}-${i}`,
      customerName: row.customername || row.customer_name || row.name || "",
      customerPhone: row.customerphone || row.customer_phone || row.phone || "",
      customerEmail: row.customeremail || row.customer_email || row.email || "",
      shippingAddress: JSON.stringify({
        line1: row.address || row.address_line1 || row.line1 || "",
        line2: row.address2 || row.address_line2 || row.line2 || "",
        city: row.city || "",
        state: row.state || "",
        pincode: row.pincode || row.zip || row.zipcode || "",
        country: row.country || "India",
      }),
      weightKg: parseFloat(row.weight || row.weightkg || row.weight_kg || "0.5"),
      dimensions: JSON.stringify({
        length: parseInt(row.length || "20"),
        width: parseInt(row.width || "15"),
        height: parseInt(row.height || "10"),
      }),
      codAmount: parseFloat(row.codamount || row.cod_amount || row.cod || "0"),
      orderValue: parseFloat(row.ordervalue || row.order_value || row.value || "0"),
      courier: row.courier || undefined,
    });
  }

  return shipments;
}

function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === "," && !inQuotes) {
      result.push(current);
      current = "";
    } else {
      current += char;
    }
  }
  result.push(current);
  return result;
}
