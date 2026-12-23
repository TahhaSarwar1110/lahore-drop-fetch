import { beforeAll, expect, test } from "bun:test";
import { CONSENT_KEY, NOTICE } from "../src/lib/advertisingConsent";

const stored = new Map<string, string>();
const storage = {
  getItem: (key: string) => stored.get(key) ?? null,
  setItem: (key: string, value: string) => { stored.set(key, value); },
};
const injected: { id: string; src: string; fire: (name: string) => void }[] = [];

function fakeScript() {
  const listeners: Record<string, (() => void)[]> = {};
  const script = {
    id: "",
    async: false,
    src: "",
    addEventListener: (name: string, handler: () => void) => { (listeners[name] ||= []).push(handler); },
    removeEventListener: () => {},
    remove: () => {},
    fire: (name: string) => listeners[name]?.forEach(handler => handler()),
  };
  return script;
}

let tracking: typeof import("../src/lib/googleAnalytics");
beforeAll(async () => {
  Object.assign(globalThis, {
    window: {},
    location: new URL("https://tabedaar.com/order-details"),
    document: {
      referrer: "https://tabedaar.com/login",
      getElementById: () => null,
      createElement: () => { const script = fakeScript(); injected.push(script); return script; },
      head: { appendChild: (script: { fire: (name: string) => void }) => setTimeout(() => script.fire("load"), 0) },
    },
    localStorage: storage,
    sessionStorage: storage,
    fetch: async () => new Response("h=tabedaar.com\nloc=PK"),
  });
  tracking = await import("../src/lib/googleAnalytics");
});

const commands = () => ((globalThis.window as { dataLayer?: unknown[] }).dataLayer ?? []).map(entry => Array.from(entry as ArrayLike<unknown>));

test("a refused advertising choice requests no Google code at all", async () => {
  stored.set(CONSENT_KEY, JSON.stringify({ visitor: "test", advertising: false, timestamp: "2026-12-06", region: "PK", notice: NOTICE }));
  expect(await tracking.syncGoogleAnalyticsPermission()).toBe(false);
  expect(injected).toHaveLength(0);
  expect((globalThis.window as { dataLayer?: unknown[] }).dataLayer).toBeUndefined();
  stored.delete(CONSENT_KEY);
});

test("private account routes stay untracked even with permission", async () => {
  expect(await tracking.syncGoogleAnalyticsPermission()).toBe(false);
  expect(injected).toHaveLength(0);
});

test("a safe route loads the container once with the given ID and grants consent mode", async () => {
  globalThis.location = new URL("https://tabedaar.com/place-order");
  expect(await tracking.syncGoogleAnalyticsPermission()).toBe(true);
  expect(injected).toHaveLength(1);
  expect(injected[0].src).toBe("https://www.googletagmanager.com/gtm.js?id=GTM-MDKNBD7L");
  const calls = commands();
  expect(calls.filter(call => call[0] === "js")).toHaveLength(1);
  expect(calls).toContainEqual(["consent", "update", { ad_storage: "granted", ad_user_data: "granted", ad_personalization: "granted", analytics_storage: "granted" }]);
  await tracking.syncGoogleAnalyticsPermission();
  expect(injected).toHaveLength(1);
  expect(commands().filter(call => call[0] === "js")).toHaveLength(1);
});

test("withdrawing permission denies Google storage without loading the container again", async () => {
  stored.set(CONSENT_KEY, JSON.stringify({ visitor: "test", advertising: false, timestamp: "2026-12-06", region: "PK", notice: NOTICE }));
  expect(await tracking.syncGoogleAnalyticsPermission()).toBe(false);
  expect(injected).toHaveLength(1);
  expect(commands().at(-1)).toEqual(["consent", "update", { ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied", analytics_storage: "denied" }]);
  stored.delete(CONSENT_KEY);
});

test("campaign redirect links use the same safe permission gate for Google", async () => {
  globalThis.location = new URL("https://tabedaar.com/?utm_source=facebook&utm_medium=paid_social&fbclid=test");
  globalThis.document.referrer = "https://l.facebook.com/l.php?u=" + encodeURIComponent(globalThis.location.href) + "&h=AT_test";
  expect(await tracking.syncGoogleAnalyticsPermission()).toBe(true);
  expect(injected).toHaveLength(1);
  globalThis.location = new URL("https://tabedaar.com/?utm_source=facebook&email=test");
  expect(await tracking.syncGoogleAnalyticsPermission()).toBe(false);
  expect(commands().at(-1)?.[2]).toEqual({ ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied", analytics_storage: "denied" });
});
