export const ATTRIBUTION_STORAGE_KEY = "nixora_ft_attribution";
export const ATTRIBUTION_COOKIE_NAME = "nixora_ft_attr";
export const VISIT_DEDUP_STORAGE_KEY = "nixora_ea_visit_dedup";
export const REG_DEDUP_STORAGE_KEY = "nixora_ea_reg_dedup";
export const AB_STORAGE_KEY = "nixora_ea_ab_variant";

export const ATTRIBUTION_RETENTION_DAYS = 90;
export const ATTRIBUTION_TTL_MS = ATTRIBUTION_RETENTION_DAYS * 24 * 60 * 60 * 1000;

export type SupportedPlatform =
  | "LinkedIn"
  | "X (Twitter)"
  | "Reddit"
  | "Hacker News"
  | "Indie Hackers"
  | "WhatsApp"
  | "Instagram"
  | "YouTube"
  | "Product Hunt"
  | "GitHub"
  | "Google"
  | "Direct"
  | (string & {});

export interface FirstTouchAttribution {
  platform: SupportedPlatform;
  medium: string;
  campaign: string;
  contentId: string;
  term: string;
  rawSource: string;
  recordedAt: number;
  expiresAt: number;
}

export interface ExperimentAssignment {
  experimentId: string;
  variant: string;
}

export interface TrackingEventPayload {
  eventType: "visitor" | "registration";
  eventId: string;
  date: string;
  timeIst: string;
  platform: SupportedPlatform;
  medium: string;
  campaign: string;
  contentId: string;
  term: string;
  experimentId: string;
  variant: string;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem?(key: string): void;
}

const PLATFORM_MAP: Record<string, { platform: SupportedPlatform; defaultMedium: string }> = {
  linkedin: { platform: "LinkedIn", defaultMedium: "social" },
  lnkd: { platform: "LinkedIn", defaultMedium: "social" },
  x: { platform: "X (Twitter)", defaultMedium: "social" },
  twitter: { platform: "X (Twitter)", defaultMedium: "social" },
  tco: { platform: "X (Twitter)", defaultMedium: "social" },
  reddit: { platform: "Reddit", defaultMedium: "community" },
  hackernews: { platform: "Hacker News", defaultMedium: "community" },
  hacker_news: { platform: "Hacker News", defaultMedium: "community" },
  "hacker-news": { platform: "Hacker News", defaultMedium: "community" },
  hn: { platform: "Hacker News", defaultMedium: "community" },
  ycombinator: { platform: "Hacker News", defaultMedium: "community" },
  indiehackers: { platform: "Indie Hackers", defaultMedium: "community" },
  indie_hackers: { platform: "Indie Hackers", defaultMedium: "community" },
  "indie-hackers": { platform: "Indie Hackers", defaultMedium: "community" },
  ih: { platform: "Indie Hackers", defaultMedium: "community" },
  whatsapp: { platform: "WhatsApp", defaultMedium: "messaging" },
  wa: { platform: "WhatsApp", defaultMedium: "messaging" },
  instagram: { platform: "Instagram", defaultMedium: "social" },
  ig: { platform: "Instagram", defaultMedium: "social" },
  youtube: { platform: "YouTube", defaultMedium: "video" },
  yt: { platform: "YouTube", defaultMedium: "video" },
  producthunt: { platform: "Product Hunt", defaultMedium: "community" },
  ph: { platform: "Product Hunt", defaultMedium: "community" },
  github: { platform: "GitHub", defaultMedium: "referral" },
  google: { platform: "Google", defaultMedium: "organic" },
  telegram: { platform: "Telegram", defaultMedium: "messaging" },
  discord: { platform: "Discord", defaultMedium: "community" },
  facebook: { platform: "Facebook", defaultMedium: "social" },
  fb: { platform: "Facebook", defaultMedium: "social" },
  newsletter: { platform: "Newsletter", defaultMedium: "email" },
  direct: { platform: "Direct", defaultMedium: "direct" },
  "(direct)": { platform: "Direct", defaultMedium: "direct" },
  none: { platform: "Direct", defaultMedium: "direct" },
};

const REFERRER_HOST_MAP: Array<{ match: RegExp; platform: SupportedPlatform; medium: string; raw: string }> = [
  { match: /(^|\.)(linkedin\.com|lnkd\.in)$/i, platform: "LinkedIn", medium: "social", raw: "linkedin" },
  { match: /(^|\.)(x\.com|twitter\.com|t\.co)$/i, platform: "X (Twitter)", medium: "social", raw: "x" },
  { match: /(^|\.)(reddit\.com|redd\.it)$/i, platform: "Reddit", medium: "community", raw: "reddit" },
  { match: /(^|\.)news\.ycombinator\.com$/i, platform: "Hacker News", medium: "community", raw: "hackernews" },
  { match: /(^|\.)indiehackers\.com$/i, platform: "Indie Hackers", medium: "community", raw: "indiehackers" },
  { match: /(^|\.)(wa\.me|whatsapp\.com|api\.whatsapp\.com|web\.whatsapp\.com)$/i, platform: "WhatsApp", medium: "messaging", raw: "whatsapp" },
  { match: /(^|\.)(instagram\.com|l\.instagram\.com)$/i, platform: "Instagram", medium: "social", raw: "instagram" },
  { match: /(^|\.)(youtube\.com|youtu\.be)$/i, platform: "YouTube", medium: "video", raw: "youtube" },
  { match: /(^|\.)producthunt\.com$/i, platform: "Product Hunt", medium: "community", raw: "producthunt" },
  { match: /(^|\.)github\.com$/i, platform: "GitHub", medium: "referral", raw: "github" },
  { match: /(^|\.)google\.[a-z.]+$/i, platform: "Google", medium: "organic", raw: "google" },
  { match: /(^|\.)(t\.me|telegram\.org)$/i, platform: "Telegram", medium: "messaging", raw: "telegram" },
  { match: /(^|\.)(discord\.com|discord\.gg)$/i, platform: "Discord", medium: "community", raw: "discord" },
  { match: /(^|\.)(facebook\.com|l\.facebook\.com|fb\.com)$/i, platform: "Facebook", medium: "social", raw: "facebook" },
];

function sanitizeToken(value: string | null | undefined, fallback = "(none)", maxLen = 100): string {
  if (!value) return fallback;
  const cleaned = value.trim().replace(/[\r\n\t]+/g, " ").slice(0, maxLen);
  return cleaned || fallback;
}

export function normalizePlatform(rawSource: string | null | undefined): {
  platform: SupportedPlatform;
  defaultMedium: string;
} {
  const cleaned = sanitizeToken(rawSource, "", 40);
  const key = cleaned.toLowerCase();
  if (!key) {
    return { platform: "Direct", defaultMedium: "direct" };
  }
  if (PLATFORM_MAP[key]) {
    return PLATFORM_MAP[key];
  }
  return { platform: cleaned, defaultMedium: "referral" };
}

export function detectReferrerSource(
  referrer: string | null | undefined,
  currentHostname = "nixora.co.in"
): { platform: SupportedPlatform; medium: string; rawSource: string } | null {
  if (!referrer) return null;
  try {
    const parsed = new URL(referrer);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
    if (!host || host === currentHostname.toLowerCase().replace(/^www\./, "") || host === "localhost" || host === "127.0.0.1") {
      return null;
    }
    for (const entry of REFERRER_HOST_MAP) {
      if (entry.match.test(host)) {
        return { platform: entry.platform, medium: entry.medium, rawSource: entry.raw };
      }
    }
    return { platform: host.slice(0, 40), medium: "referral", rawSource: host.slice(0, 80) };
  } catch {
    return null;
  }
}

export function detectUserAgentSource(
  userAgent: string | null | undefined
): { platform: SupportedPlatform; medium: string; rawSource: string } | null {
  if (!userAgent) return null;
  if (/LinkedInApp/i.test(userAgent)) {
    return { platform: "LinkedIn", medium: "social", rawSource: "linkedin_app" };
  }
  if (/Instagram/i.test(userAgent)) {
    return { platform: "Instagram", medium: "social", rawSource: "instagram_app" };
  }
  if (/FBAN|FBAV|FB_IAB/i.test(userAgent)) {
    return { platform: "Facebook", medium: "social", rawSource: "facebook_app" };
  }
  if (/Twitter/i.test(userAgent)) {
    return { platform: "X (Twitter)", medium: "social", rawSource: "twitter_app" };
  }
  return null;
}

export function isAttributionExpired(record: FirstTouchAttribution | null | undefined, now = Date.now()): boolean {
  if (!record || typeof record.expiresAt !== "number" || typeof record.recordedAt !== "number") {
    return true;
  }
  return now >= record.expiresAt;
}

export function readStoredAttribution(
  storage: StorageLike | null,
  cookieHeader = "",
  now = Date.now()
): FirstTouchAttribution | null {
  let candidate: FirstTouchAttribution | null = null;

  if (storage) {
    try {
      const raw = storage.getItem(ATTRIBUTION_STORAGE_KEY);
      if (raw) candidate = JSON.parse(raw) as FirstTouchAttribution;
    } catch {
      candidate = null;
    }
  }

  if (!candidate && cookieHeader) {
    try {
      const match = cookieHeader
        .split(";")
        .map((c) => c.trim())
        .find((c) => c.startsWith(`${ATTRIBUTION_COOKIE_NAME}=`));
      if (match) {
        const encoded = match.slice(ATTRIBUTION_COOKIE_NAME.length + 1);
        candidate = JSON.parse(decodeURIComponent(encoded)) as FirstTouchAttribution;
      }
    } catch {
      candidate = null;
    }
  }

  if (!candidate || isAttributionExpired(candidate, now)) {
    return null;
  }
  return candidate;
}

export function persistAttribution(
  record: FirstTouchAttribution,
  storage: StorageLike | null,
  setCookie?: (cookieString: string) => void
): void {
  const serialized = JSON.stringify(record);
  if (storage) {
    try {
      storage.setItem(ATTRIBUTION_STORAGE_KEY, serialized);
    } catch {
      // Ignore storage quota / privacy mode failures
    }
  }
  if (setCookie) {
    const maxAgeSec = Math.floor(ATTRIBUTION_TTL_MS / 1000);
    setCookie(
      `${ATTRIBUTION_COOKIE_NAME}=${encodeURIComponent(serialized)}; Max-Age=${maxAgeSec}; Path=/; SameSite=Lax`
    );
  }
}

/**
 * Resolves first-touch attribution according to strict first-touch rules:
 * 1. If a valid, unexpired first-touch record already exists, return it unchanged.
 *    Direct visits or subsequent visits from other platforms NEVER overwrite it.
 * 2. Otherwise, check UTM parameters first, then external referrer, else classify as Direct.
 * 3. Persist the resolved record for 90 days.
 */
export function resolveFirstTouchAttribution(options: {
  search: string;
  referrer?: string;
  userAgent?: string;
  hostname?: string;
  storage: StorageLike | null;
  cookieHeader?: string;
  setCookie?: (cookieString: string) => void;
  now?: number;
}): FirstTouchAttribution {
  const now = options.now ?? Date.now();
  const existing = readStoredAttribution(options.storage, options.cookieHeader || "", now);
  if (existing) {
    return existing;
  }

  const params = new URLSearchParams(options.search || "");
  const utmSource = params.get("utm_source");
  const utmMedium = params.get("utm_medium");
  const utmCampaign = params.get("utm_campaign");
  const utmContent = params.get("utm_content");
  const utmTerm = params.get("utm_term");

  let platform: SupportedPlatform = "Direct";
  let medium = "direct";
  let rawSource = "direct";

  if (utmSource && utmSource.trim()) {
    const normalized = normalizePlatform(utmSource);
    platform = normalized.platform;
    medium = sanitizeToken(utmMedium, normalized.defaultMedium, 60);
    rawSource = sanitizeToken(utmSource, "direct", 80).toLowerCase();
  } else {
    const refSource = detectReferrerSource(options.referrer, options.hostname);
    if (refSource) {
      platform = refSource.platform;
      medium = sanitizeToken(utmMedium, refSource.medium, 60);
      rawSource = refSource.rawSource;
    } else {
      const uaSource = detectUserAgentSource(options.userAgent);
      if (uaSource) {
        platform = uaSource.platform;
        medium = sanitizeToken(utmMedium, uaSource.medium, 60);
        rawSource = uaSource.rawSource;
      } else if (utmMedium || utmCampaign || utmContent) {
        platform = "Other / Unknown";
        medium = sanitizeToken(utmMedium, "referral", 60);
        rawSource = "utm_unknown";
      }
    }
  }

  const record: FirstTouchAttribution = {
    platform,
    medium,
    campaign: sanitizeToken(utmCampaign, "(none)", 100),
    contentId: sanitizeToken(utmContent, "(none)", 120),
    term: sanitizeToken(utmTerm, "(none)", 100),
    rawSource,
    recordedAt: now,
    expiresAt: now + ATTRIBUTION_TTL_MS,
  };

  persistAttribution(record, options.storage, options.setCookie);
  return record;
}

export function formatDateKey(now = Date.now()): string {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date(now));
  } catch {
    return new Date(now).toISOString().slice(0, 10);
  }
}

export function formatTimeIst(now = Date.now()): string {
  try {
    return (
      new Date(now).toLocaleTimeString("en-IN", {
        timeZone: "Asia/Kolkata",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      }) + " IST"
    );
  } catch {
    return new Date(now).toISOString().slice(11, 16) + " UTC";
  }
}

export function generateEventId(prefix: "visit" | "reg"): string {
  const rand =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID().slice(0, 12)
      : Math.random().toString(36).slice(2, 14);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

export function resolveExperimentAssignment(options: {
  search?: string;
  storage?: StorageLike | null;
  defaultExperimentId?: string;
  defaultVariant?: string;
}): ExperimentAssignment {
  const params = new URLSearchParams(options.search || "");
  const expFromUrl = params.get("ab_exp");
  const varFromUrl = params.get("ab_var");

  if (expFromUrl && varFromUrl) {
    const assignment = {
      experimentId: sanitizeToken(expFromUrl, "early_access_default", 60),
      variant: sanitizeToken(varFromUrl, "control", 40),
    };
    if (options.storage) {
      try {
        options.storage.setItem(AB_STORAGE_KEY, JSON.stringify(assignment));
      } catch {}
    }
    return assignment;
  }

  if (options.storage) {
    try {
      const saved = options.storage.getItem(AB_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<ExperimentAssignment>;
        if (parsed.experimentId && parsed.variant) {
          return {
            experimentId: sanitizeToken(parsed.experimentId, "early_access_default", 60),
            variant: sanitizeToken(parsed.variant, "control", 40),
          };
        }
      }
    } catch {}
  }

  return {
    experimentId: sanitizeToken(options.defaultExperimentId, "early_access_default", 60),
    variant: sanitizeToken(options.defaultVariant, "control", 40),
  };
}

export function buildTrackingPayload(options: {
  eventType: "visitor" | "registration";
  attribution: FirstTouchAttribution;
  experiment?: ExperimentAssignment;
  eventId?: string;
  now?: number;
}): TrackingEventPayload {
  const now = options.now ?? Date.now();
  const date = formatDateKey(now);
  return {
    eventType: options.eventType,
    eventId: options.eventId || generateEventId(options.eventType === "visitor" ? "visit" : "reg"),
    date,
    timeIst: formatTimeIst(now),
    platform: options.attribution.platform,
    medium: options.attribution.medium,
    campaign: options.attribution.campaign,
    contentId: options.attribution.contentId,
    term: options.attribution.term,
    experimentId: options.experiment?.experimentId || "early_access_default",
    variant: options.experiment?.variant || "control",
  };
}

export async function dispatchAnalyticsEvent(
  endpoint: string,
  payload: TrackingEventPayload,
  fetchImpl: typeof fetch = fetch
): Promise<boolean> {
  if (!endpoint) return false;
  const body = JSON.stringify(payload);

  try {
    await fetchImpl(endpoint, {
      method: "POST",
      mode: "no-cors",
      keepalive: true,
      headers: {
        "Content-Type": "text/plain;charset=utf-8",
      },
      body,
    });
    return true;
  } catch {
    return false;
  }
}

export async function trackUniqueEarlyAccessVisit(options: {
  endpoint: string;
  search: string;
  referrer?: string;
  userAgent?: string;
  hostname?: string;
  storage: StorageLike | null;
  cookieHeader?: string;
  setCookie?: (cookieString: string) => void;
  fetchImpl?: typeof fetch;
  defaultExperimentId?: string;
  defaultVariant?: string;
  now?: number;
}): Promise<{ tracked: boolean; deduplicated: boolean; payload?: TrackingEventPayload }> {
  const now = options.now ?? Date.now();
  const date = formatDateKey(now);
  const attribution = resolveFirstTouchAttribution(options);
  const experiment = resolveExperimentAssignment({
    search: options.search,
    storage: options.storage,
    defaultExperimentId: options.defaultExperimentId,
    defaultVariant: options.defaultVariant,
  });

  if (options.storage) {
    try {
      const rawDedup = options.storage.getItem(VISIT_DEDUP_STORAGE_KEY);
      if (rawDedup) {
        const parsed = JSON.parse(rawDedup) as { date?: string };
        if (parsed.date === date) {
          return { tracked: false, deduplicated: true };
        }
      }
    } catch {}
  }

  const payload = buildTrackingPayload({
    eventType: "visitor",
    attribution,
    experiment,
    now,
  });

  if (options.storage) {
    try {
      options.storage.setItem(
        VISIT_DEDUP_STORAGE_KEY,
        JSON.stringify({ date, eventId: payload.eventId })
      );
    } catch {}
  }

  const tracked = await dispatchAnalyticsEvent(options.endpoint, payload, options.fetchImpl);
  return { tracked, deduplicated: false, payload };
}

export async function trackUniqueEarlyAccessRegistration(options: {
  endpoint: string;
  search: string;
  referrer?: string;
  userAgent?: string;
  hostname?: string;
  storage: StorageLike | null;
  cookieHeader?: string;
  setCookie?: (cookieString: string) => void;
  fetchImpl?: typeof fetch;
  defaultExperimentId?: string;
  defaultVariant?: string;
  now?: number;
}): Promise<{ tracked: boolean; deduplicated: boolean; payload?: TrackingEventPayload }> {
  const now = options.now ?? Date.now();
  const attribution = resolveFirstTouchAttribution(options);
  const experiment = resolveExperimentAssignment({
    search: options.search,
    storage: options.storage,
    defaultExperimentId: options.defaultExperimentId,
    defaultVariant: options.defaultVariant,
  });

  if (options.storage) {
    try {
      const rawDedup = options.storage.getItem(REG_DEDUP_STORAGE_KEY);
      if (rawDedup) {
        const parsed = JSON.parse(rawDedup) as { registered?: boolean };
        if (parsed.registered) {
          return { tracked: false, deduplicated: true };
        }
      }
    } catch {}
  }

  const payload = buildTrackingPayload({
    eventType: "registration",
    attribution,
    experiment,
    now,
  });

  if (options.storage) {
    try {
      options.storage.setItem(
        REG_DEDUP_STORAGE_KEY,
        JSON.stringify({ registered: true, date: payload.date, eventId: payload.eventId })
      );
    } catch {}
  }

  const tracked = await dispatchAnalyticsEvent(options.endpoint, payload, options.fetchImpl);
  return { tracked, deduplicated: false, payload };
}
