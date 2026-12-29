'use client';

import Link from 'next/link';
import { useState, useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import {
  ChevronDown,
  Sparkles,
  LayoutDashboard,
  LogOut,
  User,
  CreditCard,
  X,
  Smartphone,
  Captions,
  Film,
  MonitorPlay,
  Mic,
  PenTool,
  FileText,
  Tv,
  Scissors,
  Columns,
  BookOpen,
  ArrowRight,
  ChevronRight,
  Zap
} from 'lucide-react';
import { useAuth } from '@/components/auth/AuthContext';
import BrandLogo from '@/components/brand/BrandLogo';
import { PLATFORM_MODE_CONFIG } from '@/lib/config/platformMode';

const SHORT_STUDIOS = [
  { label: 'Auto Caption Generator', desc: 'Kinetic animated captions for Reels & Shorts', href: '/auto-caption-generator', icon: Smartphone, emoji: '💬' },
  { label: 'Talking Head Video (9:16)', desc: 'Reels, Shorts & TikTok — auto zoom cuts, emojis & captions', href: '/talking-head-shorts', icon: Zap, emoji: '⚡' },
  { label: 'Faceless Shorts', desc: 'Auto B-roll, voiceovers & captions', href: '/faceless-shorts', icon: Film, emoji: '🎬' },
  { label: 'Split Screen Explainer', desc: 'Presenter webcam paired with screencasts & demos', href: '/split-screen-explainer', icon: Columns, emoji: '📱' },
  { label: 'Whiteboard Animation', desc: 'Stickman & sketch doodle explainers', href: '/whiteboard-video', icon: PenTool, emoji: '✏️' },
  { label: 'Compare Explainer', desc: 'Side-by-side comparison video generator', href: '/compare-explainer', icon: Columns, emoji: '⚖️' },
  { label: 'Long Video to Clips', desc: 'Cut viral shorts from long YouTube videos', href: '/long-video-clips', icon: Scissors, emoji: '✂️' },
  { label: 'Long Video Promo', desc: 'Turn YouTube videos into viral promo Shorts', href: '/long-video-promo', icon: Tv, emoji: '📺' },
];

const WIDESCREEN_STUDIOS = [
  { label: 'AI Video Generator', desc: 'Turn voiceovers & scripts into 1080p videos', href: '/ai-video-generator', icon: Film, emoji: '✨' },
  { label: 'Talking Head Video (16:9)', desc: 'Long YouTube videos — auto zoom cuts, b-roll & subtitles', href: '/talking-head-video', icon: Sparkles, emoji: '🌟' },
  { label: 'Screen Recording AI', desc: 'Multi-clip AI trim & semantic smart zoom for tutorials', href: '/dashboard/screen-recording', icon: MonitorPlay, emoji: '🖥️' },
  { label: 'Faceless Long Video', desc: 'AI documentary & cinematic stories', href: '/faceless-video', icon: MonitorPlay, emoji: '🎥' },
  { label: 'Book Summary Video', desc: 'Turn book narration into cinematic lesson cards', href: '/book-summary', icon: BookOpen, emoji: '📚' },
  { label: 'Image to Video AI', desc: 'Animate photos into cinematic video beats', href: '/image-to-video-ai', icon: Film, emoji: '🎞️' },
  { label: 'YouTube Subtitles', desc: '1080p Full HD burnt-in subtitles with safe zones', href: '/youtube-subtitles-generator', icon: Captions, emoji: '📝' },
  { label: 'AI Audio Cleaner', desc: 'Studio voice cleanup & mistake detection', href: '/ai-audio-cleaner', icon: Mic, emoji: '🎙️' },
];

const ALL_RESOURCE_ITEMS = [
  { label: 'Video Types & Specs', desc: 'Master directory & specs for all video studios', href: '/video-types', icon: BookOpen },
  { label: 'Official Blog', desc: 'In-depth creator guides, strategies & growth breakdowns', href: '/blog', icon: FileText },
  { label: 'Pricing & Credit Packs', desc: 'Flexible credit packages with zero monthly expiry', href: '/pricing', icon: CreditCard },
  { label: 'About Itnavideo', desc: 'Our mission and cloud video rendering engine', href: '/about', icon: Sparkles },
];

const RESOURCE_ITEMS = PLATFORM_MODE_CONFIG.TEMPORARY_FREE_ACCESS
  ? ALL_RESOURCE_ITEMS.filter((item) => item.href !== '/pricing')
  : ALL_RESOURCE_ITEMS;

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [mobileSection, setMobileSection] = useState<'products' | 'resources' | null>(null);
  const [activeMenu, setActiveMenu] = useState<'products' | 'resources' | null>(null);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const { user, logout } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();
  const navRef = useRef<HTMLDivElement>(null);
  const isDashboard = pathname.startsWith('/dashboard');
  const isLightPage = !isDashboard;

  const isActive = (href: string) => {
    if (href === '/') return pathname === '/';
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Close dropdowns on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (navRef.current && !navRef.current.contains(event.target as Node)) {
        setActiveMenu(null);
        setUserMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Close mobile drawer on route change
  useEffect(() => {
    setIsOpen(false);
    setActiveMenu(null);
    setUserMenuOpen(false);
  }, [pathname]);

  // Prevent background scroll when mobile menu is open & always restore on unmount
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  const toggleMenu = (menu: 'products' | 'resources') => {
    setUserMenuOpen(false);
    setActiveMenu((prev) => (prev === menu ? null : menu));
  };

  const toggleUserMenu = () => {
    setActiveMenu(null);
    setUserMenuOpen((prev) => !prev);
  };

  const closeMobileMenu = () => {
    setIsOpen(false);
  };

  return (
    <>
      <header
        ref={navRef}
        className={`sticky top-0 z-50 w-full transition-all duration-300 px-4 py-3 md:px-8 border-b ${isLightPage
          ? scrolled
            ? 'border-zinc-200/80 bg-white/95 text-zinc-950 backdrop-blur-xl shadow-xs'
            : 'border-zinc-200/60 bg-white/90 text-zinc-950 backdrop-blur-md'
          : 'border-white/10 bg-black text-white'
          }`}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between">

          {/* LEFT: BRAND LOGO */}
          <div className="flex items-center gap-10">
            <BrandLogo size="md" showBadge={false} variant={isLightPage ? 'light' : 'dark'} />

            {/* DESKTOP NAVIGATION LINKS */}
            {!isDashboard && (
              <nav className={`hidden lg:flex items-center gap-7 text-sm font-medium ${isLightPage ? 'text-slate-700' : 'text-zinc-300'}`}>

                {/* 1. Products Mega Menu Dropdown */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => toggleMenu('products')}
                    className={`flex items-center gap-1 transition cursor-pointer py-1 font-semibold ${activeMenu === 'products'
                      ? 'text-orange-600 font-bold'
                      : isLightPage
                        ? 'text-slate-800 hover:text-orange-600'
                        : 'text-zinc-300 hover:text-white'
                      }`}
                  >
                    <span>Products</span>
                    <ChevronDown size={14} className={`transition-transform duration-200 ${activeMenu === 'products' ? 'rotate-180 text-orange-600' : 'text-slate-400'
                      }`} />
                  </button>

                  {activeMenu === 'products' && (
                    <div
                      style={{ backgroundColor: '#ffffff', opacity: 1, boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)', zIndex: 60 }}
                      className="absolute left-0 top-full mt-2 w-[540px] sm:w-[560px] bg-white rounded-2xl border border-gray-200/90 shadow-2xl p-5 z-50 text-slate-900 animate-in fade-in zoom-in-95 duration-150"
                    >
                      {/* 2 Column Layout for Studios */}
                      <div className="grid grid-cols-2 gap-4 pb-3">
                        {/* Column 1: Short Video Studios (9:16) */}
                        <div className="space-y-1.5">
                          <span className="text-[11px] font-extrabold text-orange-600 uppercase tracking-wider block px-1">
                            📱 9:16 Shorts &amp; Reels
                          </span>

                          {SHORT_STUDIOS.map((studio) => (
                            <Link
                              key={studio.label}
                              href={studio.href}
                              onClick={() => setActiveMenu(null)}
                              className="flex items-start gap-2.5 p-2 rounded-xl hover:bg-orange-50/70 transition-colors group"
                            >
                              <span className="p-2 bg-orange-50 text-orange-600 rounded-lg text-base flex items-center justify-center shrink-0">
                                {studio.emoji}
                              </span>
                              <div>
                                <h4 className="text-xs sm:text-sm font-bold text-gray-900 group-hover:text-orange-600 transition-colors leading-snug">
                                  {studio.label}
                                </h4>
                                <p className="text-[11px] text-gray-500 font-medium leading-tight mt-0.5">{studio.desc}</p>
                              </div>
                            </Link>
                          ))}
                        </div>

                        {/* Column 2: Widescreen & Long Form (16:9) */}
                        <div className="space-y-1.5">
                          <span className="text-[11px] font-extrabold text-orange-700 uppercase tracking-wider block px-1">
                            🖥️ 16:9 Cinema &amp; Long-Form
                          </span>

                          {WIDESCREEN_STUDIOS.map((studio) => (
                            <Link
                              key={studio.label}
                              href={studio.href}
                              onClick={() => setActiveMenu(null)}
                              className="flex items-start gap-2.5 p-2 rounded-xl hover:bg-orange-50/70 transition-colors group"
                            >
                              <span className="p-2 bg-slate-100 text-slate-700 rounded-lg text-base flex items-center justify-center shrink-0">
                                {studio.emoji}
                              </span>
                              <div>
                                <h4 className="text-xs sm:text-sm font-bold text-gray-900 group-hover:text-orange-600 transition-colors leading-snug">
                                  {studio.label}
                                </h4>
                                <p className="text-[11px] text-gray-500 font-medium leading-tight mt-0.5">{studio.desc}</p>
                              </div>
                            </Link>
                          ))}
                        </div>
                      </div>

                      {/* Bottom Banner */}
                      <div className="pt-3 border-t border-gray-100 flex items-center justify-between text-xs px-2 -mx-2 -mb-2 bg-slate-50/90 rounded-b-xl p-3">
                        <span className="text-[11px] font-semibold text-gray-600 hidden sm:inline">
                          ⚡ 1080p Cloud Render • All 10 Video Studios
                        </span>
                        <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
                          <Link
                            href="/video-types"
                            onClick={() => setActiveMenu(null)}
                            className="font-bold text-slate-700 hover:text-orange-600 flex items-center gap-1 text-xs transition-colors"
                          >
                            <span>Browse All Video Types &amp; Specs</span>
                            <ArrowRight size={13} />
                          </Link>
                          <span className="text-slate-300">|</span>
                          <Link
                            href="/dashboard"
                            onClick={() => setActiveMenu(null)}
                            className="font-bold text-orange-600 hover:text-[#0052CC] flex items-center gap-1 text-xs"
                          >
                            <span>Open Dashboard</span>
                            <ArrowRight size={13} />
                          </Link>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* 2. Features */}
                <Link
                  href="/features"
                  className={`transition font-semibold ${isActive('/features')
                    ? 'text-orange-600 font-bold'
                    : isLightPage
                      ? 'text-slate-800 hover:text-orange-600'
                      : 'text-zinc-300 hover:text-white'
                    }`}
                >
                  Features
                </Link>

                {/* 3. Pricing (Temporarily hidden during free access period) */}
                {!PLATFORM_MODE_CONFIG.TEMPORARY_FREE_ACCESS && (
                  <Link
                    href="/pricing"
                    className={`transition font-semibold ${isActive('/pricing')
                      ? 'text-orange-600 font-bold'
                      : isLightPage
                        ? 'text-slate-800 hover:text-orange-600'
                        : 'text-zinc-300 hover:text-white'
                      }`}
                  >
                    Pricing
                  </Link>
                )}

                {/* 4. Blog (Direct Top Level Link) */}
                <Link
                  href="/blog"
                  className={`transition font-semibold ${isActive('/blog')
                    ? 'text-orange-600 font-bold'
                    : isLightPage
                      ? 'text-slate-800 hover:text-orange-600'
                      : 'text-zinc-300 hover:text-white'
                    }`}
                >
                  Blog
                </Link>

                {/* 5. Resources Dropdown */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => toggleMenu('resources')}
                    className={`flex items-center gap-1 transition cursor-pointer py-1 font-semibold ${activeMenu === 'resources'
                      ? 'text-orange-600 font-bold'
                      : isLightPage
                        ? 'text-slate-800 hover:text-orange-600'
                        : 'text-zinc-300 hover:text-white'
                      }`}
                  >
                    <span>Resources</span>
                    <ChevronDown size={14} className={`transition-transform duration-200 ${activeMenu === 'resources' ? 'rotate-180 text-orange-600' : 'text-slate-400'
                      }`} />
                  </button>

                  {activeMenu === 'resources' && (
                    <div
                      style={{ backgroundColor: '#ffffff', opacity: 1, boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)', zIndex: 60 }}
                      className="absolute left-0 top-full mt-2 w-80 rounded-2xl border border-gray-200/90 bg-white p-3 shadow-2xl z-50 animate-in fade-in zoom-in-95 duration-150 text-gray-900"
                    >
                      <div className="space-y-1">
                        {RESOURCE_ITEMS.map((item) => {
                          const Icon = item.icon;
                          return (
                            <Link
                              key={item.label}
                              href={item.href}
                              onClick={() => setActiveMenu(null)}
                              className="flex items-start gap-3 rounded-xl p-2.5 transition hover:bg-orange-50/70 group"
                            >
                              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-orange-200/80 bg-orange-50 text-orange-600 group-hover:bg-orange-600 group-hover:text-white group-hover:border-transparent transition">
                                <Icon size={16} />
                              </div>
                              <div>
                                <p className="text-xs font-bold text-gray-900 group-hover:text-orange-600 transition-colors">
                                  {item.label}
                                </p>
                                <p className="text-[11px] font-medium leading-snug mt-0.5 text-gray-500">
                                  {item.desc}
                                </p>
                              </div>
                            </Link>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

              </nav>
            )}
          </div>

          {/* RIGHT SIDE: AUTH & CTA */}
          <div className="hidden lg:flex items-center gap-3">
            {user ? (
              <div className="flex items-center gap-2.5">
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-1.5 rounded-full bg-orange-600 hover:bg-orange-700 px-4 py-2 text-xs font-bold text-white shadow-xs transition-colors"
                >
                  <LayoutDashboard size={14} />
                  <span>Dashboard</span>
                </Link>
              <div className="relative">
                <button
                  type="button"
                  onClick={toggleUserMenu}
                  className={`flex items-center gap-2 rounded-full border px-3 py-1.5 transition text-left cursor-pointer shadow-2xs ${isLightPage
                    ? 'border-slate-200/90 bg-white/90 hover:bg-white hover:border-orange-400/50'
                    : 'border-white/15 bg-white/[0.04] hover:bg-white/[0.08] hover:border-orange-500/50'
                    }`}
                >
                  <div className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-tr from-orange-600 to-amber-500 text-white font-black text-xs shadow-xs">
                    {user?.email ? user.email.charAt(0).toUpperCase() : <User size={13} />}
                  </div>
                  <span className={`max-w-[110px] truncate text-xs font-bold capitalize ${isLightPage ? 'text-slate-900' : 'text-white'
                    }`}>
                    {user?.displayName || (user?.email?.split('@')[0] ? user.email.split('@')[0].charAt(0).toUpperCase() + user.email.split('@')[0].slice(1) : 'Creator')}
                  </span>
                  <ChevronDown size={12} className={`transition-transform duration-200 ${isLightPage ? 'text-slate-500' : 'text-zinc-400'
                    } ${userMenuOpen ? 'rotate-180 text-orange-600' : ''}`} />
                </button>

                {userMenuOpen && (
                  <div
                    style={{ backgroundColor: '#ffffff', opacity: 1, boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)', zIndex: 60 }}
                    className="absolute right-0 top-full mt-2 w-56 rounded-2xl border border-gray-200/90 bg-white p-2 shadow-2xl z-50 animate-in fade-in zoom-in-95 duration-150 text-slate-900"
                  >
                    <div className="px-3 py-2 border-b border-gray-100 mb-1">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Signed in as</p>
                      <p className="text-xs font-black truncate text-slate-900">{user?.email}</p>
                    </div>

                    <Link
                      href="/dashboard"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition"
                    >
                      <LayoutDashboard size={14} className="text-orange-600" />
                      <span>Dashboard</span>
                    </Link>

                    <Link
                      href="/dashboard?tab=history"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition"
                    >
                      <Film size={14} className="text-orange-600" />
                      <span>Your Videos</span>
                    </Link>

                    <Link
                      href="/pricing"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition"
                    >
                      <CreditCard size={14} className="text-orange-600" />
                      <span>Plans &amp; Billing</span>
                    </Link>

                    <div className="mt-1 pt-1 border-t border-gray-100">
                      <button
                        type="button"
                        onClick={() => { setUserMenuOpen(false); void logout(); }}
                        className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                      >
                        <LogOut size={14} />
                        <span>Log Out</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <Link
                  href="/login"
                  className={`text-sm font-semibold transition px-2 py-1 ${isLightPage ? 'text-slate-700 hover:text-slate-900' : 'text-zinc-300 hover:text-white'
                    }`}
                >
                  Log In
                </Link>
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-orange-600 via-amber-600 to-orange-500 hover:from-orange-500 hover:to-amber-500 px-5 sm:px-6 py-2.5 text-xs font-bold text-white shadow-md shadow-orange-500/25 border border-transparent hover:scale-[1.02] active:scale-95 transition-all duration-200"
                >
                  <Sparkles size={13} className="text-white" />
                  <span>Get Started</span>
                </Link>
              </div>
            )}
          </div>

          {/* MOBILE HAMBURGER BUTTON */}
          <button
            type="button"
            className={`relative flex h-10 w-10 items-center justify-center rounded-2xl border shadow-xs active:scale-95 transition-all duration-300 hover:border-orange-500/50 lg:hidden cursor-pointer ${isLightPage
              ? 'border-slate-200 bg-slate-50 text-slate-900'
              : 'border-white/10 bg-[#0F1117] text-white'
              }`}
            onClick={() => setIsOpen(!isOpen)}
            aria-label={isOpen ? 'Close menu' : 'Open menu'}
          >
            <div className="relative flex flex-col justify-between h-[13px] w-[18px]">
              <span
                className={`h-[2px] w-full rounded-full transition-all duration-300 transform origin-left ${isLightPage ? 'bg-slate-900' : 'bg-white'
                  } ${isOpen ? 'rotate-45 translate-x-[2px] -translate-y-[1px] !bg-orange-600' : ''}`}
              />
              <span
                className={`h-[2px] w-[14px] rounded-full transition-all duration-300 ${isLightPage ? 'bg-slate-900' : 'bg-white'
                  } ${isOpen ? 'opacity-0 translate-x-2' : ''}`}
              />
              <span
                className={`h-[2px] w-full rounded-full transition-all duration-300 transform origin-left ${isLightPage ? 'bg-slate-900' : 'bg-white'
                  } ${isOpen ? '-rotate-45 translate-x-[2px] translate-y-[1px] !bg-orange-600' : ''}`}
              />
            </div>
          </button>

        </div>
      </header>

      {/* MOBILE NAVIGATION DRAWER — CLEAN MODERN MENU */}
      {isOpen && (
        <div
          className={`fixed inset-0 z-[120] flex flex-col lg:hidden animate-in fade-in duration-200 ${
            isLightPage
              ? 'bg-white/98 backdrop-blur-2xl text-slate-900'
              : 'bg-zinc-950/98 backdrop-blur-2xl text-white'
          }`}
        >
          {/* Top Brand & Close Bar */}
          <div
            className={`flex items-center justify-between px-5 py-4 border-b shrink-0 ${
              isLightPage ? 'border-slate-200/80' : 'border-white/10'
            }`}
          >
            <BrandLogo size="md" showBadge={false} variant={isLightPage ? 'light' : 'dark'} />
            <button
              type="button"
              onClick={closeMobileMenu}
              className={`flex h-9 w-9 items-center justify-center rounded-full border active:scale-95 transition cursor-pointer ${
                isLightPage
                  ? 'border-slate-200 bg-slate-100 text-slate-700 hover:bg-slate-200'
                  : 'border-white/15 bg-white/10 text-zinc-200 hover:bg-white/20'
              }`}
              aria-label="Close menu"
            >
              <X size={18} />
            </button>
          </div>

          {/* Scrollable Vertical Navigation List */}
          <nav
            aria-label="Mobile navigation"
            className="flex-1 overflow-y-auto px-5 py-4 divide-y divide-slate-200/70 dark:divide-white/10"
          >
            {/* Products Accordion */}
            <div className="py-1">
              <button
                type="button"
                aria-expanded={mobileSection === 'products'}
                onClick={() => setMobileSection((s) => (s === 'products' ? null : 'products'))}
                className={`w-full min-h-[48px] flex items-center justify-between py-3.5 px-2 rounded-xl text-base font-bold tracking-tight cursor-pointer transition ${
                  mobileSection === 'products'
                    ? 'text-orange-600 bg-orange-500/10'
                    : isLightPage
                      ? 'active:bg-slate-100'
                      : 'active:bg-white/10'
                }`}
              >
                <span>Products</span>
                <ChevronDown
                  size={18}
                  className={`transition-transform duration-200 ${
                    mobileSection === 'products' ? 'rotate-180 text-orange-600' : 'text-slate-400'
                  }`}
                />
              </button>

              {mobileSection === 'products' && (
                <div className="pb-4 pl-2 space-y-4 animate-in fade-in duration-150">
                  <div>
                    <p className="px-2 pb-1.5 text-[11px] font-extrabold uppercase tracking-wider text-orange-600">
                      9:16 Vertical Shorts
                    </p>
                    <div className="space-y-0.5">
                      {SHORT_STUDIOS.map((item) => {
                        const Icon = item.icon;
                        return (
                          <Link
                            key={item.href}
                            href={item.href}
                            onClick={closeMobileMenu}
                            className={`flex items-center gap-3 px-2.5 py-2 rounded-xl text-sm font-semibold transition ${
                              isActive(item.href)
                                ? 'bg-orange-500/10 text-orange-600'
                                : isLightPage
                                  ? 'text-slate-700 hover:bg-slate-100'
                                  : 'text-zinc-300 hover:bg-white/5'
                            }`}
                          >
                            <Icon size={15} className="text-orange-500 shrink-0" />
                            <span className="truncate">{item.label}</span>
                          </Link>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <p className="px-2 pb-1.5 text-[11px] font-extrabold uppercase tracking-wider text-amber-600">
                      16:9 Widescreen Video
                    </p>
                    <div className="space-y-0.5">
                      {WIDESCREEN_STUDIOS.map((item) => {
                        const Icon = item.icon;
                        return (
                          <Link
                            key={item.href}
                            href={item.href}
                            onClick={closeMobileMenu}
                            className={`flex items-center gap-3 px-2.5 py-2 rounded-xl text-sm font-semibold transition ${
                              isActive(item.href)
                                ? 'bg-orange-500/10 text-orange-600'
                                : isLightPage
                                  ? 'text-slate-700 hover:bg-slate-100'
                                  : 'text-zinc-300 hover:bg-white/5'
                            }`}
                          >
                            <Icon size={15} className="text-amber-500 shrink-0" />
                            <span className="truncate">{item.label}</span>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Direct Top-Level Nav Links */}
            <Link
              href="/features"
              onClick={closeMobileMenu}
              className={`flex items-center justify-between py-4 text-base font-bold tracking-tight transition ${
                isActive('/features') ? 'text-orange-600' : ''
              }`}
            >
              <span>Features</span>
              <ChevronRight size={16} className="text-slate-400" />
            </Link>

            {!PLATFORM_MODE_CONFIG.TEMPORARY_FREE_ACCESS && (
              <Link
                href="/pricing"
                onClick={closeMobileMenu}
                className={`flex items-center justify-between py-4 text-base font-bold tracking-tight transition ${
                  isActive('/pricing') ? 'text-orange-600' : ''
                }`}
              >
                <span>Pricing</span>
                <ChevronRight size={16} className="text-slate-400" />
              </Link>
            )}

            <Link
              href="/blog"
              onClick={closeMobileMenu}
              className={`flex items-center justify-between py-4 text-base font-bold tracking-tight transition ${
                isActive('/blog') ? 'text-orange-600' : ''
              }`}
            >
              <span>Blog</span>
              <ChevronRight size={16} className="text-slate-400" />
            </Link>

            {/* Resources Accordion */}
            <div className="py-1">
              <button
                type="button"
                aria-expanded={mobileSection === 'resources'}
                onClick={() => setMobileSection((s) => (s === 'resources' ? null : 'resources'))}
                className={`w-full min-h-[48px] flex items-center justify-between py-3.5 px-2 rounded-xl text-base font-bold tracking-tight cursor-pointer transition ${
                  mobileSection === 'resources'
                    ? 'text-orange-600 bg-orange-500/10'
                    : isLightPage
                      ? 'active:bg-slate-100'
                      : 'active:bg-white/10'
                }`}
              >
                <span>Resources</span>
                <ChevronDown
                  size={18}
                  className={`transition-transform duration-200 ${
                    mobileSection === 'resources' ? 'rotate-180 text-orange-600' : 'text-slate-400'
                  }`}
                />
              </button>

              {mobileSection === 'resources' && (
                <div className="pb-4 pl-2 space-y-0.5 animate-in fade-in duration-150">
                  {RESOURCE_ITEMS.map((item) => {
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={closeMobileMenu}
                        className={`flex items-center gap-3 px-2.5 py-2.5 rounded-xl text-sm font-semibold transition ${
                          isActive(item.href)
                            ? 'bg-orange-500/10 text-orange-600'
                            : isLightPage
                              ? 'text-slate-700 hover:bg-slate-100'
                              : 'text-zinc-300 hover:bg-white/5'
                        }`}
                      >
                        <Icon size={15} className="text-orange-500 shrink-0" />
                        <span>{item.label}</span>
                      </Link>
                    );
                  })}
                  <Link
                    href="/contact"
                    onClick={closeMobileMenu}
                    className={`flex items-center gap-3 px-2.5 py-2.5 rounded-xl text-sm font-semibold transition ${
                      isActive('/contact')
                        ? 'bg-orange-500/10 text-orange-600'
                        : isLightPage
                          ? 'text-slate-700 hover:bg-slate-100'
                          : 'text-zinc-300 hover:bg-white/5'
                    }`}
                  >
                    <Mic size={15} className="text-orange-500 shrink-0" />
                    <span>Contact</span>
                  </Link>
                </div>
              )}
            </div>
          </nav>

          {/* Bottom Action Footer */}
          <div
            className={`px-5 py-4 border-t shrink-0 ${
              isLightPage
                ? 'border-slate-200/80 bg-slate-50/90'
                : 'border-white/10 bg-zinc-950/90'
            }`}
          >
            {user ? (
              <div className="flex flex-col gap-2.5">
                <div
                  className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 ${
                    isLightPage
                      ? 'border-slate-200 bg-white'
                      : 'border-white/10 bg-white/[0.04]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-orange-500/15 text-orange-600 border border-orange-500/30">
                      <User size={13} />
                    </span>
                    <span
                      className={`truncate text-xs font-semibold ${
                        isLightPage ? 'text-slate-700' : 'text-zinc-300'
                      }`}
                    >
                      {user.email}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => { closeMobileMenu(); void logout(); }}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-rose-500 transition cursor-pointer shrink-0"
                  >
                    <LogOut size={12} />
                    <span>Log Out</span>
                  </button>
                </div>
                <Link
                  href="/dashboard"
                  onClick={closeMobileMenu}
                  className="w-full flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-orange-600 via-amber-600 to-orange-500 hover:from-orange-500 hover:to-amber-500 py-3.5 text-sm font-bold text-white shadow-lg shadow-orange-500/25 active:scale-[0.98] transition-all"
                >
                  <LayoutDashboard size={16} className="text-white" />
                  <span>Go to Dashboard</span>
                  <ArrowRight size={16} />
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-5 gap-2.5">
                <Link
                  href="/login"
                  onClick={closeMobileMenu}
                  className={`col-span-2 flex items-center justify-center rounded-full border py-3 text-xs font-bold active:scale-[0.98] transition ${
                    isLightPage
                      ? 'border-slate-300 bg-white text-slate-800 hover:bg-slate-100'
                      : 'border-white/15 bg-white/[0.05] text-zinc-200 hover:bg-white/10'
                  }`}
                >
                  Log In
                </Link>
                <Link
                  href="/dashboard"
                  onClick={closeMobileMenu}
                  className="col-span-3 flex items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-orange-600 via-amber-600 to-orange-500 hover:from-orange-500 hover:to-amber-500 py-3 text-xs font-bold text-white shadow-lg shadow-orange-500/25 active:scale-[0.98] transition-all"
                >
                  <Sparkles size={14} className="text-white" />
                  <span>Get Started</span>
                  <ArrowRight size={14} />
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
