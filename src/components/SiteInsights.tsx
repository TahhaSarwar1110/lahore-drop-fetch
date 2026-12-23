import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { recordInsight, startInsightMonitors } from "@/lib/siteInsights";

/** Counts anonymous page visits and visitor experience for the admin Insights tab. */
export function SiteInsights() {
  const { pathname } = useLocation();
  useEffect(() => { recordInsight("page_view"); }, [pathname]);
  useEffect(() => startInsightMonitors(), []);
  return null;
}
