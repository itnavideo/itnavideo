"use client";

import Link from "next/link";
import BrandLogo from "@/components/brand/BrandLogo";
import {
  LayoutGrid,
  Film,
  Bell,
  CreditCard,
  LifeBuoy,
  X,
  ChevronRight,
} from "lucide-react";

export type DashboardTab = "studios" | "history" | "announcements";

interface DashboardSidebarProps {
  activeTab: DashboardTab;
  onSelectTab: (tab: DashboardTab) => void;
  onOpenSupport: () => void;
  rendersCount?: number;
  remainingCredits?: number | null;
  creditsLoading?: boolean;
  isFreeAccessMode?: boolean;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export default function DashboardSidebar({
  activeTab,
  onSelectTab,
  onOpenSupport,
  rendersCount = 0,
  remainingCredits = null,
  creditsLoading = false,
  isFreeAccessMode = false,
  mobileOpen = false,
  onCloseMobile,
}: DashboardSidebarProps) {
  const handleTabClick = (tab: DashboardTab) => {
    onSelectTab(tab);
    onCloseMobile?.();
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#FAFAFA] border-r border-slate-200/80 select-none">
      {/* Brand Header */}
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-200/80 px-5 bg-white">
        <Link
          href="/dashboard"
          onClick={() => onCloseMobile?.()}
          className="flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/40 rounded-lg"
        >
          <BrandLogo href={null} />
        </Link>
        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 lg:hidden cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Scrollable Core Navigation Groups */}
      <div className="flex-1 overflow-y-auto px-3 py-5 space-y-6">
        {/* Workspace Section */}
        <div>
          <p className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Workspace
          </p>
          <nav aria-label="Workspace navigation" className="space-y-1">
            <button
              type="button"
              onClick={() => handleTabClick("studios")}
              className={`group flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-[13px] font-medium transition-[background-color,color,box-shadow,transform] duration-150 ease-out active:scale-[0.99] motion-reduce:transition-none motion-reduce:active:scale-100 cursor-pointer ${
                activeTab === "studios"
                  ? "bg-white text-slate-900 shadow-xs ring-1 ring-slate-200/80"
                  : "text-slate-600 hover:bg-white/70 hover:text-slate-900"
              }`}
            >
              <span className="flex items-center gap-2.5">
                <LayoutGrid
                  className={`h-4 w-4 ${
                    activeTab === "studios" ? "text-orange-600" : "text-slate-400 group-hover:text-slate-600"
                  }`}
                />
                <span>Dashboard</span>
              </span>
              {activeTab === "studios" && (
                <span className="h-1.5 w-1.5 rounded-full bg-orange-600" />
              )}
            </button>

            <button
              type="button"
              onClick={() => handleTabClick("history")}
              className={`group flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-[13px] font-medium transition-[background-color,color,box-shadow,transform] duration-150 ease-out active:scale-[0.99] motion-reduce:transition-none motion-reduce:active:scale-100 cursor-pointer ${
                activeTab === "history"
                  ? "bg-white text-slate-900 shadow-xs ring-1 ring-slate-200/80"
                  : "text-slate-600 hover:bg-white/70 hover:text-slate-900"
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Film
                  className={`h-4 w-4 ${
                    activeTab === "history" ? "text-orange-600" : "text-slate-400 group-hover:text-slate-600"
                  }`}
                />
                <span>Your Videos</span>
              </span>
              {rendersCount > 0 && (
                <span
                  className={`rounded-md px-1.5 py-0.5 text-[11px] font-semibold tabular-nums ${
                    activeTab === "history"
                      ? "bg-orange-50 text-orange-700"
                      : "bg-slate-200/70 text-slate-600"
                  }`}
                >
                  {rendersCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => handleTabClick("announcements")}
              className={`group flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-[13px] font-medium transition-[background-color,color,box-shadow,transform] duration-150 ease-out active:scale-[0.99] motion-reduce:transition-none motion-reduce:active:scale-100 cursor-pointer ${
                activeTab === "announcements"
                  ? "bg-white text-slate-900 shadow-xs ring-1 ring-slate-200/80"
                  : "text-slate-600 hover:bg-white/70 hover:text-slate-900"
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Bell
                  className={`h-4 w-4 ${
                    activeTab === "announcements" ? "text-orange-600" : "text-slate-400 group-hover:text-slate-600"
                  }`}
                />
                <span>Updates</span>
              </span>
            </button>
          </nav>
        </div>

        {/* Account & Billing Section */}
        <div>
          <p className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Account & Billing
          </p>
          <Link
            href="/pricing"
            onClick={() => onCloseMobile?.()}
            className="group flex items-center justify-between rounded-xl px-3 py-2.5 text-[13px] font-medium text-slate-600 transition-colors hover:bg-white hover:text-slate-900"
          >
            <span className="flex items-center gap-2.5">
              <CreditCard className="h-4 w-4 text-slate-400 group-hover:text-orange-600 transition-colors" />
              <span>Credits & Billing</span>
            </span>
            {isFreeAccessMode ? (
              <span className="rounded-md bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                Free
              </span>
            ) : creditsLoading ? (
              <span className="h-4 w-10 animate-pulse rounded bg-slate-200" />
            ) : remainingCredits !== null ? (
              <span className="rounded-md bg-orange-50 px-1.5 py-0.5 text-[10px] font-semibold text-orange-700 tabular-nums">
                {remainingCredits}
              </span>
            ) : (
              <ChevronRight className="h-3.5 w-3.5 text-slate-300 group-hover:text-slate-500" />
            )}
          </Link>
        </div>
      </div>

      {/* Bottom-Left Pinned Support Menu */}
      <div className="shrink-0 border-t border-slate-200/80 bg-white/80 p-3">
        <button
          type="button"
          onClick={() => {
            onCloseMobile?.();
            onOpenSupport();
          }}
          className="group flex w-full items-center justify-between rounded-xl border border-slate-200/90 bg-white px-3 py-2.5 text-left transition-[border-color,background-color,box-shadow,transform] duration-150 ease-out hover:border-orange-200 hover:bg-orange-50/50 hover:shadow-xs active:scale-[0.99] motion-reduce:transition-none motion-reduce:active:scale-100 cursor-pointer"
        >
          <span className="flex items-center gap-2.5 min-w-0">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600 transition-colors group-hover:bg-orange-100 group-hover:text-orange-600">
              <LifeBuoy className="h-4 w-4" />
            </span>
            <span className="min-w-0">
              <span className="block text-[13px] font-semibold text-slate-900">
                Support
              </span>
              <span className="block truncate text-[11px] text-slate-500">
                Payments & help
              </span>
            </span>
          </span>
          <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-orange-600" />
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Left Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-40 lg:flex lg:w-[260px] lg:flex-col">
        {sidebarContent}
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/40 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex w-[272px] max-w-[85vw] flex-col shadow-2xl animate-dashboard-enter">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
