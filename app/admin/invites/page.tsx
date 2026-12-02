'use client';

import React, { useCallback, useEffect, useState } from "react";
import { Check, Link2, Loader2, MessageSquare, Plus, ShieldOff, Sparkles } from "lucide-react";

type AdminInviteItem = {
  token: string;
  creatorHandle: string;
  notes?: string;
  maxVideos: number;
  validDays: number;
  status: "unused" | "claimed" | "revoked";
  createdAt: string;
  claimedByEmail?: string | null;
  claimedAt?: string;
  expiresAt?: string;
  used: number;
  remaining: number;
  isExpired: boolean;
};

export default function AdminCreatorInvitesPage() {
  const [invites, setInvites] = useState<AdminInviteItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [creatorHandle, setCreatorHandle] = useState("");
  const [notes, setNotes] = useState("");
  const [maxVideos, setMaxVideos] = useState(10);
  const [validDays, setValidDays] = useState(7);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [error, setError] = useState("");

  const fetchInvites = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/creator-invites", { cache: "no-store" });
      const data = await res.json();
      if (data.ok && Array.isArray(data.invites)) {
        setInvites(data.invites);
      }
    } catch {
      setError("Failed to load creator invites.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchInvites();
  }, [fetchInvites]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!creatorHandle.trim()) return;
    setCreating(true);
    setError("");
    try {
      const res = await fetch("/api/admin/creator-invites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          creatorHandle: creatorHandle.trim(),
          notes: notes.trim() || undefined,
          maxVideos,
          validDays,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || "Could not create invite.");
      } else {
        setCreatorHandle("");
        setNotes("");
        await fetchInvites();
      }
    } catch {
      setError("Network error while creating invite.");
    } finally {
      setCreating(false);
    }
  };

  const handleRevoke = async (token: string) => {
    try {
      await fetch("/api/admin/creator-invites", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, action: "revoke" }),
      });
      await fetchInvites();
    } catch {
      setError("Could not revoke invite.");
    }
  };

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const getInviteUrl = (token: string) => {
    if (typeof window === "undefined") return `/invite/${token}`;
    return `${window.location.origin}/invite/${token}`;
  };

  const getDmTemplate = (item: AdminInviteItem) => {
    const url = getInviteUrl(item.token);
    return `Hey ${item.creatorHandle}! Because you're a creator, we wanted to give you a private ${item.validDays}-day pass to generate ${item.maxVideos} free watermark-free videos on Itnavideo.\n\nWe'd really appreciate it if you try creating a real feed/reel video and share your honest feedback (what's good or what needs improvement). If you face any issues, just DM us here or drop feedback on the Itnavideo homepage and our team will try to fix it instantly!\n\nYour personal single-use link: ${url}`;
  };

  return (
    <div className="space-y-6 pb-10">
      <div>
        <h1 className="text-2xl font-bold text-white flex items-center gap-2.5 tracking-tight">
          <Sparkles className="w-5 h-5 text-[#FF6D00]" />
          <span>Instagram Creator DM Invites</span>
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Generate single-use 7-day / 10-video passes for special creators. Shared links are automatically blocked.
        </p>
      </div>

      <form
        onSubmit={handleCreate}
        className="bg-[#111622] border border-white/[0.08] rounded-2xl p-5 space-y-4"
      >
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Instagram Handle *
            </label>
            <input
              type="text"
              required
              value={creatorHandle}
              onChange={(e) => setCreatorHandle(e.target.value)}
              placeholder="@creator_handle"
              className="w-full rounded-xl bg-[#0B0F19] border border-white/10 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#FF6D00]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Free Videos
            </label>
            <input
              type="number"
              min={1}
              max={50}
              value={maxVideos}
              onChange={(e) => setMaxVideos(Number(e.target.value) || 10)}
              className="w-full rounded-xl bg-[#0B0F19] border border-white/10 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#FF6D00] tabular-nums"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Validity (Days)
            </label>
            <input
              type="number"
              min={1}
              max={30}
              value={validDays}
              onChange={(e) => setValidDays(Number(e.target.value) || 7)}
              className="w-full rounded-xl bg-[#0B0F19] border border-white/10 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#FF6D00] tabular-nums"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Notes (Optional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. 45k followers, finance"
              className="w-full rounded-xl bg-[#0B0F19] border border-white/10 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#FF6D00]"
            />
          </div>
        </div>

        {error && <p className="text-xs font-medium text-red-400">{error}</p>}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={creating}
            className="inline-flex items-center gap-2 rounded-xl bg-[#FF6D00] hover:bg-[#ff7f1f] text-white px-5 py-2.5 text-xs font-semibold transition disabled:opacity-60"
          >
            {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            <span>Generate Unique Invite Link</span>
          </button>
        </div>
      </form>

      <div className="bg-[#111622] border border-white/[0.08] rounded-2xl overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-sm text-slate-400 flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-[#FF6D00]" />
            <span>Loading creator invites...</span>
          </div>
        ) : invites.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-400">
            No creator invites generated yet. Create one above to DM a creator!
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-white/[0.03] border-b border-white/[0.07] text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3">Creator</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Usage</th>
                  <th className="px-4 py-3">Expires</th>
                  <th className="px-4 py-3">Claimed By</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {invites.map((item) => {
                  const statusBadge =
                    item.status === "revoked"
                      ? "bg-red-500/15 text-red-300 border-red-500/25"
                      : item.status === "unused"
                      ? "bg-amber-500/15 text-amber-300 border-amber-500/25"
                      : item.isExpired
                      ? "bg-white/10 text-slate-400 border-white/10"
                      : "bg-emerald-500/15 text-emerald-300 border-emerald-500/25";

                  const statusLabel =
                    item.status === "revoked"
                      ? "Revoked"
                      : item.status === "unused"
                      ? "Unused"
                      : item.isExpired
                      ? "Expired"
                      : "Active";

                  return (
                    <tr key={item.token} className="hover:bg-white/[0.02]">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-white">{item.creatorHandle}</div>
                        {item.notes && <div className="text-xs text-slate-400">{item.notes}</div>}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium border ${statusBadge}`}>
                          {statusLabel}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-200 tabular-nums">
                        {item.used} / {item.maxVideos}
                        <span className="text-xs text-slate-400 ml-1.5">({item.remaining} left)</span>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-300 tabular-nums">
                        {item.expiresAt ? new Date(item.expiresAt).toLocaleDateString() : `${item.validDays}d on claim`}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-400">
                        {item.claimedByEmail || "—"}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            onClick={() => copyText(`url:${item.token}`, getInviteUrl(item.token))}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] text-xs font-medium text-slate-200"
                            title="Copy invite URL"
                          >
                            {copiedKey === `url:${item.token}` ? (
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                            ) : (
                              <Link2 className="w-3.5 h-3.5" />
                            )}
                            <span>Link</span>
                          </button>
                          <button
                            onClick={() => copyText(`dm:${item.token}`, getDmTemplate(item))}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] text-xs font-medium text-slate-200"
                            title="Copy Instagram DM message"
                          >
                            {copiedKey === `dm:${item.token}` ? (
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                            ) : (
                              <MessageSquare className="w-3.5 h-3.5" />
                            )}
                            <span>Copy DM</span>
                          </button>
                          {item.status !== "revoked" && (
                            <button
                              onClick={() => handleRevoke(item.token)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-xs font-medium text-red-300"
                              title="Revoke invite"
                            >
                              <ShieldOff className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
