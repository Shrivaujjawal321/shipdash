"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import { Package, Truck, MapPin, Clock, CheckCircle2, AlertCircle, Box, ArrowRight } from "lucide-react";

interface TrackingEvent {
  status: string;
  location: string;
  timestamp: string;
  description: string;
}

interface TrackingData {
  awbNumber: string;
  courier: string;
  currentStatus: string;
  estimatedDelivery: string | null;
  deliveredAt: string | null;
  customerName: string;
  destination: string;
  trackingEvents: TrackingEvent[];
  createdAt: string;
}

const statusSteps = [
  { key: "booked", label: "Booked", icon: Box },
  { key: "picked_up", label: "Picked Up", icon: Package },
  { key: "in_transit", label: "In Transit", icon: Truck },
  { key: "out_for_delivery", label: "Out for Delivery", icon: MapPin },
  { key: "delivered", label: "Delivered", icon: CheckCircle2 },
];

const courierNames: Record<string, string> = {
  delhivery: "Delhivery",
  bluedart: "BlueDart",
  dtdc: "DTDC",
  ecom_express: "Ecom Express",
};

const courierColors: Record<string, string> = {
  delhivery: "#E31E24",
  bluedart: "#003399",
  dtdc: "#FF6600",
  ecom_express: "#00A651",
};

function formatDate(date: string | Date): string {
  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatDateTime(date: string | Date): string {
  return new Date(date).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getStepIndex(status: string): number {
  const index = statusSteps.findIndex((s) => s.key === status);
  return index >= 0 ? index : 0;
}

export default function PublicTrackingPage() {
  const params = useParams();
  const awb = params.awb as string;
  const [data, setData] = useState<TrackingData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchTracking() {
      try {
        const res = await fetch(`/api/tracking/${awb}`);
        if (!res.ok) {
          if (res.status === 404) {
            setError("Shipment not found. Please check your AWB number.");
          } else {
            setError("Failed to load tracking information.");
          }
          return;
        }
        const result = await res.json();
        setData(result);
      } catch {
        setError("Failed to load tracking information.");
      } finally {
        setLoading(false);
      }
    }
    fetchTracking();
  }, [awb]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-orange-500 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="mt-4 text-gray-600">Loading tracking info...</p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-gray-50">
        <header className="bg-white border-b">
          <div className="max-w-3xl mx-auto px-4 py-4 flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-orange-500 flex items-center justify-center">
              <Package className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold">ShipDash</span>
            <span className="text-sm text-gray-400 ml-1">Tracking</span>
          </div>
        </header>
        <div className="max-w-3xl mx-auto px-4 py-16 text-center">
          <AlertCircle className="w-16 h-16 mx-auto text-gray-300 mb-4" />
          <h2 className="text-xl font-semibold mb-2">Tracking Not Found</h2>
          <p className="text-gray-500 mb-2">{error}</p>
          <p className="text-sm text-gray-400">AWB: {awb}</p>
        </div>
      </div>
    );
  }

  const currentStepIndex = getStepIndex(data.currentStatus);
  const isDelivered = data.currentStatus === "delivered";
  const isReturned = data.currentStatus === "returned";
  const events = [...data.trackingEvents].reverse();

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b">
        <div className="max-w-3xl mx-auto px-4 py-4 flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-orange-500 flex items-center justify-center">
            <Package className="w-5 h-5 text-white" />
          </div>
          <span className="text-xl font-bold">ShipDash</span>
          <span className="text-sm text-gray-400 ml-1">Tracking</span>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
        {/* AWB Banner */}
        <div className="bg-white rounded-xl shadow-sm border p-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <p className="text-sm text-gray-500">Tracking Number</p>
              <p className="text-2xl font-bold font-mono tracking-wider mt-1">{data.awbNumber}</p>
              <div className="flex items-center gap-2 mt-2">
                <span
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: courierColors[data.courier] || "#666" }}
                />
                <span className="text-sm font-medium">
                  {courierNames[data.courier] || data.courier}
                </span>
              </div>
            </div>
            <div className="text-left sm:text-right">
              <span
                className={`inline-flex items-center px-3 py-1.5 rounded-full text-sm font-semibold ${
                  isDelivered
                    ? "bg-green-100 text-green-800"
                    : isReturned
                    ? "bg-red-100 text-red-800"
                    : "bg-blue-100 text-blue-800"
                }`}
              >
                {isDelivered && <CheckCircle2 className="w-4 h-4 mr-1.5" />}
                {data.currentStatus.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())}
              </span>
              {data.estimatedDelivery && !isDelivered && (
                <p className="text-sm text-gray-500 mt-2 flex items-center gap-1 justify-start sm:justify-end">
                  <Clock className="w-3.5 h-3.5" />
                  Expected by {formatDate(data.estimatedDelivery)}
                </p>
              )}
              {data.deliveredAt && (
                <p className="text-sm text-green-600 mt-2">
                  Delivered on {formatDateTime(data.deliveredAt)}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Shipment Info */}
        <div className="bg-white rounded-xl shadow-sm border p-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <p className="text-sm text-gray-500">Customer</p>
              <p className="font-medium mt-1">{data.customerName}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Destination</p>
              <p className="font-medium mt-1">{data.destination}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Shipped On</p>
              <p className="font-medium mt-1">{formatDate(data.createdAt)}</p>
            </div>
          </div>
        </div>

        {/* Status Progress Bar */}
        {!isReturned && (
          <div className="bg-white rounded-xl shadow-sm border p-6">
            <h3 className="font-semibold mb-6">Shipment Progress</h3>
            <div className="flex items-center justify-between">
              {statusSteps.map((step, index) => {
                const isCompleted = index <= currentStepIndex;
                const isCurrent = index === currentStepIndex;
                const StepIcon = step.icon;

                return (
                  <div key={step.key} className="flex items-center">
                    <div className="flex flex-col items-center">
                      <div
                        className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${
                          isCompleted
                            ? isCurrent
                              ? "bg-orange-500 text-white ring-4 ring-orange-100"
                              : "bg-green-500 text-white"
                            : "bg-gray-100 text-gray-400"
                        }`}
                      >
                        <StepIcon className="w-5 h-5" />
                      </div>
                      <p
                        className={`text-xs mt-2 text-center max-w-[70px] ${
                          isCompleted ? "font-medium text-gray-900" : "text-gray-400"
                        }`}
                      >
                        {step.label}
                      </p>
                    </div>
                    {index < statusSteps.length - 1 && (
                      <div
                        className={`hidden sm:block w-12 lg:w-20 h-0.5 mx-1 mb-6 ${
                          index < currentStepIndex ? "bg-green-500" : "bg-gray-200"
                        }`}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Returned notice */}
        {isReturned && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-6">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-6 h-6 text-red-500 shrink-0 mt-0.5" />
              <div>
                <h3 className="font-semibold text-red-900">Shipment Returned</h3>
                <p className="text-sm text-red-700 mt-1">
                  This shipment is being returned to the seller. Contact the seller for more information.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Tracking Timeline */}
        <div className="bg-white rounded-xl shadow-sm border p-6">
          <h3 className="font-semibold mb-6">Tracking Timeline</h3>
          {events.length > 0 ? (
            <div className="space-y-0">
              {events.map((event, index) => (
                <div key={index} className="relative pl-10 pb-8 last:pb-0">
                  {/* Vertical line */}
                  {index < events.length - 1 && (
                    <div className="absolute left-[15px] top-8 w-0.5 h-full bg-gray-200" />
                  )}
                  {/* Dot */}
                  <div
                    className={`absolute left-0 top-1 w-8 h-8 rounded-full flex items-center justify-center ${
                      index === 0 ? "bg-orange-500" : "bg-gray-200"
                    }`}
                  >
                    <div
                      className={`w-2.5 h-2.5 rounded-full ${
                        index === 0 ? "bg-white" : "bg-gray-400"
                      }`}
                    />
                  </div>
                  <div>
                    <p className="font-medium">{event.description}</p>
                    <div className="flex items-center gap-3 mt-1 text-sm text-gray-500">
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3 h-3" />
                        {event.location}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {formatDateTime(event.timestamp)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-gray-500 text-center py-4">
              No tracking events yet. Check back soon.
            </p>
          )}
        </div>

        {/* Footer */}
        <div className="text-center py-4">
          <p className="text-xs text-gray-400">
            Powered by ShipDash - Shipping Intelligence & Automation
          </p>
        </div>
      </div>
    </div>
  );
}
