import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PLACE_ORDER_STEPS } from "@/utils/placeOrderSteps";
import { formatPkr } from "@/utils/pricingEngine";
import type { Tables } from "@/integrations/supabase/types";

const PAGE_SIZE = 20;
const ACTIVE_WINDOW_MS = 30 * 60 * 1000;
type Draft = Tables<"order_drafts">;
type Filter = "open" | "ordered" | "all";
type DraftItem = { type?: string; data?: Record<string, string>; photo?: boolean };
type DraftEvent = { e?: string; d?: string | null; s?: number; t?: string };

const EVENT_LABELS: Record<string, string> = {
  opened: "Opened Place Order",
  item_added: "Added an item",
  item_updated: "Changed an item",
  item_removed: "Removed an item",
  step_changed: "Moved to another step",
  step_blocked: "Pressed Continue but was stopped",
  login_clicked: "Pressed Log in",
  account_created: "Created an account",
  account_failed: "Account could not be created",
  submit_failed: "Order could not be submitted",
  order_placed: "Placed the order",
};
const DELIVERY_LABELS: Record<string, string> = { within_city: "Within City", out_of_city: "Out of City", out_of_country: "Out of Country" };

const stepLabel = (step: number) => `Step ${step} of 3 — ${PLACE_ORDER_STEPS[step - 1]?.title ?? ""}`;
const draftStatus = (draft: Draft) =>
  draft.order_id ? "Ordered" : Date.now() - new Date(draft.updated_at).getTime() < ACTIVE_WINDOW_MS ? "In progress" : "Left without ordering";
const asItems = (draft: Draft) => (Array.isArray(draft.items) ? draft.items : []) as DraftItem[];
const asEvents = (draft: Draft) => (Array.isArray(draft.events) ? draft.events : []) as DraftEvent[];

/** Admin view of orders that were started on Place Order, including those never submitted. */
export function UnfinishedOrders() {
  const [params, setParams] = useSearchParams();
  const filter = (["open", "ordered", "all"].includes(params.get("drafts") ?? "") ? params.get("drafts") : "open") as Filter;
  const page = Math.max(0, Number.parseInt(params.get("draftsPage") ?? "0", 10) || 0);
  const [selected, setSelected] = useState<Draft | null>(null);
  const update = (changes: Record<string, string>) => setParams(previous => {
    const next = new URLSearchParams(previous);
    Object.entries(changes).forEach(([key, value]) => next.set(key, value));
    return next;
  }, { replace: true });

  const drafts = useQuery({
    queryKey: ["admin-order-drafts", filter, page],
    queryFn: async () => {
      let request = supabase.from("order_drafts").select("*", { count: "exact" });
      if (filter === "open") request = request.is("order_id", null);
      if (filter === "ordered") request = request.not("order_id", "is", null);
      const { data, error, count } = await request
        .order("updated_at", { ascending: false }).order("id", { ascending: false })
        .range(page * PAGE_SIZE, (page + 1) * PAGE_SIZE - 1);
      if (error) throw error;
      const userIds = [...new Set(data.map(row => row.user_id).filter((id): id is string => !!id))];
      const customers = new Map<string, { full_name: string; phone: string }>();
      if (userIds.length) {
        const { data: profiles, error: profileError } = await supabase.from("profiles").select("id,full_name,phone").in("id", userIds);
        if (profileError) throw profileError;
        profiles.forEach(profile => customers.set(profile.id, profile));
      }
      return { rows: data, total: count ?? 0, customers };
    },
  });

  const customerOf = (draft: Draft) => (draft.user_id ? drafts.data?.customers.get(draft.user_id) : undefined);
  const cameFrom = (draft: Draft) => `${draft.is_ad ? "Ad" : "Not an ad"} · ${draft.source}${draft.campaign ? ` · ${draft.campaign}` : ""}`;

  return <section className="space-y-4">
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 className="text-xl font-semibold">Unfinished Orders</h2>
        <p className="text-muted-foreground max-w-2xl">Orders people started on Place Order, newest activity first. Visitors without an account stay anonymous; signed-in customers are shown so you can follow up.</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Select value={filter} onValueChange={value => update({ drafts: value, draftsPage: "0" })}>
          <SelectTrigger className="w-48" aria-label="Show"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="open">Not ordered</SelectItem>
            <SelectItem value="ordered">Ordered</SelectItem>
            <SelectItem value="all">All started orders</SelectItem>
          </SelectContent>
        </Select>
        <Button variant="outline" onClick={() => drafts.refetch()} loading={drafts.isFetching}>Refresh</Button>
      </div>
    </div>

    {drafts.isPending ? <p role="status">Loading unfinished orders…</p> : drafts.isError ?
      <p role="alert">Unable to load unfinished orders. Please refresh and try again.</p> : <>
      <Table paginate={false}>
        <TableHeader><TableRow>
          <TableHead>Last activity</TableHead><TableHead>Customer</TableHead><TableHead>Items</TableHead>
          <TableHead>Reached</TableHead><TableHead>Came from</TableHead><TableHead>Status</TableHead><TableHead />
        </TableRow></TableHeader>
        <TableBody>{drafts.data.rows.length ? drafts.data.rows.map(row => {
          const customer = customerOf(row);
          const status = draftStatus(row);
          return <TableRow key={row.id}>
            <TableCell className="whitespace-nowrap">{new Date(row.updated_at).toLocaleString()}</TableCell>
            <TableCell>{customer ? <><p className="font-medium">{customer.full_name}</p><p>{customer.phone}</p></> : row.user_id ? "Customer account" : "Visitor without account"}</TableCell>
            <TableCell className="whitespace-nowrap"><p className="font-medium">{row.item_count} {row.item_count === 1 ? "item" : "items"}</p><p className="text-muted-foreground">{formatPkr(row.shopping_bill_pkr)}</p></TableCell>
            <TableCell className="min-w-48">{stepLabel(row.furthest_step)}</TableCell>
            <TableCell className="min-w-40 break-words">{cameFrom(row)}<p className="text-muted-foreground capitalize">{row.device}{row.platform !== "web" ? ` · ${row.platform} app` : ""}</p></TableCell>
            <TableCell><Badge variant={status === "Ordered" ? "default" : status === "In progress" ? "secondary" : "outline"} className="whitespace-nowrap">{status}</Badge></TableCell>
            <TableCell><Button variant="outline" size="sm" onClick={() => setSelected(row)}>View details</Button></TableCell>
          </TableRow>;
        }) : <TableRow><TableCell colSpan={7}>No started orders to show yet. Records begin once this version is live.</TableCell></TableRow>}</TableBody>
      </Table>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">Page {page + 1} · {drafts.data.total} started {drafts.data.total === 1 ? "order" : "orders"}</p>
        <div className="flex gap-2">
          <Button variant="outline" disabled={page === 0} onClick={() => update({ draftsPage: String(page - 1) })}>Previous</Button>
          <Button variant="outline" disabled={(page + 1) * PAGE_SIZE >= drafts.data.total} onClick={() => update({ draftsPage: String(page + 1) })}>Next</Button>
        </div>
      </div>
    </>}

    <Dialog open={!!selected} onOpenChange={open => { if (!open) setSelected(null); }}>
      <DialogContent className="max-h-[85vh] w-[calc(100%-2rem)] max-w-2xl overflow-y-auto">
        {selected && <>
          <DialogHeader>
            <DialogTitle>Started order — {draftStatus(selected)}</DialogTitle>
            <DialogDescription>
              Started {new Date(selected.created_at).toLocaleString()} · last activity {new Date(selected.updated_at).toLocaleString()}
            </DialogDescription>
          </DialogHeader>
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-sm">
            <div><dt className="text-muted-foreground">Customer</dt><dd className="font-medium">{customerOf(selected) ? `${customerOf(selected)!.full_name} · ${customerOf(selected)!.phone}` : selected.user_id ? "Customer account" : "Visitor without account"}</dd></div>
            <div><dt className="text-muted-foreground">Reached</dt><dd className="font-medium">{stepLabel(selected.furthest_step)}</dd></div>
            <div><dt className="text-muted-foreground">Estimated shopping bill</dt><dd className="font-medium">{formatPkr(selected.shopping_bill_pkr)}</dd></div>
            <div><dt className="text-muted-foreground">Came from</dt><dd className="font-medium break-words">{cameFrom(selected)}</dd></div>
            <div><dt className="text-muted-foreground">Deliver From City</dt><dd className="font-medium">{selected.delivery_from_city || "Not chosen"}</dd></div>
            <div><dt className="text-muted-foreground">Delivery</dt><dd className="font-medium">{selected.delivery_type ? DELIVERY_LABELS[selected.delivery_type] : "Not chosen"} · address {selected.address_entered ? "entered" : "not entered"}</dd></div>
          </dl>

          <div className="space-y-2">
            <h3 className="font-semibold">Items ({asItems(selected).length})</h3>
            {asItems(selected).length === 0 ? <p className="text-sm text-muted-foreground">No items were in the list when this person left.</p> :
              asItems(selected).map((item, index) => <div key={index} className="rounded-xl border border-border bg-muted/40 p-3 text-sm">
                <p className="font-semibold text-primary">{item.type}</p>
                {Object.entries(item.data ?? {}).filter(([, value]) => value).map(([key, value]) =>
                  <p key={key} className="break-words"><span className="text-muted-foreground">{key}:</span> {value}</p>)}
                {item.photo && <p className="text-muted-foreground">Photo attached</p>}
              </div>)}
          </div>

          <div className="space-y-2">
            <h3 className="font-semibold">What they did</h3>
            <ol className="space-y-1.5 text-sm">
              {asEvents(selected).map((event, index) => <li key={index} className="flex gap-3">
                <span className="shrink-0 whitespace-nowrap text-muted-foreground">{event.t ? new Date(event.t).toLocaleTimeString() : ""}</span>
                <span className="break-words"><span className="font-medium">{EVENT_LABELS[event.e ?? ""] ?? event.e}</span>{event.d ? ` — ${event.d}` : ""}</span>
              </li>)}
            </ol>
          </div>
        </>}
      </DialogContent>
    </Dialog>
  </section>;
}
