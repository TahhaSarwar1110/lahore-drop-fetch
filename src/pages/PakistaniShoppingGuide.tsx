import { Link } from "react-router-dom";
import { ArrowRight, MessageCircle } from "lucide-react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { BUSINESS_WHATSAPP_NUMBER, buildWhatsAppUrl } from "@/utils/whatsapp";

const PakistaniShoppingGuide = () => (
  <div className="min-h-screen flex flex-col bg-background">
    <Header />
    <main className="flex-1 bg-muted/30">
      <article className="container mx-auto max-w-3xl px-4 py-12 sm:py-16">
        <Link to="/how-it-works" className="text-sm font-medium text-primary underline underline-offset-4">How Tabedaar works</Link>
        <h1 className="mt-5 text-3xl sm:text-4xl font-bold tracking-tight">Shopping from Pakistan: a guide for overseas customers</h1>
        <p className="mt-5 text-lg text-muted-foreground leading-relaxed">Want a Pakistani outfit for yourself, or a gift delivered to someone you love? Tabedaar is a personal shopper in Pakistan: our team shops from stores in Lahore on your behalf and arranges delivery locally, across Pakistan or overseas.</p>
        <p className="mt-4 text-muted-foreground leading-relaxed">This guide explains what to send us, how prices are confirmed and what to check before requesting international delivery. Shopping coverage currently starts in Lahore; it does not mean we can collect from every city in Pakistan.</p>

        <div className="mt-8 space-y-8 text-muted-foreground leading-relaxed">
          <section>
            <h2 className="text-xl font-bold text-foreground mb-3">1. Tell us exactly what you need</h2>
            <p>You can request fashion and clothing, gifts and personal items, food, groceries or other suitable items. For an outfit, include the brand or preferred shop, article or dress code, size, colour and quantity. Add reference photos when you have them. For a gift, describe the item and who should receive it.</p>
            <p className="mt-3">Give a rough expected price for each item, then add your shopping city, delivery address and contact details. The order form takes you through three short steps: your items, shopping and delivery, then review.</p>
          </section>
          <section>
            <h2 className="text-xl font-bold text-foreground mb-3">2. Wait for the confirmed item breakdown</h2>
            <p>Submitting a request is not a completed purchase or a guarantee of stock. The manager reviews your items, checks prices and confirms the approved order. An unavailable or unsuitable item may be rejected. Check the confirmed breakdown before paying your required advance.</p>
            <p className="mt-3">For clothing, a clear article code and reference photo help avoid confusion between similar designs. Ask support if a detail needs clarification rather than assuming a substitute will be purchased.</p>
          </section>
          <section>
            <h2 className="text-xl font-bold text-foreground mb-3">3. Understand the advance and service charges</h2>
            <p>No full payment is needed to submit your order. After confirmation, your order shows the required advance based on the agreed amount. Pay that amount using the payment details shown in your order and upload your payment proof; the manager verifies it before shopping proceeds.</p>
            <p className="mt-3">Your service charge is displayed before placement and remains fixed for that order. Delivery within Lahore is included. Out-of-city and international delivery charges are additional: confirm the destination and delivery costs with our team. See the current <Link to="/" className="text-primary underline underline-offset-4">service pricing on the homepage</Link> rather than relying on an old quote.</p>
          </section>
          <section>
            <h2 className="text-xl font-bold text-foreground mb-3">4. Review shopping proofs and the final balance</h2>
            <p>The rider records actual item spending and uploads shopping proofs. Item prices can differ from your estimate, so review the purchase details and final bill in your order. If more payment is required, submit the balance and proof for manager verification before delivery proceeds.</p>
            <p className="mt-3">If you paid more than the final amount, the difference is handled as a refund. Keep your refund bank details accurate and check the refund information in your order. Unavailable items and final spending are reflected in settlement; do not treat the initial estimate as the final shopping bill.</p>
          </section>
          <section>
            <h2 className="text-xl font-bold text-foreground mb-3">5. Check international delivery before ordering</h2>
            <p>Tell us the destination country, full address, recipient contact and any deadline. Ask our team to confirm whether the requested items can be sent there, the delivery charge and the expected timing. Do not assume that food, groceries or every product suitable for local delivery can also be shipped overseas.</p>
            <p className="mt-3">Ask whether customs duties, taxes or destination restrictions apply and who is responsible for them. This guide does not provide a country-specific customs quote or promise a delivery date. Read our <Link to="/terms" className="text-primary underline underline-offset-4">Terms of Service</Link> before placing your request.</p>
          </section>
          <section className="rounded-2xl border bg-card p-6">
            <h2 className="text-xl font-bold text-foreground mb-3">Need help with your shopping list?</h2>
            <p>Our operating hours are 9 AM–6 PM Pakistan Standard Time. You can submit an order anytime; requests outside these hours are processed the next working day. Contact support to clarify the items or overseas delivery before you order.</p>
            <div className="mt-5 flex flex-col sm:flex-row gap-3">
              <Button asChild size="lg"><Link to="/place-order">Start your shopping request <ArrowRight className="ml-2 h-4 w-4" /></Link></Button>
              <Button asChild size="lg" variant="outline"><a href={buildWhatsAppUrl(BUSINESS_WHATSAPP_NUMBER)} target="_blank" rel="noopener noreferrer"><MessageCircle className="mr-2 h-4 w-4" /> Ask on WhatsApp</a></Button>
            </div>
            <p className="mt-4 text-sm">No account needed to start — you create one at the last step. Already have an account? <Link to="/login" className="text-primary underline underline-offset-4">Log in</Link>.</p>
          </section>
        </div>
      </article>
    </main>
    <Footer />
  </div>
);

export default PakistaniShoppingGuide;