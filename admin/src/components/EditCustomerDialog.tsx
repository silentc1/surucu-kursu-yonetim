import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

// Müşteri tipini tanımlayın (projenizdeki ile aynı olmalı)
interface Customer {
  id: string;
  full_name: string;
  license_type: string;
  total_price: number;
  advance_payment: number;
  total_lessons: number;
  nationality: string;
  phone_number: string;
  address?: string | null;
  passport_number?: string | null;
  additional_notes?: string | null;
}

interface EditCustomerDialogProps {
  customer: Customer;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCustomerUpdated: () => void;
}

const EditCustomerDialog = ({ customer, open, onOpenChange, onCustomerUpdated }: EditCustomerDialogProps) => {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState(customer);

  // Prop'tan gelen müşteri bilgisi değiştiğinde formu güncelle
  useEffect(() => {
    setFormData(customer);
  }, [customer]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { id, value } = e.target;
    setFormData(prev => ({ ...prev, [id]: value }));
  };

  const handleSelectChange = (value: string) => {
    setFormData(prev => ({ ...prev, license_type: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { error } = await supabase
        .from("customers")
        .update({
          full_name: formData.full_name,
          license_type: formData.license_type,
          total_price: parseFloat(formData.total_price.toString()),
          advance_payment: parseFloat(formData.advance_payment.toString()),
          total_lessons: parseInt(formData.total_lessons?.toString()) || 0,
          nationality: formData.nationality,
          phone_number: formData.phone_number,
          address: formData.address,
          passport_number: formData.passport_number,
          additional_notes: formData.additional_notes,
        })
        .eq("id", customer.id);

      if (error) {
        // RLS hatasını yakala ve daha anlaşılır bir mesaj göster
        if (error.code === '42501') {
          throw new Error("Bu işlemi yapma yetkiniz yok.");
        }
        throw error;
      }
      
      toast.success("Müşteri bilgileri başarıyla güncellendi.");
      onCustomerUpdated(); // Ana listeyi yenilemek için callback'i çağır

    } catch (error: any) {
      toast.error(`Güncelleme başarısız: ${error.message}`);
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Müşteri Bilgilerini Düzenle</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 py-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            
            <div className="space-y-2">
              <Label htmlFor="full_name">İsim Soyisim *</Label>
              <Input id="full_name" value={formData.full_name} onChange={handleInputChange} required />
            </div>

            <div className="space-y-2">
              <Label htmlFor="license_type">Ehliyet Türü *</Label>
              <Select value={formData.license_type} onValueChange={handleSelectChange}>
                <SelectTrigger><SelectValue /></SelectTrigger>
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
              <Label htmlFor="total_price">Toplam Fiyat (₺) *</Label>
              <Input id="total_price" type="number" step="0.01" value={formData.total_price} onChange={handleInputChange} required />
            </div>

            <div className="space-y-2">
              <Label htmlFor="advance_payment">Ön Ödeme (₺)</Label>
              <Input id="advance_payment" type="number" step="0.01" value={formData.advance_payment} onChange={handleInputChange} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="total_lessons">Toplam Ders Sayısı</Label>
              <Input id="total_lessons" type="number" value={formData.total_lessons || 0} onChange={handleInputChange} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="nationality">Uyruk *</Label>
              <Input id="nationality" value={formData.nationality} onChange={handleInputChange} required />
            </div>

            <div className="space-y-2">
              <Label htmlFor="phone_number">Telefon No *</Label>
              <Input id="phone_number" type="tel" value={formData.phone_number} onChange={handleInputChange} required />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="passport_number">Pasaport No</Label>
              <Input id="passport_number" value={formData.passport_number || ""} onChange={handleInputChange} />
            </div>
            
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="address">Adres</Label>
              <Textarea id="address" value={formData.address || ""} onChange={handleInputChange} rows={2} />
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="additional_notes">Ek Not</Label>
              <Textarea id="additional_notes" value={formData.additional_notes || ""} onChange={handleInputChange} rows={2} />
            </div>

          </div>

          <DialogFooter className="pt-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>İptal</Button>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Güncelle
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default EditCustomerDialog;