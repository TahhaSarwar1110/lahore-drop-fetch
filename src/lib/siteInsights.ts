import { Capacitor } from "@capacitor/core";
import { supabase } from "@/integrations/supabase/client";
import { getResolvedRegion } from "./advertisingConsent";
import { type Attribution, type InsightEvent, deviceType, insightPath, readAttribution, safeErrorMessage, shouldRecordInsights } from "./siteInsightsRules";

// The visit ID lives only in memory: nothing is stored on the visitor's device for website counts.
let visitId: string | undefined;
let attribution: Attribution | undefined;

function newId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, char => {
    const value = Math.floor(Math.random() * 16);
    return (char === "x" ? value : (value & 0x3) | 0x8).toString(16);
  });
}

/** Where this visit came from, read once from the address the visitor first landed on. */
export function getVisitAttribution(): Attribution {
  attribution ??= Capacitor.isNativePlatform()
    ? { source: "app", isAd: false, campaign: null, content: null, placement: null, referrerHost: null }
    : readAttribution(new URL(window.location.href), document.referrer, navigator.userAgent);
  return attribution;
}

/** Counts one anonymous event. Never throws and never blocks the screen. */
export function recordInsight(type: InsightEvent, extra: { path?: string | null; valueMs?: number; detail?: string } = {}) {
  try {
    if (typeof window === "undefined") return;
    const native = Capacitor.isNativePlatform();
    if (!shouldRecordInsights(window.location.hostname, native)) return;
    if ((navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true) return;
    const path = extra.path === undefined ? insightPath(window.location.pathname) : extra.path;
    if (!path) return;
    visitId ??= newId();
    attribution ??= native
      ? { source: "app", isAd: false, campaign: null, content: null, placement: null, referrerHost: null }
      : readAttribution(new URL(window.location.href), document.referrer, navigator.userAgent);
    void supabase.rpc("record_site_event", {
      p_visit_id: visitId,
      p_event_type: type,
      p_path: path,
      p_platform: native ? Capacitor.getPlatform() : "web",
      p_device: deviceType(navigator.userAgent, window.innerWidth),
      p_source: attribution.source,
      p_is_ad: attribution.isAd,
      p_campaign: attribution.campaign,
      p_content: attribution.content,
      p_placement: attribution.placement,
      p_referrer_host: attribution.referrerHost,
      p_country: getResolvedRegion(),
      p_value_ms: extra.valueMs === undefined ? null : Math.round(extra.valueMs),
      p_detail: extra.detail ?? null,
    }).then(() => undefined, () => undefined);
  } catch { /* counting must never affect the visitor */ }
}

const FIRST_OPEN_KEY = "tabedaar-app-first-open";

/** Starts app-open, error, loading-speed and WhatsApp-tap counting; returns a cleanup. */
export function startInsightMonitors() {
  if (typeof window === "undefined") return () => undefined;
  const native = Capacitor.isNativePlatform();
  if (native) {
    recordInsight("app_open", { path: "/" });
    try {
      if (!localStorage.getItem(FIRST_OPEN_KEY)) {
        localStorage.setItem(FIRST_OPEN_KEY, new Date().toISOString());
        recordInsight("app_install", { path: "/" });
      }
    } catch { /* storage unavailable: opening is still counted */ }
  }

  const seen = new Set<string>();
  const report = (message: unknown) => {
    const detail = safeErrorMessage(message);
    if (seen.size >= 5 || seen.has(detail) || /ResizeObserver loop/i.test(detail)) return;
    seen.add(detail);
    recordInsight("error", { path: insightPath(window.location.pathname) ?? "/staff", detail });
  };
  const onError = (event: ErrorEvent) => { if (event.message) report(event.message); };
  const onRejection = (event: PromiseRejectionEvent) => report(event.reason?.message ?? event.reason);
  const onClick = (event: MouseEvent) => {
    const link = (event.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
    if (link && /^https:\/\/(wa\.me|api\.whatsapp\.com|web\.whatsapp\.com)\//.test(link.href)) recordInsight("whatsapp_click");
  };
  window.addEventListener("error", onError);
  window.addEventListener("unhandledrejection", onRejection);
  document.addEventListener("click", onClick, true);

  // How long the first screen took to show its main content, sent once per visit.
  let observer: PerformanceObserver | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let sendSpeed = () => undefined as void;
  if (!native) {
    const landing = insightPath(window.location.pathname);
    let largest: number | undefined;
    let sent = false;
    try {
      observer = new PerformanceObserver(list => { for (const entry of list.getEntries()) largest = entry.startTime; });
      observer.observe({ type: "largest-contentful-paint", buffered: true });
    } catch { observer = undefined; }
    sendSpeed = () => {
      if (sent) return;
      const navigation = performance.getEntriesByType?.("navigation")[0] as PerformanceNavigationTiming | undefined;
      const value = largest ?? (navigation && navigation.domContentLoadedEventEnd > 0 ? navigation.domContentLoadedEventEnd : undefined);
      if (value === undefined || !landing) return;
      sent = true;
      observer?.disconnect();
      recordInsight("page_speed", { path: landing, valueMs: value });
    };
    timer = setTimeout(sendSpeed, 10000);
    document.addEventListener("visibilitychange", sendSpeed);
  }

  return () => {
    window.removeEventListener("error", onError);
    window.removeEventListener("unhandledrejection", onRejection);
    document.removeEventListener("click", onClick, true);
    document.removeEventListener("visibilitychange", sendSpeed);
    if (timer) clearTimeout(timer);
    observer?.disconnect();
  };
}
