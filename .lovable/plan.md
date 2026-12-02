# Tier-Based Advance Payment

## 1. How it works today
- Manager prices each item, then the order can only be confirmed once a verified payment covers the full order total (enforced by the server).
- Customer uploads one payment proof at a time with a declared amount; manager verifies it; every proof is kept in the payment history.
- After the rider's purchases are verified, the server compares verified payments with goods + service charge + delivery charges. A shortfall blocks delivery until a top-up is verified; an overpayment creates a refund.
- Service charges come from the active pricing mechanism and are frozen on the order when it is placed.

## 2. What changes
```text
Customer places order (no payment)
  -> Manager prices items and confirms the agreed amount
  -> Server picks the advance tier, freezes %, advance and expected balance on the order
  -> Customer pays the advance (proof + amount)  -> Manager verifies
  -> Order becomes eligible for shopping / rider assignment
  -> Rider purchases (existing flow) -> Manager verifies final bill
  -> Server: Final amount - all verified payments = outstanding / refund
  -> Customer pays remaining -> Manager verifies
  -> Delivery allowed (existing gate; Admin override recorded with a reason)
```
- The "full payment before confirmation" rule becomes "verified advance before shopping/rider assignment" while the mechanism is on. When it is switched off, today's 100% rule applies.
- The agreed amount includes goods, service charge and delivery charges.
- If the agreed amount changes before the advance is verified, the advance request is recalculated. After that, verified payments are kept and only the outstanding balance changes.

## 3. Settings (inside the existing Pricing module)
- New "Advance Payment Settings" section: on/off switch, tier table (min, max, %), add and remove tier, save.
- Defaults: 3,500–10,000 = 30%, 10,001–20,000 = 40%, 20,001–50,000 = 50%, above 50,000 = 60%.
- Server and screen validation: no gaps or overlaps, starts at the minimum order price, last tier open-ended, 0 < % ≤ 100.
- Admin edits; Manager views only. Every change is logged with who and when.

## 4. Per-order override
- Admin only, on the Admin order page: set a custom %, reason required, logged. Customer sees the updated request. Not allowed once the advance is verified unless the new advance is still covered.

## 5. Screens
- Customer order page: before advance (total, %, pay now, remaining after shopping, explanatory message), after advance (submitted, status, verified, expected remaining), after shopping (final bill, charges, payments received, outstanding, Pay Remaining).
- Manager order page: payment summary (agreed amount, required advance, advance received, actual shopping cost, final amount, total payments, outstanding, payment stage); each verification tagged Advance / Remaining / Additional.
- Admin: settings, order payment breakdown, override, payment and configuration history; reports keep using verified amounts.
- Rider: assignment and delivery unchanged except they follow the new gates; outstanding balance is shown as a blocked reason.
- Place Order: notice explains only the advance is due after confirmation.
- Notifications: advance request and remaining-balance request reuse existing in-app/email; WhatsApp only through already-approved templates (new template wording would need Meta approval).

## 6. Payment stages
A new payment stage field on the order, derived by the server from existing fields: Not required, Awaiting advance, Advance submitted, Advance verified, Awaiting remaining, Remaining submitted, Fully paid, Refund pending, Refunded. Existing payment fields keep working.

## Technical details
- New table `advance_payment_settings` (single active row, `enabled`, `tiers jsonb`) plus `advance_payment_setting_events` audit; RLS: admin+manager read, writes only through admin RPC `update_advance_payment_settings` with `validate_advance_tiers`.
- New nullable order columns: `agreed_amount_pkr`, `advance_percent`, `advance_tier_label`, `advance_required_pkr`, `advance_override_percent`, `advance_override_reason`, `advance_override_by/at`, `payment_stage`. Old orders left null = legacy full-payment terms.
- `order_payment_proofs` gains `payment_type` (advance/remaining/additional), `payment_method`, `transaction_reference`; refunds stay in the existing refund fields. Reviewer/time already exist.
- RPCs: `calculate_advance(amount)`; `confirm_order` path freezes the advance snapshot under row lock; `admin_override_advance(order, percent, reason)`; `submit_customer_payment` and `verify_order_payment` tag type and recompute stage; `enforce_payment_before_confirm` replaced by an advance gate on rider assignment/shopping; existing delivery settlement trigger kept, plus an `admin_override_delivery(order, reason)` audited RPC.
- All amounts calculated server-side, rounded to whole rupees; audit rows go to `order_financial_events`.
- Backward compatibility: orders confirmed before release keep full-payment rules; no existing amounts rewritten.
- Tests: tier table cases from the spec (5,000→1,500 … 60,000→36,000), validation (gaps/overlaps/%), unverified payment excluded, lower/higher final bill, multiple payments, cancellation after advance (refund pending, no auto-refund), override, global change not affecting frozen orders, delivery gate, role checks, concurrent submit/verify via row locks.
