import { Check, Sparkles } from "lucide-react";
import { usePricingMechanisms } from "@/hooks/usePricingEngine";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { formatPkr, itemTierLabel, valueTierLabel, type ItemPricingConfig, type ValuePricingConfig } from "@/utils/pricingEngine";

const benefits = ["Real-time tracking", "Photo verification", "WhatsApp support"];

export const PricingBundles = () => {
  const { activeMechanism, isLoading, isError, refetch } = usePricingMechanisms(false);

  if (isLoading) return <div className="mx-auto grid max-w-6xl gap-6 md:grid-cols-2 lg:grid-cols-3">{[1, 2, 3].map((item) => <div key={item} className="h-80 animate-pulse rounded-lg bg-muted" />)}</div>;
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
      <div className={`grid items-stretch gap-6 pt-3 md:grid-cols-2 ${itemConfig ? "lg:grid-cols-3" : "xl:grid-cols-4"}`}>
        {tiers.map((tier, index) => {
          const isPopular = index === popularIndex;
          const range = itemConfig ? itemTierLabel(tier as ItemPricingConfig["tiers"][number]) : valueTierLabel(tier as ValuePricingConfig["tiers"][number]);
          return (
            <Card key={`${activeMechanism.id}-${index}`} className={`relative flex min-w-0 flex-col rounded-lg border bg-card transition-shadow duration-300 motion-reduce:transition-none ${isPopular ? "border-secondary shadow-card" : "border-border shadow-card hover:shadow-card-hover"}`}>
              {isPopular && <div className="absolute -top-4 left-1/2 -translate-x-1/2 whitespace-nowrap"><Badge className="rounded-full bg-secondary px-4 py-1.5 font-medium text-secondary-foreground"><Sparkles className="mr-1.5 h-3.5 w-3.5" />Most Popular</Badge></div>}
              <CardHeader className="space-y-0 px-6 pb-6 pt-8 text-center">
                <p className="mb-3 text-sm font-medium text-muted-foreground">Service charge</p>
                <div className="flex min-h-12 flex-wrap items-baseline justify-center gap-x-1.5"><span className="whitespace-nowrap text-4xl font-bold leading-tight text-foreground">{formatPkr(tier.price_pkr)}</span><span className="text-sm text-muted-foreground">/order</span></div>
                <div className="mt-5 flex min-h-20 flex-col justify-center border-t border-border pt-4">
                  <p className="mb-1 text-xs font-medium text-muted-foreground">{itemConfig ? "Items per order" : "Shopping bill"}</p>
                  <h3 className="text-base font-semibold leading-relaxed tracking-normal text-foreground">{range}</h3>
                </div>
              </CardHeader>
              <CardContent className="mt-auto px-6 pb-7">
                <ul className="space-y-3">{benefits.map((benefit) => <li key={benefit} className="flex items-center gap-3"><div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-success/10"><Check className="h-3.5 w-3.5 text-success" /></div><span className="text-sm text-card-foreground">{benefit}</span></li>)}</ul>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
};
