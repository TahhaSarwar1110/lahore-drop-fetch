import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAdminCheck } from "@/hooks/useAdminCheck";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { OrdersTable } from "@/components/admin/OrdersTable";
import { UserManagement } from "@/components/admin/UserManagement";
import { RolePermissionsManagement } from "@/components/admin/RolePermissionsManagement";
import { RiderTrackingGrid } from "@/components/admin/RiderTrackingGrid";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { Search, Package, Users, MapPin, MessageCircle, Tags, Globe, BarChart3 } from "lucide-react";
import { InboxPanel } from "@/pages/manager/WhatsAppInbox";
import { BankDetailsManagement } from "@/components/admin/BankDetailsManagement";
import { OperationalSettings } from "@/components/admin/OperationalSettings";
import { PricingManagementPanel } from "@/components/pricing/PricingManagementPanel";
import { SeoSettingsPanel } from "@/components/admin/SeoSettingsPanel";
import { ContactMessages } from "@/components/admin/ContactMessages";
import { InsightsPanel } from "@/components/admin/InsightsPanel";
import { UnfinishedOrders } from "@/components/admin/UnfinishedOrders";

interface Order {
  id: string;
  created_at: string;
  delivery_address: string;
  status: string;
  profiles: {
    full_name: string;
    phone: string;
  };
}

const AdminDashboard = () => {
  const { isAdmin, loading: adminLoading } = useAdminCheck();
  const [orders, setOrders] = useState<Order[]>([]);
  const [filteredOrders, setFilteredOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  useEffect(() => {
    if (isAdmin) {
      fetchOrders();
    }
  }, [isAdmin]);

  useEffect(() => {
    filterOrders();
  }, [searchQuery, statusFilter, orders]);

  const fetchOrders = async () => {
    try {
      const { data, error } = await supabase
        .from("orders")
        .select(`
          *,
          profiles (
            full_name,
            phone
          )
        `)
        .order("created_at", { ascending: false });

      if (error) throw error;
      setOrders(data || []);
      setFilteredOrders(data || []);
    } catch (error) {
      console.error("Error fetching orders:", error);
      toast.error("Failed to load orders");
    } finally {
      setLoading(false);
    }
  };

  const filterOrders = () => {
    let filtered = [...orders];

    if (statusFilter !== "all") {
      filtered = filtered.filter(order => order.status === statusFilter);
    }

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(order =>
        order.id.toLowerCase().includes(query) ||
        order.profiles.full_name.toLowerCase().includes(query) ||
        order.profiles.phone.includes(query) ||
        order.delivery_address.toLowerCase().includes(query)
      );
    }

    setFilteredOrders(filtered);
  };

  if (adminLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <Package className="h-12 w-12 text-primary animate-pulse mx-auto mb-4" />
          <p className="text-muted-foreground">Loading admin dashboard...</p>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return null;
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />
      
      <main className="flex-1 container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">Admin Dashboard</h1>
          <p className="text-muted-foreground">Manage orders, deliveries, and users</p>
        </div>

        <Tabs defaultValue="orders" className="space-y-6">
          <div className="w-full overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0">
            <TabsList className="inline-flex w-max min-w-full sm:w-auto">
              <TabsTrigger value="orders" className="gap-2 whitespace-nowrap">
                <Package className="h-4 w-4" />
                Orders
              </TabsTrigger>
              <TabsTrigger value="tracking" className="gap-2 whitespace-nowrap">
                <MapPin className="h-4 w-4" />
                Rider Tracking
              </TabsTrigger>
              <TabsTrigger value="users" className="gap-2 whitespace-nowrap">
                <Users className="h-4 w-4" />
                User Management
              </TabsTrigger>
              <TabsTrigger value="permissions" className="gap-2 whitespace-nowrap">
                Role Permissions
              </TabsTrigger>
              <TabsTrigger value="bank-details" className="gap-2 whitespace-nowrap">
                Bank Details
              </TabsTrigger>
              <TabsTrigger value="pricing" className="gap-2 whitespace-nowrap">
                <Tags className="h-4 w-4" />
                Pricing
              </TabsTrigger>
              <TabsTrigger value="operational-settings" className="whitespace-nowrap">
                Operational Settings
              </TabsTrigger>
              <TabsTrigger value="seo" className="gap-2 whitespace-nowrap">
                <Globe className="h-4 w-4" />
                SEO
              </TabsTrigger>
              <TabsTrigger value="insights" className="gap-2 whitespace-nowrap">
                <BarChart3 className="h-4 w-4" />
                Insights
              </TabsTrigger>
              <TabsTrigger value="unfinished-orders" className="whitespace-nowrap">Unfinished Orders</TabsTrigger>
              <TabsTrigger value="contact-messages" className="whitespace-nowrap">Contact Messages</TabsTrigger>
              <TabsTrigger value="whatsapp" className="gap-2 whitespace-nowrap">
                <MessageCircle className="h-4 w-4" />
                WhatsApp
              </TabsTrigger>
            </TabsList>
          </div>


          <TabsContent value="orders" className="space-y-6">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by order ID, customer, phone, or address..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
              
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-full sm:w-[200px]">
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="Pending">Pending</SelectItem>
                  <SelectItem value="Order Received">Order Received</SelectItem>
                  <SelectItem value="Shopper Assigned">Shopper Assigned</SelectItem>
                  <SelectItem value="Purchasing">Purchasing</SelectItem>
                  <SelectItem value="In Delivery">In Delivery</SelectItem>
                  <SelectItem value="Delivered">Delivered</SelectItem>
                  <SelectItem value="Cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="bg-card rounded-lg border border-border p-4">
              <p className="text-sm text-muted-foreground">
                Showing <span className="font-semibold text-foreground">{filteredOrders.length}</span> of{" "}
                <span className="font-semibold text-foreground">{orders.length}</span> orders
              </p>
            </div>

            <OrdersTable orders={filteredOrders} onOrderUpdated={fetchOrders} />
          </TabsContent>

          <TabsContent value="tracking">
            <RiderTrackingGrid />
          </TabsContent>

          <TabsContent value="users">
            <UserManagement />
          </TabsContent>

          <TabsContent value="permissions">
            <RolePermissionsManagement />
          </TabsContent>
          <TabsContent value="bank-details">
            <BankDetailsManagement />
          </TabsContent>
          <TabsContent value="pricing">
            <PricingManagementPanel />
          </TabsContent>
          <TabsContent value="operational-settings">
            <OperationalSettings />
          </TabsContent>

          <TabsContent value="seo">
            <SeoSettingsPanel />
          </TabsContent>

          <TabsContent value="insights">
            <InsightsPanel />
          </TabsContent>

          <TabsContent value="unfinished-orders">
            <UnfinishedOrders />
          </TabsContent>

          <TabsContent value="contact-messages">
            <ContactMessages />
          </TabsContent>

          <TabsContent value="whatsapp">
            <InboxPanel />
          </TabsContent>
        </Tabs>
      </main>

      <Footer />
    </div>
  );
};

export default AdminDashboard;
