'use client';

import React, { useEffect, useState } from "react";
import AdminSidebar from "@/components/admin/AdminSidebar";
import AdminCommandPalette from "@/components/admin/AdminCommandPalette";
import { AdminProvider, useAdmin } from "@/components/admin/AdminContext";
import { useRouter, usePathname } from "next/navigation";
import { Search, Sparkles } from "lucide-react";
import Link from "next/link";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <AdminProvider>
      <AdminLayoutContent>{children}</AdminLayoutContent>
    </AdminProvider>
  );
}

function AdminLayoutContent({ children }: { children: React.ReactNode }) {
  const { isAdminLoggedIn, loading } = useAdmin();
  const router = useRouter();
  const pathname = usePathname();
  const isLoginPage = pathname === "/admin/login";
  const [commandOpen, setCommandOpen] = useState(false);

  useEffect(() => {
    if (!loading && !isAdminLoggedIn && !isLoginPage) {
      router.push("/admin/login");
    }
  }, [isAdminLoggedIn, loading, router, isLoginPage]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0B0F19] text-slate-200 flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="animate-spin rounded-full h-9 w-9 border-2 border-white/10 border-t-[#FF6D00] mx-auto" />
          <p className="text-xs font-medium tracking-wider text-slate-400 uppercase">
            Opening Itnavideo App...
          </p>
        </div>
      </div>
    );
  }

  if (isLoginPage) {
    return <>{children}</>;
  }

  if (!isAdminLoggedIn && !isLoginPage) {
    return null;
  }

  const pageTitle =
    pathname
      .replace("/admin/", "")
      .replace("/admin", "Home")
      .split("/")[0]
      .replace(/-/g, " ") || "Home";

  return (
    <div className="min-h-screen bg-[#0B0F19] text-slate-100 flex font-sans antialiased selection:bg-[#FF6D00]/25 selection:text-orange-200">
      <AdminSidebar onOpenCommand={() => setCommandOpen(true)} />
      <AdminCommandPalette open={commandOpen} onClose={() => setCommandOpen(false)} />

      <div className="flex-1 flex flex-col min-w-0">
        {/* Sleek App Header Bar (Desktop) */}
        <header className="hidden lg:flex h-13 bg-[#0B0F19]/85 backdrop-blur-md border-b border-white/[0.06] sticky top-0 z-20 px-6 items-center justify-between gap-4">
          <span className="text-sm font-semibold text-white capitalize tracking-tight">
            {pageTitle}
          </span>

          <button
            onClick={() => setCommandOpen(true)}
            className="flex items-center justify-between gap-6 w-72 h-8.5 px-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.07] border border-white/[0.07] text-xs text-slate-400 transition"
          >
            <span className="flex items-center gap-2">
              <Search size={13} />
              <span>Search views or actions...</span>
            </span>
            <kbd className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/[0.06] text-slate-400">
              ⌘K
            </kbd>
          </button>

          <Link
            href="/admin/invites"
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] text-xs font-medium text-slate-200 transition"
          >
            <Sparkles size={13} className="text-[#FF6D00]" />
            <span>DM Invite</span>
          </Link>
        </header>

        {/* Main Workspace */}
        <main className="flex-1 px-4 pt-16 pb-24 lg:px-8 lg:py-6 overflow-y-auto">
          <div className="mx-auto w-full max-w-6xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
