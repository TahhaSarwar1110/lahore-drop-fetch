import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { PricingManagementPanel } from "@/components/pricing/PricingManagementPanel";
import { useManagerCheck } from "@/hooks/useManagerCheck";

export const PricingManagement = () => {
  const { isManager, loading } = useManagerCheck();

  if (loading) return <div className="flex min-h-screen items-center justify-center bg-background"><p className="text-muted-foreground">Loading pricing management…</p></div>;
  if (!isManager) return null;

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Header />
      <main className="container mx-auto flex-1 px-4 py-8">
        <div className="mb-8"><h1 className="mb-2 text-3xl font-bold">Pricing Management</h1><p className="text-muted-foreground">Manage the pricing mechanism used throughout Tabedaar</p></div>
        <PricingManagementPanel />
      </main>
      <Footer />
    </div>
  );
};
