import { describe, expect, test } from "bun:test";
import { clearSavedDraft, readSavedDraft, writeSavedDraft, draftBelongsTo, parseDraft, serializeDraft, summarizeItemsForLog } from "../src/utils/orderDraft";
import { isSafeTrackingLocation } from "../src/lib/metaTrackingPolicy";

const id = "11111111-2222-4333-8444-555555555555";
const base = {
  draftId: id, userId: null, step: 2 as const, deliveryType: "within_city" as const,
  deliveryAddress: "House 1, Street 2, Gulberg", deliveryFromCity: "Lahore", deliveryLocation: null,
  items: [{ id: "a", itemType: "Food", itemData: { "Item Name": "Biryani", "Price (PKR)": "900" }, imageUrl: "" }],
};

describe("order started before sign-up", () => {
  test("clothing photo survives login navigation and replacing it clears the missing-photo state", () => {
    const values = new Map<string, string>();
    const previous = globalThis.localStorage;
    globalThis.localStorage = { getItem: key => values.get(key) ?? null, setItem: (key, value) => { values.set(key, value); }, removeItem: key => { values.delete(key); } } as Storage;
    try {
      const file = new File(["photo"], "dress.jpg", { type: "image/jpeg" });
      writeSavedDraft({ ...base, items: [{ ...base.items[0], itemType: "Cloth", imageFile: file, needsPhoto: true }] });
      expect(readSavedDraft()?.items[0].imageFile).toBe(file);
      expect(readSavedDraft()?.items[0].needsPhoto).toBeUndefined();
      expect(values.values().next().value).not.toContain("dress.jpg");
      const replacement = new File(["new"], "new.jpg");
      writeSavedDraft({ ...base, items: [{ ...base.items[0], itemType: "Cloth", imageFile: replacement }] });
      expect(readSavedDraft()?.items[0].imageFile).toBe(replacement);
      writeSavedDraft({ ...base, items: [{ ...base.items[0], itemType: "Cloth" }] });
      expect(readSavedDraft()?.items[0].imageFile).toBeUndefined();
      clearSavedDraft();
      expect(readSavedDraft()).toBeNull();
    } finally { globalThis.localStorage = previous; }
  });
  test("items, step and delivery details survive a login or reload", () => {
    const restored = parseDraft(serializeDraft(base, 1_000), 2_000);
    expect(restored?.items).toHaveLength(1);
    expect(restored?.items[0].itemData["Item Name"]).toBe("Biryani");
    expect(restored?.step).toBe(2);
    expect(restored?.deliveryFromCity).toBe("Lahore");
  });
  test("a saved order expires after 24 hours and damaged data is ignored", () => {
    const raw = serializeDraft(base, 0);
    expect(parseDraft(raw, 24 * 60 * 60 * 1000 + 1)).toBeNull();
    expect(parseDraft("{not json", 0)).toBeNull();
    expect(parseDraft(JSON.stringify({ v: 1, draftId: "x", items: [], savedAt: 0 }), 0)).toBeNull();
  });
  test("a photo chosen before sign-up is flagged to be added again", () => {
    const file = { name: "dress.jpg" } as unknown as File;
    const raw = serializeDraft({ ...base, items: [{ ...base.items[0], itemType: "Cloth", imageFile: file }] }, 0);
    expect(raw).not.toContain("dress.jpg");
    expect(parseDraft(raw, 0)?.items[0].needsPhoto).toBe(true);
  });
  test("a visitor's order follows them into their account, but never into someone else's", () => {
    const guest = parseDraft(serializeDraft(base, 0), 0)!;
    const owned = parseDraft(serializeDraft({ ...base, userId: "user-1" }, 0), 0)!;
    expect(draftBelongsTo(guest, "user-2")).toBe(true);
    expect(draftBelongsTo(owned, "user-1")).toBe(true);
    expect(draftBelongsTo(owned, "user-2")).toBe(false);
    expect(draftBelongsTo(owned, null)).toBe(false);
  });
});

describe("unfinished-order record", () => {
  test("keeps typed item fields but no photo paths or map points", () => {
    const [item] = summarizeItemsForLog([{ id: "a", itemType: "Cloth", itemData: { "Dress Code": "A-12" }, imageUrl: "user/photo.jpg", pickupLat: 31.5, pickupLng: 74.3 }]);
    expect(item).toEqual({ type: "Cloth", data: { "Dress Code": "A-12" }, photo: true });
    expect(JSON.stringify(item)).not.toContain("photo.jpg");
    expect(JSON.stringify(item)).not.toContain("31.5");
  });
});

describe("ad landing page", () => {
  test("is measured like the homepage, including campaign links", () => {
    expect(isSafeTrackingLocation(new URL("https://tabedaar.com/start?fbclid=abc&utm_campaign=Ad+1.3"), "", false)).toBe(true);
    expect(isSafeTrackingLocation(new URL("https://tabedaar.com/place-order"), "https://tabedaar.com/start", false)).toBe(true);
  });
});
