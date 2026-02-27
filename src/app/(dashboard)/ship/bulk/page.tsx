"use client";

import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter, useSearchParams } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Boxes,
  Zap,
  Truck,
  ArrowLeft,
  Loader2,
  CheckCircle2,
  XCircle,
  Package,
  Upload,
} from "lucide-react";
import { formatCurrency, getCourierName, getCourierColor } from "@/lib/utils";
import { toast } from "sonner";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { BulkUpload } from "@/components/bulk-upload";

interface Assignment {
  orderId: string;
  externalOrderId: string;
  customerName: string;
  courier: string;
  courierName: string;
  rate: number;
  estimatedDays: number;
  reason: string;
  aiRecommended: boolean;
}

export default function BulkShipPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const [selectedOrders, setSelectedOrders] = useState<string[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [shipProgress, setShipProgress] = useState(0);
  const [shipResults, setShipResults] = useState<any[]>([]);
  const [isShipping, setIsShipping] = useState(false);

  // Get order IDs from URL if any
  useEffect(() => {
    const ids = searchParams.getAll("ids");
    if (ids.length > 0) {
      setSelectedOrders(ids);
    }
  }, [searchParams]);

  // Fetch pending orders
  const { data: ordersData, isLoading } = useQuery({
    queryKey: ["pending-orders-bulk"],
    queryFn: async () => {
      const res = await fetch("/api/orders?status=pending&limit=50");
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

  // AI Auto-assign mutation
  const aiAssignMutation = useMutation({
    mutationFn: async (orderIds: string[]) => {
      const res = await fetch("/api/ship/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderIds }),
      });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: (data) => {
      setAssignments(data.recommendations || []);
      toast.success(`AI assigned couriers to ${data.recommendations.length} orders`);
    },
    onError: () => toast.error("Failed to get AI recommendations"),
  });

  // Bulk ship
  const handleBulkShip = async () => {
    if (assignments.length === 0) return;
    setIsShipping(true);
    setShipProgress(0);
    setShipResults([]);

    try {
      const res = await fetch("/api/ship/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          assignments: assignments.map(a => ({
            orderId: a.orderId,
            courier: a.courier,
            rate: a.rate,
            aiRecommended: a.aiRecommended,
          })),
        }),
      });

      if (!res.ok) throw new Error("Failed");
      const data = await res.json();
      setShipResults(data.results || []);

      // Animate progress
      let progress = 0;
      const interval = setInterval(() => {
        progress += 10;
        setShipProgress(Math.min(progress, 100));
        if (progress >= 100) {
          clearInterval(interval);
        }
      }, 100);

      const successCount = (data.results || []).filter((r: any) => r.success).length;
      toast.success(`Shipped ${successCount} of ${data.total} orders!`);
      queryClient.invalidateQueries({ queryKey: ["orders"] });
    } catch {
      toast.error("Bulk shipping failed");
    } finally {
      setTimeout(() => setIsShipping(false), 1500);
    }
  };

  const toggleOrder = (id: string) => {
    setSelectedOrders(prev =>
      prev.includes(id) ? prev.filter(o => o !== id) : [...prev, id]
    );
    setAssignments([]);
    setShipResults([]);
  };

  const selectAll = () => {
    const allIds = (ordersData?.orders || []).map((o: any) => o.id);
    setSelectedOrders(allIds);
    setAssignments([]);
    setShipResults([]);
  };

  const pendingOrders = ordersData?.orders || [];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => router.back()}>
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <h1 className="text-2xl font-bold">Bulk Ship</h1>
      </div>

      <Tabs defaultValue="existing">
        <TabsList className="mb-4">
          <TabsTrigger value="existing">
            <Boxes className="w-4 h-4 mr-1.5" />
            Ship Existing Orders
          </TabsTrigger>
          <TabsTrigger value="upload">
            <Upload className="w-4 h-4 mr-1.5" />
            Bulk Upload
          </TabsTrigger>
        </TabsList>

        <TabsContent value="upload">
          <BulkUpload />
        </TabsContent>

        <TabsContent value="existing">

      {/* Step 1: Select Orders */}
      {shipResults.length === 0 && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg">
                {assignments.length === 0 ? "Step 1: Select Pending Orders" : "Step 2: Review AI Assignments"}
              </CardTitle>
              {assignments.length === 0 && (
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" onClick={selectAll}>
                    Select All
                  </Button>
                  {selectedOrders.length > 0 && (
                    <Button
                      size="sm"
                      className="gap-2"
                      onClick={() => aiAssignMutation.mutate(selectedOrders)}
                      disabled={aiAssignMutation.isPending}
                    >
                      {aiAssignMutation.isPending ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Zap className="w-4 h-4" />
                      )}
                      AI Auto-Assign ({selectedOrders.length})
                    </Button>
                  )}
                </div>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">
                {[...Array(5)].map((_, i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            ) : assignments.length === 0 ? (
              /* Order selection table */
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b bg-gray-50/80">
                      <th className="text-left py-3 px-3 font-medium text-muted-foreground w-10">
                        <input
                          type="checkbox"
                          checked={selectedOrders.length === pendingOrders.length && pendingOrders.length > 0}
                          onChange={() => selectedOrders.length === pendingOrders.length ? setSelectedOrders([]) : selectAll()}
                          className="rounded border-gray-300"
                        />
                      </th>
                      <th className="text-left py-3 px-2 font-medium text-muted-foreground">Order #</th>
                      <th className="text-left py-3 px-2 font-medium text-muted-foreground">Customer</th>
                      <th className="text-left py-3 px-2 font-medium text-muted-foreground hidden md:table-cell">City</th>
                      <th className="text-left py-3 px-2 font-medium text-muted-foreground">Weight</th>
                      <th className="text-left py-3 px-2 font-medium text-muted-foreground">Type</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pendingOrders.map((order: any) => {
                      let city = "N/A";
                      try { city = JSON.parse(order.shippingAddress).city; } catch {}

                      return (
                        <tr key={order.id} className="border-b last:border-0 hover:bg-gray-50/50">
                          <td className="py-3 px-3">
                            <input
                              type="checkbox"
                              checked={selectedOrders.includes(order.id)}
                              onChange={() => toggleOrder(order.id)}
                              className="rounded border-gray-300"
                            />
                          </td>
                          <td className="py-3 px-2 font-medium">{order.externalOrderId}</td>
                          <td className="py-3 px-2">{order.customerName}</td>
                          <td className="py-3 px-2 text-muted-foreground hidden md:table-cell">{city}</td>
                          <td className="py-3 px-2">{order.weightKg} kg</td>
                          <td className="py-3 px-2">
                            {order.codAmount > 0 ? (
                              <Badge className="bg-amber-100 text-amber-800 border-0 text-xs">COD</Badge>
                            ) : (
                              <Badge variant="secondary" className="border-0 text-xs">Prepaid</Badge>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                    {pendingOrders.length === 0 && (
                      <tr>
                        <td colSpan={6} className="py-12 text-center text-muted-foreground">
                          <Package className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                          <p>No pending orders to ship</p>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            ) : (
              /* Assignments review table */
              <div className="space-y-4">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b bg-gray-50/80">
                        <th className="text-left py-3 px-3 font-medium text-muted-foreground">Order #</th>
                        <th className="text-left py-3 px-2 font-medium text-muted-foreground">Customer</th>
                        <th className="text-left py-3 px-2 font-medium text-muted-foreground">Courier Assigned</th>
                        <th className="text-left py-3 px-2 font-medium text-muted-foreground">Est. Days</th>
                        <th className="text-right py-3 px-3 font-medium text-muted-foreground">Rate</th>
                      </tr>
                    </thead>
                    <tbody>
                      {assignments.map((a) => (
                        <tr key={a.orderId} className="border-b last:border-0">
                          <td className="py-3 px-3 font-medium">{a.externalOrderId}</td>
                          <td className="py-3 px-2">{a.customerName}</td>
                          <td className="py-3 px-2">
                            <div className="flex items-center gap-2">
                              <span
                                className="w-3 h-3 rounded-full"
                                style={{ backgroundColor: getCourierColor(a.courier) }}
                              />
                              <span>{a.courierName}</span>
                              <Badge className="bg-green-100 text-green-800 border-0 text-xs gap-1">
                                <Zap className="w-2.5 h-2.5" /> AI
                              </Badge>
                            </div>
                          </td>
                          <td className="py-3 px-2">{a.estimatedDays} days</td>
                          <td className="py-3 px-3 text-right font-medium">{formatCurrency(a.rate)}</td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="border-t bg-gray-50">
                        <td colSpan={4} className="py-3 px-3 font-semibold">Total Shipping Cost</td>
                        <td className="py-3 px-3 text-right font-bold text-lg">
                          {formatCurrency(assignments.reduce((sum, a) => sum + a.rate, 0))}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>

                {isShipping && (
                  <div className="space-y-2">
                    <Progress value={shipProgress} />
                    <p className="text-sm text-center text-muted-foreground">
                      Shipping orders... {shipProgress}%
                    </p>
                  </div>
                )}

                <div className="flex items-center gap-3">
                  <Button
                    variant="outline"
                    onClick={() => { setAssignments([]); setSelectedOrders([]); }}
                  >
                    Cancel
                  </Button>
                  <Button
                    className="flex-1 gap-2 h-12"
                    onClick={handleBulkShip}
                    disabled={isShipping}
                  >
                    {isShipping ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Truck className="w-5 h-5" />
                    )}
                    Ship All ({assignments.length} orders)
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Ship Results */}
      {shipResults.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-green-500" />
              Bulk Shipping Complete
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {shipResults.map((result: any, i: number) => (
                <div
                  key={i}
                  className={`flex items-center justify-between p-3 rounded-lg ${
                    result.success ? "bg-green-50 border border-green-200" : "bg-red-50 border border-red-200"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    {result.success ? (
                      <CheckCircle2 className="w-5 h-5 text-green-500" />
                    ) : (
                      <XCircle className="w-5 h-5 text-red-500" />
                    )}
                    <div>
                      <p className="font-medium text-sm">{result.orderId.slice(0, 8)}...</p>
                      {result.success && (
                        <p className="text-xs text-muted-foreground">
                          AWB: {result.awbNumber} via {getCourierName(result.courier)}
                        </p>
                      )}
                      {!result.success && (
                        <p className="text-xs text-red-600">{result.error}</p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex items-center gap-3 mt-6">
              <Button variant="outline" onClick={() => router.push("/orders")}>
                View Orders
              </Button>
              <Button onClick={() => { setShipResults([]); setAssignments([]); setSelectedOrders([]); }}>
                Ship More
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

        </TabsContent>
      </Tabs>
    </div>
  );
}
