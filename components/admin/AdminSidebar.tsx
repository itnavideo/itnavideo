'use client';

import React, { useState } from "react";
import Link from "next/link";
import { useAdmin } from "./AdminContext";
import { useRouter, usePathname } from "next/navigation";
import BrandLogo from "@/components/brand/BrandLogo";
import { ADMIN_SIDEBAR_ITEMS } from "./AdminSidebarItems";
import {
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  X,
} from "lucide-react";

type AdminSidebarProps = {
  onOpenCommand?: () => void;
};

export default function AdminSidebar({ onOpenCommand }: AdminSidebarProps) {
  const { logout } = useAdmin();
  const router = useRouter();
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  const handleLogout = async () => {
    await logout();
    router.push("/admin/login");
  };

  const renderSidebarContent = (isMobile = false) => {
    const isRailCollapsed = !isMobile && collapsed;

    return (
      <div className="flex flex-col h-full bg-[#090D16] border-r border-white/[0.07] p-3.5 select-none text-slate-200">
        {/* Top Brand + Collapse Toggle */}
        <div
          className={`flex items-center ${
            isRailCollapsed ? "justify-center" : "justify-between px-1.5"
          } pt-1 pb-4`}
        >
          {!isRailCollapsed && (
            <Link href="/admin/dashboard" onClick={() => setIsOpen(false)}>
              <BrandLogo size="sm" showTagline={false} variant="dark" href="" />
            </Link>
          )}
          {isMobile ? (
            <button
              onClick={() => setIsOpen(false)}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-white/5"
              aria-label="Close navigation"
            >
              <X size={18} />
            </button>
          ) : (
            <button
              onClick={() => setCollapsed((c) => !c)}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-white/5 transition"
              title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              {collapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
            </button>
          )}
        </div>

        {/* ChatGPT-style Primary Action Button */}
        <div className="mb-3 space-y-1.5">
          <Link
            href="/admin/invites"
            onClick={() => setIsOpen(false)}
            className={`flex items-center ${
              isRailCollapsed ? "justify-center px-0" : "gap-2.5 px-3"
            } h-10 rounded-xl bg-[#FF6D00] hover:bg-[#ff7f1f] text-white text-xs font-semibold transition shadow-sm`}
            title="New Creator DM Invite"
          >
            <Plus size={16} className="shrink-0" />
            {!isRailCollapsed && <span>New Creator Invite</span>}
          </Link>

          {onOpenCommand && (
            <button
              onClick={() => {
                setIsOpen(false);
                onOpenCommand();
              }}
              className={`w-full flex items-center ${
                isRailCollapsed ? "justify-center px-0" : "justify-between px-3"
              } h-9 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.06] text-slate-400 hover:text-slate-200 text-xs transition`}
              title="Quick Jump (Ctrl+K)"
            >
              <span className="flex items-center gap-2">
                <Search size={14} className="shrink-0" />
                {!isRailCollapsed && <span>Quick Jump</span>}
              </span>
              {!isRailCollapsed && (
                <kbd className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/[0.06] text-slate-400">
                  ⌘K
                </kbd>
              )}
            </button>
          )}
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 space-y-1 overflow-y-auto py-1">
          {ADMIN_SIDEBAR_ITEMS.map((item) => {
            const isActive =
              pathname === item.href ||
              (item.href === "/admin/dashboard" &&
                (pathname === "/admin" || pathname === "/admin/dashboard"));
            const Icon = item.icon;

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setIsOpen(false)}
                title={isRailCollapsed ? item.label : undefined}
                className={`flex items-center ${
                  isRailCollapsed ? "justify-center px-0" : "gap-3 px-3"
                } h-10 rounded-xl text-[13px] font-medium transition ${
                  isActive
                    ? "bg-white/[0.09] text-white font-semibold"
                    : "text-slate-400 hover:bg-white/[0.05] hover:text-slate-100"
                }`}
              >
                <Icon
                  size={17}
                  className={`shrink-0 ${isActive ? "text-[#FF6D00]" : "text-slate-400"}`}
                />
                {!isRailCollapsed && <span className="truncate">{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        {/* Footer Profile & Logout */}
        <div className="mt-auto pt-3 border-t border-white/[0.07] space-y-2">
          {!isRailCollapsed && (
            <div className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl bg-white/[0.03]">
              <div className="h-7 w-7 rounded-full bg-[#FF6D00] text-white flex items-center justify-center font-bold text-xs shrink-0">
                R
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-white truncate">Rohi</p>
                <p className="text-[10px] text-slate-400 truncate">Founder · Itnavideo</p>
              </div>
            </div>
          )}

          <button
            onClick={handleLogout}
            title={isRailCollapsed ? "Logout" : undefined}
            className={`w-full flex items-center ${
              isRailCollapsed ? "justify-center px-0" : "gap-2.5 px-3"
            } h-9 rounded-xl text-slate-400 hover:text-white hover:bg-white/[0.06] transition text-xs font-medium`}
          >
            <LogOut size={15} className="shrink-0" />
            {!isRailCollapsed && <span>Log out</span>}
          </button>
        </div>
      </div>
    );
  };

  const mobileDockItems = ADMIN_SIDEBAR_ITEMS.slice(0, 4);

  return (
    <>
      {/* Mobile Minimal App Top Bar */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-40 h-13 bg-[#090D16]/90 backdrop-blur-md border-b border-white/[0.07] px-4 flex items-center justify-between">
        <button
          onClick={() => setIsOpen(true)}
          className="p-2 -ml-2 rounded-xl text-slate-300 hover:bg-white/5"
          aria-label="Open menu"
        >
          <Menu size={18} />
        </button>
        <BrandLogo size="sm" variant="dark" />
        {onOpenCommand ? (
          <button
            onClick={onOpenCommand}
            className="p-2 -mr-2 rounded-xl text-slate-300 hover:bg-white/5"
            aria-label="Quick search"
          >
            <Search size={17} />
          </button>
        ) : (
          <div className="w-8" />
        )}
      </div>

      {/* Desktop Collapsible App Rail */}
      <aside
        className={`hidden lg:block ${
          collapsed ? "w-[68px]" : "w-[236px]"
        } h-screen sticky top-0 shrink-0 z-30 transition-[width] duration-200`}
      >
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Slide-over Drawer */}
      {isOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => setIsOpen(false)}
          />
          <div className="relative w-64 max-w-xs h-full z-50 shadow-2xl">
            {renderSidebarContent(true)}
          </div>
        </div>
      )}

      {/* Mobile Floating Bottom App Dock */}
      <nav className="lg:hidden fixed bottom-3 left-3 right-3 z-40 h-14 rounded-2xl bg-[#111622]/95 backdrop-blur-lg border border-white/10 shadow-2xl px-2 flex items-center justify-around">
        {mobileDockItems.map((item) => {
          const isActive =
            pathname === item.href ||
            (item.href === "/admin/dashboard" && pathname === "/admin");
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center gap-0.5 px-3 py-1.5 rounded-xl text-[10px] font-medium transition ${
                isActive ? "text-[#FF6D00]" : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Icon size={17} />
              <span className="truncate max-w-[60px]">{item.label.split(" ")[0]}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
