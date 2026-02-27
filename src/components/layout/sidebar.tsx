"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Package,
  Truck,
  RotateCcw,
  BarChart3,
  Building2,
  Settings,
  Boxes,
  Zap,
  Bell,
  Webhook,
} from "lucide-react";

const navigation = [
  { name: "Dashboard", href: "/", icon: LayoutDashboard },
  { name: "Orders", href: "/orders", icon: Package },
  { name: "Ship", href: "/ship", icon: Truck },
  { name: "Bulk Ship", href: "/ship/bulk", icon: Boxes },
  { name: "Returns", href: "/returns", icon: RotateCcw },
  { name: "Analytics", href: "/analytics", icon: BarChart3 },
  { name: "Couriers", href: "/couriers", icon: Building2 },
  { name: "Settings", href: "/settings", icon: Settings },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-gray-900 text-white">
      <div className="flex items-center gap-2 h-16 px-6 border-b border-gray-800">
        <div className="w-8 h-8 rounded-lg bg-orange-500 flex items-center justify-center">
          <Zap className="w-5 h-5 text-white" />
        </div>
        <span className="text-xl font-bold">ShipDash</span>
      </div>

      <nav className="flex-1 px-4 py-4 space-y-1 overflow-y-auto">
        {navigation.map((item) => {
          const isActive = pathname === item.href ||
            (item.href !== "/" && pathname.startsWith(item.href));
          return (
            <Link
              key={item.name}
              href={item.href}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
                isActive
                  ? "bg-orange-500/20 text-orange-400"
                  : "text-gray-400 hover:bg-gray-800 hover:text-white"
              )}
            >
              <item.icon className="w-5 h-5" />
              {item.name}
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-gray-800">
        <div className="rounded-lg bg-gradient-to-r from-orange-500/20 to-orange-600/20 p-3">
          <p className="text-xs text-orange-300 font-medium">AI Powered</p>
          <p className="text-xs text-gray-400 mt-1">Smart courier selection saves you 15-30% on shipping</p>
        </div>
      </div>
    </aside>
  );
}
