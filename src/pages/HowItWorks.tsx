import { ArrowRight, History, Info } from "lucide-react";
import { Link } from "react-router-dom";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { HowItWorksContent } from "@/components/HowItWorksContent";
import { Button } from "@/components/ui/button";

const HowItWorks = () => {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />

      <main className="flex-1 bg-muted/30">
        <section className="py-12 lg:py-16">
          <div className="container mx-auto px-4">
            <HowItWorksContent headingLevel="h1" />
            <p className="max-w-3xl mx-auto mt-8 text-center text-muted-foreground">
              Shopping from abroad? Read our <Link to="/blog/pakistani-shopping-guide" className="font-medium text-primary underline underline-offset-4">guide for overseas customers</Link> for item details, payment and international delivery checks.
            </p>

            <div className="max-w-3xl mx-auto mt-8 rounded-2xl border bg-card p-6 shadow-sm">
              <h2 className="font-bold text-lg mb-3 flex items-center gap-2">
                <Info className="h-5 w-5 text-primary" /> Service and delivery charges
              </h2>
              <p className="text-sm text-muted-foreground">
                Your service charge is shown before you place your order and stays fixed. Delivery within Lahore is included; out-of-city or international courier charges are additional.
              </p>
            </div>

            <div className="mt-8 flex flex-col sm:flex-row justify-center gap-4">
              <Button asChild size="lg" className="btn-cta">
                <Link to="/place-order">
                  Place Your Order <ArrowRight className="ml-2 h-5 w-5" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link to="/order-history">
                  <History className="mr-2 h-5 w-5" /> My Orders
                </Link>
              </Button>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default HowItWorks;
