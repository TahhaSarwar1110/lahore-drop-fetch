import {
  DEFAULT_BUSINESS,
  DEFAULT_SHARE_IMAGE,
  LOGO_IMAGES,
  PRIVATE_PAGE_TITLE,
  SEO_PAGES,
  SHARE_IMAGES,
  SITE_URL,
  type SeoPageKey,
} from "./defaults";

export interface SeoPageSettings { title: string; description: string; image: string }
export interface SeoBusiness {
  name: string; description: string; logo: string; phone: string; email: string;
  streetAddress: string; city: string; country: string; socialUrls: string[]; organizationEnabled: boolean;
}
export interface SeoSettings {
  pages: Record<SeoPageKey, SeoPageSettings>;
  business: SeoBusiness;
  verification: { google: string; bing: string };
}

export const LIMITS = { title: 120, description: 320, name: 100, businessDescription: 300, address: 200, socialUrls: 10 };
export const SOFT = { title: 60, description: 160 };

const VERIFICATION = /^[A-Za-z0-9_\-+=.]{6,200}$/;
const EMAIL = /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']{2,}$/;
const PHONE = /^\+?[0-9][0-9 ()-]{6,19}$/;

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/** Removes HTML and collapses whitespace so stored text is always plain. */
export function cleanText(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return value.replace(/<[^>]*>/g, " ").replace(/[<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, max).trim();
}

export function isAllowedImage(value: unknown, list: readonly { path: string }[] = SHARE_IMAGES): value is string {
  return typeof value === "string" && list.some((image) => image.path === value);
}

export function cleanSocialUrl(value: unknown): string | null {
  if (typeof value !== "string" || value.length > 300 || /[\s<>"']/.test(value.trim())) return null;
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
  } catch {
    return null;
  }
}

/** Accepts a bare code or a full <meta> tag. Returns "" for empty input and null for anything unacceptable. */
export function extractVerificationCode(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const raw = input.trim();
  if (!raw) return "";
  const code = /<meta/i.test(raw) ? (/content\s*=\s*["']([^"']*)["']/i.exec(raw)?.[1] ?? "").trim() : raw;
  return VERIFICATION.test(code) ? code : null;
}

export const absoluteUrl = (path: string) => `${SITE_URL}${path === "/" ? "/" : path}`;

export function defaultSeoSettings(): SeoSettings {
  return {
    pages: Object.fromEntries(
      SEO_PAGES.map((page) => [page.key, { title: page.title, description: page.description, image: DEFAULT_SHARE_IMAGE }]),
    ) as SeoSettings["pages"],
    business: { ...DEFAULT_BUSINESS, socialUrls: [] },
    verification: { google: "", bing: "" },
  };
}

/** Turns whatever is stored into complete, safe settings; anything missing or invalid becomes the code default. */
export function resolveSeoSettings(raw: unknown): SeoSettings {
  const settings = defaultSeoSettings();
  if (!isObject(raw)) return settings;

  const pages = isObject(raw.pages) ? raw.pages : {};
  for (const page of SEO_PAGES) {
    const saved = pages[page.key];
    if (!isObject(saved)) continue;
    const target = settings.pages[page.key];
    target.title = cleanText(saved.title, LIMITS.title) || target.title;
    target.description = cleanText(saved.description, LIMITS.description) || target.description;
    if (isAllowedImage(saved.image)) target.image = saved.image;
  }

  if (isObject(raw.business)) {
    const saved = raw.business;
    const b = settings.business;
    b.name = cleanText(saved.name, LIMITS.name) || b.name;
    b.description = cleanText(saved.description, LIMITS.businessDescription) || b.description;
    if (isAllowedImage(saved.logo, LOGO_IMAGES)) b.logo = saved.logo;
    const phone = cleanText(saved.phone, 20);
    if (PHONE.test(phone)) b.phone = phone;
    const email = cleanText(saved.email, 254);
    if (EMAIL.test(email)) b.email = email;
    b.streetAddress = cleanText(saved.streetAddress, LIMITS.address) || b.streetAddress;
    b.city = cleanText(saved.city, 80) || b.city;
    const country = cleanText(saved.country, 2).toUpperCase();
    if (/^[A-Z]{2}$/.test(country)) b.country = country;
    if (Array.isArray(saved.socialUrls)) {
      b.socialUrls = saved.socialUrls.map(cleanSocialUrl).filter((url): url is string => Boolean(url)).slice(0, LIMITS.socialUrls);
    }
    if (typeof saved.organizationEnabled === "boolean") b.organizationEnabled = saved.organizationEnabled;
  }

  if (isObject(raw.verification)) {
    settings.verification.google = extractVerificationCode(raw.verification.google) || "";
    settings.verification.bing = extractVerificationCode(raw.verification.bing) || "";
  }
  return settings;
}

export interface SeoFormInput {
  pages: Record<SeoPageKey, SeoPageSettings>;
  business: Omit<SeoBusiness, "socialUrls"> & { socialUrlsText: string };
  verification: { google: string; bing: string };
}

export function toFormInput(settings: SeoSettings): SeoFormInput {
  const { socialUrls, ...business } = settings.business;
  return {
    pages: structuredClone(settings.pages),
    business: { ...business, socialUrlsText: socialUrls.join("\n") },
    verification: { ...settings.verification },
  };
}

/** Checks what an admin typed. Blank text falls back to the default; malformed contact details and codes are rejected. */
export function validateSeoForm(input: SeoFormInput): { settings: SeoSettings; errors: string[] } {
  const errors: string[] = [];
  const b = input.business;

  const phone = cleanText(b.phone, 30);
  if (phone && !PHONE.test(phone)) errors.push("Enter a valid phone number, for example +923013267622.");
  const email = cleanText(b.email, 254);
  if (email && !EMAIL.test(email)) errors.push("Enter a valid email address.");
  const country = cleanText(b.country, 10).toUpperCase();
  if (country && !/^[A-Z]{2}$/.test(country)) errors.push("Country must be a two-letter code, for example PK.");

  const lines = b.socialUrlsText.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  if (lines.length > LIMITS.socialUrls) errors.push(`Add at most ${LIMITS.socialUrls} social profile links.`);
  const socialUrls: string[] = [];
  for (const line of lines) {
    const url = cleanSocialUrl(line);
    if (url) socialUrls.push(url);
    else errors.push(`"${line.slice(0, 60)}" is not a valid link. Social profiles must start with https:// or http://.`);
  }

  const google = extractVerificationCode(input.verification.google);
  if (google === null) errors.push("The Google verification code is not valid. Paste the code or the full meta tag from Search Console.");
  const bing = extractVerificationCode(input.verification.bing);
  if (bing === null) errors.push("The Bing verification code is not valid. Paste the code or the full meta tag from Bing Webmaster Tools.");

  const settings = resolveSeoSettings({
    pages: input.pages,
    business: { ...b, phone, email, country, socialUrls },
    verification: { google: google ?? "", bing: bing ?? "" },
  });
  return { settings, errors };
}

/** Only what differs from the defaults is saved, so later default changes still reach untouched fields. */
export function toStoredSeoSettings(settings: SeoSettings): Record<string, unknown> {
  const defaults = defaultSeoSettings();
  const diff = <T extends object>(value: T, base: T) =>
    Object.fromEntries(Object.entries(value).filter(([key, v]) => JSON.stringify(v) !== JSON.stringify((base as Record<string, unknown>)[key])));
  const pages: Record<string, unknown> = {};
  for (const page of SEO_PAGES) {
    const changed = diff(settings.pages[page.key], defaults.pages[page.key]);
    if (Object.keys(changed).length) pages[page.key] = changed;
  }
  return { pages, business: diff(settings.business, defaults.business), verification: diff(settings.verification, defaults.verification) };
}

export function getSeoPage(pathname: string) {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, "") || "/" : "/";
  return SEO_PAGES.find((page) => page.path === path) ?? null;
}

export function buildStructuredData(settings: SeoSettings): Record<string, unknown>[] {
  const b = settings.business;
  const website = { "@context": "https://schema.org", "@type": "WebSite", name: b.name, url: `${SITE_URL}/` };
  if (!b.organizationEnabled) return [website];
  const organization: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: b.name,
    url: `${SITE_URL}/`,
    logo: absoluteUrl(b.logo),
    description: b.description,
    telephone: b.phone,
    email: b.email,
    address: { "@type": "PostalAddress", streetAddress: b.streetAddress, addressLocality: b.city, addressCountry: b.country },
  };
  if (b.socialUrls.length) organization.sameAs = b.socialUrls;
  return [organization, website];
}

/** JSON for a script tag; "<" is escaped so text can never close the tag. */
export const serializeJsonLd = (data: unknown) => JSON.stringify(data).replace(/</g, "\\u003c");

export interface SeoHead {
  title: string; description: string; canonical: string | null; image: string; noindex: boolean;
  jsonLd: Record<string, unknown>[]; verification: { google: string; bing: string };
}

export function buildHead(pathname: string, settings: SeoSettings): SeoHead {
  const page = getSeoPage(pathname);
  const base = { verification: settings.verification };
  if (!page) {
    return { ...base, title: PRIVATE_PAGE_TITLE, description: settings.pages.home.description, canonical: null, image: absoluteUrl(DEFAULT_SHARE_IMAGE), noindex: true, jsonLd: [] };
  }
  const values = settings.pages[page.key];
  return {
    ...base,
    title: values.title,
    description: values.description,
    canonical: absoluteUrl(page.path),
    image: absoluteUrl(values.image),
    noindex: false,
    jsonLd: page.key === "home" ? buildStructuredData(settings) : [],
  };
}

/** Updates the existing head tags in place so there is never more than one of each. */
export function applyHead(doc: Document, head: SeoHead) {
  const setMeta = (attr: "name" | "property", key: string, content: string | null) => {
    const found = Array.from(doc.head.querySelectorAll(`meta[${attr}="${key}"]`));
    found.slice(1).forEach((el) => el.remove());
    if (!content) { found[0]?.remove(); return; }
    const el = found[0] ?? doc.head.appendChild(Object.assign(doc.createElement("meta"), {}));
    el.setAttribute(attr, key);
    el.setAttribute("content", content);
  };
  doc.title = head.title;
  setMeta("name", "description", head.description);
  setMeta("name", "robots", head.noindex ? "noindex, nofollow" : null);
  setMeta("property", "og:title", head.title);
  setMeta("property", "og:description", head.description);
  setMeta("property", "og:type", "website");
  setMeta("property", "og:url", head.canonical);
  setMeta("property", "og:image", head.image);
  setMeta("name", "twitter:title", head.title);
  setMeta("name", "twitter:description", head.description);
  setMeta("name", "twitter:image", head.image);
  setMeta("name", "google-site-verification", head.verification.google || null);
  setMeta("name", "msvalidate.01", head.verification.bing || null);

  const canonicals = Array.from(doc.head.querySelectorAll('link[rel="canonical"]'));
  canonicals.slice(1).forEach((el) => el.remove());
  if (head.canonical) {
    const link = canonicals[0] ?? doc.head.appendChild(doc.createElement("link"));
    link.setAttribute("rel", "canonical");
    link.setAttribute("href", head.canonical);
  } else canonicals[0]?.remove();

  doc.head.querySelectorAll('script[type="application/ld+json"]').forEach((el) => el.remove());
  for (const data of head.jsonLd) {
    const script = doc.createElement("script");
    script.setAttribute("type", "application/ld+json");
    script.textContent = serializeJsonLd(data);
    doc.head.appendChild(script);
  }
}

export function buildSitemapXml(): string {
  const urls = SEO_PAGES.map((page) => `  <url>\n    <loc>${absoluteUrl(page.path)}</loc>\n  </url>`).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

export function buildLlmsTxt(settings: SeoSettings): string {
  const b = settings.business;
  const pages = SEO_PAGES.map((page) => `- [${page.label}](${absoluteUrl(page.path)}): ${settings.pages[page.key].description}`).join("\n");
  return `# ${b.name}\n\n> ${b.description}\n\n## Pages\n\n${pages}\n\n## Contact\n\n- Phone / WhatsApp: ${b.phone}\n- Email: ${b.email}\n- Address: ${b.streetAddress}, ${b.city}, ${b.country}\n`;
}
