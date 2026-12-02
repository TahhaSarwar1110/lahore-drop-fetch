import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2, Wallet } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAdminCheck } from "@/hooks/useAdminCheck";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { validateAdvanceTiers, type AdvanceTier } from "@/utils/advancePayment";

const toNum = (v: string) => (v.trim() === "" ? NaN : Number(v));

export function AdvancePaymentSettings() {
  const { isAdmin } = useAdminCheck();
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["advance-payment-settings"],
    queryFn: async () => {
      const [{ data: s, error }, { data: ev }] = await Promise.all([
        supabase.from("advance_payment_settings").select("*").maybeSingle(),
        supabase.from("advance_payment_setting_events").select("id, actor_id, created_at, new_value").order("created_at", { ascending: false }).limit(5),
      ]);
      if (error) throw error;
      const ids = [...new Set((ev ?? []).map((e) => e.actor_id).filter(Boolean))] as string[];
      const { data: people } = ids.length ? await supabase.from("profiles").select("id, full_name").in("id", ids) : { data: [] };
      return { settings: s, events: (ev ?? []).map((e) => ({ ...e, who: people?.find((p) => p.id === e.actor_id)?.full_name ?? "Admin" })) };
    },
  });
  const [enabled, setEnabled] = useState(true);
  const [tiers, setTiers] = useState<AdvanceTier[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (data?.settings) {
      setEnabled(data.settings.enabled);
      setTiers((data.settings.tiers as unknown as AdvanceTier[]) ?? []);
    }
  }, [data?.settings]);

  const update = (i: number, key: keyof AdvanceTier, value: string) =>
    setTiers((t) => t.map((row, idx) => (idx === i ? { ...row, [key]: key === "max" && value.trim() === "" ? null : toNum(value) } : row)));

  const addTier = () => setTiers((t) => {
    if (!t.length) return [{ min: 0, max: null, percent: 50 }];
    const last = t[t.length - 1];
    const lastMax = last.min + 9999;
    return [...t.slice(0, -1), { ...last, max: lastMax }, { min: lastMax + 1, max: null, percent: Math.min(100, last.percent + 10) }];
  });
  const removeTier = (i: number) => setTiers((t) => {
    const next = t.filter((_, idx) => idx !== i);
    if (next.length) next[next.length - 1] = { ...next[next.length - 1], max: null };
    return next;
  });

  const error = validateAdvanceTiers(tiers);
  const save = async () => {
    if (error) return toast.error(error);
    setSaving(true);
    const { error: e } = await supabase.rpc("update_advance_payment_settings", { p_enabled: enabled, p_tiers: tiers as any });
    setSaving(false);
    if (e) return toast.error(e.message);
    toast.success("Advance payment settings saved. They apply to orders confirmed from now on.");
    qc.invalidateQueries({ queryKey: ["advance-payment-settings"] });
  };

  if (isLoading) return null;
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><Wallet className="h-5 w-5 text-primary" />Advance Payment Settings</CardTitle>
        <CardDescription>
          The advance is a percentage of the manager-verified order amount (items, service and delivery charges). Changes apply only to orders confirmed after saving.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between gap-3 rounded-md border p-3">
          <div>
            <Label htmlFor="advance-enabled">Tier-based advance payment</Label>
            <p className="text-xs text-muted-foreground">When off, customers pay the full amount before shopping.</p>
          </div>
          <Switch id="advance-enabled" checked={enabled} onCheckedChange={setEnabled} disabled={!isAdmin} />
        </div>
        <div className="space-y-2">
          <div className="hidden sm:grid grid-cols-[1fr_1fr_1fr_auto] gap-2 text-xs text-muted-foreground px-1">
            <span>From (Rs.)</span><span>To (Rs.)</span><span>Advance %</span><span className="w-9" />
          </div>
          {tiers.map((t, i) => (
            <div key={i} className="grid grid-cols-3 sm:grid-cols-[1fr_1fr_1fr_auto] gap-2 items-center">
              <Input aria-label={`Tier ${i + 1} from`} type="number" value={Number.isNaN(t.min) ? "" : t.min} onChange={(e) => update(i, "min", e.target.value)} disabled={!isAdmin} />
              <Input aria-label={`Tier ${i + 1} to`} type="number" placeholder="No limit" value={t.max ?? ""} onChange={(e) => update(i, "max", e.target.value)} disabled={!isAdmin || i === tiers.length - 1} />
              <Input aria-label={`Tier ${i + 1} percent`} type="number" value={Number.isNaN(t.percent) ? "" : t.percent} onChange={(e) => update(i, "percent", e.target.value)} disabled={!isAdmin} />
              {isAdmin && (
                <Button variant="ghost" size="icon" aria-label={`Remove tier ${i + 1}`} onClick={() => removeTier(i)} disabled={tiers.length === 1} className="col-span-3 sm:col-span-1 justify-self-end">
                  <Trash2 className="h-4 w-4" />
                </Button>
              )}
            </div>
          ))}
        </div>
        {isAdmin && error && <p className="text-sm text-destructive">{error}</p>}
        {!isAdmin && <Badge variant="outline">View only — only admins can change these settings</Badge>}
        {!!data?.events.length && (
          <div className="border-t pt-3 space-y-1">
            <p className="text-xs font-medium">Recent changes</p>
            {data.events.map((e) => (
              <p key={e.id} className="text-xs text-muted-foreground">{new Date(e.created_at).toLocaleString()} · {e.who}</p>
            ))}
          </div>
        )}
      </CardContent>
      {isAdmin && (
        <CardFooter className="flex flex-wrap gap-2 justify-between">
          <Button variant="outline" onClick={addTier}><Plus className="h-4 w-4 mr-1" />Add tier</Button>
          <Button onClick={save} loading={saving} disabled={!!error}>Save settings</Button>
        </CardFooter>
      )}
    </Card>
  );
}
