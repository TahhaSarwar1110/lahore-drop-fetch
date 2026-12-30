import { Link } from "react-router-dom";
import { ArrowRight, BadgeCheck, Camera, ClipboardList, MessageCircle, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Footer } from "@/components/Footer";
import { BUSINESS_WHATSAPP_NUMBER, buildWhatsAppUrl } from "@/utils/whatsapp";
import logo from "@/assets/tabedaar-logo.webp";
import heroBg from "@/assets/tabedar-hero-bg.webp";

const WHATSAPP_MESSAGE = "Hi Tabedaar, I saw your ad and would like to ask about an order.";

const steps = [
  { icon: ClipboardList, title: "Tell us what you want", text: "Add the shop, the item and the price you expect. It takes about two minutes." },
  { icon: BadgeCheck, title: "We confirm the price", text: "Our team checks your list and confirms the total. Only then do you pay an advance." },
  { icon: Truck, title: "We shop and deliver", text: "We buy your items in Lahore, send you photos as proof, and deliver them." },
];

const reassurances = ["No account needed to start", "No payment to place an order", "Photo proof of every item"];
const categories = ["Fashion & Clothing", "Food", "Gifts", "Groceries", "Anything else"];

const OrderButtons = ({ light = false }: { light?: boolean }) => (
  <div className="flex flex-col sm:flex-row gap-3 justify-center">
    <Button asChild size="lg" className="h-14 rounded-2xl px-8 text-lg bg-secondary text-secondary-foreground hover:bg-secondary/90 shadow-glow-accent">
      <Link to="/place-order">Start your order <ArrowRight className="ml-2 h-5 w-5" aria-hidden="true" /></Link>
    </Button>
    <Button
      asChild
      size="lg"
      variant="outline"
      className={`h-14 rounded-2xl px-8 text-lg ${light ? "border-2 border-white/40 bg-white/10 text-white hover:bg-white/20 hover:text-white" : ""}`}
    >
      <a href={buildWhatsAppUrl(BUSINESS_WHATSAPP_NUMBER, WHATSAPP_MESSAGE)} target="_blank" rel="noopener noreferrer">
        <MessageCircle className="mr-2 h-5 w-5" aria-hidden="true" /> Ask on WhatsApp
      </a>
    </Button>
  </div>
);

/** One-message page for visitors arriving from ads: one promise, one way to start, one way to ask. */
const StartOrder = () => (
  <div className="min-h-screen flex flex-col bg-background tap-highlight-none">
    <header className="bg-white border-b border-border safe-area-top">
      <div className="container mx-auto flex items-center justify-center px-4 py-3">
        <Link to="/" aria-label="Tabedaar.com home">
          <img src={logo} alt="Tabedaar.com" width={480} height={85} className="h-10 sm:h-12 w-auto object-contain" />
        </Link>
      </div>
    </header>

    <main className="flex-1">
      <section className="relative overflow-hidden bg-primary text-primary-foreground">
        <img src={heroBg} alt="" aria-hidden="true" width={1280} height={1280} className="absolute inset-0 h-full w-full object-cover opacity-20" fetchPriority="high" />
        <div className="relative container mx-auto max-w-3xl px-4 py-12 sm:py-20 text-center space-y-6">
          <p className="text-sm font-semibold uppercase tracking-wide text-secondary">Your personal shopper in Lahore</p>
          <h1 className="text-3xl sm:text-5xl font-bold leading-tight text-white">
            Tell us what you want from Pakistan. <span className="text-secondary">We buy it and deliver it.</span>
          </h1>
          <p className="text-base sm:text-xl text-white/90 max-w-2xl mx-auto">
            Clothes, food, gifts and groceries from any shop in Lahore — delivered to your family in Pakistan or to you abroad.
          </p>
          <OrderButtons light />
          <ul className="flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm text-white/90">
            {reassurances.map((text) => (
              <li key={text} className="flex items-center gap-1.5">
                <BadgeCheck className="h-4 w-4 text-secondary" aria-hidden="true" /> {text}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="container mx-auto max-w-4xl px-4 py-10 sm:py-14">
        <h2 className="text-2xl sm:text-3xl font-bold text-center text-foreground">How it works</h2>
        <ol className="mt-6 grid gap-4 sm:grid-cols-3">
          {steps.map((step, index) => (
            <li key={step.title} className="flex sm:flex-col gap-4 rounded-2xl border border-border bg-card p-4 sm:p-6">
              <span className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-secondary text-secondary-foreground">
                <step.icon className="h-6 w-6" aria-hidden="true" />
                <span className="absolute -top-2 -right-2 flex h-6 w-6 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">{index + 1}</span>
              </span>
              <span>
                <span className="block font-semibold text-foreground">{step.title}</span>
                <span className="mt-1 block text-sm text-muted-foreground">{step.text}</span>
              </span>
            </li>
          ))}
        </ol>

        <div className="mt-8 rounded-2xl border border-border bg-muted/40 p-5 text-center">
          <p className="flex items-center justify-center gap-2 font-semibold text-foreground">
            <Camera className="h-5 w-5 text-secondary" aria-hidden="true" /> What we shop for you
          </p>
          <ul className="mt-3 flex flex-wrap justify-center gap-2">
            {categories.map((name) => (
              <li key={name} className="rounded-full border border-border bg-background px-3 py-1.5 text-sm text-foreground">{name}</li>
            ))}
          </ul>
        </div>

        <div className="mt-10 text-center space-y-4">
          <h2 className="text-2xl font-bold text-foreground">Ready? Start your list now.</h2>
          <OrderButtons />
          <p className="text-sm text-muted-foreground">We are open 9:00 AM to 6:00 PM (Pakistan Standard Time). Orders placed later are handled the next working day.</p>
        </div>
      </section>
    </main>

    <Footer />
  </div>
);

export default StartOrder;
