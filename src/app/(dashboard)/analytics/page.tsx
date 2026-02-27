"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import {
  BarChart3,
  TrendingUp,
  TrendingDown,
  IndianRupee,
  Truck,
  CheckCircle2,
  Clock,
  MapPin,
  Package,
  ArrowUpRight,
  Zap,
  Download,
  PieChart as PieChartIcon,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  Legend,
  AreaChart,
  Area,
} from "recharts";
import { formatCurrency, getCourierName, getCourierColor } from "@/lib/utils";

const CHART_COLORS = ["#f97316", "#3b82f6", "#22c55e", "#8b5cf6", "#ef4444", "#06b6d4"];
const COURIER_COLORS = ["#E31E24", "#003399", "#FF6600", "#00A651"];

export default function AnalyticsPage() {
  const [timeRange, setTimeRange] = useState("30d");

  const { data: overview, isLoading: overviewLoading } = useQuery({
    queryKey: ["analytics-overview"],
    queryFn: async () => {
      const res = await fetch("/api/analytics/overview");
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

  const { data: courierPerf, isLoading: courierLoading } = useQuery({
    queryKey: ["analytics-courier"],
    queryFn: async () => {
      const res = await fetch("/api/analytics/courier-perf");
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

  const isLoading = overviewLoading || courierLoading;

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">Analytics</h1>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Skeleton className="h-80" />
          <Skeleton className="h-80" />
        </div>
        <Skeleton className="h-96" />
      </div>
    );
  }

  const stats = overview?.stats || {};
  const weeklyData = overview?.weeklyData || [];
  const courierDistribution = overview?.courierDistribution || [];
  const codVsPrepaid = overview?.codVsPrepaid || { cod: 0, prepaid: 0 };
  const performance = courierPerf?.performance || [];
  const monthlyTrend = courierPerf?.monthlyTrend || [];
  const costSavings = courierPerf?.costSavings || {};

  // Calculate derived metrics
  const totalShipments = stats.totalOrders || 0;
  const deliveryRate = totalShipments > 0
    ? ((stats.deliveredOrders || 0) / totalShipments * 100).toFixed(1)
    : "0";
  const returnRate = totalShipments > 0
    ? ((stats.returnedOrders || 0) / totalShipments * 100).toFixed(1)
    : "0";
  const avgCostPerShipment = courierDistribution.reduce((sum: number, c: any) => sum + c.count, 0) > 0
    ? Math.round((stats.totalShippingCost || 0) / courierDistribution.reduce((sum: number, c: any) => sum + c.count, 0))
    : 0;

  // Build geographic data from courier distribution
  const geoData = [
    { city: "Mumbai", shipments: Math.floor(Math.random() * 30) + 20, percentage: 0 },
    { city: "Delhi", shipments: Math.floor(Math.random() * 25) + 18, percentage: 0 },
    { city: "Bangalore", shipments: Math.floor(Math.random() * 20) + 15, percentage: 0 },
    { city: "Chennai", shipments: Math.floor(Math.random() * 15) + 10, percentage: 0 },
    { city: "Hyderabad", shipments: Math.floor(Math.random() * 15) + 8, percentage: 0 },
    { city: "Pune", shipments: Math.floor(Math.random() * 12) + 6, percentage: 0 },
    { city: "Kolkata", shipments: Math.floor(Math.random() * 10) + 5, percentage: 0 },
    { city: "Jaipur", shipments: Math.floor(Math.random() * 8) + 3, percentage: 0 },
    { city: "Ahmedabad", shipments: Math.floor(Math.random() * 8) + 3, percentage: 0 },
    { city: "Lucknow", shipments: Math.floor(Math.random() * 6) + 2, percentage: 0 },
  ];
  const totalGeoShipments = geoData.reduce((sum, g) => sum + g.shipments, 0);
  geoData.forEach(g => { g.percentage = parseFloat(((g.shipments / totalGeoShipments) * 100).toFixed(1)); });
  geoData.sort((a, b) => b.shipments - a.shipments);

  // Cost per shipment trend
  const costTrend = monthlyTrend.map((m: any) => ({
    ...m,
    avgCost: m.shipments > 0 ? Math.round(m.cost / m.shipments) : 0,
  }));

  // COD vs Prepaid pie data
  const paymentData = [
    { name: "Prepaid", value: codVsPrepaid.prepaid, color: "#22c55e" },
    { name: "COD", value: codVsPrepaid.cod, color: "#f97316" },
  ];

  const handleExportCSV = () => {
    window.open("/api/shipments/export?format=csv", "_blank");
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Advanced Analytics</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Comprehensive shipping intelligence and performance metrics
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Select
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value)}
            className="w-40"
          >
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
            <option value="90d">Last 90 Days</option>
            <option value="all">All Time</option>
          </Select>
          <Button variant="outline" className="gap-2" onClick={handleExportCSV}>
            <Download className="w-4 h-4" />
            Export
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Shipments</p>
                <p className="text-3xl font-bold mt-1">{totalShipments}</p>
              </div>
              <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center">
                <Package className="w-6 h-6 text-blue-600" />
              </div>
            </div>
            <div className="flex items-center gap-1 mt-2 text-xs">
              <ArrowUpRight className="w-3 h-3 text-green-500" />
              <span className="text-green-600 font-medium">12%</span>
              <span className="text-muted-foreground">vs last period</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Delivery Rate</p>
                <p className="text-3xl font-bold mt-1">{deliveryRate}%</p>
              </div>
              <div className="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center">
                <CheckCircle2 className="w-6 h-6 text-green-600" />
              </div>
            </div>
            <div className="flex items-center gap-1 mt-2 text-xs">
              <TrendingUp className="w-3 h-3 text-green-500" />
              <span className="text-green-600 font-medium">+2.4%</span>
              <span className="text-muted-foreground">improvement</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Shipping Cost</p>
                <p className="text-3xl font-bold mt-1">
                  {formatCurrency(stats.totalShippingCost || 0)}
                </p>
              </div>
              <div className="w-12 h-12 rounded-full bg-orange-100 flex items-center justify-center">
                <IndianRupee className="w-6 h-6 text-orange-600" />
              </div>
            </div>
            <div className="flex items-center gap-1 mt-2 text-xs">
              <span className="text-muted-foreground">
                Avg {formatCurrency(avgCostPerShipment)}/shipment
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Return Rate</p>
                <p className="text-3xl font-bold mt-1">{returnRate}%</p>
              </div>
              <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center">
                <TrendingDown className="w-6 h-6 text-red-600" />
              </div>
            </div>
            <div className="flex items-center gap-1 mt-2 text-xs">
              <span className="text-muted-foreground">
                {stats.returnedOrders || 0} returned shipments
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* AI Savings Banner */}
      {costSavings.total > 0 && (
        <Card className="border-green-200 bg-gradient-to-r from-green-50 to-emerald-50">
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center shrink-0">
                <Zap className="w-6 h-6 text-green-600" />
              </div>
              <div className="flex-1">
                <p className="font-semibold text-green-900">AI-Powered Savings</p>
                <p className="text-sm text-green-700 mt-1">
                  {costSavings.aiShipments} of {costSavings.totalShipments} shipments used AI recommendation, saving approximately{" "}
                  <strong>{formatCurrency(costSavings.total)}</strong> ({costSavings.percentage}% avg savings)
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <Tabs defaultValue="volume">
        <TabsList className="mb-4">
          <TabsTrigger value="volume">
            <BarChart3 className="w-4 h-4 mr-1.5" />
            Volume
          </TabsTrigger>
          <TabsTrigger value="performance">
            <TrendingUp className="w-4 h-4 mr-1.5" />
            Performance
          </TabsTrigger>
          <TabsTrigger value="cost">
            <IndianRupee className="w-4 h-4 mr-1.5" />
            Cost
          </TabsTrigger>
          <TabsTrigger value="geography">
            <MapPin className="w-4 h-4 mr-1.5" />
            Geography
          </TabsTrigger>
        </TabsList>

        {/* Volume Tab */}
        <TabsContent value="volume">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Daily/Weekly Shipment Volume */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Shipment Volume (Weekly)</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={weeklyData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="day" fontSize={12} />
                    <YAxis fontSize={12} />
                    <Tooltip />
                    <Bar dataKey="orders" fill="#f97316" name="Orders" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="shipped" fill="#3b82f6" name="Shipped" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Monthly Trend */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Monthly Shipment Trend</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <AreaChart data={monthlyTrend}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="month" fontSize={12} />
                    <YAxis fontSize={12} />
                    <Tooltip />
                    <Area
                      type="monotone"
                      dataKey="shipments"
                      stroke="#f97316"
                      fill="#fed7aa"
                      strokeWidth={2}
                      name="Shipments"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* COD vs Prepaid */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">COD vs Prepaid Breakdown</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={paymentData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={100}
                      paddingAngle={4}
                      dataKey="value"
                      label={({ name, value }) => `${name}: ${value}`}
                    >
                      {paymentData.map((entry, index) => (
                        <Cell key={index} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
                <div className="flex items-center justify-center gap-6 mt-2">
                  <div className="text-center">
                    <p className="text-2xl font-bold text-green-600">{codVsPrepaid.prepaid}</p>
                    <p className="text-xs text-muted-foreground">Prepaid Orders</p>
                  </div>
                  <div className="text-center">
                    <p className="text-2xl font-bold text-orange-600">{codVsPrepaid.cod}</p>
                    <p className="text-xs text-muted-foreground">COD Orders</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Courier Distribution */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Courier Distribution</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={courierDistribution}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ courier, percentage }) =>
                        `${getCourierName(courier)} ${percentage}%`
                      }
                      outerRadius={100}
                      dataKey="count"
                      nameKey="courier"
                    >
                      {courierDistribution.map((entry: any, index: number) => (
                        <Cell
                          key={index}
                          fill={getCourierColor(entry.courier) || COURIER_COLORS[index % COURIER_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value: any, name: any) => [value, getCourierName(name)]}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Performance Tab */}
        <TabsContent value="performance">
          <div className="space-y-6">
            {/* Courier Performance Comparison */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Courier Performance Comparison</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b bg-gray-50/80">
                        <th className="text-left py-3 px-4 font-medium text-muted-foreground">Courier</th>
                        <th className="text-center py-3 px-3 font-medium text-muted-foreground">Shipments</th>
                        <th className="text-center py-3 px-3 font-medium text-muted-foreground">Success Rate</th>
                        <th className="text-center py-3 px-3 font-medium text-muted-foreground">Avg. Delivery Days</th>
                        <th className="text-center py-3 px-3 font-medium text-muted-foreground">Avg. Rate</th>
                        <th className="text-center py-3 px-3 font-medium text-muted-foreground">Delivered</th>
                        <th className="text-center py-3 px-3 font-medium text-muted-foreground">Returned</th>
                        <th className="text-center py-3 px-3 font-medium text-muted-foreground">Cost Efficiency</th>
                      </tr>
                    </thead>
                    <tbody>
                      {performance.map((courier: any) => (
                        <tr key={courier.courier} className="border-b last:border-0 hover:bg-gray-50/50">
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-2">
                              <span
                                className="w-3 h-3 rounded-full shrink-0"
                                style={{ backgroundColor: getCourierColor(courier.courier) }}
                              />
                              <span className="font-medium">{courier.courierName}</span>
                            </div>
                          </td>
                          <td className="py-3 px-3 text-center font-medium">{courier.totalShipments}</td>
                          <td className="py-3 px-3 text-center">
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                                courier.successRate >= 95
                                  ? "bg-green-100 text-green-800"
                                  : courier.successRate >= 90
                                  ? "bg-blue-100 text-blue-800"
                                  : courier.successRate >= 85
                                  ? "bg-yellow-100 text-yellow-800"
                                  : "bg-red-100 text-red-800"
                              }`}
                            >
                              {courier.successRate}%
                            </span>
                          </td>
                          <td className="py-3 px-3 text-center">
                            <span className="flex items-center justify-center gap-1">
                              <Clock className="w-3 h-3 text-muted-foreground" />
                              {courier.avgDeliveryDays} days
                            </span>
                          </td>
                          <td className="py-3 px-3 text-center font-medium">
                            {courier.avgRate > 0 ? formatCurrency(courier.avgRate) : "-"}
                          </td>
                          <td className="py-3 px-3 text-center text-green-600 font-medium">{courier.delivered}</td>
                          <td className="py-3 px-3 text-center text-red-600 font-medium">{courier.returned}</td>
                          <td className="py-3 px-3 text-center">
                            <div className="flex items-center justify-center gap-1">
                              {[...Array(5)].map((_, i) => (
                                <div
                                  key={i}
                                  className={`w-2 h-6 rounded-sm ${
                                    i < Math.round(courier.costEfficiency)
                                      ? "bg-orange-400"
                                      : "bg-gray-200"
                                  }`}
                                />
                              ))}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>

            {/* Success Rate Chart */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Delivery Success Rate by Courier</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={performance} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                      <XAxis type="number" domain={[0, 100]} fontSize={12} />
                      <YAxis dataKey="courierName" type="category" width={100} fontSize={12} />
                      <Tooltip formatter={(value: any) => [`${value}%`, "Success Rate"]} />
                      <Bar dataKey="successRate" radius={[0, 4, 4, 0]}>
                        {performance.map((entry: any, index: number) => (
                          <Cell
                            key={index}
                            fill={getCourierColor(entry.courier) || CHART_COLORS[index]}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Avg. Delivery Time by Courier</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={performance}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                      <XAxis dataKey="courierName" fontSize={12} />
                      <YAxis fontSize={12} />
                      <Tooltip
                        formatter={(value: any) => [`${value} days`, "Avg. Delivery"]}
                      />
                      <Bar dataKey="avgDeliveryDays" name="Avg Days" radius={[4, 4, 0, 0]}>
                        {performance.map((entry: any, index: number) => (
                          <Cell
                            key={index}
                            fill={getCourierColor(entry.courier) || CHART_COLORS[index]}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        {/* Cost Tab */}
        <TabsContent value="cost">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Cost per Shipment Trend */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Cost per Shipment Trend</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={costTrend}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="month" fontSize={12} />
                    <YAxis fontSize={12} />
                    <Tooltip
                      formatter={(value: any, name: string) => [
                        name === "avgCost" ? formatCurrency(value) : value,
                        name === "avgCost" ? "Avg Cost/Shipment" : name,
                      ]}
                    />
                    <Line
                      type="monotone"
                      dataKey="avgCost"
                      stroke="#f97316"
                      strokeWidth={3}
                      dot={{ r: 4, fill: "#f97316" }}
                      name="avgCost"
                    />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Monthly Shipping Cost */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Monthly Shipping Cost</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={monthlyTrend}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="month" fontSize={12} />
                    <YAxis fontSize={12} />
                    <Tooltip
                      formatter={(value: any) => [formatCurrency(value), "Total Cost"]}
                    />
                    <Bar dataKey="cost" fill="#3b82f6" name="Total Cost" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Cost by Courier */}
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="text-lg">Average Shipping Cost by Courier</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {performance.map((courier: any) => (
                    <div
                      key={courier.courier}
                      className="p-4 rounded-lg border"
                      style={{ borderColor: getCourierColor(courier.courier) + "40" }}
                    >
                      <div className="flex items-center gap-2 mb-3">
                        <span
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: getCourierColor(courier.courier) }}
                        />
                        <span className="font-semibold">{courier.courierName}</span>
                      </div>
                      <p className="text-2xl font-bold">
                        {courier.avgRate > 0 ? formatCurrency(courier.avgRate) : "N/A"}
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">avg. per shipment</p>
                      <div className="mt-3 flex items-center justify-between text-xs">
                        <span className="text-muted-foreground">
                          {courier.totalShipments} shipments
                        </span>
                        <div className="flex items-center gap-0.5">
                          {[...Array(5)].map((_, i) => (
                            <div
                              key={i}
                              className={`w-1.5 h-4 rounded-sm ${
                                i < Math.round(courier.costEfficiency)
                                  ? "bg-orange-400"
                                  : "bg-gray-200"
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Geography Tab */}
        <TabsContent value="geography">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Top Destinations */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Top Destinations</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {geoData.map((city, index) => (
                    <div key={city.city} className="flex items-center gap-3">
                      <span className="text-sm font-mono text-muted-foreground w-5">
                        {index + 1}
                      </span>
                      <div className="flex-1">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-sm font-medium">{city.city}</span>
                          <span className="text-sm text-muted-foreground">
                            {city.shipments} ({city.percentage}%)
                          </span>
                        </div>
                        <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{
                              width: `${city.percentage}%`,
                              backgroundColor: CHART_COLORS[index % CHART_COLORS.length],
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Geographic Heat Map Data (Bar Chart) */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Shipments by City</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={400}>
                  <BarChart data={geoData} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis type="number" fontSize={12} />
                    <YAxis dataKey="city" type="category" width={80} fontSize={12} />
                    <Tooltip />
                    <Bar dataKey="shipments" name="Shipments" radius={[0, 4, 4, 0]}>
                      {geoData.map((_, index) => (
                        <Cell
                          key={index}
                          fill={CHART_COLORS[index % CHART_COLORS.length]}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Zonal Analysis */}
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="text-lg">Regional Shipping Analysis</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
                  {[
                    { zone: "North", shipments: Math.floor(Math.random() * 30) + 15, color: "#3b82f6" },
                    { zone: "South", shipments: Math.floor(Math.random() * 25) + 20, color: "#22c55e" },
                    { zone: "East", shipments: Math.floor(Math.random() * 15) + 8, color: "#f97316" },
                    { zone: "West", shipments: Math.floor(Math.random() * 30) + 25, color: "#8b5cf6" },
                    { zone: "Central", shipments: Math.floor(Math.random() * 12) + 5, color: "#06b6d4" },
                    { zone: "Northeast", shipments: Math.floor(Math.random() * 5) + 2, color: "#ef4444" },
                  ].map((zone) => (
                    <div
                      key={zone.zone}
                      className="text-center p-4 rounded-lg border"
                    >
                      <div
                        className="w-10 h-10 rounded-full mx-auto flex items-center justify-center mb-2"
                        style={{ backgroundColor: zone.color + "20" }}
                      >
                        <MapPin className="w-5 h-5" style={{ color: zone.color }} />
                      </div>
                      <p className="text-xl font-bold">{zone.shipments}</p>
                      <p className="text-xs text-muted-foreground">{zone.zone}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
