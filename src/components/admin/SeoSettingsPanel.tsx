import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Copy, ExternalLink, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import type { Json } from "@/integrations/supabase/types";
import { supabase } from "@/integrations/supabase/client";
import { SEO_SETTINGS_QUERY_KEY, useSeoSettings } from "@/hooks/useSeoSettings";
import { LOGO_IMAGES, SEO_PAGES, SHARE_IMAGES, SITE_URL, type SeoPageKey } from "@/lib/seo/defaults";
import {
  LIMITS, SOFT, absoluteUrl, buildLlmsTxt, buildSitemapXml, cleanText, defaultSeoSettings, toFormInput,
  toStoredSeoSettings, validateSeoForm, type SeoFormInput,
} from "@/lib/seo/settings";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

const RICH_RESULTS_URL = `https://search.google.com/test/rich-results?url=${encodeURIComponent(`${SITE_URL}/`)}`;
const STATIC_FILES = ["/robots.txt", "/sitemap.xml", "/llms.txt"] as const;

function Counter({ value, soft }: { value: string; soft: number }) {
  const length = cleanText(value, 10000).length;
  const over = length > soft;
  return (
    <span className={`text-xs ${over ? "text-destructive" : "text-muted-foreground"}`}>
      {length} / about {soft}{over ? " — may be cut short in search results" : ""}
    </span>
  );
}

const clip = (text: string, max: number) => (text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text);

function Previews({ path, title, description, image }: { path: string; title: string; description: string; image: string }) {
  const shownTitle = cleanText(title, LIMITS.title);
  const shownDescription = cleanText(description, LIMITS.description);
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div>
        <p className="mb-2 text-xs font-medium text-muted-foreground">Google search result preview</p>
        <div className="rounded-lg border bg-card p-4">
          <p className="truncate text-xs text-muted-foreground">tabedaar.com{path === "/" ? "" : ` › ${path.slice(1)}`}</p>
          <p className="truncate text-lg text-primary">{clip(shownTitle, 62) || "Default title will be used"}</p>
          <p className="text-sm text-muted-foreground">{clip(shownDescription, 165) || "Default description will be used"}</p>
        </div>
      </div>
      <div>
        <p className="mb-2 text-xs font-medium text-muted-foreground">Social share preview</p>
        <div className="overflow-hidden rounded-lg border bg-card">
          <img src={image} alt="Share image preview" className="aspect-[1200/630] w-full object-cover" />
          <div className="p-3">
            <p className="text-xs uppercase text-muted-foreground">tabedaar.com</p>
            <p className="truncate text-sm font-semibold">{shownTitle || "Default title will be used"}</p>
            <p className="line-clamp-2 text-xs text-muted-foreground">{shownDescription}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function FileBlock({ path, content }: { path: string; content: string | undefined }) {
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-medium">{path}</p>
        <a href={path} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm text-primary underline">
          Open <ExternalLink className="h-3 w-3" />
        </a>
      </div>
      <pre className="max-h-56 overflow-auto whitespace-pre-wrap break-words rounded-md border bg-muted p-3 text-xs">
        {content ?? "Could not read this file."}
      </pre>
    </div>
  );
}

export function SeoSettingsPanel() {
  const { settings, isLoading, isError, refetch, dataUpdatedAt } = useSeoSettings();
  const queryClient = useQueryClient();
  const [form, setForm] = useState<SeoFormInput>(() => toFormInput(settings));
  const [errors, setErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  const [baseline, setBaseline] = useState(() => JSON.stringify(toFormInput(settings)));

  // Load a fresh saved copy into the form, but never over edits that have not been saved yet.
  useEffect(() => {
    const fresh = toFormInput(settings);
    setForm((current) => (JSON.stringify(current) === baseline ? fresh : current));
    setBaseline((previous) => (JSON.stringify(form) === previous ? JSON.stringify(fresh) : previous));
  }, [dataUpdatedAt]); // eslint-disable-line react-hooks/exhaustive-deps

  const files = useQuery({
    queryKey: ["seo-static-files"],
    queryFn: async () => {
      const entries = await Promise.all(STATIC_FILES.map(async (path) => {
        const response = await fetch(path, { cache: "no-store" });
        const text = response.ok ? await response.text() : undefined;
        return [path, text && !/<html/i.test(text) ? text : undefined] as const;
      }));
      return Object.fromEntries(entries) as Record<string, string | undefined>;
    },
    staleTime: 0,
  });

  const preview = useMemo(() => validateSeoForm(form).settings, [form]);
  const llmsText = useMemo(() => buildLlmsTxt(preview), [preview]);
  const liveLlms = files.data?.["/llms.txt"];
  const llmsInSync = liveLlms !== undefined && liveLlms.trim() === llmsText.trim();

  const setPage = (key: SeoPageKey, patch: Partial<SeoFormInput["pages"][SeoPageKey]>) =>
    setForm((current) => ({ ...current, pages: { ...current.pages, [key]: { ...current.pages[key], ...patch } } }));
  const setBusiness = (patch: Partial<SeoFormInput["business"]>) =>
    setForm((current) => ({ ...current, business: { ...current.business, ...patch } }));
  const setVerification = (patch: Partial<SeoFormInput["verification"]>) =>
    setForm((current) => ({ ...current, verification: { ...current.verification, ...patch } }));

  const save = async () => {
    if (busy) return;
    const result = validateSeoForm(form);
    setErrors(result.errors);
    if (result.errors.length) { toast.error("Please fix the highlighted problems before saving."); return; }
    setBusy(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      const { error } = await supabase.from("site_settings").upsert({
        key: "seo",
        value: toStoredSeoSettings(result.settings) as Json,
        updated_by: user?.id ?? null,
        updated_at: new Date().toISOString(),
      }).select("key").single();
      if (error) throw error;
      const saved = toFormInput(result.settings);
      setForm(saved);
      setBaseline(JSON.stringify(saved));
      await queryClient.invalidateQueries({ queryKey: SEO_SETTINGS_QUERY_KEY });
      toast.success("SEO settings saved");
    } catch {
      toast.error("Could not save the SEO settings. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const copyLlms = async () => {
    try { await navigator.clipboard.writeText(llmsText); toast.success("llms.txt text copied"); }
    catch { toast.error("Could not copy. Select the text and copy it manually."); }
  };

  if (isLoading) return <p className="py-8 text-center text-muted-foreground">Loading SEO settings…</p>;

  const defaults = defaultSeoSettings();

  return (
    <section className="space-y-8">
      <div className="space-y-2">
        <h2 className="text-xl font-semibold">SEO</h2>
        <p className="text-sm text-muted-foreground">
          Control how Tabedaar.com's public pages appear in search engines. Empty fields use the built-in default. Changes show in the
          browser and to search engines that run the page; link previews in WhatsApp and similar apps always show the Home page details.
        </p>
        {isError && (
          <div role="alert" className="text-sm text-destructive">
            Could not load the saved settings, so the defaults are shown. <Button variant="outline" size="sm" onClick={() => refetch()}>Retry</Button>
          </div>
        )}
      </div>

      <div className="space-y-4">
        <h3 className="text-lg font-semibold">Page SEO</h3>
        {SEO_PAGES.map((page) => {
          const values = form.pages[page.key];
          const id = `seo-${page.key}`;
          return (
            <Card key={page.key}>
              <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3 space-y-0">
                <div>
                  <CardTitle className="text-base">{page.label}</CardTitle>
                  <CardDescription>Page address (fixed): {absoluteUrl(page.path)}</CardDescription>
                </div>
                <Button type="button" variant="outline" size="sm" onClick={() => setPage(page.key, defaults.pages[page.key])}>
                  <RotateCcw className="mr-2 h-4 w-4" /> Reset to default
                </Button>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1">
                  <Label htmlFor={`${id}-title`}>Title</Label>
                  <Input id={`${id}-title`} value={values.title} maxLength={LIMITS.title} placeholder={page.title}
                    onChange={(event) => setPage(page.key, { title: event.target.value })} />
                  <Counter value={values.title} soft={SOFT.title} />
                </div>
                <div className="space-y-1">
                  <Label htmlFor={`${id}-description`}>Description</Label>
                  <Textarea id={`${id}-description`} rows={3} value={values.description} maxLength={LIMITS.description} placeholder={page.description}
                    onChange={(event) => setPage(page.key, { description: event.target.value })} />
                  <Counter value={values.description} soft={SOFT.description} />
                </div>
                <div className="space-y-1">
                  <Label htmlFor={`${id}-image`}>Share image</Label>
                  <Select value={values.image} onValueChange={(image) => setPage(page.key, { image })}>
                    <SelectTrigger id={`${id}-image`} className="w-full sm:w-80"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {SHARE_IMAGES.map((image) => <SelectItem key={image.path} value={image.path}>{image.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <Previews path={page.path} title={values.title} description={values.description} image={preview.pages[page.key].image} />
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Business details for search engines</CardTitle>
          <CardDescription>These details are added to the Home page in a format search engines understand.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between gap-3 rounded-md border p-3">
            <Label htmlFor="seo-org-enabled">Share business details with search engines</Label>
            <Switch id="seo-org-enabled" checked={form.business.organizationEnabled} onCheckedChange={(organizationEnabled) => setBusiness({ organizationEnabled })} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1"><Label htmlFor="seo-b-name">Business name</Label>
              <Input id="seo-b-name" value={form.business.name} maxLength={LIMITS.name} onChange={(event) => setBusiness({ name: event.target.value })} /></div>
            <div className="space-y-1"><Label htmlFor="seo-b-logo">Logo</Label>
              <Select value={form.business.logo} onValueChange={(logo) => setBusiness({ logo })}>
                <SelectTrigger id="seo-b-logo"><SelectValue /></SelectTrigger>
                <SelectContent>{LOGO_IMAGES.map((image) => <SelectItem key={image.path} value={image.path}>{image.label}</SelectItem>)}</SelectContent>
              </Select></div>
            <div className="space-y-1 sm:col-span-2"><Label htmlFor="seo-b-description">Short description</Label>
              <Textarea id="seo-b-description" rows={2} value={form.business.description} maxLength={LIMITS.businessDescription} onChange={(event) => setBusiness({ description: event.target.value })} /></div>
            <div className="space-y-1"><Label htmlFor="seo-b-phone">Phone</Label>
              <Input id="seo-b-phone" value={form.business.phone} maxLength={20} onChange={(event) => setBusiness({ phone: event.target.value })} /></div>
            <div className="space-y-1"><Label htmlFor="seo-b-email">Email</Label>
              <Input id="seo-b-email" type="email" value={form.business.email} maxLength={254} onChange={(event) => setBusiness({ email: event.target.value })} /></div>
            <div className="space-y-1 sm:col-span-2"><Label htmlFor="seo-b-street">Street address</Label>
              <Input id="seo-b-street" value={form.business.streetAddress} maxLength={LIMITS.address} onChange={(event) => setBusiness({ streetAddress: event.target.value })} /></div>
            <div className="space-y-1"><Label htmlFor="seo-b-city">City</Label>
              <Input id="seo-b-city" value={form.business.city} maxLength={80} onChange={(event) => setBusiness({ city: event.target.value })} /></div>
            <div className="space-y-1"><Label htmlFor="seo-b-country">Country code</Label>
              <Input id="seo-b-country" value={form.business.country} maxLength={2} onChange={(event) => setBusiness({ country: event.target.value })} /></div>
            <div className="space-y-1 sm:col-span-2"><Label htmlFor="seo-b-social">Social profile links (one per line)</Label>
              <Textarea id="seo-b-social" rows={3} value={form.business.socialUrlsText} placeholder="https://www.facebook.com/yourpage" onChange={(event) => setBusiness({ socialUrlsText: event.target.value })} /></div>
          </div>
          <a href={RICH_RESULTS_URL} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm text-primary underline">
            Test in Google Rich Results <ExternalLink className="h-3 w-3" />
          </a>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Search engine verification</CardTitle>
          <CardDescription>
            Paste the code or the full meta tag. Because this site is drawn in the browser, verifying through your domain's DNS records in
            Search Console is more reliable than this tag.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1"><Label htmlFor="seo-v-google">Google verification code</Label>
            <Input id="seo-v-google" value={form.verification.google} maxLength={400} onChange={(event) => setVerification({ google: event.target.value })} /></div>
          <div className="space-y-1"><Label htmlFor="seo-v-bing">Bing verification code</Label>
            <Input id="seo-v-bing" value={form.verification.bing} maxLength={400} onChange={(event) => setVerification({ bing: event.target.value })} /></div>
        </CardContent>
      </Card>

      {errors.length > 0 && (
        <ul role="alert" className="list-disc space-y-1 rounded-md border border-destructive/40 bg-destructive/5 p-4 pl-8 text-sm text-destructive">
          {errors.map((error) => <li key={error}>{error}</li>)}
        </ul>
      )}
      <div className="flex justify-end">
        <Button onClick={save} loading={busy} disabled={busy}>Save SEO settings</Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">llms.txt</CardTitle>
          <CardDescription>
            A plain summary of the site for AI assistants, built from the details above. The live file is part of the website's code, so it
            only changes with a new website build and upload.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <pre className="max-h-72 overflow-auto whitespace-pre-wrap break-words rounded-md border bg-muted p-3 text-xs">{llmsText}</pre>
          <div className="flex flex-wrap items-center gap-3">
            <Button type="button" variant="outline" size="sm" onClick={copyLlms}><Copy className="mr-2 h-4 w-4" /> Copy</Button>
            {!files.isLoading && (
              <p className={`text-sm ${llmsInSync ? "text-muted-foreground" : "text-destructive"}`}>
                {llmsInSync ? "The live file matches this text." : "The live file is different from this text. It needs a code update and a new website build to match."}
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Status (read-only)</CardTitle>
          <CardDescription>These files are part of the website's code. Changing them needs a code change and a new website build and upload.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {files.isLoading ? <p className="text-sm text-muted-foreground">Loading files…</p> : (
            <>
              <FileBlock path="/robots.txt" content={files.data?.["/robots.txt"]} />
              <FileBlock path="/sitemap.xml" content={files.data?.["/sitemap.xml"]} />
              {files.data?.["/sitemap.xml"] !== undefined && files.data["/sitemap.xml"].trim() !== buildSitemapXml().trim() && (
                <p className="text-sm text-destructive">The live sitemap does not match the {SEO_PAGES.length} public pages. It needs a new website build.</p>
              )}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-medium">/llms.txt</p>
                <a href="/llms.txt" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm text-primary underline">Open <ExternalLink className="h-3 w-3" /></a>
              </div>
            </>
          )}
          <div className="space-y-2">
            <p className="font-medium">Pages search engines may list</p>
            <ul className="list-disc pl-6 text-sm text-muted-foreground">{SEO_PAGES.map((page) => <li key={page.key}>{page.label} — {page.path}</li>)}</ul>
          </div>
          <div className="space-y-2">
            <p className="font-medium">Pages hidden from search engines (noindex)</p>
            <p className="text-sm text-muted-foreground">
              Every other page: Login, Sign up, Reset password, Place Order, My Orders, Order details, Track Order, Profile, Notifications,
              the Admin, Manager and Rider areas, and any address that does not exist. This only asks search engines not to list them; these
              pages stay protected by sign-in as before.
            </p>
          </div>
        </CardContent>
      </Card>
    </section>
  );
}
