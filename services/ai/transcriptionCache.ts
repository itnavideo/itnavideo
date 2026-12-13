import crypto from "node:crypto";
import { isSupabaseServerConfigured } from "@/lib/supabase/server";
import { getAppSettingFromServer, setAppSettingFromServer } from "@/services/supabase/siteStore";

export interface CachedTranscriptionRecord {
  fingerprint: string;
  transcript: string;
  words: Array<{ word: string; start: number; end: number }>;
  segments: Array<{ text: string; start: number; end: number; words?: Array<{ word: string; start: number; end: number }> }>;
  warning?: string;
  cachedAt: number;
}

const MEMORY_CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const SUPABASE_CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const MAX_MEMORY_ENTRIES = 200;

const memoryCache = new Map<string, CachedTranscriptionRecord>();

/**
 * Computes a deterministic SHA-256 fingerprint for an audio buffer + optional language.
 */
export function computeAudioBufferFingerprint(buffer: Buffer, spokenLanguage?: string): string {
  const hash = crypto.createHash("sha256");
  hash.update(buffer);
  if (spokenLanguage) {
    hash.update(`|lang:${spokenLanguage.trim().toLowerCase()}`);
  }
  return hash.digest("hex");
}

function buildCacheKey(userId: string, fingerprint: string): string {
  const cleanUser = String(userId || "anon").replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 80);
  const cleanFp = String(fingerprint || "").replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 128);
  return `transcript_cache:${cleanUser}:${cleanFp}`;
}

export async function getCachedTranscription(params: {
  userId: string;
  fingerprint: string;
}): Promise<CachedTranscriptionRecord | null> {
  const { userId, fingerprint } = params;
  if (!fingerprint) return null;

  const key = buildCacheKey(userId, fingerprint);
  const now = Date.now();

  const mem = memoryCache.get(key);
  if (mem && now - mem.cachedAt <= MEMORY_CACHE_TTL_MS) {
    return mem;
  }
  if (mem) {
    memoryCache.delete(key);
  }

  if (userId && userId !== "anon" && isSupabaseServerConfigured()) {
    try {
      const stored = await getAppSettingFromServer<CachedTranscriptionRecord | null>(key, null);
      if (stored && stored.transcript && now - Number(stored.cachedAt || 0) <= SUPABASE_CACHE_TTL_MS) {
        memoryCache.set(key, stored);
        return stored;
      }
    } catch {
      // Non-fatal cache read failure
    }
  }

  return null;
}

export async function setCachedTranscription(params: {
  userId: string;
  fingerprint: string;
  transcript: string;
  words: Array<{ word: string; start: number; end: number }>;
  segments: Array<{ text: string; start: number; end: number; words?: Array<{ word: string; start: number; end: number }> }>;
  warning?: string;
}): Promise<void> {
  const { userId, fingerprint, transcript, words, segments, warning } = params;
  if (!fingerprint || !transcript) return;

  const key = buildCacheKey(userId, fingerprint);
  const record: CachedTranscriptionRecord = {
    fingerprint,
    transcript,
    words,
    segments,
    warning,
    cachedAt: Date.now(),
  };

  if (memoryCache.size >= MAX_MEMORY_ENTRIES) {
    const oldestKey = memoryCache.keys().next().value;
    if (oldestKey) memoryCache.delete(oldestKey);
  }
  memoryCache.set(key, record);

  if (userId && userId !== "anon" && isSupabaseServerConfigured()) {
    try {
      await setAppSettingFromServer(key, record, userId);
    } catch {
      // Non-fatal cache write failure
    }
  }
}

