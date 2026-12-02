import { describe, expect, test } from "bun:test";
import { validatePricingConfiguration, withGeneratedTierLabels, type ItemPricingConfig, type ValuePricingConfig } from "../src/utils/pricingEngine";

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
