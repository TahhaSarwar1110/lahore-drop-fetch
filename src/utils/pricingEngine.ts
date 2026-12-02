import type { Json, Tables } from "@/integrations/supabase/types";

export type PricingMechanismType = "ITEM_BASED" | "ORDER_VALUE_BASED";

export interface ItemPricingTier {
  min_items: number;
  max_items: number | null;
  price_pkr: number;
  label: string;
}

export interface ItemPricingConfig {
  tiers: ItemPricingTier[];
}

export interface ValuePricingTier {
  min_pkr: number;
  max_pkr: number | null;
  price_pkr: number;
  label: string;
}

export interface ValuePricingConfig {
  minimum_order_pkr: number;
  tiers: ValuePricingTier[];
}

export type PricingConfig = ItemPricingConfig | ValuePricingConfig;

export interface PricingMechanism {
  id: string;
  mechanism_type: PricingMechanismType;
  name: string;
  is_active: boolean;
  config: PricingConfig;
  created_at: string;
  updated_at: string;
}

export interface OrderPricingResult {
  allowed: boolean;
  mechanism_type: PricingMechanismType;
  mechanism_name: string;
  shopping_bill_pkr: number;
  minimum_order_pkr: number | null;
  applied_tier: string | null;
  service_charge_pkr: number | null;
  initial_payable_pkr: number | null;
  message: string | null;
}

export const formatPkr = (amount: number): string => `Rs. ${Math.round(amount).toLocaleString("en-US")}`;

export const parsePricingMechanism = (row: Tables<"pricing_mechanisms">): PricingMechanism => ({
  ...row,
  mechanism_type: row.mechanism_type as PricingMechanismType,
  config: row.config as unknown as PricingConfig,
});

export const parseOrderPricingResult = (value: Json): OrderPricingResult => value as unknown as OrderPricingResult;

/** Presentation eligibility uses only a current, successful server quote. */
export const getOrderPricingState = (pricing: OrderPricingResult | undefined, shoppingBill: number, pending: boolean, failed: boolean) => {
  const current = !pending && !failed && pricing?.shopping_bill_pkr === shoppingBill;
  const minimum = current ? pricing?.minimum_order_pkr ?? null : null;
  const shortfall = minimum === null ? 0 : Math.max(0, minimum - shoppingBill);
  return {
    canPlaceOrder: Boolean(current && pricing?.allowed && shortfall === 0),
    minimum,
    shortfall,
  };
};

export const clonePricingConfig = <T extends PricingConfig>(config: T): T => JSON.parse(JSON.stringify(config)) as T;

export const itemTierLabel = (tier: ItemPricingTier): string => {
  if (tier.max_items === null) return `${tier.min_items}+ items`;
  if (tier.min_items === tier.max_items) return `${tier.min_items} item${tier.min_items === 1 ? "" : "s"}`;
  return `${tier.min_items}–${tier.max_items} items`;
};

export const valueTierLabel = (tier: ValuePricingTier): string => tier.max_pkr === null
  ? `Above ${formatPkr(tier.min_pkr - 1)}`
  : `${formatPkr(tier.min_pkr)} – ${formatPkr(tier.max_pkr)}`;

export const withGeneratedTierLabels = (type: PricingMechanismType, config: PricingConfig): PricingConfig => {
  if (type === "ITEM_BASED") {
    const itemConfig = config as ItemPricingConfig;
    return { tiers: itemConfig.tiers.map((tier) => ({ ...tier, label: itemTierLabel(tier) })) };
  }
  const valueConfig = config as ValuePricingConfig;
  return {
    minimum_order_pkr: valueConfig.minimum_order_pkr,
    tiers: valueConfig.tiers.map((tier) => ({ ...tier, label: valueTierLabel(tier) })),
  };
};

const isPositiveInteger = (value: number): boolean => Number.isSafeInteger(value) && value > 0;

/** Client-side form feedback only; the database repeats every validation authoritatively. */
export const validatePricingConfiguration = (type: PricingMechanismType, config: PricingConfig): string | null => {
  const expectedTiers = type === "ITEM_BASED" ? 3 : 4;
  if (config.tiers.length !== expectedTiers) return `This mechanism requires exactly ${expectedTiers} pricing tiers.`;
  let previousMaximum: number | null = null;

  if (type === "ORDER_VALUE_BASED") {
    const valueConfig = config as ValuePricingConfig;
    if (!isPositiveInteger(valueConfig.minimum_order_pkr)) return "Minimum order value must be a positive whole PKR amount.";
  }

  for (let index = 0; index < config.tiers.length; index += 1) {
    const tier = config.tiers[index];
    if (!isPositiveInteger(tier.price_pkr)) return `Tier ${index + 1} charge must be a positive whole PKR amount.`;
    const isLast = index === config.tiers.length - 1;

    if (type === "ITEM_BASED") {
      const itemTier = tier as ItemPricingTier;
      if (!isPositiveInteger(itemTier.min_items)) return `Tier ${index + 1} needs a positive whole item count.`;
      const expectedMinimum = index === 0 ? 1 : (previousMaximum ?? 0) + 1;
      if (itemTier.min_items !== expectedMinimum) return `Item tier ${index + 1} must start at ${expectedMinimum}.`;
      if (isLast) {
        if (itemTier.max_items !== null) return "The final item tier must have no upper limit.";
      } else {
        if (!isPositiveInteger(itemTier.max_items ?? 0) || (itemTier.max_items ?? 0) < itemTier.min_items) return `Item tier ${index + 1} has an invalid range.`;
        previousMaximum = itemTier.max_items;
      }
    } else {
      const valueConfig = config as ValuePricingConfig;
      const valueTier = tier as ValuePricingTier;
      if (!isPositiveInteger(valueTier.min_pkr)) return `Value tier ${index + 1} needs a positive whole PKR minimum.`;
      const expectedMinimum = index === 0 ? valueConfig.minimum_order_pkr : (previousMaximum ?? 0) + 1;
      if (valueTier.min_pkr !== expectedMinimum) return `Value tier ${index + 1} must start at ${formatPkr(expectedMinimum)}.`;
      if (isLast) {
        if (valueTier.max_pkr !== null) return "The final order-value tier must have no upper limit.";
      } else {
        if (!isPositiveInteger(valueTier.max_pkr ?? 0) || (valueTier.max_pkr ?? 0) < valueTier.min_pkr) return `Value tier ${index + 1} has an invalid range.`;
        previousMaximum = valueTier.max_pkr;
      }
    }
  }
  return null;
};

export const pricingConfigToJson = (config: PricingConfig): Json => config as unknown as Json;
