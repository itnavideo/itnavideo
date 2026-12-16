'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { 
  ChevronDown, 
  Linkedin, 
  Instagram, 
  Youtube, 
  UserRound, 
  Twitter, 
  Facebook,
  Mail,
  ArrowUpRight,
  Sparkles
} from 'lucide-react';
import BrandLogo from '@/components/brand/BrandLogo';
import { HOMEPAGE_WORKFLOW_COUNT, HOMEPAGE_WORKFLOWS } from '@/constants/homepageWorkflows';
import { PLATFORM_MODE_CONFIG } from '@/lib/config/platformMode';

const rawProductLinks = [
  { label: 'Platform Features', href: '/features' },
  { label: 'Video Workflows', href: '/video-types' },
  { label: 'Pricing & Credits', href: '/pricing' },
  { label: 'AI Studio Dashboard', href: '/dashboard' },
  { label: 'AI Audio Cleaner', href: '/ai-audio-cleaner' },
  { label: 'Image to Video AI', href: '/image-to-video-ai' },
  { label: 'Audio to MP3 Tool', href: '/wav-to-mp3' },
];

const footerGroups = [
  {
    title: 'Product',
    links: PLATFORM_MODE_CONFIG.TEMPORARY_FREE_ACCESS
      ? rawProductLinks.filter((l) => l.href !== '/pricing')
      : rawProductLinks,
  },
  {
    title: 'Video Types',
    links: [
      ...HOMEPAGE_WORKFLOWS.map((workflow) => ({
        label: workflow.name,
        href: workflow.publicHref,
      })),
      { label: `Explore All ${HOMEPAGE_WORKFLOW_COUNT} Workflows`, href: '/video-types' },
    ],
  },
  {
    title: 'Use Cases',
    links: [
      { label: 'For Creators & Influencers', href: '/ai-reel-generator' },
      { label: 'For E-Commerce & Brands', href: '/ecommerce-video-maker' },
      { label: 'For Educators & Teachers', href: '/educational-video-maker' },
      { label: 'For Podcasters & Streamers', href: '/podcast-clips-generator' },
      { label: 'Instagram Reels Maker', href: '/instagram-reels-maker' },
      { label: 'YouTube Shorts Generator', href: '/youtube-shorts-generator' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About Itnavideo', href: '/about' },
      { label: 'Contact Support', href: '/contact' },
      { label: 'Careers', href: '/careers' },
      { label: 'Official Blog', href: '/blog' },
      { label: 'Platform Facts & Specs', href: '/ai-platform-facts' },
      { label: 'Privacy Policy', href: '/privacy' },
      { label: 'Terms of Service', href: '/terms' },
    ],
  },
];

function XIcon({ size = 14, className = "" }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

const socialLinks = [
  { label: 'X (formerly Twitter)', href: 'https://x.com/Itnavideo', icon: XIcon },
  { label: 'Facebook', href: 'https://www.facebook.com/itnavideo', icon: Facebook },
  { label: 'Instagram', href: 'https://www.instagram.com/itnavideo/', icon: Instagram },
  { label: 'YouTube', href: 'https://www.youtube.com/@Itnavideo', icon: Youtube },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/company/itnavideo-ai/', icon: Linkedin },
  { label: 'Founder Profile', href: 'https://www.linkedin.com/in/syedrohi/', icon: UserRound },
];

export default function Footer() {
  return (
    <footer className="relative w-full border-t-2 border-slate-200/90 bg-gradient-to-b from-slate-50 via-slate-50 to-slate-100/60 text-slate-600 overflow-hidden">
      <div className="relative z-10 mx-auto max-w-7xl px-4 pt-16 pb-12 sm:px-6 lg:px-8">
        {/* Main Grid - Desktop - Balanced Column Alignment */}
        <div className="hidden md:grid md:grid-cols-6 md:gap-8 lg:gap-10 items-start">
          {/* Brand & Summary */}
          <div className="col-span-2 space-y-5">
            <BrandLogo size="md" showTagline variant="light" />
            <p className="max-w-sm text-xs leading-relaxed text-slate-600">
              AI video creation engine from voiceovers, audio recordings, or video clips. Built for viral Reels, Shorts, and automated creator production workflows.
            </p>

            <div className="flex flex-col gap-2 pt-1">
              <a 
                href="mailto:rohi@itnavideo.com" 
                className="inline-flex items-center gap-2 text-xs font-semibold text-orange-600 transition hover:text-orange-700"
              >
                <Mail size={13} className="text-orange-600" />
                rohi@itnavideo.com
              </a>
              <span className="text-[11px] text-slate-500">
                Support · Inquiries · Collaborations
              </span>
            </div>

            {/* Social Buttons */}
            <div className="flex items-center gap-2 pt-2">
              {socialLinks.map((item) => {
                const Icon = item?.icon || Sparkles;
                return (
                  <a 
                    key={item.label} 
                    href={item.href} 
                    target="_blank" 
                    rel="me noopener noreferrer" 
                    aria-label={item.label} 
                    title={item.label} 
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 transition duration-200 hover:border-orange-500/50 hover:bg-orange-50/50 hover:text-orange-950 active:scale-95 shadow-2xs"
                  >
                    <Icon size={14} />
                  </a>
                );
              })}
            </div>
          </div>

          {/* Link Columns */}
          {footerGroups.map((group) => (
            <div key={group.title} className="space-y-4">
              <h4 className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-900">
                {group.title}
              </h4>
              <ul className="space-y-2.5">
                {group.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="group inline-flex items-center text-xs text-slate-600 transition duration-200 hover:translate-x-0.5 hover:text-orange-600"
                    >
                      <span>{link.label}</span>
                      <ArrowUpRight 
                        size={11} 
                        className="ml-0.5 opacity-0 transition-opacity duration-200 group-hover:opacity-100 text-orange-600" 
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Mobile View - M3 Accordion */}
        <div className="md:hidden space-y-6">
          <div className="space-y-4">
            <BrandLogo size="md" showTagline variant="light" />
            <p className="text-xs leading-relaxed text-slate-600">
              AI video creation engine from voiceovers, audio recordings, or video clips. Built for viral Reels, Shorts, and creator workflows.
            </p>
            <div className="flex items-center gap-2">
              <a 
                href="mailto:rohi@itnavideo.com" 
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-orange-600"
              >
                <Mail size={13} className="text-orange-600" />
                rohi@itnavideo.com
              </a>
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              {socialLinks.map((item) => {
                const Icon = item?.icon || Sparkles;
                return (
                  <a 
                    key={item.label} 
                    href={item.href} 
                    target="_blank" 
                    rel="noopener noreferrer" 
                    aria-label={item.label} 
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 transition hover:border-orange-500/50 hover:bg-orange-50/50 hover:text-orange-950 active:scale-95 shadow-2xs"
                  >
                    <Icon size={14} />
                  </a>
                );
              })}
            </div>
          </div>

          <div className="divide-y divide-slate-200 border-y border-slate-200 rounded-2xl bg-white px-4 shadow-2xs">
            {footerGroups.map((group) => (
              <FooterAccordion key={group.title} title={group.title} links={group.links} />
            ))}
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-14 flex flex-col items-center justify-between gap-4 border-t border-slate-200/80 pt-8 text-[11px] text-slate-500 sm:flex-row">
          <div className="flex flex-wrap items-center gap-3">
            <span className="flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[10px] font-bold text-emerald-700">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Cloud rendering
            </span>
            <span>© 2026 Itna Video Private Limited · Incorporated Dec 15 · Bangalore, India.</span>
            <span className="text-slate-400">· Stripe Pay-As-You-Go billing coming soon</span>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <Link href="/privacy" className="transition hover:text-slate-900">
              Privacy Policy
            </Link>
            <Link href="/terms" className="transition hover:text-slate-900">
              Terms of Service
            </Link>
            <Link href="/contact" className="transition hover:text-slate-900">
              Contact
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

function FooterAccordion({ title, links }: { title: string; links: Array<{ label: string; href: string }> }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="py-1">
      <button
        onClick={() => setOpen(!open)}
        className="flex w-full items-center justify-between py-3.5 text-xs font-semibold text-slate-800"
        type="button"
      >
        <span>{title}</span>
        <ChevronDown 
          size={14 
          }className={`text-slate-400 transition-transform duration-200 ${open ? 'rotate-180 text-orange-600' : ''}`} 
        />
      </button>
      {open ? (
        <ul className="space-y-2.5 pb-4 pl-1">
          {links.map((link) => (
            <li key={link.href}>
              <Link 
                href={link.href} 
                className="flex items-center text-xs text-slate-600 transition hover:text-orange-600"
              >
                <span>{link.label}</span>
                <ArrowUpRight size={10} className="ml-1 opacity-70 text-orange-600" />
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
