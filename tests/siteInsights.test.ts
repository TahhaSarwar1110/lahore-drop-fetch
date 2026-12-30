import { describe, expect, test } from "bun:test";
import { deviceType, getInsightsPeriod, insightPath, readAttribution, safeErrorMessage, shouldRecordInsights } from "../src/lib/siteInsightsRules";

describe("site insights rules", () => {
  test("staff screens are not counted and order IDs never reach the stored page", () => {
    expect(insightPath("/admin")).toBeNull();
    expect(insightPath("/manager/orders/889be4a2-553c-4d98-8167-312a710c96fc")).toBeNull();
    expect(insightPath("/orders")).toBeNull();
    expect(insightPath("/rider/order/12")).toBeNull();
    expect(insightPath("/Place-Order/")).toBe("/place-order");
    expect(insightPath("/blog/pakistani-shopping-guide")).toBe("/blog/pakistani-shopping-guide");
    expect(insightPath("/x/889be4a2-553c-4d98-8167-312a710c96fc")).toBe("/x/:id");
    expect(insightPath("/a b@c")).toBe("/other");
  });

  test("ad clicks are recognised with their campaign, ad and placement", () => {
    const tagged = readAttribution(new URL("https://tabedaar.com/?utm_source=ig&utm_medium=paid_social&utm_campaign=Overseas+Dec&utm_content=Tabedaar+Ad+1.3&placement=Instagram_Reels&fbclid=abc"), "");
    expect(tagged).toEqual({ source: "instagram", isAd: true, campaign: "Overseas Dec", content: "Tabedaar Ad 1.3", placement: "Instagram_Reels", referrerHost: null });
    const untagged = readAttribution(new URL("https://tabedaar.com/?fbclid=abc"), "https://l.facebook.com/l.php?u=x");
    expect(untagged.source).toBe("facebook");
    expect(untagged.isAd).toBe(true);
    expect(untagged.referrerHost).toBe("l.facebook.com");
  });

  test("unpaid arrivals are not counted as ads", () => {
    expect(readAttribution(new URL("https://tabedaar.com/"), "")).toMatchObject({ source: "direct", isAd: false });
    expect(readAttribution(new URL("https://tabedaar.com/"), "https://www.google.com/")).toMatchObject({ source: "google", isAd: false, referrerHost: "google.com" });
    expect(readAttribution(new URL("https://tabedaar.com/contact"), "https://tabedaar.com/")).toMatchObject({ source: "direct", referrerHost: null });
    expect(readAttribution(new URL("https://tabedaar.com/"), "", "Mozilla Instagram 300.0")).toMatchObject({ source: "instagram", isAd: false });
  });

  test("unsafe campaign text is dropped rather than stored", () => {
    const result = readAttribution(new URL("https://tabedaar.com/?utm_campaign=a%40b.com&utm_content=%3Cscript%3E"), "");
    expect(result.campaign).toBeNull();
    expect(result.content).toBeNull();
  });

  test("preview and local visits are not counted but the installed apps are", () => {
    expect(shouldRecordInsights("localhost", false)).toBe(false);
    expect(shouldRecordInsights("id-preview--dc852880.lovable.app", false)).toBe(false);
    expect(shouldRecordInsights("tabedaar.com", false)).toBe(true);
    expect(shouldRecordInsights("lahore-drop-fetch.lovable.app", false)).toBe(true);
    expect(shouldRecordInsights("localhost", true)).toBe(true);
  });

  test("error text is stripped of emails, long numbers and address parameters", () => {
    expect(safeErrorMessage("Failed for a.b@mail.com 03013267622 at https://x.com/a?token=abc")).toBe("Failed for [email] [number] at https://x.com/a");
    expect(safeErrorMessage("x".repeat(500))).toHaveLength(200);
  });

  test("Today starts at midnight in Pakistan, while other ranges stay rolling", () => {
    const now = new Date("2026-12-30T20:32:00.000Z");
    const today = getInsightsPeriod("today", now);
    expect(today.from.toISOString()).toBe("2026-12-30T19:00:00.000Z");
    expect(today.to.toISOString()).toBe(now.toISOString());
    expect(getInsightsPeriod("today", new Date("2026-12-30T18:59:00.000Z")).from.toISOString()).toBe("2026-12-29T19:00:00.000Z");
    expect(getInsightsPeriod("7", now).from.toISOString()).toBe("2026-12-23T20:32:00.000Z");
    expect(getInsightsPeriod("unknown", now).from.toISOString()).toBe("2026-11-30T20:32:00.000Z");
  });

  test("device type", () => {
    expect(deviceType("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0) Mobile", 390)).toBe("mobile");
    expect(deviceType("Mozilla/5.0 (iPad; CPU OS 17_0)", 820)).toBe("tablet");
    expect(deviceType("Mozilla/5.0 (Windows NT 10.0)", 1280)).toBe("desktop");
  });
});
