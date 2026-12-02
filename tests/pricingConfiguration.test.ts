import { describe, expect, test } from "bun:test";
import { getOrderPricingState, validatePricingConfiguration, withGeneratedTierLabels, type ItemPricingConfig, type ValuePricingConfig, type OrderPricingResult } from "../src/utils/pricingEngine";

const itemConfig = (): ItemPricingConfig => ({
  tiers: [
    { min_items: 1, max_items: 1, price_pkr: 500, label: "1 item" },
    { min_items: 2, max_items: 3, price_pkr: 1500, label: "2–3 items" },
    { min_items: 4, max_items: null, price_pkr: 3000, label: "4+ items" },
  ],
});

const valueConfig = (): ValuePricingConfig => ({
  minimum_order_pkr: 3500,
  tiers: [
    { min_pkr: 3500, max_pkr: 5000, price_pkr: 500, label: "" },
    { min_pkr: 5001, max_pkr: 10000, price_pkr: 800, label: "" },
    { min_pkr: 10001, max_pkr: 20000, price_pkr: 1500, label: "" },
    { min_pkr: 20001, max_pkr: null, price_pkr: 2500, label: "" },
  ],
});

const quote = (bill: number, minimum = 3500): OrderPricingResult => ({
  allowed: bill >= minimum, mechanism_type: "ORDER_VALUE_BASED", mechanism_name: "Order value",
  shopping_bill_pkr: bill, minimum_order_pkr: minimum, applied_tier: bill >= minimum ? "First tier" : null,
  service_charge_pkr: bill >= minimum ? 500 : null, initial_payable_pkr: bill >= minimum ? bill + 500 : null, message: null,
});

describe("Place Order minimum eligibility", () => {
  test("Rs. 2,500 bill is blocked with Rs. 1,000 shortfall against configured Rs. 3,500 minimum", () => {
    expect(getOrderPricingState(quote(2500), 2500, false, false)).toEqual({ canPlaceOrder: false, minimum: 3500, shortfall: 1000 });
  });
  test("uses a changed configured minimum rather than a fixed amount", () => {
    expect(getOrderPricingState(quote(4000, 5000), 4000, false, false)).toEqual({ canPlaceOrder: false, minimum: 5000, shortfall: 1000 });
  });
  test("enables submission and charges at the minimum and above it", () => {
    for (const bill of [3500, 3501, 5000]) expect(getOrderPricingState(quote(bill), bill, false, false).canPlaceOrder).toBe(true);
  });
  test("hides charges and blocks submission while quotes are pending, failed or stale", () => {
    expect(getOrderPricingState(quote(3500), 2500, false, false).canPlaceOrder).toBe(false);
    expect(getOrderPricingState(quote(3500), 3500, true, false).canPlaceOrder).toBe(false);
    expect(getOrderPricingState(quote(3500), 3500, false, true).canPlaceOrder).toBe(false);
  });
  test("item-based pricing without a minimum still requires server approval", () => {
    const itemQuote = { ...quote(1000), mechanism_type: "ITEM_BASED" as const, minimum_order_pkr: null, allowed: true };
    expect(getOrderPricingState(itemQuote, 1000, false, false).canPlaceOrder).toBe(true);
    expect(getOrderPricingState({ ...itemQuote, allowed: false }, 1000, false, false).canPlaceOrder).toBe(false);
  });
});

describe("pricing configuration validation", () => {
  test("accepts the confirmed Rs. 500 / Rs. 1,500 / Rs. 3,000 item configuration", () => {
    expect(validatePricingConfiguration("ITEM_BASED", itemConfig())).toBeNull();
  });

  test("accepts the specified Rs. 3,500 minimum and four value tiers", () => {
    expect(validatePricingConfiguration("ORDER_VALUE_BASED", valueConfig())).toBeNull();
  });

  test("rejects a gap between order-value tiers", () => {
    const config = valueConfig();
    config.tiers[1].min_pkr = 5002;
    expect(validatePricingConfiguration("ORDER_VALUE_BASED", config)).toContain("must start at Rs. 5,001");
  });

  test("rejects a first value tier that differs from the minimum order value", () => {
    const config = valueConfig();
    config.minimum_order_pkr = 3000;
    expect(validatePricingConfiguration("ORDER_VALUE_BASED", config)).toContain("must start at Rs. 3,000");
  });

  test("rejects an upper limit on the final order-value tier", () => {
    const config = valueConfig();
    config.tiers[3].max_pkr = 30000;
    expect(validatePricingConfiguration("ORDER_VALUE_BASED", config)).toBe("The final order-value tier must have no upper limit.");
  });

  test("rejects non-contiguous item tiers", () => {
    const config = itemConfig();
    config.tiers[1].min_items = 3;
    expect(validatePricingConfiguration("ITEM_BASED", config)).toBe("Item tier 2 must start at 2.");
  });

  test("requires positive whole-PKR charges", () => {
    const config = valueConfig();
    config.tiers[0].price_pkr = 500.5;
    expect(validatePricingConfiguration("ORDER_VALUE_BASED", config)).toContain("positive whole PKR");
  });

  test("generates the inclusive value labels and open final tier", () => {
    const result = withGeneratedTierLabels("ORDER_VALUE_BASED", valueConfig()) as ValuePricingConfig;
    expect(result.tiers.map((tier) => tier.label)).toEqual([
      "Rs. 3,500 – Rs. 5,000",
      "Rs. 5,001 – Rs. 10,000",
      "Rs. 10,001 – Rs. 20,000",
      "Above Rs. 20,000",
    ]);
  });
});
