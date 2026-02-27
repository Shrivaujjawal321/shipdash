"use client";

import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter, useSearchParams } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Truck,
  Package,
  MapPin,
  Weight,
  Zap,
  ArrowLeft,
  CheckCircle2,
  Star,
  Clock,
  IndianRupee,
  Loader2,
} from "lucide-react";
import { formatCurrency, getCourierName, getCourierColor } from "@/lib/utils";
import { toast } from "sonner";

export default function ShipPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const orderIdFromUrl = searchParams.get("orderId");
  const [selectedOrderId, setSelectedOrderId] = useState(orderIdFromUrl || "");
  const [selectedCourier, setSelectedCourier] = useState("");

  // Fetch pending orders for dropdown
  const { data: ordersData } = useQuery({
    queryKey: ["pending-orders"],
    queryFn: async () => {
      const res = await fetch("/api/orders?status=pending&limit=50");
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

  // Fetch order details
  const { data: order, isLoading: orderLoading } = useQuery({
    queryKey: ["order", selectedOrderId],
    queryFn: async () => {
      if (!selectedOrderId) return null;
      const res = await fetch(`/api/orders/${selectedOrderId}`);
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    enabled: !!selectedOrderId,
  });

  // Fetch rates
  const { data: ratesData, isLoading: ratesLoading } = useQuery({
    queryKey: ["rates", selectedOrderId],
    queryFn: async () => {
      if (!selectedOrderId) return null;
      const res = await fetch("/api/ship/rates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: selectedOrderId }),
      });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    enabled: !!selectedOrderId,
  });

  // Ship mutation
  const shipMutation = useMutation({
    mutationFn: async ({ orderId, courier, rate, aiRecommended }: any) => {
      const res = await fetch("/api/ship/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId, courier, rate, aiRecommended }),
      });
      if (!res.ok) throw new Error("Failed to create shipment");
      return res.json();
    },
    onSuccess: (data) => {
      toast.success(`Shipment created! AWB: ${data.awbNumber}`);
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: ["order"] });
      router.push(`/orders/${selectedOrderId}`);
    },
    onError: () => toast.error("Failed to create shipment"),
  });

  useEffect(() => {
    if (ratesData?.rates) {
      const recommended = ratesData.rates.find((r: any) => r.isAiRecommended);
      if (recommended) {
        setSelectedCourier(recommended.courier);
      }
    }
  }, [ratesData]);

  let address: any = {};
  let dimensions: any = {};
  if (order) {
    try { address = JSON.parse(order.shippingAddress); } catch {}
    try { dimensions = JSON.parse(order.dimensions || "{}"); } catch {}
  }

  const rates = ratesData?.rates || [];
  const aiRecommended = rates.find((r: any) => r.isAiRecommended);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => router.back()}>
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <h1 className="text-2xl font-bold">Ship Order</h1>
      </div>

      {/* Order selector */}
      {!orderIdFromUrl && (
        <Card>
          <CardContent className="p-4">
            <label className="text-sm font-medium block mb-2">Select an order to ship</label>
            <Select
              value={selectedOrderId}
              onChange={(e) => setSelectedOrderId(e.target.value)}
            >
              <option value="">Choose a pending order...</option>
              {(ordersData?.orders || []).map((o: any) => (
                <option key={o.id} value={o.id}>
                  {o.externalOrderId} - {o.customerName} ({o.weightKg}kg)
                </option>
              ))}
            </Select>
          </CardContent>
        </Card>
      )}

      {selectedOrderId && (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          {/* Left: Order Summary */}
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Package className="w-5 h-5 text-orange-500" />
                  Order Summary
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {orderLoading ? (
                  <div className="space-y-3">
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-4 w-1/2" />
                    <Skeleton className="h-4 w-full" />
                  </div>
                ) : order ? (
                  <>
                    <div>
                      <p className="text-sm text-muted-foreground">Customer</p>
                      <p className="font-medium">{order.customerName}</p>
                    </div>

                    <div>
                      <p className="text-sm text-muted-foreground flex items-center gap-1">
                        <MapPin className="w-3 h-3" /> Shipping Address
                      </p>
                      <p className="text-sm mt-1">{address.line1}</p>
                      {address.line2 && <p className="text-sm">{address.line2}</p>}
                      <p className="text-sm font-medium">{address.city}, {address.state} - {address.pincode}</p>
                    </div>

                    <Separator />

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <p className="text-sm text-muted-foreground">Weight</p>
                        <p className="font-medium">{order.weightKg} kg</p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Dimensions</p>
                        <p className="font-medium text-sm">{dimensions.length}x{dimensions.width}x{dimensions.height} cm</p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Order Value</p>
                        <p className="font-medium">{formatCurrency(order.orderValue)}</p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Payment</p>
                        {order.codAmount > 0 ? (
                          <Badge className="bg-amber-100 text-amber-800 border-0 mt-0.5">
                            COD {formatCurrency(order.codAmount)}
                          </Badge>
                        ) : (
                          <Badge variant="secondary" className="border-0 mt-0.5">Prepaid</Badge>
                        )}
                      </div>
                    </div>
                  </>
                ) : null}
              </CardContent>
            </Card>

            {/* AI Recommendation Card */}
            {aiRecommended && (
              <Card className="border-green-200 bg-green-50">
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center shrink-0">
                      <Zap className="w-5 h-5 text-green-600" />
                    </div>
                    <div>
                      <p className="font-semibold text-green-900">AI Recommendation</p>
                      <p className="text-sm text-green-800 mt-1">
                        Best courier: <strong>{aiRecommended.courierName}</strong>
                      </p>
                      <p className="text-sm text-green-700 mt-1">{aiRecommended.reason}</p>
                      <div className="flex items-center gap-3 mt-2 text-sm">
                        <span className="flex items-center gap-1 text-green-800">
                          <IndianRupee className="w-3 h-3" /> {formatCurrency(aiRecommended.rate)}
                        </span>
                        <span className="flex items-center gap-1 text-green-800">
                          <Clock className="w-3 h-3" /> {aiRecommended.estimatedDays} days
                        </span>
                        <span className="flex items-center gap-1 text-green-800">
                          <Star className="w-3 h-3" /> {aiRecommended.successRate}%
                        </span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Right: Rate Comparison */}
          <div className="lg:col-span-3">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Truck className="w-5 h-5 text-orange-500" />
                  Rate Comparison
                </CardTitle>
              </CardHeader>
              <CardContent>
                {ratesLoading ? (
                  <div className="space-y-4">
                    {[...Array(4)].map((_, i) => (
                      <Skeleton key={i} className="h-20 w-full" />
                    ))}
                  </div>
                ) : (
                  <div className="space-y-3">
                    {rates.map((rate: any) => (
                      <div
                        key={rate.courier}
                        className={`relative p-4 rounded-lg border-2 cursor-pointer transition-all ${
                          selectedCourier === rate.courier
                            ? "border-orange-500 bg-orange-50"
                            : rate.isAiRecommended
                            ? "border-green-300 bg-green-50/50"
                            : "border-gray-200 hover:border-gray-300"
                        }`}
                        onClick={() => setSelectedCourier(rate.courier)}
                      >
                        {rate.isAiRecommended && (
                          <Badge className="absolute -top-2.5 right-3 bg-green-500 text-white border-0 gap-1">
                            <Zap className="w-3 h-3" /> AI Pick
                          </Badge>
                        )}

                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div
                              className="w-10 h-10 rounded-lg flex items-center justify-center text-white font-bold text-xs"
                              style={{ backgroundColor: getCourierColor(rate.courier) }}
                            >
                              {rate.courierName.slice(0, 2).toUpperCase()}
                            </div>
                            <div>
                              <p className="font-semibold">{rate.courierName}</p>
                              <div className="flex items-center gap-3 mt-0.5 text-sm text-muted-foreground">
                                <span className="flex items-center gap-1">
                                  <Clock className="w-3 h-3" /> {rate.estimatedDays} days
                                </span>
                                <span className="flex items-center gap-1">
                                  <Star className="w-3 h-3" /> {rate.successRate}% success
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="text-right">
                            <p className="text-xl font-bold">{formatCurrency(rate.rate)}</p>
                            {rate.codCharges > 0 && (
                              <p className="text-xs text-muted-foreground">
                                incl. COD {formatCurrency(rate.codCharges)}
                              </p>
                            )}
                          </div>
                        </div>

                        {selectedCourier === rate.courier && (
                          <div className="absolute left-3 top-1/2 -translate-y-1/2">
                            <CheckCircle2 className="w-5 h-5 text-orange-500" />
                          </div>
                        )}
                      </div>
                    ))}

                    <Separator className="my-4" />

                    <Button
                      className="w-full gap-2 h-12 text-base"
                      disabled={!selectedCourier || shipMutation.isPending}
                      onClick={() => {
                        const rate = rates.find((r: any) => r.courier === selectedCourier);
                        if (!rate) return;
                        shipMutation.mutate({
                          orderId: selectedOrderId,
                          courier: selectedCourier,
                          rate: rate.rate,
                          aiRecommended: rate.isAiRecommended,
                        });
                      }}
                    >
                      {shipMutation.isPending ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Creating Shipment...
                        </>
                      ) : (
                        <>
                          <Truck className="w-5 h-5" />
                          Ship with {selectedCourier ? getCourierName(selectedCourier) : "..."}
                        </>
                      )}
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {!selectedOrderId && (
        <Card>
          <CardContent className="p-12 text-center">
            <Truck className="w-16 h-16 mx-auto text-gray-300 mb-4" />
            <p className="text-lg font-medium">Select an order to ship</p>
            <p className="text-sm text-muted-foreground mt-1">
              Choose a pending order from the dropdown above or go to the orders page
            </p>
            <Button variant="outline" className="mt-4" onClick={() => router.push("/orders")}>
              View Orders
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
