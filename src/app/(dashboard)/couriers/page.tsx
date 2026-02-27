"use client";

import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Building2, TrendingUp, Clock, IndianRupee, Star } from "lucide-react";
import { formatCurrency, getCourierName, getCourierColor } from "@/lib/utils";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

export default function CouriersPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["courier-performance"],
    queryFn: async () => {
      const res = await fetch("/api/analytics/courier-perf");
      if (!res.ok) throw new Error("Failed to fetch");
      return res.json();
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Couriers</h1>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-48" />
          ))}
        </div>
      </div>
    );
  }

  const performance = data?.performance || [];
  const costSavings = data?.costSavings || {};

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Courier Partners</h1>
        <Badge variant="outline" className="text-blue-600 border-blue-300">
          {performance.length} couriers
        </Badge>
      </div>

      {/* AI Savings Banner */}
      {costSavings.total > 0 && (
        <Card className="bg-gradient-to-r from-orange-50 to-orange-100 border-orange-200">
          <CardContent className="p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Star className="w-5 h-5 text-orange-500" />
              <div>
                <p className="font-medium text-orange-900">AI Courier Selection Savings</p>
                <p className="text-sm text-orange-700">
                  {costSavings.aiShipments} of {costSavings.totalShipments} shipments used AI recommendations
                </p>
              </div>
            </div>
            <p className="text-2xl font-bold text-orange-600">{formatCurrency(costSavings.total)} saved</p>
          </CardContent>
        </Card>
      )}

      {/* Courier Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {performance.map((courier: any) => (
          <Card key={courier.courier} className="overflow-hidden">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div
                    className="w-10 h-10 rounded-lg flex items-center justify-center"
                    style={{ backgroundColor: getCourierColor(courier.courier) + "20" }}
                  >
                    <Building2
                      className="w-5 h-5"
                      style={{ color: getCourierColor(courier.courier) }}
                    />
                  </div>
                  <div>
                    <CardTitle className="text-base">{courier.courierName}</CardTitle>
                    <p className="text-sm text-muted-foreground">{courier.totalShipments} shipments</p>
                  </div>
                </div>
                <Badge
                  variant="outline"
                  className={courier.successRate >= 90
                    ? "text-green-600 border-green-300"
                    : courier.successRate >= 80
                    ? "text-yellow-600 border-yellow-300"
                    : "text-red-600 border-red-300"
                  }
                >
                  {courier.successRate}% success
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-3 gap-4">
                <div className="text-center p-3 rounded-lg bg-gray-50">
                  <TrendingUp className="w-4 h-4 mx-auto mb-1 text-green-600" />
                  <p className="text-lg font-semibold">{courier.delivered}</p>
                  <p className="text-xs text-muted-foreground">Delivered</p>
                </div>
                <div className="text-center p-3 rounded-lg bg-gray-50">
                  <Clock className="w-4 h-4 mx-auto mb-1 text-blue-600" />
                  <p className="text-lg font-semibold">{courier.avgDeliveryDays}d</p>
                  <p className="text-xs text-muted-foreground">Avg Days</p>
                </div>
                <div className="text-center p-3 rounded-lg bg-gray-50">
                  <IndianRupee className="w-4 h-4 mx-auto mb-1 text-orange-600" />
                  <p className="text-lg font-semibold">{courier.avgRate > 0 ? formatCurrency(courier.avgRate) : "—"}</p>
                  <p className="text-xs text-muted-foreground">Avg Rate</p>
                </div>
              </div>
              {courier.returned > 0 && (
                <p className="text-xs text-red-500 mt-3">{courier.returned} returned shipments</p>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Performance Comparison Chart */}
      {performance.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Delivery Success Rate Comparison</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={performance}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="courierName" />
                <YAxis domain={[0, 100]} />
                <Tooltip formatter={(value: any) => [`${value}%`, "Success Rate"]} />
                <Bar
                  dataKey="successRate"
                  radius={[4, 4, 0, 0]}
                  fill="#F97316"
                />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
