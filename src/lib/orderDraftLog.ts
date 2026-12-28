import { Capacitor } from "@capacitor/core";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import type { OrderItem } from "@/components/OrderItemForm";
import { summarizeItemsForLog } from "@/utils/orderDraft";
import { getVisitAttribution } from "./siteInsights";
import { deviceType, shouldRecordInsights } from "./siteInsightsRules";

export type DraftEvent =
  | "opened" | "item_added" | "item_updated" | "item_removed" | "step_changed" | "step_blocked"
  | "login_clicked" | "account_created" | "account_failed" | "submit_failed" | "order_placed";

export interface DraftSnapshot {
  draftId: string;
  items: OrderItem[];
  shoppingBillPkr: number;
  step: 1 | 2 | 3;
  deliveryFromCity: string;
  deliveryType: string;
  addressEntered: boolean;
}

/**
 * Records what a customer did on Place Order so admins can see unfinished orders.
 * Opening the screen alone writes nothing; the record starts with the first real action.
 * Never throws and never blocks the screen.
 */
export function createDraftLogger(getSnapshot: () => DraftSnapshot | null) {
  let queue: { e: DraftEvent; d?: string; s?: number }[] = [];
  let timer: ReturnType<typeof setTimeout> | undefined;

  const send = (orderId?: string) => {
    if (timer) { clearTimeout(timer); timer = undefined; }
    try {
      const snapshot = getSnapshot();
      if (!snapshot?.draftId || queue.length === 0 || typeof window === "undefined") return;
      const native = Capacitor.isNativePlatform();
      if (!shouldRecordInsights(window.location.hostname, native)) { queue = []; return; }
      const events = queue.slice(-30);
      queue = [];
      const attribution = getVisitAttribution();
      void supabase.rpc("log_order_draft", {
        p_draft_id: snapshot.draftId,
        p_items: summarizeItemsForLog(snapshot.items) as unknown as Json,
        p_shopping_bill_pkr: Math.max(0, Math.round(snapshot.shoppingBillPkr)),
        p_step: snapshot.step,
        p_delivery_from_city: snapshot.deliveryFromCity || null,
        p_delivery_type: snapshot.deliveryType || null,
        p_address_entered: snapshot.addressEntered,
        p_events: events as unknown as Json,
        p_source: attribution.source,
        p_is_ad: attribution.isAd,
        p_campaign: attribution.campaign,
        p_device: deviceType(navigator.userAgent, window.innerWidth),
        p_platform: native ? Capacitor.getPlatform() : "web",
        p_order_id: orderId ?? null,
      }).then(() => undefined, () => undefined);
    } catch { /* logging must never affect the customer */ }
  };

  return {
    /** Queue an action; it is sent shortly after, together with the latest items and step. */
    log(event: DraftEvent, detail?: string, step?: number) {
      queue.push({ e: event, d: detail?.slice(0, 200), s: step });
      if (event === "opened") return;
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => send(), 400);
    },
    /** Send now, e.g. right after the order is saved or when the page is being left. */
    flush(orderId?: string) {
      if (queue.some(entry => entry.e !== "opened")) send(orderId);
    },
  };
}
