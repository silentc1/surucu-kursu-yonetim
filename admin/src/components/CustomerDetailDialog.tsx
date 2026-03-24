import { useState } from "react";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle 
} from "@/components/ui/dialog";
import { 
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { format } from "date-fns";
import { tr } from "date-fns/locale";
import { DollarSign, Link as LinkIcon, Loader2, Pencil } from "lucide-react";
import EditCustomerDialog from "./EditCustomerDialog";
import DrivingLessonsSection from "./DrivingLessonsSection";
import InstallmentSection from "./InstallmentSection";

// Müşteri tipi tanımı
interface Customer {
  id: string;
  full_name: string;
  phone_number: string;
  remaining_balance: number;
  license_type: string;
  registration_date: string;
  total_price: number;
  total_paid: number;
  real_remaining_balance: number;
  advance_payment: number;
  nationality: string;
  address?: string;
  passport_number?: string;
  additional_document?: string;
  additional_notes?: string;
  username?: string;
  password_hash?: string;
}

// Prop'ların tanımı
interface CustomerDetailDialogProps {
  customer: Customer;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdate: () => void;
  userRole: string | null;
}

// Sayı formatlama fonksiyonu
const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('tr-TR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
};


const CustomerDetailDialog = ({ customer, open, onOpenChange, onUpdate, userRole }: CustomerDetailDialogProps) => {
  const [paymentAmount, setPaymentAmount] = useState("");
  const [loading, setLoading] = useState(false);
  const [docLoading, setDocLoading] = useState(false);

  // ******************************************************************
  // HATA DÜZELTMESİ: Eksik olan state tanımı buraya eklendi.
  // ******************************************************************
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);

  const handlePayment = async () => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      const { error } = await supabase.from("customer_payments").insert({
        customer_id: customer.id,
        amount: parseFloat(paymentAmount),
        created_by: user?.id,
      });
      if (error) throw error;
      toast.success("Ödeme başarıyla kaydedildi");
      setPaymentAmount("");
      onUpdate();
      onOpenChange(false);
    } catch (error) {
      toast.error("Ödeme kaydedilirken hata oluştu");
    } finally {
      setLoading(false);
    }
  };

  const handleOpenDocument = async () => {
    if (!customer.additional_document) return;
    setDocLoading(true);
    try {
      const bucketName = "customer-documents";
      const urlParts = customer.additional_document.split(`${bucketName}/`);
      if (urlParts.length < 2) throw new Error("Geçersiz belge URL'si.");
      const filePath = urlParts[1];
      const { data, error } = await supabase.storage.from(bucketName).createSignedUrl(filePath, 60);
      if (error) throw error;
      window.open(data.signedUrl, "_blank");
    } catch (error: any) {
      toast.error("Belge açılırken bir hata oluştu: " + error.message);
    } finally {
      setDocLoading(false);
    }
  };

  const licenseTypeLabels: Record<string, string> = {
    araba: "Araba", kamyon: "Kamyon", otobus: "Otobüs", motor: "Motor", ceviri: "Çeviri", diger: "Diğer"
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader className="flex-row items-center justify-between space-x-2 pr-6">
            <DialogTitle className="text-2xl truncate">{customer.full_name}</DialogTitle>
            {userRole === 'patron' && (
              <Button variant="outline" size="icon" onClick={() => setIsEditDialogOpen(true)}>
                <Pencil className="h-4 w-4" />
              </Button>
            )}
          </DialogHeader>

          <div className="space-y-6 py-4">
            {/* Temel Müşteri Bilgileri */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-5">
              <div>
                <Label className="text-sm text-muted-foreground">Kayıt Tarihi</Label>
                <p className="font-medium">{format(new Date(customer.registration_date), "PPP", { locale: tr })}</p>
              </div>
              <div>
                <Label className="text-sm text-muted-foreground">Ehliyet Türü</Label>
                <p className="font-medium">{licenseTypeLabels[customer.license_type]}</p>
              </div>
              <div>
                <Label className="text-sm text-muted-foreground">Telefon</Label>
                <p className="font-medium">{customer.phone_number}</p>
              </div>
              <div>
                <Label className="text-sm text-muted-foreground">Uyruk</Label>
                <p className="font-medium">{customer.nationality}</p>
              </div>
              {customer.passport_number && (
                <div>
                  <Label className="text-sm text-muted-foreground">Pasaport No</Label>
                  <p className="font-medium">{customer.passport_number}</p>
                </div>
              )}
              {customer.address && (
                <div className="sm:col-span-2">
                  <Label className="text-sm text-muted-foreground">Adres</Label>
                  <p className="mt-1 text-sm">{customer.address}</p>
                </div>
              )}
              {customer.username && (
                <div>
                  <Label className="text-sm text-muted-foreground">Kullanıcı Adı</Label>
                  <p className="font-medium font-mono">{customer.username}</p>
                </div>
              )}
              {customer.password_hash && (
                <div>
                  <Label className="text-sm text-muted-foreground">Şifre</Label>
                  <p className="font-medium font-mono">{customer.password_hash}</p>
                </div>
              )}
            </div>

            <Separator />

            {/* Finansal Durum */}
            <div className="bg-muted/40 p-4 rounded-lg space-y-2">
              <div className="flex justify-between items-center text-sm">
                <span className="text-muted-foreground">Toplam Fiyat</span>
                <span className="font-semibold">₺{formatCurrency(customer.total_price)}</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-muted-foreground">Toplam Ödenen</span>
                {/* DİKKAT: Artık 'total_paid' kullanılıyor */}
                <span className="font-semibold text-green-600">₺{formatCurrency(customer.total_paid)}</span>
              </div>
              <Separator className="my-2" />
              <div className="flex justify-between items-center">
                <span className="font-semibold text-base">Kalan Bakiye</span>
                <Badge
                  variant={customer.real_remaining_balance > 0 ? "destructive" : "default"}
                  className="text-lg px-3 py-1"
                >
                  {/* DİKKAT: Artık 'real_remaining_balance' kullanılıyor */}
                  ₺{formatCurrency(customer.real_remaining_balance)}
                </Badge>
              </div>
            </div>

            {/* === GÜNCELLENMİŞ ÖDEME YAPMA BÖLÜMÜ === */}
            {/* DİKKAT: Koşul 'real_remaining_balance'a göre yapılıyor */}
            {customer.real_remaining_balance > 0 && (
              <>
                <Separator />
                <AlertDialog>
                  <div className="space-y-3">
                    <Label htmlFor="payment" className="font-semibold">Ödeme Yap</Label>
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input id="payment" type="number" step="0.01" placeholder="Ödeme miktarı" value={paymentAmount} onChange={(e) => setPaymentAmount(e.target.value)} className="pl-9"/>
                      </div>
                      <AlertDialogTrigger asChild>
                        <Button disabled={loading || !paymentAmount || parseFloat(paymentAmount) <= 0}>Kaydet</Button>
                      </AlertDialogTrigger>
                    </div>
                  </div>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Ödemeyi Onayla</AlertDialogTitle>
                      <AlertDialogDescription>
                        <b>{customer.full_name}</b> için <b>₺{formatCurrency(parseFloat(paymentAmount || "0"))}</b> tutarındaki ödemeyi kaydetmek istediğinizden emin misiniz?
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>İptal</AlertDialogCancel>
                      <AlertDialogAction onClick={handlePayment} disabled={loading}>{loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Onayla</AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </>
            )}

            {/* Taksit Planı */}
            <Separator />
            <InstallmentSection customerId={customer.id} onPaymentMade={onUpdate} />

            {/* Sürüş Dersleri */}
            <Separator />
            <DrivingLessonsSection customerId={customer.id} userRole={userRole} />

            {/* Ek Bilgiler */}
            {(customer.additional_document || customer.additional_notes) && <Separator />}
            {customer.additional_document && (
              <div>
                <Label className="text-sm text-muted-foreground">Ek Belge</Label>
                <Button variant="outline" className="w-full mt-2 flex items-center justify-center" onClick={handleOpenDocument} disabled={docLoading}>
                  {docLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <LinkIcon className="mr-2 h-4 w-4" />}
                  Belgeyi Görüntüle
                </Button>
              </div>
            )}
            {customer.additional_notes && (
              <div>
                <Label className="text-sm text-muted-foreground">Ek Notlar</Label>
                <p className="mt-1 text-sm whitespace-pre-wrap">{customer.additional_notes}</p>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
      
      {/* EditCustomerDialog'un render edilmesi (değişiklik yok) */}
      {customer && (
        <EditCustomerDialog
          customer={customer}
          open={isEditDialogOpen}
          onOpenChange={setIsEditDialogOpen}
          onCustomerUpdated={() => {
            onUpdate();
            onOpenChange(false); // Detay penceresini de kapat
          }}
        />
      )}
    </>
  );
};

export default CustomerDetailDialog;