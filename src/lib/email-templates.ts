// Email notification templates for shipment lifecycle events

export interface EmailTemplate {
  subject: string;
  html: string;
  text: string;
}

export interface ShipmentNotificationData {
  customerName: string;
  awbNumber: string;
  courier: string;
  courierName: string;
  orderNumber: string;
  destination: string;
  estimatedDelivery?: string;
  trackingUrl: string;
  delayReason?: string;
  deliveredAt?: string;
}

function baseHtml(content: string): string {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; margin: 0; padding: 0; background: #f4f4f5; }
    .container { max-width: 600px; margin: 0 auto; background: #ffffff; }
    .header { background: linear-gradient(135deg, #f97316, #ea580c); padding: 24px; text-align: center; }
    .header h1 { color: white; font-size: 24px; margin: 0; }
    .header p { color: rgba(255,255,255,0.8); font-size: 14px; margin: 4px 0 0; }
    .content { padding: 32px 24px; }
    .tracking-box { background: #fff7ed; border: 1px solid #fed7aa; border-radius: 8px; padding: 16px; margin: 16px 0; text-align: center; }
    .tracking-box .awb { font-family: monospace; font-size: 20px; font-weight: bold; color: #ea580c; letter-spacing: 1px; }
    .info-row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #f4f4f5; }
    .info-label { color: #71717a; font-size: 14px; }
    .info-value { font-weight: 600; font-size: 14px; }
    .btn { display: inline-block; background: #f97316; color: white; padding: 12px 32px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 14px; }
    .footer { background: #fafafa; padding: 24px; text-align: center; border-top: 1px solid #e4e4e7; }
    .footer p { color: #a1a1aa; font-size: 12px; margin: 4px 0; }
    .status-badge { display: inline-block; padding: 4px 12px; border-radius: 16px; font-size: 12px; font-weight: 600; }
    .status-booked { background: #dbeafe; color: #1d4ed8; }
    .status-transit { background: #e0e7ff; color: #4338ca; }
    .status-delivery { background: #cffafe; color: #0891b2; }
    .status-delivered { background: #dcfce7; color: #16a34a; }
    .status-delay { background: #fef3c7; color: #d97706; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>ShipDash</h1>
      <p>Shipping Intelligence & Automation</p>
    </div>
    <div class="content">
      ${content}
    </div>
    <div class="footer">
      <p>This is an automated notification from ShipDash</p>
      <p>If you have questions, please contact the seller directly</p>
    </div>
  </div>
</body>
</html>`;
}

export function shipmentBookedTemplate(data: ShipmentNotificationData): EmailTemplate {
  const subject = `Your order ${data.orderNumber} has been shipped!`;

  const html = baseHtml(`
    <h2 style="margin:0 0 8px;">Your order is on the way!</h2>
    <p style="color:#71717a;margin:0 0 24px;">Hi ${data.customerName}, great news! Your order has been shipped.</p>

    <div class="tracking-box">
      <p style="margin:0 0 4px;color:#71717a;font-size:12px;">TRACKING NUMBER</p>
      <p class="awb">${data.awbNumber}</p>
      <p style="margin:4px 0 0;font-size:14px;">via <strong>${data.courierName}</strong></p>
    </div>

    <div style="margin:24px 0;">
      <div class="info-row">
        <span class="info-label">Order Number</span>
        <span class="info-value">${data.orderNumber}</span>
      </div>
      <div class="info-row">
        <span class="info-label">Courier Partner</span>
        <span class="info-value">${data.courierName}</span>
      </div>
      <div class="info-row">
        <span class="info-label">Shipping To</span>
        <span class="info-value">${data.destination}</span>
      </div>
      ${data.estimatedDelivery ? `
      <div class="info-row">
        <span class="info-label">Expected Delivery</span>
        <span class="info-value">${data.estimatedDelivery}</span>
      </div>` : ""}
    </div>

    <div style="text-align:center;margin:32px 0;">
      <a href="${data.trackingUrl}" class="btn">Track Your Order</a>
    </div>

    <p style="color:#71717a;font-size:13px;text-align:center;">
      You can also track your order using AWB: <strong>${data.awbNumber}</strong> on the ${data.courierName} website.
    </p>
  `);

  const text = `Hi ${data.customerName},

Your order ${data.orderNumber} has been shipped!

Tracking Number: ${data.awbNumber}
Courier: ${data.courierName}
Destination: ${data.destination}
${data.estimatedDelivery ? `Expected Delivery: ${data.estimatedDelivery}` : ""}

Track your order: ${data.trackingUrl}
`;

  return { subject, html, text };
}

export function outForDeliveryTemplate(data: ShipmentNotificationData): EmailTemplate {
  const subject = `Your order ${data.orderNumber} is out for delivery!`;

  const html = baseHtml(`
    <h2 style="margin:0 0 8px;">Almost there!</h2>
    <p style="color:#71717a;margin:0 0 24px;">Hi ${data.customerName}, your order is out for delivery today.</p>

    <div class="tracking-box">
      <span class="status-badge status-delivery">Out for Delivery</span>
      <p class="awb" style="margin-top:8px;">${data.awbNumber}</p>
      <p style="margin:4px 0 0;font-size:14px;">via <strong>${data.courierName}</strong></p>
    </div>

    <p style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:8px;padding:16px;text-align:center;font-size:14px;">
      Please ensure someone is available at the delivery address to receive the package.
    </p>

    <div style="text-align:center;margin:32px 0;">
      <a href="${data.trackingUrl}" class="btn">Track Live Status</a>
    </div>
  `);

  const text = `Hi ${data.customerName},

Your order ${data.orderNumber} is out for delivery today!

AWB: ${data.awbNumber}
Courier: ${data.courierName}

Please ensure someone is available at the delivery address.

Track: ${data.trackingUrl}
`;

  return { subject, html, text };
}

export function deliveredTemplate(data: ShipmentNotificationData): EmailTemplate {
  const subject = `Your order ${data.orderNumber} has been delivered!`;

  const html = baseHtml(`
    <h2 style="margin:0 0 8px;">Order Delivered!</h2>
    <p style="color:#71717a;margin:0 0 24px;">Hi ${data.customerName}, your order has been successfully delivered.</p>

    <div class="tracking-box" style="background:#f0fdf4;border-color:#bbf7d0;">
      <span class="status-badge status-delivered">Delivered</span>
      <p class="awb" style="margin-top:8px;color:#16a34a;">${data.awbNumber}</p>
      ${data.deliveredAt ? `<p style="margin:8px 0 0;font-size:13px;color:#71717a;">Delivered on ${data.deliveredAt}</p>` : ""}
    </div>

    <div style="margin:24px 0;">
      <div class="info-row">
        <span class="info-label">Order Number</span>
        <span class="info-value">${data.orderNumber}</span>
      </div>
      <div class="info-row">
        <span class="info-label">Courier Partner</span>
        <span class="info-value">${data.courierName}</span>
      </div>
      <div class="info-row">
        <span class="info-label">Delivered To</span>
        <span class="info-value">${data.destination}</span>
      </div>
    </div>

    <p style="color:#71717a;font-size:13px;text-align:center;">
      Thank you for your purchase! If you have any concerns about your order, please contact the seller.
    </p>
  `);

  const text = `Hi ${data.customerName},

Your order ${data.orderNumber} has been delivered!

AWB: ${data.awbNumber}
${data.deliveredAt ? `Delivered on: ${data.deliveredAt}` : ""}

Thank you for your purchase!
`;

  return { subject, html, text };
}

export function delayNotificationTemplate(data: ShipmentNotificationData): EmailTemplate {
  const subject = `Update on your order ${data.orderNumber} - Delivery Delayed`;

  const html = baseHtml(`
    <h2 style="margin:0 0 8px;">Delivery Update</h2>
    <p style="color:#71717a;margin:0 0 24px;">Hi ${data.customerName}, we wanted to let you know about a delay with your shipment.</p>

    <div class="tracking-box" style="background:#fffbeb;border-color:#fed7aa;">
      <span class="status-badge status-delay">Delayed</span>
      <p class="awb" style="margin-top:8px;">${data.awbNumber}</p>
    </div>

    ${data.delayReason ? `
    <div style="background:#fef3c7;border:1px solid #fde68a;border-radius:8px;padding:16px;margin:16px 0;">
      <p style="margin:0;font-weight:600;font-size:14px;color:#92400e;">Reason for Delay</p>
      <p style="margin:8px 0 0;font-size:14px;color:#78350f;">${data.delayReason}</p>
    </div>` : ""}

    ${data.estimatedDelivery ? `
    <p style="text-align:center;font-size:14px;margin:16px 0;">
      Revised expected delivery: <strong>${data.estimatedDelivery}</strong>
    </p>` : ""}

    <div style="text-align:center;margin:32px 0;">
      <a href="${data.trackingUrl}" class="btn">Track Your Order</a>
    </div>

    <p style="color:#71717a;font-size:13px;text-align:center;">
      We apologize for the inconvenience. The courier is working to deliver your package as soon as possible.
    </p>
  `);

  const text = `Hi ${data.customerName},

We wanted to let you know about a delay with your order ${data.orderNumber}.

AWB: ${data.awbNumber}
${data.delayReason ? `Reason: ${data.delayReason}` : ""}
${data.estimatedDelivery ? `Revised Delivery: ${data.estimatedDelivery}` : ""}

Track: ${data.trackingUrl}

We apologize for the inconvenience.
`;

  return { subject, html, text };
}

// Get appropriate template based on notification type
export function getNotificationTemplate(
  type: "booked" | "out_for_delivery" | "delivered" | "delay",
  data: ShipmentNotificationData
): EmailTemplate {
  switch (type) {
    case "booked":
      return shipmentBookedTemplate(data);
    case "out_for_delivery":
      return outForDeliveryTemplate(data);
    case "delivered":
      return deliveredTemplate(data);
    case "delay":
      return delayNotificationTemplate(data);
    default:
      return shipmentBookedTemplate(data);
  }
}
