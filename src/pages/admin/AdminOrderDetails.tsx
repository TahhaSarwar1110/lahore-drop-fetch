import { AdvancePaymentCard } from "@/components/payments/AdvancePaymentCard";
import { openAttachment } from "@/utils/attachmentStorage";
import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAdminCheck } from "@/hooks/useAdminCheck";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { ArrowLeft, Package, User, MapPin, Clock, Image as ImageIcon, ReceiptText } from "lucide-react";
import { getGoodsOrderTotal } from "@/utils/orderFinancials";

interface OrderItem {
  id: string;
  item_type: string;
  item_data: any;
  image_url: string | null;
  pickup_address?: string | null;
  pickup_latitude?: number | null;
  pickup_longitude?: number | null;
}


interface StatusHistory {
  id: string;
  status: string;
  timestamp: string;
}

interface OrderDetails {
  id: string;
  created_at: string;
  delivery_address: string;
  delivery_from_city: string | null;
  status: string;
  order_total_pkr: number | null;
  additional_charges: number | null;
  charges_description: string | null;
  delivery_charges: number;
  pricing_mechanism_type: string | null;
  pricing_mechanism_name: string | null;
  pricing_tier_label: string | null;
  pricing_shopping_bill_pkr: number | null;
  pricing_service_charge_pkr: number | null;
  pricing_initial_payable_pkr: number | null;
  profiles: {
    full_name: string;
    phone: string;
  };
  order_items: OrderItem[];
  order_status_history: StatusHistory[];
}

const AdminOrderDetails = () => {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const { isAdmin, loading: adminLoading } = useAdminCheck();
  const [order, setOrder] = useState<OrderDetails | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isAdmin && orderId) {
      fetchOrderDetails();
    }
  }, [isAdmin, orderId]);

  const fetchOrderDetails = async () => {
    try {
      const { data, error } = await supabase
        .from("orders")
        .select(`
          *,
          profiles (
            full_name,
            phone
          ),
          order_items (*),
          order_status_history (*)
        `)
        .eq("id", orderId)
        .single();

      if (error) throw error;
      setOrder(data);
    } catch (error) {
      console.error("Error fetching order details:", error);
      toast.error("Failed to load order details");
      navigate("/admin");
    } finally {
      setLoading(false);
    }
  };

  if (adminLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <Package className="h-12 w-12 text-primary animate-pulse mx-auto mb-4" />
          <p className="text-muted-foreground">Loading order details...</p>
        </div>
      </div>
    );
  }

  if (!isAdmin || !order) {
    return null;
  }

  const additionalCharges = Math.round(Number(order.additional_charges ?? 0));
  const shoppingBill = order.pricing_shopping_bill_pkr ?? (order.order_total_pkr == null ? null : getGoodsOrderTotal(order.order_total_pkr, additionalCharges));
  const initialServiceCharge = order.pricing_service_charge_pkr ?? additionalCharges;
  const initialPayable = order.pricing_initial_payable_pkr ?? order.order_total_pkr;
  const separateDelivery = Math.round(Number(order.delivery_charges ?? 0));

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />
      
      <main className="flex-1 container mx-auto px-4 py-8">
        <Button
          variant="outline"
          onClick={() => navigate("/admin")}
          className="mb-6"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Dashboard
        </Button>

        {(order as any).advance_required_pkr != null && (
          <div className="mb-6"><AdvancePaymentCard order={order as any} view="admin" onChanged={fetchOrderDetails} /></div>
        )}
        <div className="grid gap-6 md:grid-cols-2">
          <Card className="border-border">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Package className="h-5 w-5 text-primary" />
                Order Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-sm text-muted-foreground">Order ID</p>
                <p className="font-mono text-sm">{order.id}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Order Date</p>
                <p>{new Date(order.created_at).toLocaleString()}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-2">Current Status</p>
                <Badge variant="outline">{order.status}</Badge>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5 text-primary" />
                Customer Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-sm text-muted-foreground">Name</p>
                <p>{order.profiles.full_name}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Phone</p>
                <p>{order.profiles.phone}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground flex items-center gap-1 mb-1">
                  <MapPin className="h-4 w-4" />
                  Delivery Address
                </p>
                <p>{order.delivery_address}</p>
              </div>
              {order.delivery_from_city && <div><p className="text-sm text-muted-foreground">Deliver From City</p><p className="break-words">{order.delivery_from_city}</p></div>}
            </CardContent>
          </Card>

          <Card className="border-border md:col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><ReceiptText className="h-5 w-5 text-primary" />Pricing & Amounts</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div><p className="text-sm text-muted-foreground">Shopping bill at placement</p><p className="font-semibold">{shoppingBill == null ? "Not saved on this legacy order" : `Rs. ${shoppingBill.toLocaleString()}`}</p></div>
                <div><p className="text-sm text-muted-foreground">Applied pricing mechanism</p><p className="font-semibold">{order.pricing_mechanism_name ?? "Legacy Item-Based Pricing"}</p>{!order.pricing_mechanism_type && <p className="text-xs text-muted-foreground">Derived from the saved historical charge</p>}</div>
                <div><p className="text-sm text-muted-foreground">Applied pricing tier</p><p className="font-semibold">{order.pricing_tier_label ?? order.charges_description ?? "Saved historical pricing"}</p></div>
                <div><p className="text-sm text-muted-foreground">Initial service & delivery charge</p><p className="font-semibold">Rs. {initialServiceCharge.toLocaleString()}</p></div>
                <div><p className="text-sm text-muted-foreground">Initial payable amount</p><p className="font-semibold">{initialPayable == null ? "Not saved" : `Rs. ${initialPayable.toLocaleString()}`}</p></div>
                <div><p className="text-sm text-muted-foreground">Separate third-party delivery</p><p className="font-semibold">Rs. {separateDelivery.toLocaleString()}</p></div>
                <div className="rounded-lg bg-primary/5 p-3 sm:col-span-2 lg:col-span-3"><p className="text-sm text-muted-foreground">Current order amount {separateDelivery > 0 ? "including separate delivery" : ""}</p><p className="text-lg font-bold text-primary">{order.order_total_pkr == null ? "Not saved" : `Rs. ${(order.order_total_pkr + separateDelivery).toLocaleString()}`}</p></div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border md:col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Package className="h-5 w-5 text-primary" />
                Order Items ({order.order_items.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {order.order_items.map((item, index) => (
                  <div key={item.id} className="border border-border rounded-lg p-4 bg-accent/50">
                    <div className="flex items-start justify-between mb-3 gap-4">
                      <div>
                        <Badge variant="outline" className="mb-2">
                          {item.item_type}
                        </Badge>
                        <h4 className="font-semibold">Item #{index + 1}</h4>
                      </div>
                      {item.image_url && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => { if (item.image_url) void openAttachment(item.image_url, "order-images"); }}
                        >
                          <ImageIcon className="h-4 w-4 mr-1" />
                          View Image
                        </Button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
                      {Object.entries(item.item_data).map(([key, value]) => (
                        <div key={key}>
                          <span className="text-muted-foreground capitalize">
                            {key.replace(/_/g, " ")}:
                          </span>
                          <span className="ml-2 text-foreground">{String(value)}</span>
                        </div>
                      ))}
                    </div>

                    {(item.pickup_address || (item.pickup_latitude != null && item.pickup_longitude != null)) && (
                      <div className="mt-3 pt-3 border-t border-border">
                        <p className="text-sm font-medium flex items-center gap-1 mb-1">
                          <MapPin className="h-4 w-4 text-primary" />
                          Pickup Location
                        </p>
                        {item.pickup_address && (
                          <p className="text-sm text-foreground">{item.pickup_address}</p>
                        )}
                        {item.pickup_latitude != null && item.pickup_longitude != null && (
                          <a
                            href={`https://www.google.com/maps?q=${item.pickup_latitude},${item.pickup_longitude}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs text-primary hover:underline"
                          >
                            Open pinned location in Maps ({item.pickup_latitude.toFixed(5)}, {item.pickup_longitude.toFixed(5)})
                          </a>
                        )}
                      </div>
                    )}
                  </div>
                ))}

              </div>
            </CardContent>
          </Card>

          <Card className="border-border md:col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5 text-primary" />
                Status History
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {order.order_status_history
                  .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
                  .map((history) => (
                    <div key={history.id} className="flex items-center justify-between border-l-2 border-primary pl-4 py-2">
                      <div>
                        <Badge variant="outline">{history.status}</Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {new Date(history.timestamp).toLocaleString()}
                      </p>
                    </div>
                  ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default AdminOrderDetails;
