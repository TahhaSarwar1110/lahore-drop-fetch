import { describe, expect, test } from "bun:test";
import { readFileSync } from "fs";
import { SEO_PAGES } from "../src/lib/seo/defaults";
import {
  buildHead, buildLlmsTxt, buildSitemapXml, buildStructuredData, cleanText, defaultSeoSettings, extractVerificationCode,
  resolveSeoSettings, serializeJsonLd, toFormInput, toStoredSeoSettings, validateSeoForm,
} from "../src/lib/seo/settings";

describe("SEO settings", () => {
  test("missing, empty or invalid saved values fall back to the defaults", () => {
    const defaults = defaultSeoSettings();
    expect(resolveSeoSettings(null)).toEqual(defaults);
    expect(resolveSeoSettings("broken")).toEqual(defaults);
    const resolved = resolveSeoSettings({
      pages: { home: { title: "   ", description: 5, image: "https://evil.example/x.png" }, contact: { title: "Talk to us" } },
      business: { email: "not-an-email", phone: "abc", logo: "data:image/png;base64,AAAA", socialUrls: ["javascript:alert(1)", "https://facebook.com/tabedaar"] },
      verification: { google: "<script>" },
    });
    expect(resolved.pages.home).toEqual(defaults.pages.home);
    expect(resolved.pages.contact.title).toBe("Talk to us");
    expect(resolved.business.email).toBe(defaults.business.email);
    expect(resolved.business.phone).toBe(defaults.business.phone);
    expect(resolved.business.logo).toBe(defaults.business.logo);
    expect(resolved.business.socialUrls).toEqual(["https://facebook.com/tabedaar"]);
    expect(resolved.verification.google).toBe("");
  });

  test("HTML and extra whitespace are stripped before saving", () => {
    expect(cleanText("  <b>Shop</b>   in \n Lahore <script>x</script> ", 120)).toBe("Shop in Lahore x");
  });

  test("canonical is always https://tabedaar.com + path and other pages are noindex", () => {
    const settings = defaultSeoSettings();
    for (const page of SEO_PAGES) {
      const head = buildHead(page.path, settings);
      expect(head.canonical).toBe(`https://tabedaar.com${page.path}`);
      expect(head.noindex).toBe(false);
      expect(head.title.length).toBeGreaterThan(0);
    }
    expect(buildHead("/contact/", settings).canonical).toBe("https://tabedaar.com/contact");
    for (const path of ["/login", "/signup", "/place-order", "/admin", "/manager/pricing", "/orders", "/nope"]) {
      const head = buildHead(path, settings);
      expect(head.noindex).toBe(true);
      expect(head.canonical).toBeNull();
      expect(head.jsonLd).toEqual([]);
    }
  });

  test("verification accepts a bare code or the full meta tag and rejects anything else", () => {
    expect(extractVerificationCode("abcDEF123_-+=.")).toBe("abcDEF123_-+=.");
    expect(extractVerificationCode('<meta name="google-site-verification" content="AbC123xyz_code" />')).toBe("AbC123xyz_code");
    expect(extractVerificationCode("")).toBe("");
    expect(extractVerificationCode("abc")).toBeNull();
    expect(extractVerificationCode("has space inside")).toBeNull();
    expect(extractVerificationCode('<meta content="bad code!">')).toBeNull();
    expect(extractVerificationCode("<script>alert(1)</script>")).toBeNull();
  });

  test("structured data is built from the business fields, can be switched off and cannot break out of its tag", () => {
    const settings = defaultSeoSettings();
    const [organization, website] = buildStructuredData(settings);
    expect(organization["@type"]).toBe("Organization");
    expect(organization.logo).toBe("https://tabedaar.com/apple-touch-icon.png");
    expect(website["@type"]).toBe("WebSite");
    settings.business.organizationEnabled = false;
    expect(buildStructuredData(settings).map((item) => item["@type"])).toEqual(["WebSite"]);
    expect(serializeJsonLd({ name: "</script><script>alert(1)" })).not.toContain("<");
    expect(buildHead("/", defaultSeoSettings()).jsonLd).toHaveLength(2);
    expect(buildHead("/contact", defaultSeoSettings()).jsonLd).toHaveLength(0);
  });

  test("the form rejects malformed contact details, links and codes, and saves only what differs from the defaults", () => {
    const form = toFormInput(defaultSeoSettings());
    expect(validateSeoForm(form).errors).toEqual([]);
    expect(toStoredSeoSettings(validateSeoForm(form).settings)).toEqual({ pages: {}, business: {}, verification: {} });

    form.business.email = "nope";
    form.business.socialUrlsText = "ftp://files.example\nhttps://instagram.com/tabedaar";
    form.verification.bing = "bad code";
    expect(validateSeoForm(form).errors).toHaveLength(3);

    const edited = toFormInput(defaultSeoSettings());
    edited.pages.terms.title = "  Our <i>Terms</i>  ";
    const result = validateSeoForm(edited);
    expect(result.errors).toEqual([]);
    expect(toStoredSeoSettings(result.settings)).toEqual({ pages: { terms: { title: "Our Terms" } }, business: {}, verification: {} });
  });

  test("the static sitemap, llms.txt and robots.txt match the public page list", () => {
    expect(readFileSync("public/sitemap.xml", "utf8")).toBe(buildSitemapXml());
    expect(readFileSync("public/llms.txt", "utf8")).toBe(buildLlmsTxt(defaultSeoSettings()));
    const sitemap = readFileSync("public/sitemap.xml", "utf8");
    expect(sitemap.match(/<loc>/g)).toHaveLength(SEO_PAGES.length);
    expect(sitemap).toContain("https://tabedaar.com/blog/pakistani-shopping-guide");
    for (const hidden of ["login", "signup", "admin", "manager", "order", "profile", "track"]) expect(sitemap).not.toContain(hidden);
    expect(readFileSync("public/robots.txt", "utf8")).toContain("Sitemap: https://tabedaar.com/sitemap.xml");
  });
});
