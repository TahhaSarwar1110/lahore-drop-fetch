import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { useSeoSettings } from "@/hooks/useSeoSettings";
import { applyHead, buildHead } from "@/lib/seo/settings";

/**
 * Sets the title, description, canonical, share tags and structured data for the current page.
 * Public pages use the saved SEO settings (or the code defaults); every other page is marked noindex.
 */
export function Seo() {
  const { pathname } = useLocation();
  const { settings } = useSeoSettings();
  useEffect(() => {
    applyHead(document, buildHead(pathname, settings));
  }, [pathname, settings]);
  return null;
}
