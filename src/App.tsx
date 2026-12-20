import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ScreenLoader } from "@/components/ui/screen-loader";
import { RecoveryRedirect } from "@/components/RecoveryRedirect";
import { AdvertisingPrivacy } from "@/components/AdvertisingPrivacy";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Home from "./pages/Home";
import HowItWorks from "./pages/HowItWorks";
import PakistaniShoppingGuide from "./pages/PakistaniShoppingGuide";
import Signup from "./pages/Signup";
import Login from "./pages/Login";
import ResetPassword from "./pages/ResetPassword";
import PlaceOrder from "./pages/PlaceOrder";
import OrderHistory from "./pages/OrderHistory";
import OrderDetails from "./pages/OrderDetails";
import TrackOrder from "./pages/TrackOrder";
import Contact from "./pages/Contact";
import PrivacyPolicy from "./pages/PrivacyPolicy";
import TermsOfService from "./pages/TermsOfService";
import DataDeletion from "./pages/DataDeletion";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminOrderDetails from "./pages/admin/AdminOrderDetails";
import BusinessOverview from "./pages/admin/reports/BusinessOverview";
import OrdersReport from "./pages/admin/reports/OrdersReport";
import SalesReport from "./pages/admin/reports/SalesReport";
import PendingSettlements from "./pages/admin/reports/PendingSettlements";
import RiderPerformance from "./pages/admin/reports/RiderPerformance";
import ManagerPerformance from "./pages/admin/reports/ManagerPerformance";
import CustomerInsights from "./pages/admin/reports/CustomerInsights";
import ExportFilters from "./pages/admin/reports/ExportFilters";
import RiderDashboard from "./pages/rider/RiderDashboard";
import RiderOrderDetails from "./pages/rider/RiderOrderDetails";
import ManagerDashboard from "./pages/manager/ManagerDashboard";
import ManagerOrderDetails from "./pages/manager/ManagerOrderDetails";
import { PricingManagement } from "./pages/manager/PricingManagement";
import WhatsAppInbox from "./pages/manager/WhatsAppInbox";
import AssignRider from "./pages/manager/AssignRider";
import Notifications from "./pages/Notifications";
import NotificationSettings from "./pages/NotificationSettings";
import { PushOptInBanner } from "./components/notifications/PushOptInBanner";
import { WhatsAppSupportShortcut } from "./components/WhatsAppSupportButton";
import Profile from "./pages/Profile";
import NotFound from "./pages/NotFound";
import { Seo } from "./components/Seo";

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
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/how-it-works" element={<HowItWorks />} />
          <Route path="/blog/pakistani-shopping-guide" element={<PakistaniShoppingGuide />} />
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
        <WhatsAppSupportShortcut />
        <PushOptInBanner />
        <AdvertisingPrivacy />
      </TooltipProvider>
    </BrowserRouter>
  </QueryClientProvider>
);

export default App;
