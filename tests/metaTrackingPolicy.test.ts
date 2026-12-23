import { describe, expect, test } from "bun:test";
import { isSafeTrackingLocation, PageVisits } from "../src/lib/metaTrackingPolicy";

describe("Meta website privacy and visit reliability", () => {
  const page = new URL("https://tabedaar.com/place-order");
  test("clean signup/login arrivals permit order-page measurement", () => {
    expect(isSafeTrackingLocation(page, "https://tabedaar.com/login", false)).toBe(true);
    expect(isSafeTrackingLocation(page, "https://tabedaar.com/signup", false)).toBe(true);
  });
  test("auth, private pages and native apps stay untracked", () => {
    for (const path of ["/login", "/signup", "/reset-password", "/order-details", "/profile", "/manager"]) {
      expect(isSafeTrackingLocation(new URL(path, page), "", false)).toBe(false);
    }
    expect(isSafeTrackingLocation(page, "", true)).toBe(false);
  });
  test("sensitive URLs/referrers remain blocked", () => {
    expect(isSafeTrackingLocation(new URL("?fbclid=example", page), "", false)).toBe(true);
    expect(isSafeTrackingLocation(new URL("?email=example", page), "", false)).toBe(false);
    expect(isSafeTrackingLocation(new URL("#access_token=example", page), "", false)).toBe(false);
    expect(isSafeTrackingLocation(page, "https://tabedaar.com/login?email=example", false)).toBe(false);
    expect(isSafeTrackingLocation(page, "https://tabedaar.com/order-details", false)).toBe(false);
  });
  test("Facebook and Instagram campaign parameters and harmless redirect markers are allowed", () => {
    for (const query of [
      "?fbclid=IwTest123&utm_source=facebook&utm_medium=paid_social&utm_campaign=Tabedaar+Ad+1.3&utm_content=shopping",
      "?utm_source=instagram&utm_term=Pakistan&utm_id=123&campaign_id=456&adset_id=789&ad_id=012&placement=Instagram_Stories&site_source_name=ig",
      "?_rdc=1&_rdr#_=_",
    ]) expect(isSafeTrackingLocation(new URL(query, "https://tabedaar.com/"), "", false)).toBe(true);
  });
  test("recognized Meta redirect referrers allow safe destinations only", () => {
    const destination = new URL("https://tabedaar.com/?fbclid=test&utm_source=facebook");
    for (const host of ["l.facebook.com", "lm.facebook.com", "l.instagram.com"]) {
      const referrer = `https://${host}/l.php?u=${encodeURIComponent(destination.href)}&h=AT_test-123&e=AT_test456`;
      expect(isSafeTrackingLocation(destination, referrer, false)).toBe(true);
    }
    for (const target of ["https://tabedaar.com/?email=test", "https://tabedaar.com/profile", "https://other.example/", "https://tabedaar.com/#access_token=test"]) {
      expect(isSafeTrackingLocation(destination, `https://l.facebook.com/l.php?u=${encodeURIComponent(target)}`, false)).toBe(false);
    }
    expect(isSafeTrackingLocation(destination, "https://l.facebook.com/?unknown=test", false)).toBe(false);
  });
  test("campaign values cannot carry contact details, URLs or encoded sensitive payloads", () => {
    for (const query of ["?utm_content=test%40example.com", "?utm_term=https%3A%2F%2Fexample.com", "?utm_campaign=email%3Dtest", "?utm_content=%2540", "?access_token=test", "?unknown=test"]) {
      expect(isSafeTrackingLocation(new URL(query, page), "", false)).toBe(false);
    }
    expect(isSafeTrackingLocation(page, "https://tabedaar.com/login?utm_source=facebook", false)).toBe(true);
    expect(isSafeTrackingLocation(page, "https://tabedaar.com/order-details?utm_source=facebook", false)).toBe(false);
  });
  test("each visit reports once, including returning through an untracked page", () => {
    const visits = new PageVisits();
    visits.enter("home-1"); expect(visits.pending("home-1")).toBe(true);
    visits.mark("home-1"); visits.enter("home-1"); expect(visits.pending("home-1")).toBe(false);
    visits.enter("login"); visits.enter("home-2"); expect(visits.pending("home-2")).toBe(true);
    expect(visits.pending("home-1")).toBe(false);
  });
});