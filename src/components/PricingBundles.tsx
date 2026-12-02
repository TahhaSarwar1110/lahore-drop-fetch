import { Check, Sparkles } from "lucide-react";
import { usePricingMechanisms } from "@/hooks/usePricingEngine";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { formatPkr, itemTierLabel, valueTierLabel, type ItemPricingConfig, type ValuePricingConfig } from "@/utils/pricingEngine";

const benefits = ["Real-time tracking", "Photo verification", "WhatsApp support"];

export const PricingBundles = () => {
  const { activeMechanism, isLoading, isError, refetch } = usePricingMechanisms(false);

  if (isLoading) return <div className="mx-auto grid max-w-6xl gap-8 md:grid-cols-2 lg:grid-cols-3">{[1, 2, 3].map((item) => <div key={item} className="h-80 animate-pulse rounded-3xl bg-muted" />)}</div>;
  if (isError) return <div role="alert" className="mx-auto max-w-xl text-center"><p className="text-muted-foreground">Pricing is temporarily unavailable.</p><Button variant="outline" className="mt-4" onClick={() => refetch()}>Retry</Button></div>;
  if (!activeMechanism) return null;

  const itemConfig = activeMechanism.mechanism_type === "ITEM_BASED" ? activeMechanism.config as ItemPricingConfig : null;
  const valueConfig = activeMechanism.mechanism_type === "ORDER_VALUE_BASED" ? activeMechanism.config as ValuePricingConfig : null;
  const tiers = itemConfig?.tiers ?? valueConfig?.tiers ?? [];
  const popularIndex = itemConfig ? Math.floor(tiers.length / 2) : -1;

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-8 flex flex-col items-center gap-3 text-center">
        <Badge variant="outline" className="border-secondary/30 bg-secondary/5 px-4 py-1.5 text-secondary">{activeMechanism.name}</Badge>
        {valueConfig && <p className="text-sm text-muted-foreground">Minimum shopping bill: <span className="font-semibold text-foreground">{formatPkr(valueConfig.minimum_order_pkr)}</span></p>}
      </div>
      <div className={`grid gap-8 md:grid-cols-2 ${itemConfig ? "lg:grid-cols-3" : "xl:grid-cols-4"}`}>
        {tiers.map((tier, index) => {
          const isPopular = index === popularIndex;
          const range = itemConfig ? itemTierLabel(tier as ItemPricingConfig["tiers"][number]) : valueTierLabel(tier as ValuePricingConfig["tiers"][number]);
          return (
            <Card key={`${activeMechanism.id}-${index}`} className={`relative rounded-3xl border-2 bg-card transition-all duration-300 hover:-translate-y-2 ${isPopular ? "z-10 border-primary shadow-glow-primary lg:scale-105" : "border-border/50 shadow-card hover:shadow-card-hover"}`}>
              {isPopular && <div className="absolute -top-4 left-1/2 -translate-x-1/2"><Badge className="rounded-full bg-primary px-4 py-1.5 font-medium text-primary-foreground shadow-glow-primary"><Sparkles className="mr-1.5 h-3.5 w-3.5" />Most Popular</Badge></div>}
              <CardHeader className="px-5 pb-4 pt-8 text-center">
                <h3 className="min-h-14 text-xl font-bold text-foreground">{range}</h3>
                <div className="mt-2 flex flex-wrap items-baseline justify-center gap-1"><span className="text-4xl font-bold text-primary">{formatPkr(tier.price_pkr)}</span><span className="text-muted-foreground">/order</span></div>
              </CardHeader>
              <CardContent className="px-5 pb-8">
                <ul className="space-y-4">{benefits.map((benefit) => <li key={benefit} className="flex items-center gap-3"><div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-success/10"><Check className="h-3 w-3 text-success" /></div><span className="text-sm">{benefit}</span></li>)}</ul>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
};
