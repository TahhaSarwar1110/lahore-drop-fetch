# Configurable Pricing Engine — implementation plan

Planning only. No application code, database, or pricing data will change until this plan is approved.

## Current state confirmed

- `pricing_bundles` contains the existing item-capacity bundles. The browser chooses the smallest matching bundle, falling back to the largest bundle for larger orders.
- Live bundle prices are Rs. 500 for 1 item, Rs. 1,499 for up to 3 items, and Rs. 3,000 for up to 5 items (also the fallback above 5). The supplied document specifies Rs. 1,500 for 2–3 items; the plan uses Rs. 1,500 unless the open question is answered differently.
- `PlaceOrder.tsx` calculates the shopping estimate and charge in the browser, then inserts the order and its items in separate requests. The browser currently supplies the stored charge and total.
- The homepage reads active bundles directly. There is no separate cart/checkout route; the Place Order item list and summary are the cart and checkout to integrate.
- `/manager/pricing` already permits Admin and Manager through its role check and existing database policy, but Admin Dashboard has no Pricing tab. Admin order details currently has no pricing summary.
- Existing orders already store `additional_charges`, `charges_description`, and `order_total_pkr`. These values and all seven existing orders will remain unchanged.

## 1. Database configuration and immutable order snapshots

Add one migration that creates `public.pricing_mechanisms` with:

- Stable mechanism key and type: `ITEM_BASED` or `ORDER_VALUE_BASED`.
- Display name, active status, JSON configuration, created/updated timestamps.
- Exactly two seeded configurations: item-based active initially; order-value-based inactive initially.
- Item-based configuration preserves the existing capacity/fallback behavior, with the three requested prices and an open final tier for 4+ items.
- Order-value configuration starts with minimum Rs. 3,500 and inclusive tiers: 3,500–5,000 = 500; 5,001–10,000 = 800; 10,001–20,000 = 1,500; above 20,000 = 2,500.
- A uniqueness rule permitting at most one active mechanism.

Keep `pricing_bundles` and every existing row intact as legacy configuration/history. After cutover, the new mechanism table is the only source used for active pricing; no existing bundle is deleted or overwritten.

Add nullable pricing-snapshot fields to `orders` for the mechanism type/name, applied tier label, estimated shopping bill, service charge, and initial payable amount. New orders populate these atomically. Existing charges and totals are not recalculated or rewritten; older orders use a clearly labelled legacy fallback derived from their existing saved values.

## 2. Central server-side pricing and secure order placement

Create one central SQL calculation function used for both checkout previews and final order placement:

- Reads the currently active mechanism and its configuration.
- Item-based: selects the applicable item-count tier.
- Order-value-based: selects the inclusive shopping-bill tier and returns a not-allowed result below the configured minimum.
- Returns the mechanism, applied tier, shopping bill, service charge, initial payable amount, and any validation message.
- Never accepts a browser-supplied service charge as authoritative.

Add a transactional `place_order_with_pricing` RPC:

- Requires a signed-in customer or Admin and validates the submitted delivery details, active origin city, and item list.
- Derives each line estimate on the server from item unit price × quantity, using the same supported price/quantity fields as the current form.
- Calculates pricing again at submission time, rejects an ineligible order, inserts the order and all items atomically, and saves the pricing snapshot.
- Returns the persisted order only after everything succeeds. A failure leaves no partial order or item rows.
- Existing advertising, email, and WhatsApp calls remain outside the transaction and run only after successful persistence; notification failures still cannot roll back an order.

Add Admin/Manager-only RPCs for editing configurations and switching mechanisms. Activation uses a transaction lock and one atomic update, verifies exactly one active row, and prevents zero or two active mechanisms even under concurrent requests. Configuration validation requires positive charges, ordered contiguous ranges, and one unbounded final tier.

## 3. Access control and live updates

- Public visitors may read only the active mechanism for homepage pricing.
- Admin and Manager may read both configurations and use the edit/switch RPCs.
- Customers and Riders receive no configuration write privileges.
- Direct configuration mutations are not exposed to those roles; server functions verify roles again.
- The shared frontend pricing hook subscribes to configuration changes and refetches on focus/reconnect, so an Admin/Manager switch updates open homepage and checkout screens without a deployment.

## 4. Shared Pricing Management UI

Refactor `PricingManagement.tsx` into one reusable panel used by the existing manager route and a new Admin Dashboard Pricing tab—no duplicate modules.

Each mechanism gets a branded card showing its name, Active/Inactive badge, current tiers, minimum order value where applicable, Edit action, and activation control.

- Editing opens a responsive dialog with PKR inputs and clear tier boundaries.
- Switching opens a confirmation dialog naming the mechanism that will become active and the one that will become inactive.
- The active mechanism cannot simply be turned off; the user switches to the other mechanism.
- Successful saves/switches show a success notification and refresh both cards immediately.

## 5. Homepage, Place Order, and order summaries

Create a shared active-pricing hook and reusable pricing display components.

- `PricingBundles.tsx` / homepage: render only the active mechanism. Item-based shows its item tiers; order-value-based shows all four value tiers and the minimum order requirement. Inactive pricing is not shown.
- `PlaceOrder.tsx`: replace browser bundle selection with debounced calls to the central pricing function whenever items, quantities, or estimated prices change.
- Keep the existing item editor and summary layout, but clearly show Shopping Bill, Delivery & Service Charges, applied tier/mechanism, and Total Payable Now separately.
- Below the order-value minimum, show the required minimum and disable submission; no charge from the inactive mechanism is displayed.
- Submit through the transactional RPC, ignoring all browser totals. Preserve existing image handling, delivery-location behavior, operating-hours/disclaimer content, and post-save notifications.
- Existing customer, manager, rider, history, payment, and settlement screens continue to use each order’s stored financial values; they must not recalculate old orders using today’s configuration.

## 6. Admin order pricing visibility

Add a pricing card to `AdminOrderDetails.tsx` showing:

- Estimated shopping bill at placement.
- Applied pricing mechanism and tier.
- Initial service/delivery charge and initial payable amount.
- Any separately applied third-party delivery charge and the current saved totals where relevant.

Legacy orders display their existing stored charge/description and total without invented snapshot values. Admin order editing remains view-only as currently required.

## 7. Main files

- New database migration plus regenerated database types.
- New shared pricing utilities/hooks and pricing display components.
- `src/pages/manager/PricingManagement.tsx` and `src/pages/admin/AdminDashboard.tsx`.
- `src/components/PricingBundles.tsx` and `src/pages/PlaceOrder.tsx`.
- `src/pages/admin/AdminOrderDetails.tsx`.
- New focused pricing and authorization tests; existing settlement/order tests remain unchanged unless a compatibility assertion is needed.

## 8. Verification

Add SQL tests for every requested boundary: 1/2/3/4 items; Rs. 3,000 rejected; Rs. 3,500/5,000 = 500; 5,500/10,000 = 800; 10,500/20,000 = 1,500; 20,500 = 2,500.

Also test:

- Invalid/gapped tier configurations and unauthorized writes are rejected.
- Repeated and concurrent activation leaves exactly one active mechanism.
- Browser-supplied charges cannot affect a placed order; below-minimum submission fails atomically.
- Switching mechanisms changes homepage and checkout results immediately.
- Historical order values remain identical after edits and switches.
- Admin and Manager can use the same Pricing UI; Customer/Rider cannot.
- Desktop/mobile pricing cards, edit/switch dialogs, minimum-order guidance, and Admin order snapshot display.

Run the focused tests and existing relevant order/settlement suites, check the build, then exercise the central customer flow in the browser with temporary test data and remove that data afterwards. No real customer order or live pricing switch will be left behind.

## Approval gate

No implementation will start until you approve this plan. The only open product choice is whether new 2–3-item orders use the document’s Rs. 1,500 or the live bundle’s Rs. 1,499; Rs. 1,500 is the current proposed default.
