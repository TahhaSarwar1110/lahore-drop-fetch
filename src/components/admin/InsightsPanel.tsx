import { useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Area, AreaChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AlertTriangle, Eye, Gauge, LogOut, Megaphone, ShoppingBag, Smartphone, UserPlus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { KPICard } from "@/components/admin/reports/KPICard";
import { ChartCard } from "@/components/admin/reports/ChartCard";
import { getInsightsPeriod, pct } from "@/lib/siteInsightsRules";

type Funnel = { visits: number; saw_signup: number; signups: number; saw_order: number; orders: number };
type Insights = {
  totals: { visits: number; ad_visits: number; page_views: number; bounces: number; signups: number; orders: number; whatsapp_clicks: number };
  records: { accounts_created: number; orders_saved: number };
  funnel: Funnel;
  ad_funnel: Funnel;
  daily: { day: string; visits: number; ad_visits: number; app_opens: number }[];
  sources: { source: string; visits: number; ad_visits: number; bounces: number; signups: number; orders: number }[];
  campaigns: { source: string; campaign: string | null; content: string | null; placement: string | null; visits: number; bounces: number; saw_signup: number; signups: number; orders: number }[];
  pages: { path: string; views: number; visits: number; landings: number; landing_bounces: number; load_ms: number | null; errors: number }[];
  speed: { measured: number; p75_ms: number | null; fast: number; slow: number };
  devices: { device: string; visits: number }[];
  countries: { country: string; visits: number }[];
  app: { platform: string; installs: number; opens: number }[];
  errors: { message: string | null; path: string; platform: string; count: number; visits: number; last_seen: string }[];
};

const RANGES = ["today", "7", "30", "90"];
const seconds = (ms: number | null | undefined) => ms == null ? "—" : `${(ms / 1000).toFixed(1)} s`;
const title = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
const speedLabel = (ms: number | null | undefined) => ms == null ? "Not measured yet" : ms <= 2500 ? "Fast" : ms <= 4000 ? "Needs improvement" : "Slow";

function FunnelSteps({ heading, data }: { heading: string; data: Funnel }) {
  const steps = [
    ["Visited the website", data.visits],
    ["Opened Sign Up", data.saw_signup],
    ["Created an account", data.signups],
    ["Opened Place Order", data.saw_order],
    ["Placed an order", data.orders],
  ] as const;
  return (
    <div className="space-y-3">
      <h4 className="font-medium text-foreground">{heading}</h4>
      {steps.map(([name, count]) => (
        <div key={name} className="space-y-1">
          <div className="flex justify-between gap-3 text-sm">
            <span>{name}</span>
            <span className="font-medium tabular-nums">{count} <span className="text-muted-foreground">({pct(count, data.visits)}%)</span></span>
          </div>
          <div className="h-2 rounded-full bg-muted">
            <div className="h-2 rounded-full bg-primary" style={{ width: `${Math.min(100, pct(count, data.visits))}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}

export function InsightsPanel() {
  const [params, setParams] = useSearchParams();
  const range = RANGES.includes(params.get("insights") ?? "") ? params.get("insights")! : "30";
  const insights = useQuery({
    queryKey: ["site-insights", range],
    queryFn: async () => {
      const { from, to } = getInsightsPeriod(range);
      const { data, error } = await supabase.rpc("get_site_insights", { p_from: from.toISOString(), p_to: to.toISOString() });
      if (error) throw error;
      return data as unknown as Insights;
    },
  });
  const data = insights.data;
  const daily = useMemo(() => (data?.daily ?? []).map(row => ({
    ...row,
    label: new Date(`${row.day}T00:00:00`).toLocaleDateString(undefined, { day: "numeric", month: "short" }),
  })), [data]);
  const appInstalls = (data?.app ?? []).reduce((sum, row) => sum + row.installs, 0);
  const appOpens = (data?.app ?? []).reduce((sum, row) => sum + row.opens, 0);
  const errorCount = (data?.errors ?? []).reduce((sum, row) => sum + row.count, 0);

  return (
    <section className="space-y-6" aria-labelledby="insights-title">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="insights-title" className="text-xl font-semibold">Insights</h2>
          <p className="text-muted-foreground">Anonymous counts of website visits, ad arrivals, app openings and what visitors experience. Staff screens and preview visits are not counted.</p>
        </div>
        <div className="flex gap-2">
          <Select value={range} onValueChange={value => setParams(previous => { previous.set("insights", value); return previous; }, { replace: true })}>
            <SelectTrigger className="w-[150px]" aria-label="Insights period"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="today">Today</SelectItem>
              <SelectItem value="7">Last 7 days</SelectItem>
              <SelectItem value="30">Last 30 days</SelectItem>
              <SelectItem value="90">Last 90 days</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" onClick={() => insights.refetch()} loading={insights.isFetching}>Refresh Insights</Button>
        </div>
      </div>

      {insights.isPending ? <p role="status">Loading insights…</p> : insights.isError || !data ?
        <p role="alert">Unable to load insights. Please refresh and try again.</p> : <>
        {data.totals.visits === 0 && appOpens === 0 && (
          <p className="rounded-lg border border-border bg-muted/40 p-4 text-sm">
            No visits have been counted in this period yet. Counting starts once this version is live on the website, and app numbers start once customers install the next app update.
          </p>
        )}

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <KPICard title="Website visits" value={data.totals.visits} subtitle={`${data.totals.page_views} pages viewed`} icon={Eye} />
          <KPICard title="Visits from ads" value={data.totals.ad_visits} subtitle={`${pct(data.totals.ad_visits, data.totals.visits)}% of all visits`} icon={Megaphone} />
          <KPICard title="Left after one page" value={`${pct(data.totals.bounces, data.totals.visits)}%`} subtitle={`${data.totals.bounces} visits with no further action`} icon={LogOut} />
          <KPICard title="Page loading time" value={seconds(data.speed.p75_ms)} subtitle={`${speedLabel(data.speed.p75_ms)} · 3 in 4 visits load within this`} icon={Gauge} />
          <KPICard title="Sign-ups from visits" value={data.totals.signups} subtitle={`${data.records.accounts_created} accounts created in total`} icon={UserPlus} />
          <KPICard title="Orders from visits" value={data.totals.orders} subtitle={`${data.records.orders_saved} orders saved in total`} icon={ShoppingBag} />
          <KPICard title="App first openings" value={appInstalls} subtitle={`${appOpens} app openings`} icon={Smartphone} />
          <KPICard title="Errors visitors hit" value={errorCount} subtitle={`${data.totals.whatsapp_clicks} visits tapped WhatsApp`} icon={AlertTriangle} />
        </div>

        <ChartCard title="Visits per day" subtitle="All website visits compared with visits that arrived from an ad (Pakistan time)">
          {daily.length === 0 ? <p className="text-sm text-muted-foreground">No visits to chart yet.</p> : (
            <div className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={daily} margin={{ left: -16, right: 8, top: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Legend />
                  <Area type="monotone" isAnimationActive={false} dataKey="visits" name="All visits" stroke="hsl(var(--primary))" fill="hsl(var(--primary) / 0.15)" />
                  <Area type="monotone" isAnimationActive={false} dataKey="ad_visits" name="From ads" stroke="hsl(var(--secondary))" fill="hsl(var(--secondary) / 0.2)" />
                  <Area type="monotone" isAnimationActive={false} dataKey="app_opens" name="App openings" stroke="hsl(var(--success))" fill="hsl(var(--success) / 0.15)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </ChartCard>

        <ChartCard title="From visit to order" subtitle="How many visits reach each step, in the same visit">
          <div className="grid gap-8 md:grid-cols-2">
            <FunnelSteps heading="All visitors" data={data.funnel} />
            <FunnelSteps heading="Visitors from ads" data={data.ad_funnel} />
          </div>
        </ChartCard>

        <ChartCard title="Ad performance" subtitle="Visits that arrived by clicking an ad, grouped by the campaign, ad and placement named in the ad link">
          <Table>
            <TableHeader><TableRow>
              <TableHead>Source</TableHead><TableHead>Campaign</TableHead><TableHead>Ad</TableHead><TableHead>Placement</TableHead>
              <TableHead className="text-right">Visits</TableHead><TableHead className="text-right">Left after one page</TableHead>
              <TableHead className="text-right">Opened Sign Up</TableHead><TableHead className="text-right">Signed up</TableHead><TableHead className="text-right">Ordered</TableHead>
            </TableRow></TableHeader>
            <TableBody>{data.campaigns.length ? data.campaigns.map((row, index) => (
              <TableRow key={`${row.source}|${row.campaign}|${row.content}|${row.placement}|${index}`}>
                <TableCell>{title(row.source)}</TableCell>
                <TableCell>{row.campaign ?? "Not named in link"}</TableCell>
                <TableCell>{row.content ?? "—"}</TableCell>
                <TableCell>{row.placement ?? "—"}</TableCell>
                <TableCell className="text-right tabular-nums">{row.visits}</TableCell>
                <TableCell className="text-right tabular-nums">{pct(row.bounces, row.visits)}%</TableCell>
                <TableCell className="text-right tabular-nums">{row.saw_signup}</TableCell>
                <TableCell className="text-right tabular-nums">{row.signups}</TableCell>
                <TableCell className="text-right tabular-nums">{row.orders}</TableCell>
              </TableRow>
            )) : <TableRow><TableCell colSpan={9}>No ad visits counted in this period.</TableCell></TableRow>}</TableBody>
          </Table>
          <p className="mt-3 text-sm text-muted-foreground">
            To see each campaign, ad and placement by name, add this to the “URL parameters” box of every ad in Meta Ads Manager:{" "}
            <code className="break-all rounded bg-muted px-1 py-0.5 text-xs">{"utm_source={{site_source_name}}&utm_medium=paid_social&utm_campaign={{campaign.name}}&utm_content={{ad.name}}&placement={{placement}}"}</code>
          </p>
        </ChartCard>

        <ChartCard title="Where visitors come from" subtitle="Every website visit by the place it arrived from">
          <Table>
            <TableHeader><TableRow>
              <TableHead>Source</TableHead><TableHead className="text-right">Visits</TableHead><TableHead className="text-right">From ads</TableHead>
              <TableHead className="text-right">Left after one page</TableHead><TableHead className="text-right">Signed up</TableHead><TableHead className="text-right">Ordered</TableHead>
            </TableRow></TableHeader>
            <TableBody>{data.sources.length ? data.sources.map(row => (
              <TableRow key={row.source}>
                <TableCell>{row.source === "direct" ? "Direct or unknown" : title(row.source)}</TableCell>
                <TableCell className="text-right tabular-nums">{row.visits}</TableCell>
                <TableCell className="text-right tabular-nums">{row.ad_visits}</TableCell>
                <TableCell className="text-right tabular-nums">{pct(row.bounces, row.visits)}%</TableCell>
                <TableCell className="text-right tabular-nums">{row.signups}</TableCell>
                <TableCell className="text-right tabular-nums">{row.orders}</TableCell>
              </TableRow>
            )) : <TableRow><TableCell colSpan={6}>No visits counted in this period.</TableCell></TableRow>}</TableBody>
          </Table>
        </ChartCard>

        <ChartCard title="Pages" subtitle="What visitors open, where they arrive, and how each page behaves for them">
          <Table>
            <TableHeader><TableRow>
              <TableHead>Page</TableHead><TableHead className="text-right">Views</TableHead><TableHead className="text-right">Visits</TableHead>
              <TableHead className="text-right">Arrived here</TableHead><TableHead className="text-right">Left straight away</TableHead>
              <TableHead className="text-right">Loading time</TableHead><TableHead className="text-right">Errors</TableHead>
            </TableRow></TableHeader>
            <TableBody>{data.pages.length ? data.pages.map(row => (
              <TableRow key={row.path}>
                <TableCell className="font-medium">{row.path === "/" ? "Home (/)" : row.path}</TableCell>
                <TableCell className="text-right tabular-nums">{row.views}</TableCell>
                <TableCell className="text-right tabular-nums">{row.visits}</TableCell>
                <TableCell className="text-right tabular-nums">{row.landings}</TableCell>
                <TableCell className="text-right tabular-nums">{row.landings ? `${pct(row.landing_bounces, row.landings)}%` : "—"}</TableCell>
                <TableCell className="text-right tabular-nums">{seconds(row.load_ms)}</TableCell>
                <TableCell className="text-right tabular-nums">{row.errors}</TableCell>
              </TableRow>
            )) : <TableRow><TableCell colSpan={7}>No page views counted in this period.</TableCell></TableRow>}</TableBody>
          </Table>
        </ChartCard>

        <ChartCard title="Problems visitors ran into" subtitle={`Loading time measured on ${data.speed.measured} visits: ${pct(data.speed.fast, data.speed.measured)}% fast (2.5 s or less), ${pct(data.speed.slow, data.speed.measured)}% slow (over 4 s)`}>
          <Table>
            <TableHeader><TableRow>
              <TableHead>Error</TableHead><TableHead>Page</TableHead><TableHead>Where</TableHead>
              <TableHead className="text-right">Times</TableHead><TableHead className="text-right">Visits affected</TableHead><TableHead>Last seen</TableHead>
            </TableRow></TableHeader>
            <TableBody>{data.errors.length ? data.errors.map((row, index) => (
              <TableRow key={`${row.message}|${row.path}|${row.platform}|${index}`}>
                <TableCell className="min-w-64 max-w-xl break-words">{row.message ?? "Unknown error"}</TableCell>
                <TableCell>{row.path}</TableCell>
                <TableCell>{row.platform === "web" ? "Website" : title(row.platform) + " app"}</TableCell>
                <TableCell className="text-right tabular-nums">{row.count}</TableCell>
                <TableCell className="text-right tabular-nums">{row.visits}</TableCell>
                <TableCell className="whitespace-nowrap">{new Date(row.last_seen).toLocaleString()}</TableCell>
              </TableRow>
            )) : <TableRow><TableCell colSpan={6}>No errors recorded in this period.</TableCell></TableRow>}</TableBody>
          </Table>
        </ChartCard>

        <div className="grid gap-6 lg:grid-cols-3">
          <ChartCard title="Devices" subtitle="Website visits by device">
            <ul className="space-y-2 text-sm">{data.devices.length ? data.devices.map(row => (
              <li key={row.device} className="flex justify-between"><span>{title(row.device)}</span><span className="font-medium tabular-nums">{row.visits} ({pct(row.visits, data.totals.visits)}%)</span></li>
            )) : <li className="text-muted-foreground">No visits yet.</li>}</ul>
          </ChartCard>
          <ChartCard title="Countries" subtitle="Top countries of website visits">
            <ul className="space-y-2 text-sm">{data.countries.length ? data.countries.map(row => (
              <li key={row.country} className="flex justify-between"><span>{row.country}</span><span className="font-medium tabular-nums">{row.visits} ({pct(row.visits, data.totals.visits)}%)</span></li>
            )) : <li className="text-muted-foreground">No visits yet.</li>}</ul>
          </ChartCard>
          <ChartCard title="Mobile apps" subtitle="First openings stand in for installs; Google Play and the App Store hold the official download counts">
            <ul className="space-y-2 text-sm">{data.app.length ? data.app.map(row => (
              <li key={row.platform} className="flex justify-between"><span>{row.platform === "ios" ? "iPhone app" : "Android app"}</span><span className="font-medium tabular-nums">{row.installs} first openings · {row.opens} openings</span></li>
            )) : <li className="text-muted-foreground">No app openings counted yet.</li>}</ul>
          </ChartCard>
        </div>
      </>}
    </section>
  );
}
