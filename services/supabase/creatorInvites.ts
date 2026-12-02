import crypto from "crypto";
import { getAppSettingFromServer, setAppSettingFromServer } from "@/services/supabase/siteStore";

const INVITE_PREFIX = "creator_invite";
const INVITE_INDEX_KEY = "creator_invite_index";
const USER_GRANT_PREFIX = "creator_invite_user";
const EMAIL_GUARD_PREFIX = "creator_invite_email_guard";
const FP_GUARD_PREFIX = "creator_invite_fp_guard";

export const DEFAULT_CREATOR_MAX_VIDEOS = 10;
export const DEFAULT_CREATOR_VALID_DAYS = 7;

export type CreatorInviteStatus = "unused" | "claimed" | "revoked";

export type CreatorInviteRecord = {
  token: string;
  creatorHandle: string;
  platform: "instagram";
  notes?: string;
  maxVideos: number;
  validDays: number;
  status: CreatorInviteStatus;
  createdAt: string;
  createdBy: string;
  claimedByUserId?: string;
  claimedByEmail?: string | null;
  claimedAt?: string;
  expiresAt?: string;
  claimIpHash?: string;
  claimDeviceHash?: string;
};

export type CreatorInviteUserGrant = {
  token: string;
  creatorHandle: string;
  userId: string;
  email: string | null;
  maxVideos: number;
  validDays: number;
  claimedAt: string;
  expiresAt: string;
};

type GuardRecord = {
  userId: string;
  token: string;
  claimedAt: string;
};

export type ClaimCreatorInviteResult =
  | {
      ok: true;
      grant: CreatorInviteUserGrant;
      alreadyClaimedByMe?: boolean;
    }
  | {
      ok: false;
      code:
        | "INVALID_TOKEN"
        | "REVOKED"
        | "ALREADY_CLAIMED_BY_OTHER"
        | "USER_ALREADY_TRIALED"
        | "EMAIL_ALREADY_TRIALED"
        | "DEVICE_OR_IP_LIMIT"
        | "AUTH_REQUIRED";
      error: string;
    };

function sanitizeString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function normalizeHandle(handle: string): string {
  const clean = sanitizeString(handle).replace(/^@+/, "");
  return clean ? `@${clean}` : "@creator";
}

function sha256(value: string): string {
  return crypto.createHash("sha256").update(value).digest("hex").slice(0, 32);
}

/**
 * Normalizes emails for anti-abuse checks (e.g. strips Gmail dots and +tags).
 */
export function normalizeEmailForAntiAbuse(email: string): string {
  const clean = sanitizeString(email).toLowerCase();
  const atIndex = clean.indexOf("@");
  if (atIndex === -1) return clean;

  let local = clean.slice(0, atIndex);
  let domain = clean.slice(atIndex + 1);
  if (domain === "googlemail.com") domain = "gmail.com";

  if (domain === "gmail.com") {
    const plusIndex = local.indexOf("+");
    if (plusIndex !== -1) local = local.slice(0, plusIndex);
    local = local.replace(/\./g, "");
  } else {
    const plusIndex = local.indexOf("+");
    if (plusIndex !== -1) local = local.slice(0, plusIndex);
  }

  return `${local}@${domain}`;
}

function inviteKey(token: string) {
  return `${INVITE_PREFIX}:${token}`;
}

function userGrantKey(userId: string) {
  return `${USER_GRANT_PREFIX}:${userId}`;
}

function emailGuardKey(emailHash: string) {
  return `${EMAIL_GUARD_PREFIX}:${emailHash}`;
}

function fpGuardKey(fpHash: string) {
  return `${FP_GUARD_PREFIX}:${fpHash}`;
}

async function readInviteIndex(): Promise<string[]> {
  const raw = await getAppSettingFromServer<unknown>(INVITE_INDEX_KEY, []);
  if (!Array.isArray(raw)) return [];
  return raw.filter((item): item is string => typeof item === "string" && item.trim().length > 0);
}

async function addToInviteIndex(token: string) {
  const existing = await readInviteIndex();
  if (existing.includes(token)) return;
  const next = [token, ...existing].slice(0, 500);
  await setAppSettingFromServer(INVITE_INDEX_KEY, next, "creator-invite-admin");
}

/**
 * Generates a unique single-use invitation link token for an Instagram creator.
 */
export async function createCreatorInvite(params: {
  creatorHandle: string;
  notes?: string;
  maxVideos?: number;
  validDays?: number;
  createdBy?: string;
}): Promise<CreatorInviteRecord> {
  const token = crypto.randomBytes(9).toString("base64url");
  const maxVideos = Math.max(1, Math.min(50, Math.round(params.maxVideos ?? DEFAULT_CREATOR_MAX_VIDEOS)));
  const validDays = Math.max(1, Math.min(30, Math.round(params.validDays ?? DEFAULT_CREATOR_VALID_DAYS)));

  const record: CreatorInviteRecord = {
    token,
    creatorHandle: normalizeHandle(params.creatorHandle),
    platform: "instagram",
    notes: sanitizeString(params.notes) || undefined,
    maxVideos,
    validDays,
    status: "unused",
    createdAt: new Date().toISOString(),
    createdBy: sanitizeString(params.createdBy) || "admin",
  };

  await setAppSettingFromServer(inviteKey(token), record, record.createdBy);
  await addToInviteIndex(token);
  return record;
}

export async function getCreatorInviteByToken(token: string): Promise<CreatorInviteRecord | null> {
  const cleanToken = sanitizeString(token);
  if (!cleanToken) return null;
  const raw = await getAppSettingFromServer<CreatorInviteRecord | null>(inviteKey(cleanToken), null);
  if (!raw || typeof raw !== "object" || !raw.token) return null;
  return raw;
}

export async function listCreatorInvites(): Promise<CreatorInviteRecord[]> {
  const tokens = await readInviteIndex();
  const records = await Promise.all(tokens.map((t) => getCreatorInviteByToken(t)));
  return records.filter((r): r is CreatorInviteRecord => r !== null);
}

export async function revokeCreatorInvite(token: string, updatedBy = "admin"): Promise<CreatorInviteRecord | null> {
  const invite = await getCreatorInviteByToken(token);
  if (!invite) return null;
  const updated: CreatorInviteRecord = {
    ...invite,
    status: "revoked",
  };
  await setAppSettingFromServer(inviteKey(invite.token), updated, updatedBy);
  return updated;
}

export async function getCreatorInviteGrantForUser(userId: string): Promise<CreatorInviteUserGrant | null> {
  const cleanUserId = sanitizeString(userId);
  if (!cleanUserId || cleanUserId === "anonymous") return null;
  try {
    const raw = await getAppSettingFromServer<CreatorInviteUserGrant | null>(userGrantKey(cleanUserId), null);
    if (!raw || typeof raw !== "object" || !raw.token || !raw.expiresAt) return null;
    return raw;
  } catch {
    return null;
  }
}

export function isCreatorInviteGrantActive(grant: CreatorInviteUserGrant | null): boolean {
  if (!grant || !grant.expiresAt) return false;
  return Date.parse(grant.expiresAt) > Date.now();
}

export async function getCreatorInvitePublicPreview(token: string, viewerUserId?: string) {
  const invite = await getCreatorInviteByToken(token);
  if (!invite) {
    return { valid: false as const, status: "invalid" as const };
  }

  const claimedByMe = Boolean(viewerUserId && invite.claimedByUserId === viewerUserId);
  const expired = Boolean(invite.expiresAt && Date.parse(invite.expiresAt) <= Date.now());

  return {
    valid: invite.status === "unused" || claimedByMe,
    status: invite.status,
    creatorHandle: invite.creatorHandle,
    maxVideos: invite.maxVideos,
    validDays: invite.validDays,
    claimedByMe,
    expired,
    expiresAt: claimedByMe ? invite.expiresAt : undefined,
  };
}

/**
 * Claims a single-use creator invite for an authenticated user, enforcing
 * token, account, email, and IP/device anti-bypass checks.
 */
export async function claimCreatorInvite(params: {
  token: string;
  userId: string;
  email?: string | null;
  ip?: string | null;
  deviceFingerprint?: string | null;
}): Promise<ClaimCreatorInviteResult> {
  const cleanToken = sanitizeString(params.token);
  const cleanUserId = sanitizeString(params.userId);
  if (!cleanUserId || cleanUserId === "anonymous") {
    return { ok: false, code: "AUTH_REQUIRED", error: "Please sign up or log in first to activate your creator pass." };
  }

  const invite = await getCreatorInviteByToken(cleanToken);
  if (!invite) {
    return { ok: false, code: "INVALID_TOKEN", error: "This creator invitation link is invalid or does not exist." };
  }

  if (invite.status === "revoked") {
    return { ok: false, code: "REVOKED", error: "This creator invitation link has been revoked." };
  }

  if (invite.status === "claimed") {
    if (invite.claimedByUserId === cleanUserId) {
      const existingGrant = await getCreatorInviteGrantForUser(cleanUserId);
      if (existingGrant) {
        return { ok: true, grant: existingGrant, alreadyClaimedByMe: true };
      }
    }
    return {
      ok: false,
      code: "ALREADY_CLAIMED_BY_OTHER",
      error: "This invitation link has already been claimed and cannot be shared or reused.",
    };
  }

  const existingUserGrant = await getCreatorInviteGrantForUser(cleanUserId);
  if (existingUserGrant) {
    return {
      ok: false,
      code: "USER_ALREADY_TRIALED",
      error: "Your account has already activated a creator trial pass.",
    };
  }

  const cleanEmail = sanitizeString(params.email).toLowerCase();
  const emailHash = cleanEmail ? sha256(normalizeEmailForAntiAbuse(cleanEmail)) : "";
  if (emailHash) {
    const emailGuard = await getAppSettingFromServer<GuardRecord | null>(emailGuardKey(emailHash), null);
    if (emailGuard && emailGuard.userId !== cleanUserId) {
      return {
        ok: false,
        code: "EMAIL_ALREADY_TRIALED",
        error: "A creator trial has already been activated with this email address.",
      };
    }
  }

  const cleanIp = sanitizeString(params.ip);
  const ipHash = cleanIp && cleanIp !== "unknown" ? sha256(`ip:${cleanIp}`) : "";
  const cleanFp = sanitizeString(params.deviceFingerprint);
  const deviceHash = cleanFp ? sha256(`fp:${cleanFp}`) : "";

  const guardWindowMs = 7 * 24 * 60 * 60 * 1000;
  for (const hash of [ipHash, deviceHash].filter(Boolean)) {
    const guard = await getAppSettingFromServer<GuardRecord | null>(fpGuardKey(hash), null);
    if (guard && guard.userId !== cleanUserId) {
      const ageMs = Date.now() - Date.parse(guard.claimedAt);
      if (Number.isFinite(ageMs) && ageMs < guardWindowMs) {
        return {
          ok: false,
          code: "DEVICE_OR_IP_LIMIT",
          error: "A creator trial was already activated on this device or network.",
        };
      }
    }
  }

  const now = new Date();
  const expiresAt = new Date(now.getTime() + invite.validDays * 24 * 60 * 60 * 1000);
  const claimedAtIso = now.toISOString();
  const expiresAtIso = expiresAt.toISOString();

  const updatedInvite: CreatorInviteRecord = {
    ...invite,
    status: "claimed",
    claimedByUserId: cleanUserId,
    claimedByEmail: cleanEmail || null,
    claimedAt: claimedAtIso,
    expiresAt: expiresAtIso,
    claimIpHash: ipHash || undefined,
    claimDeviceHash: deviceHash || undefined,
  };

  const userGrant: CreatorInviteUserGrant = {
    token: invite.token,
    creatorHandle: invite.creatorHandle,
    userId: cleanUserId,
    email: cleanEmail || null,
    maxVideos: invite.maxVideos,
    validDays: invite.validDays,
    claimedAt: claimedAtIso,
    expiresAt: expiresAtIso,
  };

  const guardPayload: GuardRecord = {
    userId: cleanUserId,
    token: invite.token,
    claimedAt: claimedAtIso,
  };

  await Promise.all([
    setAppSettingFromServer(inviteKey(invite.token), updatedInvite, cleanUserId),
    setAppSettingFromServer(userGrantKey(cleanUserId), userGrant, cleanUserId),
    ...(emailHash ? [setAppSettingFromServer(emailGuardKey(emailHash), guardPayload, cleanUserId)] : []),
    ...(ipHash ? [setAppSettingFromServer(fpGuardKey(ipHash), guardPayload, cleanUserId)] : []),
    ...(deviceHash ? [setAppSettingFromServer(fpGuardKey(deviceHash), guardPayload, cleanUserId)] : []),
  ]);

  return { ok: true, grant: userGrant };
}
