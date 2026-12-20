import { BUSINESS_WHATSAPP_NUMBER } from "@/utils/whatsapp";

export const SITE_URL = "https://tabedaar.com";
export const DEFAULT_SHARE_IMAGE = "/og-image.png";

/** Same-site images an admin may choose. Arbitrary URLs are never accepted. */
export const SHARE_IMAGES = [{ path: "/og-image.png", label: "Tabedaar share image (default)" }] as const;
export const LOGO_IMAGES = [
  { path: "/apple-touch-icon.png", label: "Tabedaar app icon (default)" },
  { path: "/favicon.png", label: "Tabedaar browser icon" },
] as const;

export const SEO_PAGES = [
  {
    key: "home",
    path: "/",
    label: "Home",
    title: "Tabedaar.com – Your Personal Shopper in Pakistan",
    description:
      "Your personal shopper in Pakistan. We shop anything from fashion, food, gifts to groceries and deliver straight to your loved ones.",
  },
  {
    key: "how-it-works",
    path: "/how-it-works",
    label: "How It Works",
    title: "How Tabedaar Works – Order, Pay an Advance, Get It Delivered",
    description:
      "See how Tabedaar works: tell us what you need, pay a 30%–60% advance once we confirm prices, then we shop in Lahore and deliver to your door.",
  },
  {
    key: "contact",
    path: "/contact",
    label: "Contact",
    title: "Contact Tabedaar.com – WhatsApp, Phone and Email Support",
    description:
      "Talk to the Tabedaar team on WhatsApp or email contact@tabedaar.com. We are open 9:00 AM to 6:00 PM (PKT) at IP Building, Gulberg, Lahore.",
  },
  {
    key: "shopping-guide",
    path: "/blog/pakistani-shopping-guide",
    label: "Overseas Shopping Guide",
    title: "Shopping from Pakistan: Overseas Guide – Tabedaar.com",
    description:
      "Shop from Lahore with Tabedaar, your personal shopper in Pakistan. Learn about item requests, advance payments, shopping proofs and overseas delivery.",
  },
  {
    key: "privacy",
    path: "/privacy",
    label: "Privacy Policy",
    title: "Privacy Policy – Tabedaar.com",
    description:
      "How Tabedaar.com collects, uses and protects your personal information when you place orders, make payments and use our website and apps.",
  },
  {
    key: "terms",
    path: "/terms",
    label: "Terms of Service",
    title: "Terms of Service – Tabedaar.com",
    description:
      "The terms for using Tabedaar.com's personal shopping and delivery service, including orders, payments, refunds and customer responsibilities.",
  },
  {
    key: "data-deletion",
    path: "/data-deletion",
    label: "Data Deletion",
    title: "Data Deletion – Tabedaar.com",
    description:
      "How to ask Tabedaar.com to delete your account and personal data, and how to contact us about your request.",
  },
] as const;

export type SeoPageKey = (typeof SEO_PAGES)[number]["key"];

const phoneDigits = BUSINESS_WHATSAPP_NUMBER.replace(/\D/g, "");

export const DEFAULT_BUSINESS = {
  name: "Tabedaar.com",
  description:
    "Tabedaar.com is a personal shopping and delivery service based in Lahore, Pakistan. We buy what customers ask for and deliver it to their door.",
  logo: "/apple-touch-icon.png",
  phone: `+${phoneDigits.startsWith("0") ? `92${phoneDigits.slice(1)}` : phoneDigits}`,
  email: "contact@tabedaar.com",
  streetAddress: "IP Building, Gulberg",
  city: "Lahore",
  country: "PK",
  socialUrls: [] as string[],
  organizationEnabled: true,
};

export const PRIVATE_PAGE_TITLE = "Tabedaar.com";
