import { AdvancePaymentSettings } from "@/components/pricing/AdvancePaymentSettings";
import { useState } from "react";
import { ArrowRightLeft, ListOrdered, Pencil, ReceiptText, ShoppingBag } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { usePricingMechanisms } from "@/hooks/usePricingEngine";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  clonePricingConfig,
  formatPkr,
  itemTierLabel,
  pricingConfigToJson,
  validatePricingConfiguration,
  valueTierLabel,
  withGeneratedTierLabels,
  type ItemPricingConfig,
  type ItemPricingTier,
  type PricingMechanism,
  type ValuePricingConfig,
  type ValuePricingTier,
} from "@/utils/pricingEngine";

interface EditingState {
  mechanism: PricingMechanism;
  name: string;
  config: PricingMechanism["config"];
}

const numberValue = (value: string): number => value.trim() === "" ? 0 : Number(value);

export function PricingManagementPanel() {
  const { mechanisms, isLoading, isError, refetch } = usePricingMechanisms(true);
  const [editing, setEditing] = useState<EditingState | null>(null);
  const [switchingTo, setSwitchingTo] = useState<PricingMechanism | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const openEditor = (mechanism: PricingMechanism) => {
    setError("");
    setEditing({ mechanism, name: mechanism.name, config: clonePricingConfig(mechanism.config) });
  };

  const saveConfiguration = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!editing || busy) return;
    const name = editing.name.trim();
    if (name.length < 2 || name.length > 100) {
      setError("Pricing mechanism name must be between 2 and 100 characters.");
      return;
    }
    const config = withGeneratedTierLabels(editing.mechanism.mechanism_type, editing.config);
    const validationError = validatePricingConfiguration(editing.mechanism.mechanism_type, config);
    if (validationError) {
      setError(validationError);
      return;
    }
    setBusy(true);
    setError("");
    const { error: saveError } = await supabase.rpc("update_pricing_mechanism", {
      p_mechanism_type: editing.mechanism.mechanism_type,
      p_name: name,
      p_config: pricingConfigToJson(config),
    });
    setBusy(false);
    if (saveError) {
      setError(saveError.message || "Could not save pricing. Please try again.");
      return;
    }
    await refetch();
    toast.success(`${name} updated successfully`);
    setEditing(null);
  };

  const confirmSwitch = async () => {
    if (!switchingTo || busy || switchingTo.is_active) return;
    setBusy(true);
    setError("");
    const { error: switchError } = await supabase.rpc("switch_pricing_mechanism", {
      p_mechanism_type: switchingTo.mechanism_type,
    });
    setBusy(false);
    if (switchError) {
      setError(switchError.message || "Could not switch pricing. Please try again.");
      return;
    }
    const activeName = switchingTo.name;
    await refetch();
    toast.success(`${activeName} is now active across Tabedaar`);
    setSwitchingTo(null);
  };

  const updateItemTier = (index: number, patch: Partial<ItemPricingTier>) => {
    setEditing((current) => {
      if (!current || current.mechanism.mechanism_type !== "ITEM_BASED") return current;
      const config = clonePricingConfig(current.config) as ItemPricingConfig;
      config.tiers[index] = { ...config.tiers[index], ...patch };
      return { ...current, config };
    });
  };

  const updateValueTier = (index: number, patch: Partial<ValuePricingTier>) => {
    setEditing((current) => {
      if (!current || current.mechanism.mechanism_type !== "ORDER_VALUE_BASED") return current;
      const config = clonePricingConfig(current.config) as ValuePricingConfig;
      config.tiers[index] = { ...config.tiers[index], ...patch };
      return { ...current, config };
    });
  };

  if (isLoading) return <div className="grid gap-6 lg:grid-cols-2">{[1, 2].map((item) => <div key={item} className="h-96 animate-pulse rounded-2xl bg-muted" />)}</div>;
  if (isError) return <div role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 p-5 text-sm"><p className="font-medium text-destructive">Could not load pricing configuration.</p><Button variant="outline" className="mt-3" onClick={() => refetch()}>Retry</Button></div>;

  const active = mechanisms.find((mechanism) => mechanism.is_active);
  const editConfig = editing?.config;
  const itemEditConfig = editing?.mechanism.mechanism_type === "ITEM_BASED" ? editConfig as ItemPricingConfig : null;
  const valueEditConfig = editing?.mechanism.mechanism_type === "ORDER_VALUE_BASED" ? editConfig as ValuePricingConfig : null;

  return (
    <section className="space-y-6" aria-label="Pricing management">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Pricing Mechanisms</h2>
          <p className="mt-1 text-sm text-muted-foreground">One shared configuration powers the homepage and every new order.</p>
        </div>
        {active && <Badge className="w-fit bg-success/10 px-3 py-1.5 text-success hover:bg-success/10">Active: {active.name}</Badge>}
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        {mechanisms.map((mechanism) => {
          const itemConfig = mechanism.mechanism_type === "ITEM_BASED" ? mechanism.config as ItemPricingConfig : null;
          const valueConfig = mechanism.mechanism_type === "ORDER_VALUE_BASED" ? mechanism.config as ValuePricingConfig : null;
          return (
            <Card key={mechanism.id} className={mechanism.is_active ? "border-secondary/60 shadow-md" : "border-border"}>
              <CardHeader>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      {itemConfig ? <ShoppingBag className="h-5 w-5" /> : <ReceiptText className="h-5 w-5" />}
                    </div>
                    <div><CardTitle className="text-xl">{mechanism.name}</CardTitle><CardDescription className="mt-1">{itemConfig ? "Charge by the number of items" : "Charge by the estimated shopping bill"}</CardDescription></div>
                  </div>
                  <Badge variant="outline" className={mechanism.is_active ? "border-success/30 bg-success/10 text-success" : "bg-muted text-muted-foreground"}>{mechanism.is_active ? "Active" : "Inactive"}</Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {valueConfig && <div className="rounded-xl border border-secondary/20 bg-secondary/5 p-3 text-sm"><span className="text-muted-foreground">Minimum shopping bill</span><p className="mt-1 text-base font-bold text-foreground">{formatPkr(valueConfig.minimum_order_pkr)}</p></div>}
                <div className="overflow-hidden rounded-xl border border-border">
                  {(itemConfig?.tiers ?? valueConfig?.tiers ?? []).map((tier, index) => {
                    const range = itemConfig ? itemTierLabel((tier as ItemPricingTier)) : valueTierLabel((tier as ValuePricingTier));
                    return <div key={`${mechanism.id}-${index}`} className="flex items-center justify-between gap-3 border-b border-border px-4 py-3 text-sm last:border-b-0 odd:bg-muted/30"><span className="text-muted-foreground">{range}</span><span className="shrink-0 font-bold text-foreground">{formatPkr(tier.price_pkr)}</span></div>;
                  })}
                </div>
              </CardContent>
              <CardFooter className="flex flex-col gap-2 sm:flex-row">
                <Button variant="outline" className="w-full sm:w-auto" onClick={() => openEditor(mechanism)}><Pencil />Edit pricing</Button>
                <Button className="w-full sm:flex-1" variant={mechanism.is_active ? "outline" : "secondary"} disabled={mechanism.is_active} onClick={() => { setError(""); setSwitchingTo(mechanism); }}>
                  <ArrowRightLeft />{mechanism.is_active ? "Currently active" : "Activate this mechanism"}
                </Button>
              </CardFooter>
            </Card>
          );
        })}
      </div>

      <Dialog open={Boolean(editing)} onOpenChange={(open) => { if (!open && !busy) setEditing(null); }}>
        <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
          <DialogHeader><DialogTitle>Edit {editing?.mechanism.name}</DialogTitle><DialogDescription>Changes apply to new order calculations. Existing orders keep their saved charges.</DialogDescription></DialogHeader>
          {editing && <form onSubmit={saveConfiguration} className="space-y-5">
            <div className="space-y-2"><Label htmlFor="pricing-mechanism-name">Mechanism name</Label><Input id="pricing-mechanism-name" value={editing.name} onChange={(event) => setEditing({ ...editing, name: event.target.value })} maxLength={100} required /></div>
            {valueEditConfig && <div className="space-y-2"><Label htmlFor="minimum-order-value">Minimum order value (PKR)</Label><Input id="minimum-order-value" type="number" min="1" step="1" value={valueEditConfig.minimum_order_pkr} onChange={(event) => {
              const minimum = numberValue(event.target.value);
              setEditing((current) => {
                if (!current) return current;
                const config = clonePricingConfig(current.config) as ValuePricingConfig;
                config.minimum_order_pkr = minimum;
                config.tiers[0].min_pkr = minimum;
                return { ...current, config };
              });
            }} required /></div>}
            <div className="space-y-3">
              <div className="flex items-center gap-2"><ListOrdered className="h-4 w-4 text-secondary" /><h3 className="font-semibold">Pricing tiers</h3></div>
              {itemEditConfig?.tiers.map((tier, index) => <div key={index} className="grid grid-cols-2 gap-3 rounded-xl border border-border p-4 md:grid-cols-3">
                <div className="space-y-1.5"><Label htmlFor={`item-min-${index}`}>Minimum items</Label><Input id={`item-min-${index}`} type="number" min="1" step="1" value={tier.min_items} onChange={(event) => updateItemTier(index, { min_items: numberValue(event.target.value) })} required /></div>
                <div className="space-y-1.5"><Label htmlFor={`item-max-${index}`}>Maximum items</Label><Input id={`item-max-${index}`} type="number" min="1" step="1" value={tier.max_items ?? ""} disabled={tier.max_items === null} placeholder="No limit" onChange={(event) => updateItemTier(index, { max_items: numberValue(event.target.value) })} required={tier.max_items !== null} /></div>
                <div className="col-span-2 space-y-1.5 md:col-span-1"><Label htmlFor={`item-price-${index}`}>Charge (PKR)</Label><Input id={`item-price-${index}`} type="number" min="1" step="1" value={tier.price_pkr} onChange={(event) => updateItemTier(index, { price_pkr: numberValue(event.target.value) })} required /></div>
              </div>)}
              {valueEditConfig?.tiers.map((tier, index) => <div key={index} className="grid grid-cols-2 gap-3 rounded-xl border border-border p-4 md:grid-cols-3">
                <div className="space-y-1.5"><Label htmlFor={`value-min-${index}`}>Minimum bill (PKR)</Label><Input id={`value-min-${index}`} type="number" min="1" step="1" value={tier.min_pkr} disabled={index === 0} onChange={(event) => updateValueTier(index, { min_pkr: numberValue(event.target.value) })} required /></div>
                <div className="space-y-1.5"><Label htmlFor={`value-max-${index}`}>Maximum bill (PKR)</Label><Input id={`value-max-${index}`} type="number" min="1" step="1" value={tier.max_pkr ?? ""} disabled={tier.max_pkr === null} placeholder="No limit" onChange={(event) => updateValueTier(index, { max_pkr: numberValue(event.target.value) })} required={tier.max_pkr !== null} /></div>
                <div className="col-span-2 space-y-1.5 md:col-span-1"><Label htmlFor={`value-price-${index}`}>Charge (PKR)</Label><Input id={`value-price-${index}`} type="number" min="1" step="1" value={tier.price_pkr} onChange={(event) => updateValueTier(index, { price_pkr: numberValue(event.target.value) })} required /></div>
              </div>)}
            </div>
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
            <DialogFooter><Button type="button" variant="outline" disabled={busy} onClick={() => setEditing(null)}>Cancel</Button><Button type="submit" loading={busy} disabled={busy}>Save pricing</Button></DialogFooter>
          </form>}
        </DialogContent>
      </Dialog>

      <AlertDialog open={Boolean(switchingTo)} onOpenChange={(open) => { if (!open && !busy) setSwitchingTo(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>Activate {switchingTo?.name}?</AlertDialogTitle><AlertDialogDescription>{switchingTo?.name} will become active and {active?.name ?? "the current mechanism"} will become inactive. Homepage pricing and new orders will use this configuration immediately. Existing orders will not change.</AlertDialogDescription></AlertDialogHeader>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <AlertDialogFooter><AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel><Button variant="secondary" loading={busy} disabled={busy} onClick={confirmSwitch}>Confirm activation</Button></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <AdvancePaymentSettings />
    </section>
  );
}
