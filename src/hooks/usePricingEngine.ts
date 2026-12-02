import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { parseOrderPricingResult, parsePricingMechanism } from "@/utils/pricingEngine";

const PRICING_QUERY_KEY = "pricing-mechanisms";
const ORDER_PRICING_QUERY_KEY = "order-pricing";

export function usePricingMechanisms(all = false, enabled = true) {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: [PRICING_QUERY_KEY, all ? "all" : "active"],
    enabled,
    staleTime: 0,
    refetchOnMount: "always",
    queryFn: async () => {
      let request = supabase.from("pricing_mechanisms").select("*").order("mechanism_type");
      if (!all) request = request.eq("is_active", true);
      const { data, error } = await request;
      if (error) throw error;
      return (data ?? []).map(parsePricingMechanism);
    },
  });

  useEffect(() => {
    if (!enabled) return;
    let subscribedBefore = false;
    const refresh = () => {
      void queryClient.invalidateQueries({ queryKey: [PRICING_QUERY_KEY] });
      void queryClient.invalidateQueries({ queryKey: [ORDER_PRICING_QUERY_KEY] });
    };
    const channel = supabase
      .channel(`pricing-mechanisms-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "pricing_mechanisms" }, refresh)
      .subscribe((status) => {
        if (status === "SUBSCRIBED") {
          if (subscribedBefore) refresh();
          subscribedBefore = true;
        }
      });
    window.addEventListener("focus", refresh);
    return () => {
      window.removeEventListener("focus", refresh);
      void supabase.removeChannel(channel);
    };
  }, [enabled, queryClient]);

  const mechanisms = query.data ?? [];
  return {
    ...query,
    mechanisms,
    activeMechanism: mechanisms.find((mechanism) => mechanism.is_active) ?? null,
  };
}

function useDebouncedValue<T>(value: T, delay = 250): { value: T; isCurrent: boolean } {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delay);
    return () => window.clearTimeout(timer);
  }, [delay, value]);
  return { value: debounced, isCurrent: Object.is(value, debounced) };
}

export function useOrderPricing(itemCount: number, shoppingBill: number, enabled = true) {
  // Keep identity stable across renders; a fresh object restarts the debounce forever.
  const inputs = useMemo(() => ({ itemCount, shoppingBill }), [itemCount, shoppingBill]);
  const debounced = useDebouncedValue(inputs);
  const isReady = enabled && itemCount > 0 && shoppingBill >= 0;
  const query = useQuery({
    queryKey: [ORDER_PRICING_QUERY_KEY, debounced.value.itemCount, debounced.value.shoppingBill],
    enabled: isReady && debounced.value.itemCount > 0,
    staleTime: 0,
    retry: 1,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("calculate_order_pricing", {
        p_item_count: debounced.value.itemCount,
        p_shopping_bill_pkr: debounced.value.shoppingBill,
      });
      if (error) throw error;
      return parseOrderPricingResult(data);
    },
  });
  const isCurrent = isReady && debounced.isCurrent && debounced.value.itemCount === itemCount && debounced.value.shoppingBill === shoppingBill;
  return {
    ...query,
    pricing: isCurrent ? query.data : undefined,
    isLoading: isReady && (!isCurrent || query.isLoading || query.isFetching),
  };
}
