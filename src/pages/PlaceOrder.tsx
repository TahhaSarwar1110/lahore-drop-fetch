import { useState, useEffect, useRef } from "react";
import { ShoppingCoverageBanner } from "@/components/ShoppingCoverage";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { AIBotButton } from "@/components/AIBotButton";
import { OrderItemForm, OrderItem } from "@/components/OrderItemForm";
import { CountryCodeSelect } from "@/components/CountryCodeSelect";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { X, MapPin, ChevronDown, ChevronUp, Pencil, Info, CheckCircle2, ArrowLeft, ArrowRight } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { z } from "zod";
import { useOrderPricing } from "@/hooks/usePricingEngine";
import { formatPkr, getOrderPricingState } from "@/utils/pricingEngine";
import type { Json } from "@/integrations/supabase/types";
import { useOperatingCities } from "@/hooks/useOperatingCities";
import { isAvailableOriginCity } from "@/utils/operatingCities";
import { LocationPickerMap } from "@/components/map/LocationPickerMap";
import { useAuth } from "@/hooks/useAuth";
import { sendWhatsAppNotification } from "@/utils/whatsappNotification";
import { triggerNotification } from "@/utils/notify";
import { getItemTotalPrice } from "@/utils/orderPricing";
import { PLACE_ORDER_STEPS, resolveStep, type PlaceOrderStep } from "@/utils/placeOrderSteps";
import { trackPlacedOrder } from "@/lib/metaPixel";
import { recordInsight } from "@/lib/siteInsights";
import { WHATSAPP_TEMPLATES } from "@/utils/whatsappTemplates";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";

type DeliveryType = "within_city" | "out_of_city" | "out_of_country";

const countryCodes = [
  { code: "+92", country: "Pakistan", flag: "🇵🇰", minLength: 10, maxLength: 10, placeholder: "3001234567" },
  { code: "+1", country: "USA/Canada", flag: "🇺🇸", minLength: 10, maxLength: 10, placeholder: "2025551234" },
  { code: "+44", country: "UK", flag: "🇬🇧", minLength: 10, maxLength: 11, placeholder: "7911123456" },
  { code: "+971", country: "UAE", flag: "🇦🇪", minLength: 9, maxLength: 9, placeholder: "501234567" },
  { code: "+966", country: "Saudi Arabia", flag: "🇸🇦", minLength: 9, maxLength: 9, placeholder: "512345678" },
  { code: "+61", country: "Australia", flag: "🇦🇺", minLength: 9, maxLength: 9, placeholder: "412345678" },
  { code: "+49", country: "Germany", flag: "🇩🇪", minLength: 10, maxLength: 11, placeholder: "15123456789" },
  { code: "+33", country: "France", flag: "🇫🇷", minLength: 9, maxLength: 9, placeholder: "612345678" },
  { code: "+39", country: "Italy", flag: "🇮🇹", minLength: 9, maxLength: 10, placeholder: "3123456789" },
  { code: "+86", country: "China", flag: "🇨🇳", minLength: 11, maxLength: 11, placeholder: "13812345678" },
  { code: "+91", country: "India", flag: "🇮🇳", minLength: 10, maxLength: 10, placeholder: "9876543210" },
  { code: "+81", country: "Japan", flag: "🇯🇵", minLength: 10, maxLength: 11, placeholder: "9012345678" },
  { code: "+82", country: "South Korea", flag: "🇰🇷", minLength: 9, maxLength: 10, placeholder: "1012345678" },
  { code: "+60", country: "Malaysia", flag: "🇲🇾", minLength: 9, maxLength: 10, placeholder: "123456789" },
  { code: "+65", country: "Singapore", flag: "🇸🇬", minLength: 8, maxLength: 8, placeholder: "81234567" },
  { code: "+974", country: "Qatar", flag: "🇶🇦", minLength: 8, maxLength: 8, placeholder: "33123456" },
  { code: "+973", country: "Bahrain", flag: "🇧🇭", minLength: 8, maxLength: 8, placeholder: "36001234" },
  { code: "+968", country: "Oman", flag: "🇴🇲", minLength: 8, maxLength: 8, placeholder: "92123456" },
  { code: "+965", country: "Kuwait", flag: "🇰🇼", minLength: 8, maxLength: 8, placeholder: "50012345" },
];

const parseStoredPhone = (stored: string): { code: string; local: string } => {
  if (!stored) return { code: "+92", local: "" };
  // Find longest matching country code prefix
  const sorted = [...countryCodes].sort((a, b) => b.code.length - a.code.length);
  for (const c of sorted) {
    if (stored.startsWith(c.code)) {
      return { code: c.code, local: stored.slice(c.code.length).replace(/\D/g, "") };
    }
  }
  return { code: "+92", local: stored.replace(/\D/g, "") };
};

const buildOrderSchema = (countryCode: string) => {
  const country = countryCodes.find((c) => c.code === countryCode);
  const minLength = country?.minLength ?? 8;
  const maxLength = country?.maxLength ?? 11;
  const label = minLength === maxLength ? `${minLength}` : `${minLength}-${maxLength}`;
  return z.object({
    fullName: z.string().trim().min(2, "Name must be at least 2 characters"),
    phone: z
      .string()
      .trim()
      .min(minLength, `Phone number must be ${label} digits`)
      .max(maxLength, `Phone number must be ${label} digits`)
      .regex(/^\d+$/, "Phone number must contain only digits"),
    deliveryAddress: z.string().trim().min(10, "Delivery address is required (min 10 characters)"),
  });
};


/**
 * Shown on the order form: the amount collected now is an estimate, so the
 * verified bill can still come out higher (customer tops up) or lower
 * (customer is refunded) once the rider reports actual item costs.
 * Delivery/service charges never change after the order is placed.
 */
const BillingDisclaimer = () => (
  <div className="flex gap-2.5 p-3 rounded-xl border border-secondary/25 bg-secondary/5">
    <Info className="h-4 w-4 mt-0.5 shrink-0 text-secondary" aria-hidden="true" />
    <p className="text-xs leading-relaxed text-foreground">
      <span className="font-semibold">Please note:</span> no full payment is needed to place your order. Once our team
      confirms your order, you only pay an advance (a share of the confirmed total) before shopping starts. The order
      total is an estimate. After shopping, the actual
      item prices are verified, so the final bill can be{" "}
      <span className="font-semibold">more or less than the confirmed total</span>. You pay the remaining balance after shopping, before
      delivery. If you have paid more than the final bill, the extra balance will be refunded to your account.
    </p>
  </div>
);

const PlaceOrder = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [fullName, setFullName] = useState("");
  const [countryCode, setCountryCode] = useState("+92");
  const [phone, setPhone] = useState("");
  const [deliveryType, setDeliveryType] = useState<DeliveryType>("within_city");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [deliveryFromCity, setDeliveryFromCity] = useState("");
  const [deliveryLocation, setDeliveryLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [orderItems, setOrderItems] = useState<OrderItem[]>([]);
  const [editingItem, setEditingItem] = useState<OrderItem | null>(null);
  const [loading, setLoading] = useState(false);
  const [orderPlaced, setOrderPlaced] = useState(false);
  const submittingRef = useRef(false);
  const [showDeliveryMap, setShowDeliveryMap] = useState(false);
  // Three-step layout. The previous single-page screen is kept in PlaceOrderClassic.tsx.
  const [step, setStep] = useState<PlaceOrderStep>(1);
  const [stepError, setStepError] = useState<string | null>(null);
  const navigate = useNavigate();
  const { toast } = useToast();
  const shoppingBillPkr = Math.round(orderItems.reduce((total, item) => total + getItemTotalPrice(item.itemData), 0));
  const { pricing, isLoading: pricingLoading, isError: pricingError, refetch: refetchPricing } = useOrderPricing(orderItems.length, shoppingBillPkr, isAuthenticated);
  const { canPlaceOrder, minimum, shortfall } = getOrderPricingState(pricing, shoppingBillPkr, pricingLoading, pricingError);
  const { data: operatingCities = [], isLoading: citiesLoading, isError: citiesError, refetch: reloadCities } = useOperatingCities(false, isAuthenticated);

  useEffect(() => {
    if (deliveryFromCity && !isAvailableOriginCity(deliveryFromCity, operatingCities)) setDeliveryFromCity("");
  }, [deliveryFromCity, operatingCities]);

  useEffect(() => {
    const checkAuthAndRole = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        navigate("/login");
        return;
      }
      
      // Check if user has customer or admin role (only these can place orders)
      const { data: roles } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", session.user.id);
      
      const userRoles = roles?.map(r => r.role) || [];
      const canPlaceOrder = userRoles.includes("customer") || userRoles.includes("admin");
      
      if (!canPlaceOrder) {
        toast({
          title: "Access Denied",
          description: "Only customers can place orders.",
          variant: "destructive",
        });
        navigate("/");
        return;
      }
      
      setIsAuthenticated(true);
      
      // Load profile data
      const { data: profileData } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", session.user.id)
        .single();
      
      if (profileData) {
        setFullName(profileData.full_name || "");
        const parsed = parseStoredPhone(profileData.phone || "");
        setCountryCode(parsed.code);
        setPhone(parsed.local);
      }
    };
    
    checkAuthAndRole();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) {
        navigate("/login");
      }
    });

    return () => subscription.unsubscribe();
  }, [navigate, toast]);

  // A step's warning goes away as soon as the customer edits that step.
  useEffect(() => { setStepError(null); }, [deliveryFromCity, deliveryAddress]);

  // Reset delivery location when switching away from within_city
  useEffect(() => {
    if (deliveryType !== "within_city") {
      setDeliveryLocation(null);
      setShowDeliveryMap(false);
    }
  }, [deliveryType]);

  const handleAddItem = (item: OrderItem) => {
    setOrderItems((prev) => {
      const existingIdx = prev.findIndex((i) => i.id === item.id);
      if (existingIdx >= 0) {
        const next = [...prev];
        next[existingIdx] = item;
        return next;
      }
      return [...prev, item];
    });
    setEditingItem(null);
    setStepError(null);
    // Show the customer that the item landed in their list.
    setTimeout(() => document.getElementById("your-items-section")?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
  };

  const handleRemoveItem = (id: string) => {
    setOrderItems(orderItems.filter((item) => item.id !== id));
    if (editingItem?.id === id) setEditingItem(null);
  };

  const handleEditItem = (item: OrderItem) => {
    setEditingItem(item);
    // Scroll to form
    setTimeout(() => {
      document.getElementById("add-items-section")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 50);
  };

  const finishOrder = () => {
    setOrderPlaced(false);
    navigate("/order-history");
  };

  const handleSubmitOrder = async () => {
    if (submittingRef.current || orderPlaced) return;
    if (orderItems.length === 0) {
      toast({
        title: "No Items",
        description: "Please add at least one item to your order",
        variant: "destructive",
      });
      return;
    }

    if (!canPlaceOrder) return;

    submittingRef.current = true;
    setLoading(true);
    let saved = false;
    try {
      buildOrderSchema(countryCode).parse({ fullName, phone, deliveryAddress });
      const latestCities = await reloadCities();
      if (latestCities.isError || !isAvailableOriginCity(deliveryFromCity, latestCities.data ?? [])) {
        toast({ title: "Select an operating city", description: "Please select an available Deliver From City before placing your order.", variant: "destructive" });
        return;
      }
      const itemsToInsert = orderItems.map((item) => ({
        item_type: item.itemType,
        item_data: item.itemData,
        image_url: item.imageUrl || null,
        pickup_latitude: item.pickupLat ?? null,
        pickup_longitude: item.pickupLng ?? null,
      }));

      // The server derives the bill and authoritative charge, then saves order + items atomically.
      const { data: orderData, error: orderError } = await supabase.rpc("place_order_with_pricing", {
        p_delivery_address: deliveryAddress,
        p_delivery_type: deliveryType,
        p_delivery_from_city: deliveryFromCity,
        p_delivery_latitude: deliveryLocation?.lat ?? (null as unknown as number),
        p_delivery_longitude: deliveryLocation?.lng ?? (null as unknown as number),
        p_items: itemsToInsert as unknown as Json,
      });

      if (orderError) throw orderError;
      if (!orderData) throw new Error("The server did not return the saved order. Please try again.");
      saved = true;
      void trackPlacedOrder(orderData.id).catch(() => console.warn("Order advertising measurement unavailable"));
      recordInsight("order_placed");

      const shortId = orderData.id.slice(0, 8);
      // Notifications must never turn a saved order into an error.
      try {
        await triggerNotification({ event_type: "order_placed", order_id: orderData.id });
      } catch (e) {
        console.error("Order notification failed:", e);
      }
      // Customer confirmation: built entirely server-side from the saved order.
      supabase.functions
        .invoke("send-whatsapp", { body: { event: "order_received", orderId: orderData.id } })
        .then(({ data, error }) => {
          if (error || data?.success === false) console.error("WhatsApp order confirmation failed:", error ?? data);
        })
        .catch((e) => console.error("WhatsApp order confirmation failed:", e));
      supabase.functions
        .invoke("send-notification-email", { body: { event: "order_received", orderId: orderData.id } })
        .then(({ error }) => { if (error) console.error("Email order confirmation failed:", error); })
        .catch((e) => console.error("Email order confirmation failed:", e));
      sendWhatsAppNotification({
        role: "manager",
        templateName: WHATSAPP_TEMPLATES.newOrderManager.name,
        templateLanguage: WHATSAPP_TEMPLATES.newOrderManager.language,
        message: `Tabedaar.com: New order #${shortId} placed by ${fullName} (${countryCode}${phone}) with ${orderItems.length} item(s). Please review it.`,
      }).catch((e) => console.error("Manager WhatsApp alert failed:", e));

      setOrderPlaced(true);
    } catch (error) {
      if (error instanceof z.ZodError) {
        toast({
          title: "Validation Error",
          description: error.errors[0].message,
          variant: "destructive",
        });
      } else {
        const message = error instanceof Error
          ? error.message
          : typeof error === "object" && error !== null && "message" in error && typeof error.message === "string"
            ? error.message
            : "Failed to place order. Please try again.";
        toast({
          title: "Unable to Place Order",
          description: message,
          variant: "destructive",
        });
      }
    } finally {
      setLoading(false);
      // Keep the guard locked once saved so the same order can't be resubmitted.
      if (!saved) submittingRef.current = false;
    }
  };

  const getDeliveryTypeLabel = (type: DeliveryType) => {
    switch (type) {
      case "within_city":
        return "Within City";
      case "out_of_city":
        return "Out of City";
      case "out_of_country":
        return "Out of Country";
    }
  };


  const stepState = { itemCount: orderItems.length, minimum, shortfall, deliveryFromCity, deliveryAddress };
  const currentStep = PLACE_ORDER_STEPS[step - 1];

  // The step is kept in memory, not in the URL: a query string on /place-order
  // would switch off order-placement measurement for this visit.
  const goToStep = (target: PlaceOrderStep) => {
    const resolved = resolveStep(target, stepState);
    setStepError(resolved.blocker);
    setEditingItem(null);
    setStep(resolved.step);
    if (resolved.step !== step) {
      setTimeout(() => document.getElementById("place-order-top")?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
    }
  };

  const cardClass = "mobile-card lg:border lg:rounded-2xl lg:shadow-lg p-4 lg:p-6";

  const renderItems = (editable: boolean) =>
    orderItems.map((item) => (
      <div key={item.id} className="relative bg-muted/50 rounded-xl p-3 border border-border/50">
        {editable && (
          <div className="absolute top-2 right-2 flex gap-1">
            <Button variant="ghost" size="sm" className="h-8 w-8 p-0 rounded-full" onClick={() => handleEditItem(item)} aria-label="Edit item">
              <Pencil className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="sm" className="h-8 w-8 p-0 rounded-full" onClick={() => handleRemoveItem(item.id)} aria-label="Remove item">
              <X className="h-4 w-4" />
            </Button>
          </div>
        )}
        <p className="font-semibold text-sm text-primary">{item.itemType}</p>
        <div className={`mt-1.5 text-xs text-muted-foreground space-y-0.5 ${editable ? "pr-16" : ""}`}>
          {Object.entries(item.itemData).map(([key, value]) => (
            <p key={key}>
              <span className="font-medium text-foreground/70">{key}:</span> {value}
            </p>
          ))}
          {item.imageUrl && <p className="text-xs text-primary">📷 Image attached</p>}
        </div>
      </div>
    ));

  const minimumNotice = shortfall > 0 && minimum !== null ? (
    <div role="alert" className="rounded-xl border border-secondary/30 bg-secondary/5 p-3 text-sm text-foreground">
      Minimum order price is {formatPkr(minimum)}. Please add more items worth at least {formatPkr(shortfall)} to place your order.
    </div>
  ) : pricing && !pricing.allowed ? (
    <div role="alert" className="rounded-xl border border-secondary/30 bg-secondary/5 p-3 text-sm text-foreground">{pricing.message}</div>
  ) : null;

  const stepErrorNotice = stepError && (
    <div role="alert" className="p-3 rounded-xl border border-destructive/30 bg-destructive/5 text-sm text-destructive">{stepError}</div>
  );

  const primaryButtonClass = "flex-1 mobile-button h-14 text-base bg-secondary text-secondary-foreground hover:bg-secondary/90 shadow-glow-accent";

  return (
    <div className="min-h-screen flex flex-col tap-highlight-none bg-background">
      <Header />

      <main className="flex-1 native-scroll">
        {/* Mobile: full-width native layout. Desktop: centered card layout */}
        <div className="mx-auto max-w-[1200px] lg:px-6 lg:py-10">
          <div className="grid lg:grid-cols-5 lg:gap-10">
            {/* Left - Gradient Panel with the three steps (desktop only) */}
            <div className="hidden lg:flex lg:col-span-2 items-start justify-center bg-gradient-to-br from-primary to-accent rounded-2xl p-8 sticky top-24 self-start">
              <div className="text-primary-foreground space-y-6 py-6 w-full">
                <div className="text-center space-y-3">
                  <h1 className="text-3xl font-bold">Place Your Order</h1>
                  <p className="text-base opacity-90 leading-relaxed">Three short steps and we'll get it delivered to your doorstep</p>
                </div>
                <ol className="space-y-3">
                  {PLACE_ORDER_STEPS.map((s) => (
                    <li key={s.step} className={`flex items-start gap-3 rounded-xl p-3 ${s.step === step ? "bg-white/15" : "opacity-70"}`}>
                      <span className={`w-7 h-7 shrink-0 rounded-full flex items-center justify-center text-xs font-bold ${s.step <= step ? "bg-secondary text-secondary-foreground" : "bg-white/20"}`}>
                        {s.step < step ? "✓" : s.step}
                      </span>
                      <span>
                        <span className="block text-sm font-semibold">{s.title}</span>
                        <span className="block text-xs opacity-80">{s.hint}</span>
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>

            {/* Right - Form */}
            <div className="lg:col-span-3 w-full">
              {/* Mobile page title */}
              <div className="lg:hidden px-4 pt-4 pb-2">
                <h1 className="text-xl font-bold text-foreground">Place Your Order</h1>
              </div>

              {/* Progress */}
              <div id="place-order-top" className="px-4 lg:px-0 pt-2 pb-1 scroll-mt-24">
                <p className="text-xs font-semibold uppercase tracking-wide text-secondary">Step {step} of 3</p>
                <h2 className="text-lg lg:text-xl font-bold text-foreground mt-0.5">{currentStep.title}</h2>
                <div className="flex gap-1.5 mt-3" role="progressbar" aria-label="Order progress" aria-valuemin={1} aria-valuemax={3} aria-valuenow={step}>
                  {PLACE_ORDER_STEPS.map((s) => (
                    <span key={s.step} className={`h-1.5 flex-1 rounded-full ${s.step <= step ? "bg-secondary" : "bg-muted"}`} />
                  ))}
                </div>
              </div>

              {/* ---------- Step 1: items ---------- */}
              {step === 1 && (
                <>
                  <div className="px-4 lg:px-0 pt-3 pb-1">
                    <ShoppingCoverageBanner />
                  </div>

                  <section id="add-items-section" className="px-4 lg:px-0 py-3 scroll-mt-24">
                    <div className={cardClass}>
                      <h3 className="text-base font-semibold text-foreground mb-4">
                        {editingItem ? "Edit Item" : orderItems.length > 0 ? "Add another item" : "Add your first item"}
                      </h3>
                      <OrderItemForm
                        onAddItem={handleAddItem}
                        initialItem={editingItem}
                        onCancel={editingItem ? () => setEditingItem(null) : undefined}
                      />
                    </div>
                  </section>

                  {orderItems.length > 0 && (
                    <section id="your-items-section" className="px-4 lg:px-0 py-3 scroll-mt-24">
                      <div className={`${cardClass} space-y-3`}>
                        <h3 className="text-base font-semibold text-foreground">Your items ({orderItems.length})</h3>
                        {renderItems(true)}
                        <div className="flex justify-between items-center py-2">
                          <span className="text-sm text-muted-foreground">Estimated shopping bill</span>
                          <span className="text-sm font-bold">PKR {shoppingBillPkr.toLocaleString()}</span>
                        </div>
                        {minimumNotice}
                      </div>
                    </section>
                  )}

                  <section className="px-4 lg:px-0 py-3 pb-6 safe-area-bottom space-y-2">
                    {stepErrorNotice}
                    <div className="flex gap-3">
                      <Button onClick={() => goToStep(2)} className={primaryButtonClass} size="lg">
                        Continue <ArrowRight className="h-5 w-5 ml-1" aria-hidden="true" />
                      </Button>
                    </div>
                  </section>
                </>
              )}

              {/* ---------- Step 2: shopping city and delivery ---------- */}
              {step === 2 && (
                <>
                  <section className="px-4 lg:px-0 py-3">
                    <div className={`${cardClass} space-y-4`}>
                      <div className="space-y-1.5">
                        <Label htmlFor="delivery-from-city" className="mobile-label">Deliver From City <span className="text-destructive">*</span></Label>
                        <Select value={deliveryFromCity} onValueChange={setDeliveryFromCity} disabled={citiesLoading || citiesError || operatingCities.length === 0}>
                          <SelectTrigger id="delivery-from-city" className="mobile-input w-full"><SelectValue placeholder={citiesLoading ? "Loading cities…" : "Select city"} /></SelectTrigger>
                          <SelectContent>{operatingCities.map(city => <SelectItem key={city.id} value={city.name}>{city.name}</SelectItem>)}</SelectContent>
                        </Select>
                        <p className="text-xs text-muted-foreground">The city where we will shop for your items.</p>
                        {citiesError ? <div role="alert" className="text-sm text-destructive">Could not load operating cities. <Button variant="outline" size="sm" onClick={() => reloadCities()}>Retry</Button></div> : !citiesLoading && operatingCities.length === 0 ? <p className="text-sm text-muted-foreground">No operating cities are currently available.</p> : null}
                      </div>

                      <div className="space-y-1.5">
                        <label className="mobile-label">
                          Delivery Type <span className="text-destructive">*</span>
                        </label>
                        <Select value={deliveryType} onValueChange={(value: DeliveryType) => setDeliveryType(value)}>
                          <SelectTrigger className="mobile-input w-full">
                            <SelectValue placeholder="Select delivery type" />
                          </SelectTrigger>
                          <SelectContent className="bg-background border border-border z-50">
                            <SelectItem value="within_city">Within City</SelectItem>
                            <SelectItem value="out_of_city">Out of City</SelectItem>
                            <SelectItem value="out_of_country">Out of Country</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      {deliveryType !== "within_city" && (
                        <div className="rounded-xl border border-amber-300 bg-amber-50 dark:bg-amber-950/40 dark:border-amber-800 p-3">
                          <p className="text-xs sm:text-sm text-amber-900 dark:text-amber-200">
                            <span className="font-semibold">Note:</span> For {getDeliveryTypeLabel(deliveryType).toLowerCase()} orders, delivery charges are calculated by our manager after purchasing the goods, based on the total weight. Only service charges are billed now — you will be notified separately to pay the delivery charges before dispatch.
                          </p>
                        </div>
                      )}

                      <div className="space-y-1.5">
                        <label className="mobile-label" htmlFor="delivery-address">
                          Delivery Address <span className="text-destructive">*</span>
                        </label>
                        <Input
                          id="delivery-address"
                          className="mobile-input"
                          placeholder="Complete delivery address"
                          value={deliveryAddress}
                          onChange={(e) => setDeliveryAddress(e.target.value)}
                        />
                      </div>

                      {/* Delivery Location Map - Only for within city */}
                      {deliveryType === "within_city" && (
                        <Collapsible open={showDeliveryMap} onOpenChange={setShowDeliveryMap}>
                          <CollapsibleTrigger asChild>
                            <Button variant="outline" className="w-full justify-between h-12 rounded-xl text-sm">
                              <span className="flex items-center gap-2">
                                <MapPin className="h-4 w-4" />
                                Select Location on Map (Optional)
                              </span>
                              {showDeliveryMap ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                            </Button>
                          </CollapsibleTrigger>
                          <CollapsibleContent className="pt-3">
                            <div className="space-y-2">
                              <p className="text-xs text-muted-foreground">Tap the map to mark your delivery location</p>
                              <LocationPickerMap
                                onLocationSelect={(lat, lng) => setDeliveryLocation({ lat, lng })}
                                label="Delivery Location"
                              />
                              {deliveryLocation && (
                                <p className="text-sm text-green-600 font-medium">
                                  ✓ Location: {deliveryLocation.lat.toFixed(4)}, {deliveryLocation.lng.toFixed(4)}
                                </p>
                              )}
                            </div>
                          </CollapsibleContent>
                        </Collapsible>
                      )}
                    </div>
                  </section>

                  <section className="px-4 lg:px-0 py-3 pb-6 safe-area-bottom space-y-2">
                    {stepErrorNotice}
                    <div className="flex gap-3">
                      <Button variant="outline" onClick={() => goToStep(1)} className="mobile-button h-14 px-5" size="lg">
                        <ArrowLeft className="h-5 w-5 mr-1" aria-hidden="true" /> Back
                      </Button>
                      <Button onClick={() => goToStep(3)} className={primaryButtonClass} size="lg">
                        Continue <ArrowRight className="h-5 w-5 ml-1" aria-hidden="true" />
                      </Button>
                    </div>
                  </section>
                </>
              )}

              {/* ---------- Step 3: contact details, review and submit ---------- */}
              {step === 3 && (
                <>
                  <section className="px-4 lg:px-0 py-3">
                    <div className={`${cardClass} space-y-4`}>
                      <h3 className="text-base font-semibold text-foreground">Your contact details</h3>

                      <div className="space-y-1.5">
                        <label className="mobile-label" htmlFor="full-name">Full Name</label>
                        <Input
                          id="full-name"
                          className="mobile-input"
                          placeholder="Your name"
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="mobile-label" htmlFor="phone-number">Phone Number <span className="text-destructive">*</span></label>
                        <div className="flex gap-2">
                          <CountryCodeSelect value={countryCode} onValueChange={setCountryCode} countryCodes={countryCodes} />
                          <Input
                            id="phone-number"
                            className="mobile-input flex-1"
                            type="tel"
                            inputMode="numeric"
                            placeholder={countryCodes.find(c => c.code === countryCode)?.placeholder || "Phone number"}
                            value={phone}
                            onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                            maxLength={countryCodes.find(c => c.code === countryCode)?.maxLength || 11}
                          />
                        </div>
                      </div>
                    </div>
                  </section>

                  <section className="px-4 lg:px-0 py-3">
                    <div className={`${cardClass} space-y-3`}>
                      <div className="flex items-center justify-between gap-3">
                        <h3 className="text-base font-semibold text-foreground">Order Summary</h3>
                        <Button variant="ghost" size="sm" onClick={() => goToStep(1)}>
                          <Pencil className="h-4 w-4 mr-1" aria-hidden="true" /> Edit items
                        </Button>
                      </div>

                      {renderItems(false)}

                      <div className="space-y-2 pt-2">
                        <div className="flex justify-between gap-3 py-2 border-b border-border/50">
                          <span className="text-sm text-muted-foreground">Deliver From City</span>
                          <span className="text-sm font-medium break-words text-right">{deliveryFromCity || "—"}</span>
                        </div>
                        <div className="flex justify-between items-center py-2 border-b border-border/50">
                          <span className="text-sm text-muted-foreground">Delivery Type</span>
                          <span className="text-sm font-medium">{getDeliveryTypeLabel(deliveryType)}</span>
                        </div>
                        <div className="flex justify-between gap-3 py-2 border-b border-border/50">
                          <span className="text-sm text-muted-foreground shrink-0">Delivery Address</span>
                          <span className="text-sm font-medium break-words text-right">
                            {deliveryAddress}{" "}
                            <button type="button" className="text-secondary underline underline-offset-2" onClick={() => goToStep(2)}>Change</button>
                          </span>
                        </div>
                        <div className="flex justify-between items-center py-2 border-b border-border/50">
                          <span className="text-sm text-muted-foreground">Total Items</span>
                          <span className="text-sm font-medium">{orderItems.length}</span>
                        </div>
                        <div className="flex justify-between items-center py-2 border-b border-border/50">
                          <span className="text-sm text-muted-foreground">Shopping Bill</span>
                          <span className="text-sm font-bold">PKR {shoppingBillPkr.toLocaleString()}</span>
                        </div>

                        {pricingLoading && <p role="status" className="text-sm text-muted-foreground">Checking order eligibility…</p>}
                        {canPlaceOrder && <div className="flex justify-between items-center gap-3 py-2 border-b border-border/50">
                          <div>
                            <span className="text-sm text-muted-foreground block">Delivery & Service Charges</span>
                            {pricing?.allowed && <span className="text-xs text-muted-foreground/70">{pricing.mechanism_name} · {pricing.applied_tier}</span>}
                          </div>
                          <span className="text-sm font-bold shrink-0">{pricing?.service_charge_pkr != null ? `PKR ${pricing.service_charge_pkr.toLocaleString()}` : "—"}</span>
                        </div>}
                        {pricingError && <div role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm"><p className="text-destructive">Could not calculate the current charge.</p><Button variant="outline" size="sm" className="mt-2" onClick={() => refetchPricing()}>Retry pricing</Button></div>}
                        {minimumNotice}

                        {canPlaceOrder && <div className="flex justify-between items-center py-3 bg-primary/5 rounded-xl px-3 -mx-1">
                          <span className="font-semibold text-sm">
                            {deliveryType === "within_city" ? "Grand Total" : "Total Payable Now"}
                          </span>
                          <span className="text-lg font-bold text-primary">
                            {pricing?.allowed && pricing.initial_payable_pkr != null ? `PKR ${pricing.initial_payable_pkr.toLocaleString()}` : "—"}
                          </span>
                        </div>}

                        {canPlaceOrder && deliveryType !== "within_city" && (
                          <p className="text-xs text-muted-foreground italic pt-1">
                            * Delivery charges will be billed separately after your goods are purchased and weighed.
                          </p>
                        )}

                        <BillingDisclaimer />
                      </div>
                    </div>
                  </section>

                  {/* Submit button section - with bottom safe area */}
                  <section className="px-4 lg:px-0 py-3 pb-6 safe-area-bottom">
                    <div className="space-y-2">
                      {(!fullName || !phone) && (
                        <div className="p-3 bg-muted border border-border rounded-xl">
                          <p className="text-xs text-foreground">⚠️ Enter your name and phone number to place the order</p>
                        </div>
                      )}
                      <div className="flex gap-2.5 p-3 rounded-xl border border-primary/15 bg-primary/5">
                        <Info className="h-4 w-4 mt-0.5 shrink-0 text-primary" aria-hidden="true" />
                        <p className="text-xs leading-relaxed text-foreground">
                          Our operating hours are <span className="font-semibold">9:00 AM to 6:00 PM (Pakistan Standard Time)</span>. Orders placed outside these hours will be processed the next working day.
                        </p>
                      </div>
                      <div className="flex gap-3">
                        <Button variant="outline" onClick={() => goToStep(2)} className="mobile-button h-14 px-5" size="lg" disabled={loading || orderPlaced}>
                          <ArrowLeft className="h-5 w-5 mr-1" aria-hidden="true" /> Back
                        </Button>
                        <Button
                          onClick={handleSubmitOrder}
                          className={primaryButtonClass}
                          size="lg"
                          disabled={loading || orderPlaced || citiesLoading || citiesError || !deliveryFromCity || !canPlaceOrder}
                          loading={loading}
                        >
                          {loading ? "Placing Order..." : "Submit Order"}
                        </Button>
                      </div>
                    </div>
                  </section>
                </>
              )}
            </div>
          </div>
        </div>
      </main>

      <Dialog open={orderPlaced} onOpenChange={(open) => { if (!open) finishOrder(); }}>
        <DialogContent className="w-[calc(100%-2rem)] max-w-md rounded-2xl">
          <DialogHeader className="items-center text-center">
            <div className="mb-2 flex h-14 w-14 items-center justify-center rounded-full bg-success/10">
              <CheckCircle2 className="h-8 w-8 text-success" aria-hidden="true" />
            </div>
            <DialogTitle className="text-xl">Thank You for Your Order!</DialogTitle>
            <DialogDescription className="text-sm leading-relaxed text-center">
              Thank you for choosing Tabedaar! Our team will review your order and get back to you within 1–2 hours during our working hours (9:00 AM–6:00 PM PKT). Orders placed outside these hours will be reviewed the next working day.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              onClick={finishOrder}
              className="w-full mobile-button bg-secondary text-secondary-foreground hover:bg-secondary/90"
            >
              Got It
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Footer />
      <AIBotButton />
    </div>
  );
};

export default PlaceOrder;
