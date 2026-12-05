import { Capacitor } from "@capacitor/core";
import { advertisingAllowed, currentAdvertisingChoice, getResolvedRegion, hasAdvertisingOptOut, resolveRegion } from "./advertisingConsent";
import { isSafeTrackingLocation } from "./metaTrackingPolicy";

export const GOOGLE_TAG_MANAGER_ID = "GTM-MDKNBD7L";
const SCRIPT_ID = "tabedaar-google-tag-manager";
const CONSENT_FIELDS = ["ad_storage", "ad_user_data", "ad_personalization", "analytics_storage"];

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

let containerRequested = false;
let containerLoaded = false;
let queueStarted = false;
let sdkReady: Promise<boolean> | undefined;
let lastSignal: "granted" | "denied" | null = null;

function canTrackPath() {
  return isSafeTrackingLocation(new URL(location.href), document.referrer, Capacitor.isNativePlatform());
}

function permittedNow() {
  return canTrackPath() && advertisingAllowed(getResolvedRegion(), currentAdvertisingChoice(), hasAdvertisingOptOut());
}

// Google's own queue: a dataLayer array plus a gtag() that forwards its arguments to it.
function initQueue() {
  const dataLayer = (window.dataLayer ||= []);
  if (!window.gtag) {
    function gtag(..._args: unknown[]) {
      // eslint-disable-next-line prefer-rest-params -- gtag.js requires the Arguments object
      dataLayer.push(arguments);
    }
    window.gtag = gtag;
  }
  if (queueStarted) return;
  queueStarted = true;
  dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
  window.gtag("js", new Date());
}

function injectContainer(): Promise<boolean> {
  if (containerRequested) return sdkReady ?? Promise.resolve(containerLoaded);
  containerRequested = true;
  const existing = document.getElementById(SCRIPT_ID);
  if (existing?.tagName === "SCRIPT") { containerLoaded = true; return Promise.resolve(true); }
  sdkReady = new Promise<boolean>(resolve => {
    const script = document.createElement("script");
    const finish = (ready: boolean) => {
      clearTimeout(timer);
      script.removeEventListener("load", loaded);
      script.removeEventListener("error", failed);
      if (!ready) { script.remove(); containerRequested = false; sdkReady = undefined; }
      else containerLoaded = true;
      resolve(ready);
    };
    const loaded = () => finish(true);
    const failed = () => finish(false);
    const timer = setTimeout(failed, 8000);
    script.addEventListener("load", loaded);
    script.addEventListener("error", failed);
    script.id = SCRIPT_ID;
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtm.js?id=${GOOGLE_TAG_MANAGER_ID}`;
    document.head.appendChild(script);
  });
  return sdkReady;
}

// Consent mode is the supported way to stop Google tags after they are already on the page.
function signal(state: "granted" | "denied") {
  if (lastSignal === state) return;
  lastSignal = state;
  window.gtag?.("consent", "update", Object.fromEntries(CONSENT_FIELDS.map(field => [field, state])));
}

export async function syncGoogleAnalyticsPermission(): Promise<boolean> {
  if (Capacitor.isNativePlatform()) return false;
  await resolveRegion();
  // Nothing Google-owned is requested until the shared advertising gate allows it.
  if (!permittedNow()) { signal("denied"); return false; }
  initQueue();
  const ready = await injectContainer();
  if (!permittedNow()) { signal("denied"); return false; }
  signal("granted");
  return ready;
}
