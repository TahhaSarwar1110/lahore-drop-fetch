import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  ShoppingCart,
  CheckCircle,
  CreditCard,
  ShoppingBag as ShoppingBagIcon,
  Truck,
  Loader2,
  ArrowRight,
  Users,
  Camera,
  DollarSign,
  Zap,
  ChevronDown,
  Star,
  MessageCircle,
  Shirt,
  Gift,
  UtensilsCrossed,
  Apple,
  Package,
  ShieldCheck,
  Heart,
  Headphones,
} from "lucide-react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { AIBotButton } from "@/components/AIBotButton";
import { PricingBundles } from "@/components/PricingBundles";
import { useAuth } from "@/hooks/useAuth";
import { TestimonialSlider } from "@/components/TestimonialSlider";
import { AnimatedText, AnimatedFadeIn } from "@/components/AnimatedText";
import { ShoppingCoverageSection } from "@/components/ShoppingCoverage";
import fashionImg from "@/assets/reference-fashion.jpg";
import foodImg from "@/assets/reference-food.jpg";
import groceriesImg from "@/assets/reference-grocery.jpg";
import giftsImg from "@/assets/reference-gift.jpg";
import othersImg from "@/assets/reference-others.jpg";
import heroBg from "@/assets/tabedar-hero-bg.jpg";
import { CustomerHome } from "@/components/customer/CustomerHome";

const Home = () => {
  const { isAuthenticated, isRider, user, userRoles, isRolesResolved } = useAuth();
  const navigate = useNavigate();

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  };

  const handleCategoryClick = () => {
    if (isAuthenticated) {
      navigate("/place-order");
    } else {
      navigate("/signup");
    }
  };

  const serviceItems = [
    {
      title: "Fashion & Clothing",
      subtitle: "Designer wear, traditional outfits & local brands",
      icon: Shirt,
      image: fashionImg,
    },
    {
      title: "Gifting & Personal Items",
      subtitle: "Surprise your loved ones with thoughtful gifts",
      icon: Gift,
      image: giftsImg,
    },
    {
      title: "Food Delivery",
      subtitle: "Meals from your favorite restaurants",
      icon: UtensilsCrossed,
      image: foodImg,
    },
    {
      title: "Groceries",
      subtitle: "Daily essentials and fresh items",
      icon: ShoppingCart,
      image: groceriesImg,
    },
    {
      title: "Anything Else",
      subtitle: "No product limitations — we shop it all",
      icon: Package,
      image: othersImg,
    },
  ];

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

  const trustFeatures = [
    {
      icon: Camera,
      title: "Photo Confirmation",
      description: "We send photos of your items before purchase for your approval",
    },
    {
      icon: Users,
      title: "Trusted Local Shoppers",
      description: "Experienced team who knows the best local stores and markets",
    },
    {
      icon: DollarSign,
      title: "Transparent Pricing",
      description: "No hidden fees — you only pay for items and delivery",
    },
    {
      icon: MessageCircle,
      title: "WhatsApp Support",
      description: "Get real-time updates and support via WhatsApp",
    },
  ];

  // Signed-in customers go straight to their orders; hold the marketing page
  // behind a brief loading state until the role lookup finishes, so the
  // default home never flashes.
  if (user && !isRolesResolved) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background" role="status" aria-label="Loading">
        <Loader2 className="h-7 w-7 animate-spin text-primary" />
      </div>
    );
  }

  if (user && userRoles.includes("customer") && !userRoles.some(role => ["admin", "manager", "rider"].includes(role))) {
    return <CustomerHome userId={user.id} />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <main className="flex-1">
        {/* Hero Section with Header */}
        <section className="relative overflow-hidden min-h-screen flex flex-col">
          {/* Hero background image - spans header and hero */}
          <div 
            className="absolute inset-0 bg-cover bg-center bg-no-repeat"
            style={{ backgroundImage: `url(${heroBg})` }}
          />
          {/* Vibrant gradient overlay for readability and appeal */}
          <div className="absolute inset-0 bg-gradient-to-br from-primary/85 via-primary/75 to-secondary/60" />

          {/* Header inside the hero */}
          <Header />

          {/* Animated background elements */}
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            <div className="absolute top-20 right-[10%] w-72 h-72 bg-white/10 rounded-full blur-3xl animate-pulse" />
            <div
              className="absolute bottom-20 left-[5%] w-96 h-96 bg-white/5 rounded-full blur-3xl animate-pulse"
              style={{ animationDelay: "1s" }}
            />
          </div>

          <div className="container mx-auto px-4 relative z-10 flex-1 flex items-center pt-24 md:pt-28">
            <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
              {/* Left side content */}
              <div className="space-y-8 text-center lg:text-left">
                <div className="space-y-6">
                  <h1 className="text-4xl sm:text-5xl lg:text-6xl xl:text-7xl font-bold tracking-tight leading-[1.1] text-white">
                    <AnimatedText
                      text="We Shop Anything from Pakistan —"
                      delay={0.2}
                      staggerDelay={0.06}
                    />
                    <br className="hidden sm:block" />
                    <AnimatedText
                      text="Delivered Straight to Your Loved Ones"
                      className="text-secondary"
                      delay={0.6}
                      staggerDelay={0.07}
                    />
                  </h1>
                  <AnimatedFadeIn delay={1.2}>
                    <p className="text-lg sm:text-xl text-white/90 max-w-xl mx-auto lg:mx-0">
                      From fashion and gifts to food and groceries — we handle the shopping, verification, and delivery for you.
                      <span className="block mt-2 font-semibold">Same-day delivery in Lahore.</span>
                    </p>
                  </AnimatedFadeIn>
                </div>

                <AnimatedFadeIn delay={1.4}>
                  <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
                    {!isRider && (
                      <Link to={isAuthenticated ? "/place-order" : "/signup"}>
                        <Button
                          size="lg"
                          className="w-full sm:w-auto text-lg px-8 h-14 rounded-2xl btn-cta"
                        >
                          Place Order
                          <ArrowRight className="ml-2 h-5 w-5" />
                        </Button>
                      </Link>
                    )}
                    <Button
                      size="lg"
                      variant="outline"
                      className="w-full sm:w-auto text-lg px-8 h-14 rounded-2xl bg-white/10 border-2 border-white/30 text-white hover:bg-white/20 hover:border-white/50 transition-all duration-300 backdrop-blur-sm"
                      onClick={() => scrollToSection("how-it-works")}
                    >
                      How It Works
                      <ChevronDown className="ml-2 h-5 w-5" />
                    </Button>
                  </div>
                </AnimatedFadeIn>

                {/* Trust badges */}
                <AnimatedFadeIn delay={1.6}>
                  <div className="flex flex-wrap gap-4 justify-center lg:justify-start pb-8 md:pb-12">
                    <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium bg-white/15 text-white backdrop-blur-sm transition-all duration-300 hover:bg-white/25 hover:scale-105">
                      <CheckCircle className="h-4 w-4" />
                      <span>Verified Shoppers</span>
                    </div>
                    <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium bg-white/15 text-white backdrop-blur-sm transition-all duration-300 hover:bg-white/25 hover:scale-105">
                      <Zap className="h-4 w-4" />
                      <span>Same-day Delivery</span>
                    </div>
                  </div>
                </AnimatedFadeIn>
              </div>

            </div>
          </div>
        </section>

        <ShoppingCoverageSection />

        {/* What We Shop Section */}
        <section id="what-we-shop" className="shopping-section py-12 lg:py-16 bg-card">
          <div className="mx-auto max-w-[1800px] px-4 lg:px-5">
            <AnimatedFadeIn className="text-center mb-7">
              <div className="flex items-center justify-center gap-8 mb-3" aria-hidden="true">
                <span className="h-[3px] w-20 sm:w-36 bg-secondary" />
                <div className="relative text-primary">
                  <ShoppingBagIcon className="h-12 w-12" strokeWidth={2.5} />
                  <span className="absolute inset-x-0 bottom-1 text-secondary font-bold text-xl">T</span>
                </div>
                <span className="h-[3px] w-20 sm:w-36 bg-secondary" />
              </div>
              <h2 className="text-3xl sm:text-4xl lg:text-6xl font-bold mb-2">
                What We Shop
              </h2>
              <p className="text-base sm:text-lg lg:text-xl text-muted-foreground mx-auto">
                From everyday essentials to special gifts — we shop and deliver it all
              </p>
            </AnimatedFadeIn>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-5 max-w-md sm:max-w-none mx-auto">
              {serviceItems.map((item, index) => (
                <article key={item.title} className="group shopping-photo-card">
                    <img
                      src={item.image}
                      alt={item.title}
                      loading="lazy"
                      width={400}
                      height={1024}
                      className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 motion-safe:group-hover:scale-105"
                    />
                  <div className="shopping-photo-shade absolute inset-0" />
                  <div className="relative z-10 flex flex-col justify-end h-full p-5 text-primary-foreground">
                    <item.icon className="h-9 w-9 mb-2 shrink-0" strokeWidth={1.8} />
                    <h3 className="font-bold text-xl leading-tight mb-2 text-primary-foreground">{item.title}</h3>
                    <p className="text-base leading-snug min-h-[66px] text-primary-foreground/90">{item.subtitle}</p>
                    <Button variant="ghost" onClick={handleCategoryClick} aria-label={`Shop ${item.title}`} className="shopping-photo-link mt-3 w-full h-11 p-0 justify-between text-primary-foreground hover:text-primary-foreground hover:bg-transparent">
                      <span className="flex items-center gap-3 text-sm font-semibold">Shop Now <ArrowRight className="h-5 w-5" /></span>
                      <div className="h-11 w-11 rounded-full bg-secondary text-secondary-foreground flex items-center justify-center shrink-0">
                        <ArrowRight className="h-6 w-6" />
                      </div>
                    </Button>
                  </div>
                </article>
              ))}
            </div>

            {/* Trust strip */}
            <AnimatedFadeIn delay={0.3}>
              <div className="shopping-trust-strip mt-7 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-y-6 py-6 px-5">
                {[
                  { icon: ShieldCheck, label: "Trusted Service", description: "Shop with confidence" },
                  { icon: Truck, label: "Worldwide Delivery", description: "From Lahore to anywhere" },
                  { icon: Heart, label: "Be There for Your Loved Ones", description: "Even from miles away" },
                  { icon: Headphones, label: "Dedicated Support", description: "We are here to help" },
                ].map((benefit) => (
                  <div key={benefit.label} className="shopping-trust-item flex items-center gap-4 xl:justify-center px-3">
                    <benefit.icon className="h-10 w-10 text-secondary shrink-0" strokeWidth={1.8} />
                    <div><p className="text-sm font-bold text-foreground">{benefit.label}</p><p className="text-sm text-muted-foreground">{benefit.description}</p></div>
                  </div>
                ))}
              </div>
            </AnimatedFadeIn>
          </div>
        </section>

        {/* How It Works Section */}
        <section id="how-it-works" className="py-20 lg:py-28 bg-muted/30">
          <div className="container mx-auto px-4">
            <div className="text-center mb-16">
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold mb-4">How It Works</h2>
              <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                Simple, transparent, and hassle-free shopping experience
              </p>
            </div>

            <div className="relative max-w-6xl mx-auto">
              {/* Connection line - desktop */}
              <div className="hidden lg:block absolute top-12 left-[12%] right-[12%] h-0.5 bg-gradient-to-r from-primary/20 via-primary to-primary/20" />

              <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-8 lg:gap-6">
                {steps.map((step, index) => (
                  <div key={index} className="relative flex flex-col items-center text-center group">
                    {/* Step number badge */}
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

            <div className="max-w-5xl mx-auto mt-16 grid grid-cols-1 md:grid-cols-2 gap-6">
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
              <div className="rounded-2xl border bg-card p-6 shadow-sm">
                <h3 className="font-bold text-lg mb-3 flex items-center gap-2">
                  <Truck className="h-5 w-5 text-primary" /> Service &amp; delivery charges
                </h3>
                <p className="text-sm text-muted-foreground mb-3">
                  Our service charge depends on your order price and is fixed once you place the order — see Service Pricing below.
                </p>
                <ul className="text-sm space-y-2">
                  <li className="flex gap-2"><CheckCircle className="h-4 w-4 text-success shrink-0 mt-0.5" /><span><strong>Within Lahore:</strong> delivery is included in the service charge.</span></li>
                  <li className="flex gap-2"><CheckCircle className="h-4 w-4 text-primary shrink-0 mt-0.5" /><span><strong>Out of city or international:</strong> courier delivery charges are additional.</span></li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* Why Choose Us Section */}
        <section className="py-20 lg:py-28 bg-background">
          <div className="container mx-auto px-4">
            <AnimatedFadeIn className="text-center mb-16">
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold mb-4">Why Choose Tabedaar.com?</h2>
              <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                We're committed to making your shopping experience safe, transparent, and convenient
              </p>
            </AnimatedFadeIn>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8 mb-16">
              {trustFeatures.map((feature, index) => (
                <AnimatedFadeIn key={index} delay={index * 0.1}>
                  <div className="feature-card text-center group h-full">
                    <div className="w-16 h-16 mx-auto mb-6 rounded-2xl bg-primary/10 flex items-center justify-center group-hover:bg-primary group-hover:shadow-glow-primary group-hover:scale-110 transition-all duration-300">
                      <feature.icon className="h-8 w-8 text-primary group-hover:text-white transition-colors" />
                    </div>
                    <h3 className="font-bold text-lg mb-3">{feature.title}</h3>
                    <p className="text-sm text-muted-foreground">{feature.description}</p>
                  </div>
                </AnimatedFadeIn>
              ))}
            </div>

            {/* Testimonials */}
            <div className="max-w-4xl mx-auto">
              <h3 className="text-2xl font-bold text-center mb-8">What Our Customers Say</h3>
              <TestimonialSlider />
            </div>
          </div>
        </section>

        {/* Pricing Section */}
        <section className="py-20 lg:py-28 bg-muted/30">
          <div className="container mx-auto px-4">
            <div className="text-center mb-16">
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold mb-4">Service Pricing</h2>
              <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                Transparent pricing with no hidden charges
              </p>
            </div>

            <PricingBundles />

            {/* Trust microcopy */}
            <div className="mt-12 flex flex-wrap justify-center gap-6 text-sm text-muted-foreground">
              <div className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-success" />
                <span>No hidden charges</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-success" />
                <span>Photo confirmation</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-success" />
                <span>WhatsApp support</span>
              </div>
            </div>

            {/* Payment methods */}
            <div className="mt-8 text-center">
              <p className="text-muted-foreground">
                <span className="font-medium text-foreground">Payment Options:</span> Online Payment • Cash on Delivery
              </p>
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="py-20 lg:py-28 relative overflow-hidden bg-primary">
          <div className="absolute inset-0 opacity-10">
            <div className="absolute top-0 right-0 w-96 h-96 bg-white rounded-full blur-3xl" />
            <div className="absolute bottom-0 left-0 w-72 h-72 bg-white rounded-full blur-3xl" />
          </div>

          <div className="container mx-auto px-4 relative z-10 text-center">
            <AnimatedFadeIn>
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold mb-6 text-white">
                Ready to Shop from Pakistan?
              </h2>
            </AnimatedFadeIn>
            <AnimatedFadeIn delay={0.15}>
              <p className="text-xl text-white/90 mb-10 max-w-2xl mx-auto">
                Join satisfied customers who trust us for their shopping needs — worldwide delivery available!
              </p>
            </AnimatedFadeIn>
            <AnimatedFadeIn delay={0.3}>
              <Link to={isAuthenticated ? "/place-order" : "/signup"}>
                <Button
                  size="lg"
                  className="text-lg px-10 h-14 rounded-2xl btn-cta animate-pulse-soft"
                >
                  {isAuthenticated ? "Place Your Order" : "Get Started Today"}
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </Link>
            </AnimatedFadeIn>
          </div>
        </section>
      </main>

      <Footer />
      <AIBotButton />
    </div>
  );
};

export default Home;