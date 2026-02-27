"use client";

import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { RotateCcw, Package, MapPin, Truck } from "lucide-react";
import { formatCurrency, formatDate, getCourierName, getCourierColor, getStatusColor } from "@/lib/utils";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function ReturnsPage() {
  const { data: returns, isLoading } = useQuery({
    queryKey: ["returns"],
    queryFn: async () => {
      const res = await fetch("/api/returns");
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Returns & RTO</h1>
        <Badge variant="outline" className="text-red-600 border-red-300">
          {(returns || []).length} returns
        </Badge>
      </div>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-6 space-y-4">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-gray-50/80">
                    <th className="text-left py-3 px-4 font-medium text-muted-foreground">Order #</th>
                    <th className="text-left py-3 px-2 font-medium text-muted-foreground">Customer</th>
                    <th className="text-left py-3 px-2 font-medium text-muted-foreground hidden md:table-cell">City</th>
                    <th className="text-left py-3 px-2 font-medium text-muted-foreground">Courier</th>
                    <th className="text-left py-3 px-2 font-medium text-muted-foreground hidden md:table-cell">AWB</th>
                    <th className="text-left py-3 px-2 font-medium text-muted-foreground">Value</th>
                    <th className="text-left py-3 px-2 font-medium text-muted-foreground">Status</th>
                    <th className="text-left py-3 px-2 font-medium text-muted-foreground hidden lg:table-cell">Date</th>
                    <th className="text-right py-3 px-4 font-medium text-muted-foreground">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {(returns || []).map((order: any) => {
                    let city = "N/A";
                    try { city = JSON.parse(order.shippingAddress).city; } catch {}

                    return (
                      <tr key={order.id} className="border-b last:border-0 hover:bg-gray-50/50">
                        <td className="py-3 px-4 font-medium">{order.externalOrderId}</td>
                        <td className="py-3 px-2">{order.customerName}</td>
                        <td className="py-3 px-2 text-muted-foreground hidden md:table-cell">{city}</td>
                        <td className="py-3 px-2">
                          {order.shipment ? (
                            <div className="flex items-center gap-1.5">
                              <span
                                className="w-2.5 h-2.5 rounded-full"
                                style={{ backgroundColor: getCourierColor(order.shipment.courier) }}
                              />
                              {getCourierName(order.shipment.courier)}
                            </div>
                          ) : "-"}
                        </td>
                        <td className="py-3 px-2 font-mono text-xs hidden md:table-cell">
                          {order.shipment?.awbNumber || "-"}
                        </td>
                        <td className="py-3 px-2">{formatCurrency(order.orderValue)}</td>
                        <td className="py-3 px-2">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${getStatusColor("returned")}`}>
                            {order.shipment?.currentStatus?.replace(/_/g, " ") || "returned"}
                          </span>
                        </td>
                        <td className="py-3 px-2 text-muted-foreground hidden lg:table-cell">{formatDate(order.updatedAt)}</td>
                        <td className="py-3 px-4 text-right">
                          <Link href={`/orders/${order.id}`}>
                            <Button size="sm" variant="outline">Details</Button>
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                  {(returns || []).length === 0 && (
                    <tr>
                      <td colSpan={9} className="py-12 text-center text-muted-foreground">
                        <RotateCcw className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                        <p className="text-lg font-medium">No returns</p>
                        <p className="text-sm mt-1">Great news! You have no returned shipments.</p>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
