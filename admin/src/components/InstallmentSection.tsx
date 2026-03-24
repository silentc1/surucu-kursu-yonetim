import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { format } from "date-fns";
import { tr } from "date-fns/locale";
import { CheckCircle2, Clock, Loader2 } from "lucide-react";

interface Installment {
  id: string;
  amount: number;
  due_date: string;
  paid_date: string | null;
  is_paid: boolean;
}

interface InstallmentSectionProps {
  customerId: string;
  onPaymentMade?: () => void;
}

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(amount);

const InstallmentSection = ({ customerId, onPaymentMade }: InstallmentSectionProps) => {
  const [installments, setInstallments] = useState<Installment[]>([]);
  const [loading, setLoading] = useState(true);
  const [payingId, setPayingId] = useState<string | null>(null);

  const fetchInstallments = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("installments")
      .select("*")
      .eq("customer_id", customerId)
      .order("due_date", { ascending: true });

    if (!error && data) setInstallments(data);
    setLoading(false);
  };

  useEffect(() => {
    fetchInstallments();
  }, [customerId]);

  const handleMarkPaid = async (installment: Installment) => {
    setPayingId(installment.id);
    try {
      const { data: { user } } = await supabase.auth.getUser();

      // Taksiti ödendi olarak işaretle
      const { error: updateError } = await supabase
        .from("installments")
        .update({ is_paid: true, paid_date: new Date().toISOString().split("T")[0] })
        .eq("id", installment.id);

      if (updateError) throw updateError;

      // customer_payments'a da ekle
      const { error: paymentError } = await supabase.from("customer_payments").insert({
        customer_id: customerId,
        amount: installment.amount,
        created_by: user?.id,
      });

      if (paymentError) throw paymentError;

      // payment_plans paid_count güncelle
      const { data: inst } = await supabase
        .from("installments")
        .select("payment_plan_id")
        .eq("id", installment.id)
        .single();

      if (inst) {
        const { data: paidOnes } = await supabase
          .from("installments")
          .select("id")
          .eq("payment_plan_id", inst.payment_plan_id)
          .eq("is_paid", true);

        await supabase
          .from("payment_plans")
          .update({ paid_count: paidOnes?.length || 0 })
          .eq("id", inst.payment_plan_id);
      }

      toast.success("Taksit ödemesi kaydedildi");
      fetchInstallments();
      onPaymentMade?.();
    } catch (error: any) {
      toast.error("Ödeme kaydedilemedi: " + error.message);
    } finally {
      setPayingId(null);
    }
  };

  if (loading) return <div className="flex justify-center py-4"><Loader2 className="h-5 w-5 animate-spin" /></div>;
  if (installments.length === 0) return null;

  const paidCount = installments.filter((i) => i.is_paid).length;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <Label className="font-semibold text-base">Taksit Planı</Label>
        <Badge variant="outline">
          {paidCount}/{installments.length} Ödendi
        </Badge>
      </div>

      <div className="space-y-2">
        {installments.map((inst, index) => {
          const isOverdue = !inst.is_paid && new Date(inst.due_date) < new Date();
          return (
            <div
              key={inst.id}
              className={`flex items-center justify-between p-3 rounded-lg border ${
                inst.is_paid
                  ? "bg-green-50 border-green-200 dark:bg-green-950/20 dark:border-green-800"
                  : isOverdue
                  ? "bg-red-50 border-red-200 dark:bg-red-950/20 dark:border-red-800"
                  : "bg-muted/40"
              }`}
            >
              <div className="flex items-center gap-3">
                {inst.is_paid ? (
                  <CheckCircle2 className="h-5 w-5 text-green-600" />
                ) : (
                  <Clock className={`h-5 w-5 ${isOverdue ? "text-red-500" : "text-muted-foreground"}`} />
                )}
                <div>
                  <p className="font-medium text-sm">
                    {index + 1}. Taksit — ₺{formatCurrency(inst.amount)}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Vade: {format(new Date(inst.due_date), "d MMMM yyyy", { locale: tr })}
                    {inst.paid_date && ` • Ödendi: ${format(new Date(inst.paid_date), "d MMM yyyy", { locale: tr })}`}
                  </p>
                </div>
              </div>

              {!inst.is_paid && (
                <Button
                  size="sm"
                  variant={isOverdue ? "destructive" : "default"}
                  disabled={payingId === inst.id}
                  onClick={() => handleMarkPaid(inst)}
                >
                  {payingId === inst.id ? <Loader2 className="h-4 w-4 animate-spin" /> : "Ödendi"}
                </Button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default InstallmentSection;
