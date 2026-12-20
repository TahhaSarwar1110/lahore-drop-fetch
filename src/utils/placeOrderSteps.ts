import { formatPkr } from "@/utils/pricingEngine";

export type PlaceOrderStep = 1 | 2 | 3;

export const PLACE_ORDER_STEPS = [
  { step: 1, title: "What do you need?", hint: "Add the items you want us to buy" },
  { step: 2, title: "Where should we shop and deliver?", hint: "Shopping city and delivery address" },
  { step: 3, title: "Review and place order", hint: "Check your details and estimated total" },
] as const;

export interface PlaceOrderStepState {
  itemCount: number;
  /** Known minimum order price and how far the bill is below it (0 when met or unknown). */
  minimum: number | null;
  shortfall: number;
  deliveryFromCity: string;
  deliveryAddress: string;
}

/** Why a step cannot be left yet, in the customer's words; null when it is complete. */
export const getStepBlocker = (step: PlaceOrderStep, state: PlaceOrderStepState): string | null => {
  if (step === 1) {
    if (state.itemCount === 0) return "Add at least one item to continue. Fill in the item and press “Add Item to Order”.";
    if (state.shortfall > 0 && state.minimum !== null)
      return `Minimum order price is ${formatPkr(state.minimum)}. Please add more items worth at least ${formatPkr(state.shortfall)} to continue.`;
    return null;
  }
  if (step === 2) {
    if (!state.deliveryFromCity) return "Select the city we should shop from.";
    if (state.deliveryAddress.trim().length < 10) return "Enter your complete delivery address (at least 10 characters).";
    return null;
  }
  return null;
};

/** The furthest step the customer may open: the first incomplete step at or before the target. */
export const resolveStep = (target: PlaceOrderStep, state: PlaceOrderStepState): { step: PlaceOrderStep; blocker: string | null } => {
  for (let s = 1 as PlaceOrderStep; s < target; s = (s + 1) as PlaceOrderStep) {
    const blocker = getStepBlocker(s, state);
    if (blocker) return { step: s, blocker };
  }
  return { step: target, blocker: null };
};
