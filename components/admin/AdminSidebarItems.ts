import {
  LayoutDashboard,
  Users,
  TrendingUp,
  BarChart3,
  Settings,
  MessageSquareHeart,
  Sparkles,
} from "lucide-react";

export type SidebarItem = {
  label: string;
  href: string;
  icon: any;
};

export const ADMIN_SIDEBAR_ITEMS: SidebarItem[] = [
  {
    label: "Dashboard",
    href: "/admin/dashboard",
    icon: LayoutDashboard,
  },
  {
    label: "User Feedback",
    href: "/admin/feedback",
    icon: MessageSquareHeart,
  },
  {
    label: "Analytics & VC",
    href: "/admin/analytics",
    icon: BarChart3,
  },
  {
    label: "Creator Invites",
    href: "/admin/invites",
    icon: Sparkles,
  },
  {
    label: "Users",
    href: "/admin/users",
    icon: Users,
  },
  {
    label: "Revenue",
    href: "/admin/revenue",
    icon: TrendingUp,
  },
  {
    label: "Settings",
    href: "/admin/settings",
    icon: Settings,
  },
];
