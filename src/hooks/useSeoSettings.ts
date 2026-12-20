import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { resolveSeoSettings } from "@/lib/seo/settings";

export const SEO_SETTINGS_QUERY_KEY = ["site-settings", "seo"];

/** Saved SEO settings merged over the code defaults; the defaults are used while loading or if the read fails. */
export function useSeoSettings() {
  const query = useQuery({
    queryKey: SEO_SETTINGS_QUERY_KEY,
    queryFn: async () => {
      const { data, error } = await supabase.from("site_settings").select("value").eq("key", "seo").maybeSingle();
      if (error) throw error;
      return data?.value ?? null;
    },
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });
  const settings = useMemo(() => resolveSeoSettings(query.data), [query.data]);
  return { ...query, settings };
}
