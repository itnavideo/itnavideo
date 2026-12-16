"use client";

import { useState, useEffect } from "react";
import {
  X,
  Mail,
  Copy,
  Check,
  CreditCard,
  Film,
  Zap,
  HelpCircle,
  ExternalLink,
} from "lucide-react";

export const SUPPORT_EMAIL = "support@itnavideo.com";

type SupportTopic =
  | "Payment & Billing"
  | "Render & Video Issue"
  | "Credits & Plan"
  | "General Question";

const TOPICS: Array<{
  id: SupportTopic;
  label: string;
  icon: typeof CreditCard;
  hint: string;
}> = [
  {
    id: "Payment & Billing",
    label: "Payment & Billing",
    icon: CreditCard,
    hint: "Include your account email and Razorpay/Stripe payment ID or receipt date for fast resolution.",
  },
  {
    id: "Render & Video Issue",
    label: "Render & Video",
    icon: Film,
    hint: "Tell us which studio you used (e.g. Faceless Video, YouTube Video, Auto Caption) and what happened.",
  },
  {
    id: "Credits & Plan",
    label: "Credits & Plan",
    icon: Zap,
    hint: "Ask about credit usage, daily free quotas, or upgrading/switching plans.",
  },
  {
    id: "General Question",
    label: "General Help",
    icon: HelpCircle,
    hint: "Questions about workflows, formats (16:9 / 9:16), or feature requests.",
  },
];

interface SupportModalProps {
  isOpen: boolean;
  onClose: () => void;
  userEmail?: string | null;
}

export default function SupportModal({
  isOpen,
  onClose,
  userEmail,
}: SupportModalProps) {
  const [topic, setTopic] = useState<SupportTopic>("Payment & Billing");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [copiedMessage, setCopiedMessage] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const activeTopicMeta = TOPICS.find((t) => t.id === topic) || TOPICS[0];

  const resolvedSubject = subject.trim()
    ? `[${topic}] ${subject.trim()}`
    : `[Itnavideo Support] ${topic}`;

  const resolvedBody = [
    message.trim() || "(Please describe your question or issue here)",
    "",
    "---",
    `Topic: ${topic}`,
    userEmail ? `Account Email: ${userEmail}` : null,
  ]
    .filter((line): line is string => line !== null)
    .join("\n");

  const mailtoHref = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(
    resolvedSubject
  )}&body=${encodeURIComponent(resolvedBody)}`;

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(SUPPORT_EMAIL);
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      // Clipboard blocked in restricted context
    }
  };

  const handleCopyDetails = async () => {
    try {
      await navigator.clipboard.writeText(
        `To: ${SUPPORT_EMAIL}\nSubject: ${resolvedSubject}\n\n${resolvedBody}`
      );
      setCopiedMessage(true);
      setTimeout(() => setCopiedMessage(false), 2000);
    } catch {
      // Clipboard blocked in restricted context
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="support-modal-title"
    >
      <div
        className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl animate-dashboard-modal"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2
              id="support-modal-title"
              className="text-base font-semibold tracking-tight text-slate-900"
            >
              Itnavideo Support
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Need help with payments, billing, credits, or video renders? Reach our team directly.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close support modal"
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Direct Email Banner */}
        <div className="border-b border-slate-100 bg-slate-50/80 px-6 py-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-50 text-orange-600">
                <Mail className="h-4 w-4" />
              </div>
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                  Direct Support Email
                </p>
                <a
                  href={`mailto:${SUPPORT_EMAIL}`}
                  className="text-sm font-semibold text-slate-900 hover:text-orange-600 transition-colors"
                >
                  {SUPPORT_EMAIL}
                </a>
              </div>
            </div>
            <button
              type="button"
              onClick={handleCopyEmail}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 cursor-pointer"
            >
              {copiedEmail ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  <span className="text-emerald-700">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-slate-400" />
                  <span>Copy Email</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Inquiry Composer */}
        <div className="space-y-4 px-6 py-5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-2">
              What do you need help with?
            </label>
            <div className="grid grid-cols-2 gap-2">
              {TOPICS.map((item) => {
                const Icon = item.icon;
                const active = topic === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTopic(item.id)}
                    className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs font-medium transition-all cursor-pointer ${
                      active
                        ? "border-orange-500 bg-orange-50/70 text-orange-800 shadow-xs"
                        : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                    }`}
                  >
                    <Icon
                      className={`h-3.5 w-3.5 shrink-0 ${
                        active ? "text-orange-600" : "text-slate-400"
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
              {activeTopicMeta.hint}
            </p>
          </div>

          <div>
            <label
              htmlFor="support-subject"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Subject (optional)
            </label>
            <input
              id="support-subject"
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder={`e.g. Question about ${topic.toLowerCase()}`}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
            />
          </div>

          <div>
            <label
              htmlFor="support-message"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Your question or details
            </label>
            <textarea
              id="support-message"
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Describe your payment question, billing doubt, or video issue..."
              className="w-full resize-none rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
            />
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-100 bg-slate-50/70 px-6 py-3.5">
          <button
            type="button"
            onClick={handleCopyDetails}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 cursor-pointer"
          >
            {copiedMessage ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                <span className="text-emerald-700">Copied Inquiry</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-slate-400" />
                <span>Copy Message</span>
              </>
            )}
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              Close
            </button>
            <a
              href={mailtoHref}
              className="inline-flex items-center gap-1.5 rounded-xl bg-orange-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-orange-700"
            >
              <Mail className="h-3.5 w-3.5" />
              <span>Email {SUPPORT_EMAIL}</span>
              <ExternalLink className="h-3 w-3 opacity-80" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

