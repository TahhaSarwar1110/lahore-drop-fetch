import { useState } from "react";
import { toast } from "sonner";
import { Wallet } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { PAYMENT_STAGE_LABELS, advanceStillDue, expectedRemainingAfterAdvance } from "@/utils/advancePayment";
import { getSettlementTotal } from "@/utils/orderFinancials";

export interface AdvanceOrder {
  id: string;
  status: string;
  agreed_amount_pkr?: number | null;
  advance_percent?: number | string | null;
  advance_tier_label?: string | null;
  advance_required_pkr?: number | null;
  advance_override_reason?: string | null;
  delivery_override_at?: string | null;
  delivery_override_reason?: string | null;
  paid_amount_pkr?: number | null;
  payment_stage?: string | null;
  shopping_expense_pkr?: number | null;
  expense_status?: string | null;
  customer_balance_pkr?: number | null;
  additional_charges?: number | null;
  delivery_charges?: number | null;
}

const Row = ({ label, value, strong }: { label: string; value: string; strong?: boolean }) => (
  <div className="flex justify-between gap-3">
    <span className="text-muted-foreground">{label}</span>
    <span className={`shrink-0 ${strong ? "font-semibold" : "font-medium"}`}>{value}</span>
  </div>
);
const rs = (n: number | null | undefined) => `Rs. ${(n ?? 0).toLocaleString()}`;

/** Advance/remaining payment breakdown. Shown only for orders confirmed under the advance system. */
export function AdvancePaymentCard({ order, view, onChanged }: { order: AdvanceOrder; view: "customer" | "manager" | "admin"; onChanged?: () => void }) {
  const [pct, setPct] = useState("");
  const [reason, setReason] = useState("");
  const [deliveryReason, setDeliveryReason] = useState("");
  const [busy, setBusy] = useState(false);
  if (order.advance_required_pkr == null) return null;

  const paid = order.paid_amount_pkr ?? 0;
  const due = advanceStillDue(order);
  const finalVerified = order.expense_status === "verified" && order.shopping_expense_pkr != null;
  const finalAmount = finalVerified ? getSettlementTotal(order.shopping_expense_pkr!, Number(order.additional_charges || 0), Number(order.delivery_charges || 0)) : null;
  const outstanding = finalVerified ? Math.max(0, -(order.customer_balance_pkr ?? 0)) : null;
  const stage = order.payment_stage ?? "awaiting_advance";
  const closed = ["Delivered", "Cancelled"].includes(order.status);

  const override = async () => {
    setBusy(true);
    const { error } = await supabase.rpc("admin_override_advance", { p_order_id: order.id, p_percent: Number(pct), p_reason: reason });
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success("Advance updated — the customer now sees the new amount");
    setPct(""); setReason(""); onChanged?.();
  };
  const authoriseDelivery = async () => {
    setBusy(true);
    const { error } = await supabase.rpc("admin_override_delivery", { p_order_id: order.id, p_reason: deliveryReason });
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success("Delivery authorised and recorded");
    setDeliveryReason(""); onChanged?.();
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2 flex-wrap">
          <Wallet className="h-5 w-5 text-primary" />
          {view === "customer" ? "Your Payment Plan" : "Advance & Balance"}
          <Badge variant={stage === "fully_paid" || stage === "advance_verified" ? "default" : "outline"} className="ml-auto">
            {PAYMENT_STAGE_LABELS[stage] ?? stage}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2 text-sm">
        <Row label={view === "customer" ? "Order Total" : "Agreed Order Amount"} value={rs(order.agreed_amount_pkr)} />
        <Row label={`Advance (${Number(order.advance_percent)}%${view !== "customer" && order.advance_tier_label ? ` · ${order.advance_tier_label}` : ""})`} value={rs(order.advance_required_pkr)} />
        {view === "manager" && <Row label="Advance Paid (verified)" value={rs((order.advance_required_pkr ?? 0) - advanceStillDue(order))} />}
        <Row label={view === "customer" ? "Paid & verified" : "Total Customer Payments (verified)"} value={rs(paid)} />
        {!finalVerified && <Row label={view === "manager" ? "Remaining Balance" : "Remaining After Shopping"} value={rs(expectedRemainingAfterAdvance(order))} strong={view === "manager"} />}
        {finalVerified && (
          <>
            <div className="border-t pt-2" />
            <Row label="Actual Shopping Cost" value={rs(order.shopping_expense_pkr)} />
            <Row label="Service & Delivery Charges" value={rs(Math.round(Number(order.additional_charges || 0)) + Math.round(Number(order.delivery_charges || 0)))} />
            <Row label="Final Order Amount" value={rs(finalAmount)} />
            <Row label="Outstanding Balance" value={rs(outstanding)} strong />
          </>
        )}
        {order.advance_override_reason && view !== "customer" && <p className="text-xs text-muted-foreground">Custom advance: {order.advance_override_reason}</p>}
        {order.delivery_override_at && view !== "customer" && <p className="text-xs text-muted-foreground">Delivery authorised by admin: {order.delivery_override_reason}</p>}

        {view === "customer" && due > 0 && !closed && (
          <div className="rounded-md bg-primary/10 border border-primary/30 p-3 mt-2">
            <p className="font-semibold">Pay Now: {rs(due)}</p>
            <p className="text-xs text-muted-foreground mt-1">
              Pay only the required advance to confirm your order. Once we complete your shopping and share the purchase details, you can pay the remaining balance before delivery.
            </p>
          </div>
        )}
        {view === "customer" && finalVerified && (outstanding ?? 0) > 0 && !closed && (
          <div className="rounded-md bg-destructive/10 border border-destructive/30 p-3 mt-2">
            <p className="font-semibold text-destructive">Pay Remaining Balance: {rs(outstanding)}</p>
            <p className="text-xs text-muted-foreground mt-1">Your shopping is complete. Please pay the remaining balance below; delivery starts once it is verified.</p>
          </div>
        )}
        {view === "manager" && due > 0 && <p className="text-xs text-muted-foreground">A rider can be assigned once the advance is verified.</p>}

        {view === "admin" && !closed && (
          <div className="border-t pt-3 mt-3 space-y-3">
            {!finalVerified && (
              <div className="space-y-2">
                <Label htmlFor="advance-override-pct">Custom advance % for this order</Label>
                <Input id="advance-override-pct" type="number" min="1" max="100" value={pct} onChange={(e) => setPct(e.target.value)} placeholder="e.g. 70" />
                <Textarea aria-label="Reason for custom advance" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason (required)" />
                <Button size="sm" onClick={override} loading={busy} disabled={!(Number(pct) > 0 && Number(pct) <= 100) || !reason.trim()}>Apply custom advance</Button>
              </div>
            )}
            {!order.delivery_override_at && (outstanding ?? 0) > 0 && (
              <div className="space-y-2">
                <Label htmlFor="delivery-override-reason">Authorise delivery with balance outstanding</Label>
                <Textarea id="delivery-override-reason" value={deliveryReason} onChange={(e) => setDeliveryReason(e.target.value)} placeholder="Reason (required)" />
                <Button size="sm" variant="outline" onClick={authoriseDelivery} loading={busy} disabled={!deliveryReason.trim()}>Authorise delivery</Button>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
