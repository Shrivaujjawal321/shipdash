"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Search,
  Filter,
  Truck,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Package,
  Boxes,
} from "lucide-react";
import { formatCurrency, formatDate, getStatusColor, getCourierName } from "@/lib/utils";
import { toast } from "sonner";
import Link from "next/link";

export default function OrdersPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [selectedOrders, setSelectedOrders] = useState<string[]>([]);

  const { data, isLoading } = useQuery({
    queryKey: ["orders", { search, status, page }],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: String(page),
        limit: "15",
      });
      if (search) params.set("search", search);
      if (status !== "all") params.set("status", status);
      const res = await fetch(`/api/orders?${params}`);
      if (!res.ok) throw new Error("Failed to fetch");
      return res.json();
    },
  });

  const syncMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/orders/sync", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({}) });
      if (!res.ok) throw new Error("Sync failed");
      return res.json();
    },
    onSuccess: (data) => {
      toast.success(`Synced ${data.count} new orders!`);
      queryClient.invalidateQueries({ queryKey: ["orders"] });
    },
    onError: () => toast.error("Failed to sync orders"),
  });

  const toggleOrder = (id: string) => {
    setSelectedOrders(prev =>
      prev.includes(id) ? prev.filter(o => o !== id) : [...prev, id]
    );
  };

  const toggleAll = () => {
    const pendingIds = (data?.orders || [])
      .filter((o: any) => o.status === "pending")
      .map((o: any) => o.id);

    if (selectedOrders.length === pendingIds.length) {
      setSelectedOrders([]);
    } else {
      setSelectedOrders(pendingIds);
    }
  };

  const orders = data?.orders || [];
  const totalPages = data?.totalPages || 1;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">Orders</h1>
        <div className="flex items-center gap-2">
          {selectedOrders.length > 0 && (
            <Button
              onClick={() => {
                const params = new URLSearchParams();
                selectedOrders.forEach(id => params.append("ids", id));
                router.push(`/ship/bulk?${params}`);
              }}
              className="gap-2"
            >
              <Boxes className="w-4 h-4" />
              Bulk Ship ({selectedOrders.length})
            </Button>
          )}
          <Button
            variant="outline"
            onClick={() => syncMutation.mutate()}
            disabled={syncMutation.isPending}
            className="gap-2"
          >
            <RefreshCw className={`w-4 h-4 ${syncMutation.isPending ? "animate-spin" : ""}`} />
            Sync Orders
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input
                placeholder="Search by order #, customer name, email..."
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                className="pl-10"
              />
            </div>
            <Select
              value={status}
              onChange={(e) => { setStatus(e.target.value); setPage(1); }}
              className="w-full sm:w-48"
            >
              <option value="all">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="shipped">Shipped</option>
              <option value="in_transit">In Transit</option>
              <option value="out_for_delivery">Out for Delivery</option>
              <option value="delivered">Delivered</option>
              <option value="returned">Returned</option>
              <option value="cancelled">Cancelled</option>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Orders Table */}
      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-6 space-y-4">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b bg-gray-50/80">
                      <th className="text-left py-3 px-4">
                        <input
                          type="checkbox"
                          onChange={toggleAll}
                          checked={
                            selectedOrders.length > 0 &&
                            selectedOrders.length === orders.filter((o: any) => o.status === "pending").length
                          }
                          className="rounded border-gray-300"
                        />
                      </th>
                      <th className="text-left py-3 px-2 font-medium text-muted-foreground">Order #</th>
                      <th className="text-left py-3 px-2 font-medium text-muted-foreground">Customer</th>
                      <th className="text-left py-3 px-2 font-medium text-muted-foreground hidden md:table-cell">City</th>
                      <th className="text-left py-3 px-2 font-medium text-muted-foreground hidden lg:table-cell">Weight</th>
                      <th className="text-left py-3 px-2 font-medium text-muted-foreground">COD</th>
                      <th className="text-left py-3 px-2 font-medium text-muted-foreground">Status</th>
                      <th className="text-left py-3 px-2 font-medium text-muted-foreground hidden lg:table-cell">Date</th>
                      <th className="text-right py-3 px-4 font-medium text-muted-foreground">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map((order: any) => {
                      let city = "N/A";
                      try {
                        const addr = JSON.parse(order.shippingAddress);
                        city = addr.city;
                      } catch {}

                      return (
                        <tr key={order.id} className="border-b last:border-0 hover:bg-gray-50/50">
                          <td className="py-3 px-4">
                            {order.status === "pending" && (
                              <input
                                type="checkbox"
                                checked={selectedOrders.includes(order.id)}
                                onChange={() => toggleOrder(order.id)}
                                className="rounded border-gray-300"
                              />
                            )}
                          </td>
                          <td className="py-3 px-2">
                            <Link href={`/orders/${order.id}`} className="text-orange-600 hover:underline font-medium">
                              {order.externalOrderId}
                            </Link>
                          </td>
                          <td className="py-3 px-2">{order.customerName}</td>
                          <td className="py-3 px-2 text-muted-foreground hidden md:table-cell">{city}</td>
                          <td className="py-3 px-2 hidden lg:table-cell">{order.weightKg} kg</td>
                          <td className="py-3 px-2">
                            {order.codAmount > 0 ? (
                              <Badge className="bg-amber-100 text-amber-800 border-0">COD {formatCurrency(order.codAmount)}</Badge>
                            ) : (
                              <Badge variant="secondary" className="border-0">Prepaid</Badge>
                            )}
                          </td>
                          <td className="py-3 px-2">
                            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${getStatusColor(order.status)}`}>
                              {order.status.replace(/_/g, " ")}
                            </span>
                          </td>
                          <td className="py-3 px-2 text-muted-foreground hidden lg:table-cell">{formatDate(order.createdAt)}</td>
                          <td className="py-3 px-4 text-right">
                            {order.status === "pending" ? (
                              <Button
                                size="sm"
                                onClick={() => router.push(`/ship?orderId=${order.id}`)}
                                className="gap-1"
                              >
                                <Truck className="w-3 h-3" />
                                Ship
                              </Button>
                            ) : order.shipment ? (
                              <Link href={`/orders/${order.id}`}>
                                <Button size="sm" variant="outline" className="gap-1">
                                  <Package className="w-3 h-3" />
                                  View
                                </Button>
                              </Link>
                            ) : (
                              <Link href={`/orders/${order.id}`}>
                                <Button size="sm" variant="ghost">View</Button>
                              </Link>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                    {orders.length === 0 && (
                      <tr>
                        <td colSpan={9} className="py-12 text-center text-muted-foreground">
                          <Package className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                          <p>No orders found</p>
                          <p className="text-sm mt-1">Try syncing orders from your store</p>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between p-4 border-t">
                  <p className="text-sm text-muted-foreground">
                    Page {page} of {totalPages} ({data?.total || 0} orders)
                  </p>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={page <= 1}
                      onClick={() => setPage(p => p - 1)}
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={page >= totalPages}
                      onClick={() => setPage(p => p + 1)}
                    >
                      <ChevronRight className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
