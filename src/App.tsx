import { lazy, Suspense } from "react";
import { Loader2 } from "lucide-react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ScreenLoader } from "@/components/ui/screen-loader";
import { RecoveryRedirect } from "@/components/RecoveryRedirect";
import { AdvertisingPrivacy } from "@/components/AdvertisingPrivacy";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Home from "./pages/Home";
import { PushOptInBanner } from "./components/notifications/PushOptInBanner";
import { WhatsAppSupportShortcut } from "./components/WhatsAppSupportButton";
import { Seo } from "./components/Seo";
import { SiteInsights } from "./components/SiteInsights";

const HowItWorks = lazy(() => import("./pages/HowItWorks"));
const PakistaniShoppingGuide = lazy(() => import("./pages/PakistaniShoppingGuide"));
const StartOrder = lazy(() => import("./pages/StartOrder"));
const Signup = lazy(() => import("./pages/Signup"));
const Login = lazy(() => import("./pages/Login"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
const PlaceOrder = lazy(() => import("./pages/PlaceOrder"));
const OrderHistory = lazy(() => import("./pages/OrderHistory"));
const OrderDetails = lazy(() => import("./pages/OrderDetails"));
const TrackOrder = lazy(() => import("./pages/TrackOrder"));
const Contact = lazy(() => import("./pages/Contact"));
const PrivacyPolicy = lazy(() => import("./pages/PrivacyPolicy"));
const TermsOfService = lazy(() => import("./pages/TermsOfService"));
const DataDeletion = lazy(() => import("./pages/DataDeletion"));
const AdminDashboard = lazy(() => import("./pages/admin/AdminDashboard"));
const AdminOrderDetails = lazy(() => import("./pages/admin/AdminOrderDetails"));
const BusinessOverview = lazy(() => import("./pages/admin/reports/BusinessOverview"));
const OrdersReport = lazy(() => import("./pages/admin/reports/OrdersReport"));
const SalesReport = lazy(() => import("./pages/admin/reports/SalesReport"));
const PendingSettlements = lazy(() => import("./pages/admin/reports/PendingSettlements"));
const RiderPerformance = lazy(() => import("./pages/admin/reports/RiderPerformance"));
const ManagerPerformance = lazy(() => import("./pages/admin/reports/ManagerPerformance"));
const CustomerInsights = lazy(() => import("./pages/admin/reports/CustomerInsights"));
const ExportFilters = lazy(() => import("./pages/admin/reports/ExportFilters"));
const RiderDashboard = lazy(() => import("./pages/rider/RiderDashboard"));
const RiderOrderDetails = lazy(() => import("./pages/rider/RiderOrderDetails"));
const ManagerDashboard = lazy(() => import("./pages/manager/ManagerDashboard"));
const ManagerOrderDetails = lazy(() => import("./pages/manager/ManagerOrderDetails"));
const PricingManagement = lazy(() => import("./pages/manager/PricingManagement").then(module => ({ default: module.PricingManagement })));
const WhatsAppInbox = lazy(() => import("./pages/manager/WhatsAppInbox"));
const AssignRider = lazy(() => import("./pages/manager/AssignRider"));
const Notifications = lazy(() => import("./pages/Notifications"));
const NotificationSettings = lazy(() => import("./pages/NotificationSettings"));
const Profile = lazy(() => import("./pages/Profile"));
const NotFound = lazy(() => import("./pages/NotFound"));

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <BrowserRouter>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <ScreenLoader />
        <RecoveryRedirect />
        <Seo />
        <SiteInsights />
        <Suspense fallback={<div className="min-h-screen flex items-center justify-center bg-background" role="status" aria-label="Loading page"><Loader2 className="h-7 w-7 animate-spin text-primary" /></div>}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/how-it-works" element={<HowItWorks />} />
          <Route path="/blog/pakistani-shopping-guide" element={<PakistaniShoppingGuide />} />
          <Route path="/start" element={<StartOrder />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/login" element={<Login />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/place-order" element={<PlaceOrder />} />
          <Route path="/order-history" element={<OrderHistory />} />
          <Route path="/order-details" element={<OrderDetails />} />
          <Route path="/orders" element={<RiderDashboard />} />
          <Route path="/rider/order/:orderId" element={<RiderOrderDetails />} />
          <Route path="/track" element={<TrackOrder />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/privacy" element={<PrivacyPolicy />} />
          <Route path="/terms" element={<TermsOfService />} />
          <Route path="/data-deletion" element={<DataDeletion />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/notifications" element={<Notifications />} />
          <Route path="/settings/notifications" element={<NotificationSettings />} />

          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/admin/orders/:orderId" element={<AdminOrderDetails />} />
          <Route path="/admin/reports" element={<BusinessOverview />} />
          <Route path="/admin/reports/orders" element={<OrdersReport />} />
          <Route path="/admin/reports/sales" element={<SalesReport />} />
          <Route path="/admin/reports/settlements" element={<PendingSettlements />} />
          <Route path="/admin/reports/riders" element={<RiderPerformance />} />
          <Route path="/admin/reports/managers" element={<ManagerPerformance />} />
          <Route path="/admin/reports/customers" element={<CustomerInsights />} />
          <Route path="/admin/reports/export" element={<ExportFilters />} />
          <Route path="/manager" element={<ManagerDashboard />} />
          <Route path="/manager/orders/:orderId" element={<ManagerOrderDetails />} />
          <Route path="/manager/whatsapp" element={<WhatsAppInbox />} />
          <Route path="/manager/pricing" element={<PricingManagement />} />
          <Route path="/manager/assign-rider/:orderId" element={<AssignRider />} />
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
        </Suspense>
        <WhatsAppSupportShortcut />
        <PushOptInBanner />
        <AdvertisingPrivacy />
      </TooltipProvider>
    </BrowserRouter>
  </QueryClientProvider>
);

export default App;
