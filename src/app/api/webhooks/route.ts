import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { handleApiError, unauthorized } from "@/lib/api-helpers";

// In-memory mock webhook store (in production, this would be in the database)
const webhooks: Map<string, {
  id: string;
  url: string;
  events: string[];
  active: boolean;
  secret: string;
  createdAt: string;
  lastTriggered: string | null;
  deliveryCount: number;
  failureCount: number;
}> = new Map();

// Seed with sample webhooks
function seedWebhooks() {
  if (webhooks.size === 0) {
    webhooks.set("wh_demo_1", {
      id: "wh_demo_1",
      url: "https://mystore.example.com/webhooks/shipping",
      events: ["shipment.booked", "shipment.delivered", "shipment.returned"],
      active: true,
      secret: "whsec_demo_" + Math.random().toString(36).slice(2, 14),
      createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
      lastTriggered: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
      deliveryCount: 47,
      failureCount: 2,
    });
    webhooks.set("wh_demo_2", {
      id: "wh_demo_2",
      url: "https://analytics.example.com/track",
      events: ["shipment.status_update"],
      active: true,
      secret: "whsec_demo_" + Math.random().toString(36).slice(2, 14),
      createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
      lastTriggered: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
      deliveryCount: 128,
      failureCount: 0,
    });
  }
}

const validEvents = [
  "shipment.booked",
  "shipment.picked_up",
  "shipment.in_transit",
  "shipment.out_for_delivery",
  "shipment.delivered",
  "shipment.returned",
  "shipment.status_update",
  "order.created",
  "order.cancelled",
];

// GET - List all webhooks
export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return unauthorized();
    }

    seedWebhooks();

    const webhookList = Array.from(webhooks.values()).map((wh) => ({
      ...wh,
      secret: wh.secret.slice(0, 12) + "...", // mask secret
    }));

    return NextResponse.json({
      webhooks: webhookList,
      availableEvents: validEvents,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

// POST - Create or manage webhooks
export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return unauthorized();
    }

    seedWebhooks();

  const body = await req.json();
  const { action } = body;

  // Create new webhook
  if (action === "create" || !action) {
    const { url, events } = body;

    if (!url) {
      return NextResponse.json({ error: "Webhook URL is required" }, { status: 400 });
    }

    try {
      new URL(url);
    } catch {
      return NextResponse.json({ error: "Invalid webhook URL" }, { status: 400 });
    }

    if (!events || !Array.isArray(events) || events.length === 0) {
      return NextResponse.json({ error: "At least one event is required" }, { status: 400 });
    }

    const invalidEvents = events.filter((e: string) => !validEvents.includes(e));
    if (invalidEvents.length > 0) {
      return NextResponse.json(
        { error: `Invalid events: ${invalidEvents.join(", ")}. Valid: ${validEvents.join(", ")}` },
        { status: 400 }
      );
    }

    const id = `wh_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const secret = `whsec_${Math.random().toString(36).slice(2, 18)}`;

    const webhook = {
      id,
      url,
      events,
      active: true,
      secret,
      createdAt: new Date().toISOString(),
      lastTriggered: null,
      deliveryCount: 0,
      failureCount: 0,
    };

    webhooks.set(id, webhook);

    return NextResponse.json({
      webhook: { ...webhook },
      message: "Webhook created successfully. Save the secret - it won't be shown again.",
    });
  }

  // Toggle webhook active/inactive
  if (action === "toggle") {
    const { webhookId } = body;
    const webhook = webhooks.get(webhookId);

    if (!webhook) {
      return NextResponse.json({ error: "Webhook not found" }, { status: 404 });
    }

    webhook.active = !webhook.active;
    webhooks.set(webhookId, webhook);

    return NextResponse.json({
      webhook: { ...webhook, secret: webhook.secret.slice(0, 12) + "..." },
      message: `Webhook ${webhook.active ? "activated" : "deactivated"}`,
    });
  }

  // Delete webhook
  if (action === "delete") {
    const { webhookId } = body;

    if (!webhooks.has(webhookId)) {
      return NextResponse.json({ error: "Webhook not found" }, { status: 404 });
    }

    webhooks.delete(webhookId);

    return NextResponse.json({ message: "Webhook deleted successfully" });
  }

  // Test webhook (mock)
  if (action === "test") {
    const { webhookId } = body;
    const webhook = webhooks.get(webhookId);

    if (!webhook) {
      return NextResponse.json({ error: "Webhook not found" }, { status: 404 });
    }

    // Mock a test delivery
    const testPayload = {
      event: "shipment.status_update",
      data: {
        awbNumber: "TEST0000000001",
        courier: "delhivery",
        status: "in_transit",
        timestamp: new Date().toISOString(),
      },
      webhookId: webhook.id,
      timestamp: new Date().toISOString(),
    };

    webhook.lastTriggered = new Date().toISOString();
    webhook.deliveryCount++;
    webhooks.set(webhookId, webhook);

    return NextResponse.json({
      success: true,
      message: "Test webhook delivered successfully (mock)",
      payload: testPayload,
      response: {
        statusCode: 200,
        duration: Math.floor(Math.random() * 300) + 50 + "ms",
      },
    });
  }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error) {
    return handleApiError(error);
  }
}
