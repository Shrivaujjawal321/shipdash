"use client";

import { useQuery } from "@tanstack/react-query";
import { useParams, useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ArrowLeft,
  Package,
  Truck,
  MapPin,
  User,
  Phone,
  Mail,
  Weight,
  Zap,
  ExternalLink,
  Copy,
} from "lucide-react";
import { formatCurrency, formatDate, formatDateTime, getStatusColor, getCourierName, getCourierColor } from "@/lib/utils";
import { toast } from "sonner";
import Link from "next/link";

export default function OrderDetailPage() {
  const params = useParams();
  const router = useRouter();
  const orderId = params.id as string;

  const { data: order, isLoading } = useQuery({
    queryKey: ["order", orderId],
    queryFn: async () => {
      const res = await fetch(`/api/orders/${orderId}`);
      if (!res.ok) throw new Error("Failed to fetch");
      return res.json();
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Skeleton className="h-64" />
          <Skeleton className="h-64" />
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="text-center py-12">
        <Package className="w-12 h-12 mx-auto text-gray-300 mb-3" />
        <p className="text-lg font-medium">Order not found</p>
        <Button variant="outline" onClick={() => router.push("/orders")} className="mt-4">
          Back to Orders
        </Button>
      </div>
    );
  }

  let address: any = {};
  try { address = JSON.parse(order.shippingAddress); } catch {}

  let dimensions: any = {};
  try { dimensions = JSON.parse(order.dimensions || "{}"); } catch {}

  const trackingEvents = order.shipment
    ? JSON.parse(order.shipment.trackingEvents || "[]")
    : [];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => router.push("/orders")}>
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold">Order {order.externalOrderId}</h1>
          <p className="text-sm text-muted-foreground">Created {formatDateTime(order.createdAt)}</p>
        </div>
        <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(order.status)}`}>
          {order.status.replace(/_/g, " ")}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Order Info */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Package className="w-5 h-5 text-orange-500" />
              Order Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-muted-foreground">Order Value</p>
                <p className="font-semibold text-lg">{formatCurrency(order.orderValue)}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Payment</p>
                {order.codAmount > 0 ? (
                  <Badge className="bg-amber-100 text-amber-800 border-0 mt-1">
                    COD - {formatCurrency(order.codAmount)}
                  </Badge>
                ) : (
                  <Badge variant="secondary" className="border-0 mt-1">Prepaid</Badge>
                )}
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Weight</p>
                <p className="font-medium">{order.weightKg} kg</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Dimensions</p>
                <p className="font-medium">
                  {dimensions.length || 0} x {dimensions.width || 0} x {dimensions.height || 0} cm
                </p>
              </div>
            </div>

            <Separator />

            <div>
              <p className="text-sm font-medium mb-2 flex items-center gap-2">
                <User className="w-4 h-4" /> Customer Details
              </p>
              <p className="font-medium">{order.customerName}</p>
              {order.customerPhone && (
                <p className="text-sm text-muted-foreground flex items-center gap-1 mt-1">
                  <Phone className="w-3 h-3" /> {order.customerPhone}
                </p>
              )}
              {order.customerEmail && (
                <p className="text-sm text-muted-foreground flex items-center gap-1 mt-1">
                  <Mail className="w-3 h-3" /> {order.customerEmail}
                </p>
              )}
            </div>

            <Separator />

            <div>
              <p className="text-sm font-medium mb-2 flex items-center gap-2">
                <MapPin className="w-4 h-4" /> Shipping Address
              </p>
              <div className="text-sm text-muted-foreground space-y-0.5">
                <p>{address.line1}</p>
                {address.line2 && <p>{address.line2}</p>}
                <p>{address.city}, {address.state} - {address.pincode}</p>
                <p>{address.country}</p>
              </div>
            </div>

            {order.status === "pending" && (
              <>
                <Separator />
                <Button
                  className="w-full gap-2"
                  onClick={() => router.push(`/ship?orderId=${order.id}`)}
                >
                  <Truck className="w-4 h-4" />
                  Ship This Order
                </Button>
              </>
            )}
          </CardContent>
        </Card>

        {/* Shipment Info */}
        <div className="space-y-6">
          {order.shipment ? (
            <>
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Truck className="w-5 h-5 text-orange-500" />
                    Shipment Details
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-muted-foreground">Courier</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: getCourierColor(order.shipment.courier) }}
                        />
                        <span className="font-medium">{getCourierName(order.shipment.courier)}</span>
                      </div>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Shipping Rate</p>
                      <p className="font-semibold text-lg">{formatCurrency(order.shipment.rate)}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">AWB Number</p>
                      <div className="flex items-center gap-1">
                        <code className="text-sm font-mono bg-gray-100 px-2 py-0.5 rounded">
                          {order.shipment.awbNumber}
                        </code>
                        <button
                          onClick={() => {
                            navigator.clipboard.writeText(order.shipment.awbNumber);
                            toast.success("AWB copied!");
                          }}
                          className="p-1 hover:bg-gray-100 rounded"
                        >
                          <Copy className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Status</p>
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium mt-1 ${getStatusColor(order.shipment.currentStatus)}`}>
                        {order.shipment.currentStatus.replace(/_/g, " ")}
                      </span>
                    </div>
                  </div>

                  {order.shipment.aiRecommended && (
                    <div className="flex items-center gap-2 p-2 rounded-lg bg-green-50 border border-green-200">
                      <Zap className="w-4 h-4 text-green-600" />
                      <span className="text-sm text-green-800 font-medium">AI Recommended Courier</span>
                    </div>
                  )}

                  {order.shipment.estimatedDelivery && (
                    <div>
                      <p className="text-sm text-muted-foreground">Estimated Delivery</p>
                      <p className="font-medium">{formatDate(order.shipment.estimatedDelivery)}</p>
                    </div>
                  )}

                  <Link href={`/track/${order.shipment.awbNumber}`} target="_blank">
                    <Button variant="outline" className="w-full gap-2 mt-2">
                      <ExternalLink className="w-4 h-4" />
                      Public Tracking Page
                    </Button>
                  </Link>
                </CardContent>
              </Card>

              {/* Tracking Timeline */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Tracking Timeline</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="relative">
                    {trackingEvents.length > 0 ? (
                      <div className="space-y-0">
                        {[...trackingEvents].reverse().map((event: any, index: number) => (
                          <div key={index} className="relative pl-8 pb-6 last:pb-0">
                            {/* Vertical line */}
                            {index < trackingEvents.length - 1 && (
                              <div className="absolute left-[11px] top-6 w-0.5 h-full bg-gray-200" />
                            )}
                            {/* Dot */}
                            <div className={`absolute left-0 top-1 w-6 h-6 rounded-full flex items-center justify-center ${
                              index === 0 ? "bg-orange-500" : "bg-gray-200"
                            }`}>
                              <div className={`w-2 h-2 rounded-full ${index === 0 ? "bg-white" : "bg-gray-400"}`} />
                            </div>
                            <div>
                              <p className="font-medium text-sm">
                                {event.description}
                              </p>
                              <p className="text-xs text-muted-foreground mt-0.5">
                                {event.location} -- {formatDateTime(event.timestamp)}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">No tracking events yet</p>
                    )}
                  </div>
                </CardContent>
              </Card>
            </>
          ) : (
            <Card>
              <CardContent className="p-8 text-center">
                <Truck className="w-12 h-12 mx-auto text-gray-300 mb-3" />
                <p className="text-lg font-medium">No shipment yet</p>
                <p className="text-sm text-muted-foreground mt-1">Ship this order to see shipment details</p>
                {order.status === "pending" && (
                  <Button
                    className="mt-4 gap-2"
                    onClick={() => router.push(`/ship?orderId=${order.id}`)}
                  >
                    <Truck className="w-4 h-4" />
                    Ship Now
                  </Button>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
