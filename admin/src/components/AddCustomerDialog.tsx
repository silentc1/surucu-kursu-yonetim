import { useState, useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CalendarIcon } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { tr } from "date-fns/locale";

interface AddCustomerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

// YENİ EKLENDİ: Dosya adını temizlemek için yardımcı fonksiyon
const sanitizeFileName = (fileName: string) => {
  const turkishMap: { [key: string]: string } = {
    'ç': 'c', 'Ç': 'C',
    'ğ': 'g', 'Ğ': 'G',
    'ı': 'i', 'İ': 'I',
    'ö': 'o', 'Ö': 'O',
    'ş': 's', 'Ş': 'S',
    'ü': 'u', 'Ü': 'U',
  };

  let sanitized = fileName.replace(/[çÇğĞıİöÖşŞüÜ]/g, (match) => turkishMap[match]);
  sanitized = sanitized.replace(/\s+/g, '-'); // Boşlukları tire ile değiştir
  sanitized = sanitized.replace(/[^a-zA-Z0-9.\-]/g, ''); // Sadece izin verilen karakterleri tut
  return sanitized;
};

// Kullanıcı adı oluştur (isimden)
const generateUsername = (fullName: string) => {
  const turkishMap: { [key: string]: string } = {
    'ç': 'c', 'Ç': 'c', 'ğ': 'g', 'Ğ': 'g', 'ı': 'i', 'İ': 'i',
    'ö': 'o', 'Ö': 'o', 'ş': 's', 'Ş': 's', 'ü': 'u', 'Ü': 'u',
  };
  const cleaned = fullName.toLowerCase()
    .replace(/[çÇğĞıİöÖşŞüÜ]/g, (m) => turkishMap[m])
    .replace(/\s+/g, '.')
    .replace(/[^a-z0-9.]/g, '');
  const randomNum = Math.floor(Math.random() * 900) + 100;
  return `${cleaned}${randomNum}`;
};

// Rastgele şifre oluştur
const generatePassword = () => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
  let password = '';
  for (let i = 0; i < 8; i++) password += chars.charAt(Math.floor(Math.random() * chars.length));
  return password;
};

const AddCustomerDialog = ({ open, onOpenChange }: AddCustomerDialogProps) => {
  const [loading, setLoading] = useState(false);
  const [date, setDate] = useState<Date>();
  const [docFile, setDocFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [installmentEnabled, setInstallmentEnabled] = useState(false);
  const [installmentCount, setInstallmentCount] = useState("3");
  const [formData, setFormData] = useState({
    full_name: "",
    license_type: "",
    total_price: "",
    advance_payment: "",
    total_lessons: "",
    nationality: "",
    phone_number: "",
    address: "",
    passport_number: "",
    additional_document: "",
    additional_notes: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();

      let uploadedDocumentUrl: string | null = null;
      if (docFile) {
        const bucket = "customer-documents";
        
        // GÜNCELLENDİ: Dosya adı yüklenmeden önce temizleniyor
        const sanitizedFileName = sanitizeFileName(docFile.name);
        const path = `${user?.id || "anon"}/${Date.now()}_${sanitizedFileName}`;

        const { error: uploadError } = await supabase.storage
          .from(bucket)
          .upload(path, docFile, { upsert: false });
        if (uploadError) {
          throw uploadError;
        }
        const { data: publicUrlData } = supabase.storage.from(bucket).getPublicUrl(path);
        uploadedDocumentUrl = publicUrlData.publicUrl;
      }

      const username = generateUsername(formData.full_name);
      const password = generatePassword();

      const { error } = await supabase.from("customers").insert({
        registration_date: date?.toISOString().split('T')[0] || new Date().toISOString().split('T')[0],
        full_name: formData.full_name,
        license_type: formData.license_type as any,
        total_price: parseFloat(formData.total_price),
        advance_payment: parseFloat(formData.advance_payment) || 0,
        nationality: formData.nationality,
        phone_number: formData.phone_number,
        address: formData.address || null,
        passport_number: formData.passport_number || null,
        additional_document: uploadedDocumentUrl || null,
        additional_notes: formData.additional_notes || null,
        total_lessons: parseInt(formData.total_lessons) || 0,
        username: username,
        password_hash: password,
        created_by: user?.id,
      });

      if (error) throw error;

      // Taksit planı oluştur
      if (installmentEnabled) {
        // Yeni eklenen müşteriyi bul
        const { data: newCustomer } = await supabase
          .from("customers")
          .select("id")
          .eq("full_name", formData.full_name)
          .eq("phone_number", formData.phone_number)
          .order("created_at", { ascending: false })
          .limit(1)
          .single();

        if (newCustomer) {
          const totalPrice = parseFloat(formData.total_price);
          const advancePayment = parseFloat(formData.advance_payment) || 0;
          const remainingForInstallments = totalPrice - advancePayment;
          const count = parseInt(installmentCount);
          const installmentAmount = Math.round((remainingForInstallments / count) * 100) / 100;

          // Ödeme planı oluştur
          const { data: plan, error: planError } = await supabase
            .from("payment_plans")
            .insert({
              customer_id: newCustomer.id,
              total_amount: remainingForInstallments,
              installment_count: count,
            })
            .select()
            .single();

          if (!planError && plan) {
            // Taksitleri oluştur (aylık)
            const installments = [];
            const startDate = date || new Date();
            for (let i = 0; i < count; i++) {
              const dueDate = new Date(startDate);
              dueDate.setMonth(dueDate.getMonth() + i + 1);
              installments.push({
                payment_plan_id: plan.id,
                customer_id: newCustomer.id,
                amount: i === count - 1
                  ? Math.round((remainingForInstallments - installmentAmount * (count - 1)) * 100) / 100
                  : installmentAmount,
                due_date: dueDate.toISOString().split('T')[0],
              });
            }
            await supabase.from("installments").insert(installments);
          }
        }
      }

      toast.success(
        `Müşteri eklendi! Kullanıcı Adı: ${username} | Şifre: ${password}`,
        { duration: 15000 }
      );
      onOpenChange(false);
      // Formu temizle
      setFormData({
        full_name: "",
        license_type: "",
        total_price: "",
        advance_payment: "",
        total_lessons: "",
        nationality: "",
        phone_number: "",
        address: "",
        passport_number: "",
        additional_document: "",
        additional_notes: "",
      });
      setDate(undefined);
      setDocFile(null);
      setInstallmentEnabled(false);
      setInstallmentCount("3");
      if (fileInputRef.current) fileInputRef.current.value = "";
    } catch (error: any) {
      toast.error(error.message || "Müşteri eklenirken bir hata oluştu.");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Yeni Müşteri Ekle</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="date">Kayıt Tarihi</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "w-full justify-start text-left font-normal",
                      !date && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {date ? format(date, "PPP", { locale: tr }) : "Tarih seçin"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={date}
                    onSelect={setDate}
                    initialFocus
                    className="pointer-events-auto"
                  />
                </PopoverContent>
              </Popover>
            </div>

            <div className="space-y-2">
              <Label htmlFor="full_name">İsim Soyisim *</Label>
              <Input
                id="full_name"
                value={formData.full_name}
                onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="license_type">Ehliyet Türü *</Label>
              <Select
                value={formData.license_type}
                onValueChange={(value) => setFormData({ ...formData, license_type: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Seçin" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="araba">Araba</SelectItem>
                  <SelectItem value="kamyon">Kamyon</SelectItem>
                  <SelectItem value="otobus">Otobüs</SelectItem>
                  <SelectItem value="motor">Motor</SelectItem>
                  <SelectItem value="ceviri">Çeviri</SelectItem>
                  <SelectItem value="diger">Diğer</SelectItem>

                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="total_price">Fiyat (₺) *</Label>
              <Input
                id="total_price"
                type="number"
                step="0.01"
                value={formData.total_price}
                onChange={(e) => setFormData({ ...formData, total_price: e.target.value })}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="advance_payment">Ön Ödeme (₺)</Label>
              <Input
                id="advance_payment"
                type="number"
                step="0.01"
                value={formData.advance_payment}
                onChange={(e) => setFormData({ ...formData, advance_payment: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="total_lessons">Toplam Ders Sayısı *</Label>
              <Input
                id="total_lessons"
                type="number"
                value={formData.total_lessons}
                onChange={(e) => setFormData({ ...formData, total_lessons: e.target.value })}
                placeholder="örn: 20"
                required
              />
            </div>

            <div className="space-y-2 md:col-span-2">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="installment"
                  checked={installmentEnabled}
                  onCheckedChange={(checked) => setInstallmentEnabled(checked as boolean)}
                />
                <Label htmlFor="installment">Taksitli Ödeme</Label>
              </div>
              {installmentEnabled && (
                <div className="flex items-center gap-2 mt-2">
                  <Label htmlFor="installment_count" className="whitespace-nowrap">Taksit Sayısı:</Label>
                  <Select value={installmentCount} onValueChange={setInstallmentCount}>
                    <SelectTrigger className="w-24">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {[2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(n => (
                        <SelectItem key={n} value={String(n)}>{n} Taksit</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {formData.total_price && (
                    <span className="text-sm text-muted-foreground">
                      (Aylık ≈ ₺{((parseFloat(formData.total_price) - (parseFloat(formData.advance_payment) || 0)) / parseInt(installmentCount)).toFixed(2)})
                    </span>
                  )}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="nationality">Uyruk *</Label>
              <Input
                id="nationality"
                value={formData.nationality}
                onChange={(e) => setFormData({ ...formData, nationality: e.target.value })}
                placeholder="örn: K.K.T.C, TC"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="phone_number">Telefon No *</Label>
              <Input
                id="phone_number"
                type="tel"
                value={formData.phone_number}
                onChange={(e) => setFormData({ ...formData, phone_number: e.target.value })}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="passport_number">Pasaport No</Label>
              <Input
                id="passport_number"
                value={formData.passport_number}
                onChange={(e) => setFormData({ ...formData, passport_number: e.target.value })}
              />
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="address">Adres</Label>
              <Textarea
                id="address"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                rows={2}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="additional_document">Ek Belge (dosya yükle)</Label>
              <Input
                id="additional_document"
                type="file"
                ref={fileInputRef}
                accept=".pdf,.jpg,.jpeg,.png,.heic,.doc,.docx"
                onChange={(e) => setDocFile(e.target.files?.[0] || null)}
              />
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="additional_notes">Ek Not</Label>
              <Textarea
                id="additional_notes"
                value={formData.additional_notes}
                onChange={(e) => setFormData({ ...formData, additional_notes: e.target.value })}
                rows={2}
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              İptal
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Kaydediliyor..." : "Kaydet"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default AddCustomerDialog;