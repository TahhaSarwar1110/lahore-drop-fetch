import type { OrderItem } from "@/components/OrderItemForm";

/** Unfinished Place Order work kept on the customer's own device so a login or reload does not lose it. */
export const ORDER_DRAFT_KEY = "tabedaar-order-draft";
const DRAFT_LIFETIME_MS = 24 * 60 * 60 * 1000;
// Files cannot be JSON-serialized. Keep the current draft's files across SPA login navigation,
// without putting photos in browser storage or exposing them to the activity logger.
let pendingPhotos: { draftId: string; files: Map<string, File> } | null = null;

export type DraftDeliveryType = "within_city" | "out_of_city" | "out_of_country";
const DELIVERY_TYPES: DraftDeliveryType[] = ["within_city", "out_of_city", "out_of_country"];

export interface SavedOrderDraft {
  v: 1;
  draftId: string;
  /** Account the draft was written under; null while the visitor has no account. */
  userId: string | null;
  items: OrderItem[];
  step: 1 | 2 | 3;
  deliveryType: DraftDeliveryType;
  deliveryAddress: string;
  deliveryFromCity: string;
  deliveryLocation: { lat: number; lng: number } | null;
  savedAt: number;
}

export function newDraftId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, char => {
    const value = Math.floor(Math.random() * 16);
    return (char === "x" ? value : (value & 0x3) | 0x8).toString(16);
  });
}

/** Photos chosen before sign-up exist only in memory, so a saved item remembers that its photo must be added again. */
export function serializeDraft(draft: Omit<SavedOrderDraft, "v" | "savedAt">, now = Date.now()): string {
  const items = draft.items.map(({ imageFile, ...item }) => ({
    ...item,
    needsPhoto: (!!imageFile && !item.imageUrl) || !!item.needsPhoto || undefined,
  }));
  return JSON.stringify({ ...draft, items, v: 1, savedAt: now });
}

const isText = (value: unknown): value is string => typeof value === "string";

export function parseDraft(raw: string | null, now = Date.now()): SavedOrderDraft | null {
  if (!raw) return null;
  try {
    const data = JSON.parse(raw);
    if (!data || data.v !== 1 || !isText(data.draftId) || !/^[0-9a-f-]{36}$/i.test(data.draftId)) return null;
    if (typeof data.savedAt !== "number" || now - data.savedAt > DRAFT_LIFETIME_MS || data.savedAt > now + 60_000) return null;
    if (!Array.isArray(data.items)) return null;
    const items: OrderItem[] = data.items
      .filter((item: unknown): item is Record<string, unknown> => !!item && typeof item === "object")
      .filter((item: Record<string, unknown>) => isText(item.id) && isText(item.itemType) && !!item.itemData && typeof item.itemData === "object")
      .slice(0, 40)
      .map((item: Record<string, unknown>) => ({
        id: item.id as string,
        itemType: item.itemType as string,
        itemData: Object.fromEntries(Object.entries(item.itemData as Record<string, unknown>).filter(([, value]) => isText(value))) as Record<string, string>,
        imageUrl: isText(item.imageUrl) ? item.imageUrl : "",
        pickupLat: typeof item.pickupLat === "number" ? item.pickupLat : undefined,
        pickupLng: typeof item.pickupLng === "number" ? item.pickupLng : undefined,
        needsPhoto: item.needsPhoto === true ? true : undefined,
      }));
    const location = data.deliveryLocation;
    return {
      v: 1,
      draftId: data.draftId,
      userId: isText(data.userId) ? data.userId : null,
      items,
      step: data.step === 2 || data.step === 3 ? data.step : 1,
      deliveryType: DELIVERY_TYPES.includes(data.deliveryType) ? data.deliveryType : "within_city",
      deliveryAddress: isText(data.deliveryAddress) ? data.deliveryAddress.slice(0, 500) : "",
      deliveryFromCity: isText(data.deliveryFromCity) ? data.deliveryFromCity.slice(0, 80) : "",
      deliveryLocation: location && typeof location.lat === "number" && typeof location.lng === "number" ? { lat: location.lat, lng: location.lng } : null,
      savedAt: data.savedAt,
    };
  } catch { return null; }
}

/** A draft written under one account is never shown to a different account on the same device. */
export const draftBelongsTo = (draft: SavedOrderDraft, userId: string | null) => !draft.userId || draft.userId === userId;

export function readSavedDraft(): SavedOrderDraft | null {
  try {
    const draft = parseDraft(localStorage.getItem(ORDER_DRAFT_KEY));
    if (draft && pendingPhotos?.draftId === draft.draftId) {
      draft.items = draft.items.map(item => {
        const file = pendingPhotos!.files.get(item.id);
        return file && !item.imageUrl ? { ...item, imageFile: file, needsPhoto: undefined } : item;
      });
    }
    return draft;
  } catch { return null; }
}
export function writeSavedDraft(draft: Omit<SavedOrderDraft, "v" | "savedAt">) {
  pendingPhotos = { draftId: draft.draftId, files: new Map(draft.items.filter(item => item.imageFile && !item.imageUrl).map(item => [item.id, item.imageFile!])) };
  try { localStorage.setItem(ORDER_DRAFT_KEY, serializeDraft(draft)); } catch { /* storage unavailable */ }
}
export function clearSavedDraft() {
  pendingPhotos = null;
  try { localStorage.removeItem(ORDER_DRAFT_KEY); } catch { /* storage unavailable */ }
}
/** Where a customer lands after logging in: back to the order they had started, if any. */
export const customerLandingPath = () => ((readSavedDraft()?.items.length ?? 0) > 0 ? "/place-order" : "/");

/** Item content kept in the admin's unfinished-order record: typed fields only, never photos or map points. */
export function summarizeItemsForLog(items: OrderItem[]) {
  return items.slice(0, 40).map(item => ({
    type: item.itemType.slice(0, 40),
    data: Object.fromEntries(Object.entries(item.itemData).slice(0, 20).map(([key, value]) => [key.slice(0, 60), String(value).slice(0, 300)])),
    photo: !!(item.imageUrl || item.imageFile),
  }));
}
