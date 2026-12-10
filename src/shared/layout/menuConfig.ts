import {
  Activity,
  Bell,
  ChartNoAxesColumnIncreasing,
  ClipboardList,
  Gauge,
  House,
  MapPin,
  Receipt,
  Settings,
  ShieldCheck,
  CreditCard,
  Users,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

export type Role = "user" | "zone" | "enterprise";

interface MenuItem {
  label: string;
  path: string;
  icon: LucideIcon;
}

export const menuConfig: Record<Role, MenuItem[]> = {
  user: [
    {
      label: "Dashboard",
      path: "/user/dashboard",
      icon: House,
    },
    {
      label: "Bills & Payments",
      path: "/user/bills",
      icon: Receipt,
    },
    {
      label: "Payment History",
      path: "/user/payment-history",
      icon: CreditCard,
    },
    {
      label: "Meter Data",
      path: "/user/meter-data",
      icon: Activity,
    },
    {
      label: "Alerts",
      path: "/user/alerts",
      icon: Bell,
    },
  ],

  zone: [
    { label: "Dashboard", path: "/zone/dashboard", icon: House },
    { label: "Meter Management", path: "/zone/meters", icon: Gauge },
    { label: "User Management", path: "/zone/users", icon: Users },
    {
      label: "Reports & Analytics",
      path: "/zone/reports",
      icon: ChartNoAxesColumnIncreasing,
    },
    { label: "Alerts", path: "/zone/alerts", icon: Bell },
    { label: "Settings", path: "/zone/settings", icon: Settings },
  ],

  enterprise: [
    { label: "Dashboard", path: "/enterprise/dashboard", icon: House },
    { label: "Zone Management", path: "/enterprise/zones", icon: MapPin },
    { label: "Meter Management", path: "/enterprise/meters", icon: Gauge },
    { label: "User & Role Management", path: "/enterprise/users", icon: Users },
    {
      label: "Reports & Analytics",
      path: "/enterprise/reports",
      icon: ChartNoAxesColumnIncreasing,
    },
    { label: "Alerts", path: "/enterprise/alerts", icon: Bell },
    {
      label: "Notification deliveries",
      path: "/enterprise/notification-deliveries",
      icon: Bell,
    },
    {
      label: "Audit Logs",
      path: "/enterprise/audit-logs",
      icon: ClipboardList,
    },
    { label: "Permissions", path: "/enterprise/permissions", icon: ShieldCheck },
    { label: "Settings", path: "/enterprise/settings", icon: Settings },
  ],
};
