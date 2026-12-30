// Pure rules for the first-party Insights counts. Nothing here may carry customer or order identifiers.
export type InsightEvent =
  | "page_view" | "page_speed" | "error" | "signup" | "order_placed" | "whatsapp_click" | "app_open" | "app_install";

export type Attribution = {
  source: string;
  isAd: boolean;
  campaign: string | null;
  content: string | null;
  placement: string | null;
  referrerHost: string | null;
};

const STAFF_PREFIXES = ["/admin", "/manager", "/rider"];

/** Page name stored for a visit: staff screens are not counted and IDs are replaced. */
export function insightPath(pathname: string): string | null {
  const path = pathname.toLowerCase().replace(/\/+$/, "") || "/";
  if (path === "/orders" || STAFF_PREFIXES.some(prefix => path === prefix || path.startsWith(`${prefix}/`))) return null;
  const clean = path.split("/").map(part => /^(?=.*\d)[0-9a-f-]{8,}$|^\d+$/.test(part) ? ":id" : part).join("/");
  return /^\/[a-z0-9/_:-]{0,80}$/.test(clean) ? clean : "/other";
}

/** Preview and local development visits are never counted; the installed apps always are. */
export function shouldRecordInsights(hostname: string, native: boolean) {
  if (native) return true;
  return !(hostname === "localhost" || hostname === "127.0.0.1" || hostname.includes("id-preview--") ||
    hostname.endsWith("lovableproject.com") || hostname.endsWith("lovable.dev"));
}

function label(value: string | null) {
  const text = (value ?? "").trim().slice(0, 80);
  return text && /^[\p{L}\p{N} _.,+()|-]+$/u.test(text) ? text : null;
}

const HOST_SOURCES: [RegExp, string][] = [
  [/(^|\.)(facebook\.com|fb\.com|fb\.me|messenger\.com)$/, "facebook"],
  [/(^|\.)instagram\.com$/, "instagram"],
  [/(^|\.)google\.[a-z.]+$/, "google"],
  [/(^|\.)bing\.com$/, "bing"],
  [/(^|\.)(whatsapp\.com|wa\.me)$/, "whatsapp"],
  [/(^|\.)(tiktok\.com)$/, "tiktok"],
  [/(^|\.)(youtube\.com|youtu\.be)$/, "youtube"],
  [/(^|\.)(t\.co|twitter\.com|x\.com)$/, "x"],
  [/(^|\.)(chatgpt\.com|openai\.com|perplexity\.ai|gemini\.google\.com|copilot\.microsoft\.com|claude\.ai)$/, "ai assistant"],
];
const SOURCE_ALIASES: Record<string, string> = { fb: "facebook", ig: "instagram", meta: "facebook", an: "audience network" };
const PAID_MEDIUMS = new Set(["cpc", "ppc", "paid", "paidsocial", "paid_social", "paid-social", "ads", "ad", "cpm", "display"]);

/** Where a visit came from, read once from the landing address and referrer. */
export function readAttribution(url: URL, referrer: string, userAgent = ""): Attribution {
  const query = url.searchParams;
  let referrerHost: string | null = null;
  try {
    const previous = new URL(referrer);
    if (previous.host !== url.host) referrerHost = previous.hostname.replace(/^www\./, "").toLowerCase();
  } catch { /* no referrer */ }
  const tagged = label(query.get("utm_source"))?.toLowerCase() ?? null;
  const fromHost = referrerHost ? HOST_SOURCES.find(([pattern]) => pattern.test(referrerHost!))?.[1] ?? "other site" : null;
  const fromApp = /Instagram/i.test(userAgent) ? "instagram" : /FBAN|FBAV|FB_IAB/i.test(userAgent) ? "facebook" : null;
  const clickSource = query.has("gclid") ? "google" : query.has("fbclid") ? (fromHost === "instagram" || fromApp === "instagram" ? "instagram" : "facebook") : null;
  const source = (tagged && (SOURCE_ALIASES[tagged] ?? tagged)) ?? clickSource ?? fromHost ?? fromApp ?? "direct";
  const medium = (query.get("utm_medium") ?? "").trim().toLowerCase();
  const isAd = query.has("fbclid") || query.has("gclid") || PAID_MEDIUMS.has(medium) ||
    ["campaign_id", "adset_id", "ad_id"].some(key => query.has(key));
  return {
    source, isAd,
    campaign: label(query.get("utm_campaign")),
    content: label(query.get("utm_content")),
    placement: label(query.get("placement")) ?? label(query.get("site_source_name")),
    referrerHost: referrerHost && /^[a-z0-9.-]{1,80}$/.test(referrerHost) ? referrerHost : null,
  };
}

export function deviceType(userAgent: string, width: number): "mobile" | "tablet" | "desktop" {
  if (/iPad|Tablet/i.test(userAgent) || (/Android/i.test(userAgent) && !/Mobi/i.test(userAgent))) return "tablet";
  if (/Mobi|Android|iPhone|iPod/i.test(userAgent)) return "mobile";
  return width > 0 && width < 600 ? "mobile" : "desktop";
}

/** Error text kept for admins: no email addresses, long numbers or address parameters. */
export function safeErrorMessage(message: unknown) {
  return String(message ?? "Unknown error")
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, "[email]")
    .replace(/\?[^\s)'"]*/g, "")
    .replace(/\d{6,}/g, "[number]")
    .replace(/\s+/g, " ").trim().slice(0, 200) || "Unknown error";
}

export const pct = (part: number, whole: number) => whole > 0 ? Math.round((part / whole) * 100) : 0;

/** Insights periods use Pakistan's calendar day for Today; other options are rolling day windows. */
export function getInsightsPeriod(range: string, now = new Date()) {
  const to = new Date(now);
  if (range === "today") {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Karachi", year: "numeric", month: "2-digit", day: "2-digit",
    }).formatToParts(now);
    const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
    const from = new Date(Date.UTC(Number(values.year), Number(values.month) - 1, Number(values.day)) - 5 * 60 * 60 * 1000);
    return { from, to };
  }
  const days = range === "7" || range === "90" ? Number(range) : 30;
  return { from: new Date(to.getTime() - days * 86400000), to };
}
