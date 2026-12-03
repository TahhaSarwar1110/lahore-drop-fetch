import {
  CheckCircle,
  CreditCard,
  ShoppingBag as ShoppingBagIcon,
  ShoppingCart,
  Truck,
} from "lucide-react";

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
    description: "Pay only a part (30%–60%) based on your order value",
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
  return (
    <>
      <div className="text-center mb-16">
        <Heading className="text-3xl sm:text-4xl lg:text-5xl font-bold mb-4">How It Works</Heading>
        <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
          Simple, transparent, and hassle-free shopping experience
        </p>
      </div>

      <div className="relative max-w-6xl mx-auto">
        <div className="hidden lg:block absolute top-12 left-[12%] right-[12%] h-0.5 bg-gradient-to-r from-primary/20 via-primary to-primary/20" />

        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-8 lg:gap-6">
          {steps.map((step) => (
            <div key={step.step} className="relative flex flex-col items-center text-center group">
              <div className="relative mb-6">
                <div className="step-icon group-hover:scale-110 transition-transform duration-300">
                  <step.icon className="h-7 w-7" />
                </div>
                <div className="absolute -top-2 -right-2 w-7 h-7 rounded-full bg-card border-2 border-primary flex items-center justify-center text-sm font-bold text-primary shadow-md">
                  {step.step}
                </div>
              </div>

              <h3 className="font-bold text-lg mb-2 group-hover:text-primary transition-colors">{step.title}</h3>
              <p className="text-sm text-muted-foreground max-w-[180px]">{step.description}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="max-w-3xl mx-auto mt-16">
        <div className="rounded-2xl border bg-card p-6 shadow-sm">
          <h3 className="font-bold text-lg mb-3 flex items-center gap-2">
            <CreditCard className="h-5 w-5 text-primary" /> Advance payment
          </h3>
          <p className="text-sm text-muted-foreground mb-3">
            Once we confirm your order, you pay a small advance based on the order value:
          </p>
          <ul className="text-sm space-y-1.5">
            <li className="flex justify-between"><span>Rs. 3,500 – 10,000</span><span className="font-semibold">30%</span></li>
            <li className="flex justify-between"><span>Rs. 10,001 – 20,000</span><span className="font-semibold">40%</span></li>
            <li className="flex justify-between"><span>Rs. 20,001 – 50,000</span><span className="font-semibold">50%</span></li>
            <li className="flex justify-between"><span>Above Rs. 50,000</span><span className="font-semibold">60%</span></li>
          </ul>
          <p className="text-xs text-muted-foreground mt-3">
            After shopping, you pay the remaining balance of the actual bill before delivery. If you paid more, we refund the difference.
          </p>
        </div>
      </div>
    </>
  );
}
