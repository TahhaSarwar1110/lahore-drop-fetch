import {
  CheckCircle,
  CreditCard,
  ShoppingBag as ShoppingBagIcon,
  ShoppingCart,
  Truck,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { type AdvanceTier } from "@/utils/advancePayment";

const steps = [
  {
    icon: ShoppingCart,
    title: "Place Your Order",
    description: "Tell us what you need — no full payment needed upfront",
    step: 1,
  },
  {
    icon: CheckCircle,
    title: "We Verify & Confirm",
    description: "We check item prices and confirm your order total",
    step: 2,
  },
  {
    icon: CreditCard,
    title: "Pay an Advance",
    description: "Pay the required advance based on your confirmed order value",
    step: 3,
  },
  {
    icon: ShoppingBagIcon,
    title: "We Shop For You",
    description: "Our rider buys your items and shares the real bill",
    step: 4,
  },
  {
    icon: Truck,
    title: "Pay Balance & Receive",
    description: "Pay the remaining amount, then we deliver to your door",
    step: 5,
  },
];

type HowItWorksContentProps = {
  headingLevel?: "h1" | "h2";
};

export function HowItWorksContent({ headingLevel: Heading = "h2" }: HowItWorksContentProps) {
  const { data: settings, isLoading, isError } = useQuery({
    queryKey: ["advance-payment-settings", "public"],
    queryFn: async () => {
      const { data, error } = await supabase
        .rpc("get_public_advance_payment_settings");
      if (error) throw error;
      if (!data) throw new Error("Advance payment settings are unavailable");
      return data as unknown as { enabled: boolean; tiers: AdvanceTier[] };
    },
  });
  const tiers = settings?.enabled ? [...settings.tiers].sort((a, b) => a.min - b.min) : [];
  const percentRange = tiers.length ? [...new Set(tiers.map((tier) => tier.percent))].sort((a, b) => a - b) : [];
  const advanceDescription = settings?.enabled && percentRange.length
    ? `Pay only a part (${percentRange[0]}%${percentRange.length > 1 ? `–${percentRange[percentRange.length - 1]}%` : ""}) based on your confirmed order value`
    : settings?.enabled === false
      ? "Pay the full confirmed amount before we start shopping"
      : "We share the required payment when we confirm your order";

  return (
    <>
      <div className="how-it-works-heading text-center mb-16">
        <Heading className="text-3xl sm:text-4xl lg:text-5xl font-bold mb-4">How It Works</Heading>
        <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
          Simple, transparent, and hassle-free shopping experience
        </p>
      </div>

      <div className="relative max-w-6xl mx-auto">
        <div className="hidden lg:block absolute top-12 left-[12%] right-[12%] h-0.5 bg-gradient-to-r from-primary/20 via-primary to-primary/20" />

        <div className="how-it-works-steps grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-8 lg:gap-6">
          {steps.map((step) => (
            <div key={step.step} className="how-it-works-step relative flex flex-col items-center text-center group">
              <div className="how-it-works-step-icon relative mb-6">
                <div className="step-icon group-hover:scale-110 transition-transform duration-300">
                  <step.icon className="h-7 w-7" />
                </div>
                <div className="absolute -top-2 -right-2 w-7 h-7 rounded-full bg-card border-2 border-primary flex items-center justify-center text-sm font-bold text-primary shadow-md">
                  {step.step}
                </div>
              </div>

              <h3 className="font-bold text-lg mb-2 group-hover:text-primary transition-colors">{step.step === 3 && settings?.enabled === false ? "Pay Before Shopping" : step.title}</h3>
              <p className="text-sm text-muted-foreground max-w-[180px]">{step.step === 3 ? advanceDescription : step.description}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="how-it-works-advance max-w-3xl mx-auto mt-16">
        <div className="rounded-2xl border bg-card p-6 shadow-sm" data-testid="advance-payment-explanation">
          <h3 className="font-bold text-lg mb-3 flex items-center gap-2">
            <CreditCard className="h-5 w-5 text-primary" /> Advance payment
          </h3>
          {isLoading ? (
            <p role="status" className="text-sm text-muted-foreground">Loading current advance payment settings…</p>
          ) : isError ? (
            <p role="alert" className="text-sm text-muted-foreground">Current advance payment settings are unavailable. We will confirm the required payment with your order.</p>
          ) : settings?.enabled ? (
            <>
              <p className="text-sm text-muted-foreground mb-3">
                Once we confirm your order, you pay an advance based on the manager-confirmed total, including items, service and delivery charges:
              </p>
              <ul className="text-sm space-y-1.5">
                {tiers.map((tier) => (
                  <li key={tier.min} className="flex justify-between gap-4">
                    <span>{tier.max === null ? `Rs. ${tier.min.toLocaleString("en-PK")} and above` : `Rs. ${tier.min.toLocaleString("en-PK")} – ${tier.max.toLocaleString("en-PK")}`}</span>
                    <span className="font-semibold">{tier.percent}%</span>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="text-sm text-muted-foreground mb-3">Tier-based advance payment is currently off. Once we confirm your order, you pay the full confirmed amount before shopping.</p>
          )}
          <p className="text-xs text-muted-foreground mt-3">
            After shopping, you pay the remaining balance of the actual bill before delivery. If you paid more, we refund the difference.
          </p>
        </div>
      </div>
    </>
  );
}
