import { ReceiptText } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AdvancePaymentCard, type AdvanceOrder } from "@/components/payments/AdvancePaymentCard";
import { ExpenseReview } from "@/components/manager/ExpenseReview";
import { PaymentVerification } from "@/components/manager/PaymentVerification";
import { getItemTotalPrice } from "@/utils/orderPricing";

export interface ManagerOrderItem {
  id: string;
  item_type: string;
  item_data: Record<string, unknown> | string | null;
  approval_status: string;
  manager_price_pkr?: number | null;
}

export interface ManagerItemPickup {
  order_item_id: string;
  actual_paid_pkr: number | null;
  not_available: boolean;
  unavailable_reason: string | null;
}

type FinancialOrder = AdvanceOrder & {
  id: string;
  confirmed_at: string | null;
  order_total_pkr: number | null;
  payment_verification: string;
  payment_rejection_reason: string | null;
  payment_proof_url: string | null;
  payment_proof_name: string | null;
  payment_submitted_at: string | null;
  customer_submitted_amount_pkr?: number | null;
  expense_notes: string | null;
  expense_submitted_at: string | null;
  expense_rejection_reason: string | null;
  charges_description: string | null;
};

interface ManagerPaymentOverviewProps {
  order: FinancialOrder;
  items: ManagerOrderItem[];
  pickups: ManagerItemPickup[];
  hasAssignedRider: boolean;
  onUpdate: () => void;
}

const rs = (amount: number) => `Rs. ${amount.toLocaleString()}`;

const getItemData = (item: ManagerOrderItem): Record<string, unknown> => {
  if (typeof item.item_data !== "string") return item.item_data ?? {};
  try {
    return JSON.parse(item.item_data) as Record<string, unknown>;
  } catch {
    return {};
  }
};

const getItemName = (item: ManagerOrderItem) => {
  const data = getItemData(item);
  const entry = Object.entries(data).find(([key]) => /item name|description|gift/i.test(key));
  return String(entry?.[1] ?? "").trim() || item.item_type;
};

const Pending = () => <Badge variant="outline" className="font-normal text-muted-foreground">Pending</Badge>;

export function ManagerPaymentOverview({ order, items, pickups, hasAssignedRider, onUpdate }: ManagerPaymentOverviewProps) {
  const showAdvance = order.advance_required_pkr != null;
  const showPayment = !!order.confirmed_at;

  return (
    <Card data-testid="manager-payment-overview">
      <CardHeader className="border-b bg-muted/20">
        <CardTitle className="flex items-center gap-2 text-lg">
          <ReceiptText className="h-5 w-5 text-primary" />
          Pricing &amp; Payments
        </CardTitle>
        <CardDescription>
          Customer estimates, manager-agreed prices and rider spending are shown together. Amounts not entered yet are marked Pending.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6 pt-6">
        <section aria-labelledby="item-price-progress" className="space-y-3">
          <div>
            <h3 id="item-price-progress" className="font-semibold">Item price progress</h3>
            <p className="text-sm text-muted-foreground">Follow each item from the customer’s estimate to the rider’s actual spend.</p>
          </div>
          <div className="overflow-hidden rounded-lg border">
            <Table className="min-w-[680px]">
              <TableHeader>
                <TableRow className="bg-muted/50 hover:bg-muted/50">
                  <TableHead>Item</TableHead>
                  <TableHead className="text-right">Customer Expected</TableHead>
                  <TableHead className="text-right">Manager Agreed</TableHead>
                  <TableHead className="text-right">Rider Actual</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((item) => {
                  const data = getItemData(item);
                  const pickup = pickups.find((entry) => entry.order_item_id === item.id);
                  const rejected = item.approval_status === "rejected";
                  return (
                    <TableRow key={item.id}>
                      <TableCell>
                        <p className="font-medium">{getItemName(item)}</p>
                        <p className="mt-1 text-xs capitalize text-muted-foreground">
                          {item.item_type} · {item.approval_status}
                        </p>
                      </TableCell>
                      <TableCell className="text-right font-medium">{rs(getItemTotalPrice(data))}</TableCell>
                      <TableCell className="text-right">
                        {item.manager_price_pkr != null ? (
                          <span className="font-semibold text-primary">{rs(item.manager_price_pkr)}</span>
                        ) : rejected ? (
                          <span className="text-sm text-muted-foreground">Not required</span>
                        ) : <Pending />}
                      </TableCell>
                      <TableCell className="text-right">
                        {pickup?.not_available ? (
                          <div>
                            <span className="font-semibold">{rs(0)}</span>
                            <p className="mt-1 text-xs text-muted-foreground">Unavailable{pickup.unavailable_reason ? `: ${pickup.unavailable_reason}` : ""}</p>
                          </div>
                        ) : pickup?.actual_paid_pkr != null ? (
                          <span className="font-semibold">{rs(pickup.actual_paid_pkr)}</span>
                        ) : rejected ? (
                          <span className="text-sm text-muted-foreground">Not required</span>
                        ) : <Pending />}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </section>

        {(showAdvance || showPayment) && (
          <div className={showAdvance && showPayment ? "grid items-start gap-4 xl:grid-cols-2" : "space-y-4"}>
            {showAdvance && <AdvancePaymentCard order={order} view="manager" />}
            {showPayment && (
              <PaymentVerification
                orderId={order.id}
                orderTotal={order.order_total_pkr ?? 0}
                paidAmount={order.paid_amount_pkr ?? 0}
                customerSubmittedAmount={order.customer_submitted_amount_pkr}
                verification={order.payment_verification || "pending"}
                rejectionReason={order.payment_rejection_reason}
                paymentProofUrl={order.payment_proof_url}
                paymentProofName={order.payment_proof_name}
                paymentSubmittedAt={order.payment_submitted_at}
                shoppingExpense={order.shopping_expense_pkr}
                expenseStatus={order.expense_status}
                bundleCharges={Number(order.additional_charges || 0)}
                deliveryCharges={Number(order.delivery_charges || 0)}
                chargesDescription={order.charges_description}
                showFinancialSummary={!showAdvance}
                onUpdate={onUpdate}
              />
            )}
          </div>
        )}

        {hasAssignedRider && (
          <ExpenseReview
            orderId={order.id}
            expenseAmount={order.shopping_expense_pkr ?? null}
            expenseStatus={order.expense_status ?? null}
            expenseNotes={order.expense_notes}
            expenseSubmittedAt={order.expense_submitted_at}
            rejectionReason={order.expense_rejection_reason}
            showItemBreakdown={false}
            onUpdate={onUpdate}
          />
        )}
      </CardContent>
    </Card>
  );
}
