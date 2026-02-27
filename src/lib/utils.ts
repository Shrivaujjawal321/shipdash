import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDate(date: string | Date): string {
  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatDateTime(date: string | Date): string {
  return new Date(date).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function getStatusColor(status: string): string {
  const colors: Record<string, string> = {
    pending: "bg-yellow-100 text-yellow-800",
    shipped: "bg-blue-100 text-blue-800",
    booked: "bg-blue-100 text-blue-800",
    picked_up: "bg-indigo-100 text-indigo-800",
    in_transit: "bg-purple-100 text-purple-800",
    out_for_delivery: "bg-cyan-100 text-cyan-800",
    delivered: "bg-green-100 text-green-800",
    returned: "bg-red-100 text-red-800",
    cancelled: "bg-gray-100 text-gray-800",
    connected: "bg-green-100 text-green-800",
    disconnected: "bg-red-100 text-red-800",
  };
  return colors[status] || "bg-gray-100 text-gray-800";
}

export function getCourierName(courier: string): string {
  const names: Record<string, string> = {
    delhivery: "Delhivery",
    bluedart: "BlueDart",
    dtdc: "DTDC",
    ecom_express: "Ecom Express",
  };
  return names[courier] || courier;
}

export function getCourierColor(courier: string): string {
  const colors: Record<string, string> = {
    delhivery: "#E31E24",
    bluedart: "#003399",
    dtdc: "#FF6600",
    ecom_express: "#00A651",
  };
  return colors[courier] || "#666";
}
