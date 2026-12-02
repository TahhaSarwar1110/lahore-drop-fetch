/**
 * Tier-based advance payment helpers. The server (advance_for_amount /
 * freeze_order_advance / derive_payment_stage) is authoritative; these mirror
 * it for display and client-side validation only.
 */
export interface AdvanceTier { min: number; max: number | null; percent: number }

export const DEFAULT_ADVANCE_TIERS: AdvanceTier[] = [
  { min: 3500, max: 10000, percent: 30 },
  { min: 10001, max: 20000, percent: 40 },
  { min: 20001, max: 50000, percent: 50 },
  { min: 50001, max: null, percent: 60 },
];

export function advanceForAmount(tiers: AdvanceTier[], amount: number) {
  if (!amount || amount <= 0 || !tiers?.length) return null;
  const sorted = [...tiers].sort((a, b) => a.min - b.min);
  let idx = 0;
  sorted.forEach((t, i) => { if (amount >= t.min) idx = i; });
  const percent = Number(sorted[idx].percent);
  return { percent, tierLabel: `Tier ${idx + 1}`, required: Math.round((amount * percent) / 100) };
}

/** Returns an error message, or null when the tiers are valid. */
export function validateAdvanceTiers(tiers: AdvanceTier[]): string | null {
  if (!tiers?.length) return "At least one advance tier is required";
  const sorted = [...tiers].sort((a, b) => a.min - b.min);
  for (let i = 0; i < sorted.length; i++) {
    const t = sorted[i];
    const n = i + 1;
    if (!Number.isInteger(t.min) || t.min < 0) return `Tier ${n} needs a minimum of 0 or more`;
    if (!(t.percent > 0 && t.percent <= 100)) return `Tier ${n} percentage must be above 0% and at most 100%`;
    if (i > 0 && t.min !== (sorted[i - 1].max as number) + 1) return `Tier ${n} must start at Rs. ${((sorted[i - 1].max as number) + 1).toLocaleString()} (no gaps or overlaps)`;
    const last = i === sorted.length - 1;
    if (!last && t.max === null) return "Only the last tier can be open-ended";
    if (last && t.max !== null) return "The last tier must have no maximum";
    if (t.max !== null && t.max < t.min) return `Tier ${n} maximum must be at least its minimum`;
  }
  return null;
}

export const PAYMENT_STAGE_LABELS: Record<string, string> = {
  not_required: "No payment due yet",
  awaiting_advance: "Awaiting advance",
  advance_submitted: "Advance submitted",
  advance_verified: "Advance verified",
  partially_paid: "Partially paid",
  awaiting_remaining: "Awaiting remaining payment",
  remaining_submitted: "Remaining payment submitted",
  fully_paid: "Fully paid",
  refund_pending: "Refund pending",
  refunded: "Refunded",
  awaiting_payment: "Awaiting payment",
  payment_submitted: "Payment submitted",
};

export const PAYMENT_TYPE_LABELS: Record<string, string> = {
  advance: "Advance", remaining: "Remaining", additional: "Additional", payment: "Payment",
};

export interface AdvanceOrderFields {
  agreed_amount_pkr?: number | null;
  advance_percent?: number | string | null;
  advance_required_pkr?: number | null;
  paid_amount_pkr?: number | null;
}

/** Amount the customer still needs to pay towards the advance (0 when covered or not applicable). */
export function advanceStillDue(o: AdvanceOrderFields): number {
  if (o.advance_required_pkr == null) return 0;
  return Math.max(0, o.advance_required_pkr - (o.paid_amount_pkr ?? 0));
}

export function expectedRemainingAfterAdvance(o: AdvanceOrderFields): number {
  if (o.agreed_amount_pkr == null) return 0;
  return Math.max(0, o.agreed_amount_pkr - Math.max(o.paid_amount_pkr ?? 0, o.advance_required_pkr ?? 0));
}
