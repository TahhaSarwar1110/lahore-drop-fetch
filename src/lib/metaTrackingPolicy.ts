const safePaths = new Set(["/", "/start", "/place-order", "/privacy", "/terms", "/contact"]);
const safeEntryPaths = new Set([...safePaths, "/login", "/signup"]);

// Only campaign metadata, never arbitrary query strings or customer identifiers.
const campaignKeys = new Set([
  "fbclid", "utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "utm_id",
  "campaign_id", "adset_id", "ad_id", "placement", "site_source_name",
]);
const redirectHosts = new Set(["l.facebook.com", "lm.facebook.com", "l.instagram.com"]);

function safeCampaignValue(value: string) {
  // Reject URLs, email addresses, control characters and nested/encoded payloads.
  return value.length <= 512 && /^[\p{L}\p{N} _.,+()\-]*$/u.test(value);
}

function safeQuery(url: URL) {
  return [...url.searchParams].every(([key, value]) =>
    campaignKeys.has(key) ? safeCampaignValue(value) :
      (key === "_rdc" || key === "_rdr") && (value === "" || value === "1"));
}

function safeFragment(url: URL) { return !url.hash || url.hash === "#_=_"; }

function safeRedirectReferrer(previous: URL, destination: URL) {
  if (previous.protocol !== "https:" || !redirectHosts.has(previous.hostname) || previous.hash || previous.username || previous.password) return false;
  if (!["/", "/l.php"].includes(previous.pathname)) return false;
  return [...previous.searchParams].every(([key, value]) => {
    if (key === "u") {
      try {
        const target = new URL(value);
        return target.origin === destination.origin && safePaths.has(target.pathname) && safeQuery(target) && safeFragment(target);
      } catch { return false; }
    }
    return ["h", "e"].includes(key) ? safeCampaignValue(value) :
      (campaignKeys.has(key) && safeCampaignValue(value)) ||
      ((key === "_rdc" || key === "_rdr") && (value === "" || value === "1"));
  });
}

export function isSafeTrackingLocation(url: URL, referrer: string, native: boolean) {
  if (native || !safePaths.has(url.pathname) || !safeFragment(url) || !safeQuery(url)) return false;
  if (!referrer) return true;
  try {
    const previous = new URL(referrer);
    if (redirectHosts.has(previous.hostname)) return safeRedirectReferrer(previous, url);
    return safeQuery(previous) && safeFragment(previous) && (previous.origin !== url.origin || safeEntryPaths.has(previous.pathname));
  } catch { return false; }
}

// A visit is different from a pathname: returning from an excluded page is a new visit.
export class PageVisits {
  private current = "";
  private sent = false;
  enter(key: string) {
    if (this.current !== key) { this.current = key; this.sent = false; }
  }
  pending(key: string) { return this.current === key && !this.sent; }
  mark(key: string) { if (this.current === key) this.sent = true; }
}