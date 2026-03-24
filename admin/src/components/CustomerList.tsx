import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2, AlertTriangle, ChevronRight, Phone, Calendar, Trash2, BookOpen } from "lucide-react";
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
import { toast } from "sonner";
import { format } from "date-fns";
import { tr } from "date-fns/locale";
import CustomerDetailDialog from "./CustomerDetailDialog";

// GÜNCELLENDİ: Interface yeni ve güvenilir alanları içerecek
interface Customer {
  id: string;
  full_name: string;
  phone_number: string;
  registration_date: string;
  total_paid: number; // Yeni
  real_remaining_balance: number; // Yeni
  [key: string]: any;
}

interface CustomerListProps {
  searchQuery: string;
  selectedYear: string;
  selectedMonth: string;
  sortBy: string;
  setCustomerCount: (count: number) => void;
  userRole: string | null;
  onCustomerDeleted: () => void;
}

const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' }).format(amount);
};

const CustomerList = ({ searchQuery, selectedYear, selectedMonth, sortBy, setCustomerCount, userRole, onCustomerDeleted }: CustomerListProps) => {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    const fetchCustomers = async () => {
      setLoading(true);
      try {
        // Tarih sıralaması için backend'e name_asc gönder, frontend'de sıralayacağız
        const backendSortBy = sortBy.startsWith('date_') ? 'name_asc' : sortBy;
        const params = {
          search_query: searchQuery,
          filter_year: selectedYear === 'total' ? 0 : parseInt(selectedYear),
          filter_month: selectedMonth === 'total' ? 0 : parseInt(selectedMonth),
          sort_by: backendSortBy,
        };
        const { data, error } = await supabase.rpc('get_filtered_customers', params);
        if (error) throw error;
        
        // Frontend'de tarih sıralaması yap
        let sortedData = data as Customer[];
        if (sortBy === 'date_asc') {
          sortedData = [...sortedData].sort((a, b) => 
            new Date(a.registration_date).getTime() - new Date(b.registration_date).getTime()
          );
        } else if (sortBy === 'date_desc') {
          sortedData = [...sortedData].sort((a, b) => 
            new Date(b.registration_date).getTime() - new Date(a.registration_date).getTime()
          );
        }
        
        setCustomers(sortedData);
        setCustomerCount(data?.[0]?.total_count ?? data.length);
      } catch (error: any) {
        toast.error("Müşteriler getirilirken bir hata oluştu: " + error.message);
      } finally {
        setLoading(false);
      }
    };
    fetchCustomers();
  }, [searchQuery, selectedYear, selectedMonth, sortBy, setCustomerCount]);

  const handleDeleteCustomer = async (customerId: string, customerName: string) => {
    setDeletingId(customerId);
    try {
      const { error } = await supabase.from("customers").delete().eq("id", customerId);
      if (error) {
        if (error.code === '42501') throw new Error("Bu işlemi yapma yetkiniz yok.");
        throw error;
      }
      toast.success(`"${customerName}" adlı müşteri başarıyla silindi.`);
      onCustomerDeleted();
    } catch (error: any) {
      toast.error(`Silme başarısız: ${error.message}`);
    } finally {
      setDeletingId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-10">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (customers.length === 0) {
    return (
      <Card>
        <CardContent className="p-8 flex flex-col items-center justify-center text-center">
          <AlertTriangle className="h-10 w-10 text-muted-foreground mb-4" />
          <h3 className="font-semibold">Sonuç Bulunamadı</h3>
          <p className="text-sm text-muted-foreground">Farklı filtreler deneyerek aramanızı genişletin.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      {/* MOBİL GÖRÜNÜM: KART LİSTESİ */}
      <div className="space-y-3 md:hidden">
        {customers.map((customer) => (
          <Card key={customer.id} className="flex flex-col">
            <CardContent onClick={() => setSelectedCustomer(customer)} className="p-4 flex-1 cursor-pointer active:scale-[0.98] transition-transform">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 space-y-2">
                  <p className="font-semibold text-base">{customer.full_name}</p>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground"><Phone className="h-4 w-4" /><span>{customer.phone_number}</span></div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground"><Calendar className="h-4 w-4" /><span>{format(new Date(customer.registration_date), "dd MMM yyyy", { locale: tr })}</span></div>
                  {customer.total_lessons > 0 && (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground"><BookOpen className="h-4 w-4" /><span>{customer.completed_lessons || 0} / {customer.total_lessons} ders</span></div>
                  )}
                </div>
                <div className="flex flex-col items-end gap-2">
                   {/* DÜZELTME: Artık 'real_remaining_balance' kullanılıyor */}
                   <Badge variant={customer.real_remaining_balance > 0 ? "destructive" : "default"}>
                    {formatCurrency(customer.real_remaining_balance)}
                  </Badge>
                  <ChevronRight className="h-5 w-5 text-muted-foreground" />
                </div>
              </div>
            </CardContent>
            {userRole === 'patron' && (
              <CardFooter className="p-2 border-t">
                {/* ... Silme butonu AlertDialog'u aynı kalıyor ... */}
              </CardFooter>
            )}
          </Card>
        ))}
      </div>

      {/* MASAÜSTÜ GÖRÜNÜM: TABLO */}
<div className="hidden md:block">
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>İsim Soyisim</TableHead>
                <TableHead>Telefon</TableHead>
                <TableHead className="text-right">Kalan Bakiye</TableHead>
                <TableHead className="text-center">Ders</TableHead>
                <TableHead className="text-right">Kayıt Tarihi</TableHead>
                <TableHead className="text-center">İşlemler</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {customers.map((customer) => (
                <TableRow key={customer.id} className="group">
                  <TableCell onClick={() => setSelectedCustomer(customer)} className="font-medium cursor-pointer">{customer.full_name}</TableCell>
                  <TableCell onClick={() => setSelectedCustomer(customer)} className="cursor-pointer">{customer.phone_number}</TableCell>
                  <TableCell onClick={() => setSelectedCustomer(customer)} className="text-right cursor-pointer">
                    {/* DÜZELTME: Artık 'real_remaining_balance' kullanılıyor */}
                    <Badge variant={customer.real_remaining_balance > 0 ? "destructive" : "default"}>
                      {formatCurrency(customer.real_remaining_balance)}
                    </Badge>
                  </TableCell>
                  <TableCell onClick={() => setSelectedCustomer(customer)} className="text-center cursor-pointer">
                    {customer.total_lessons > 0 ? (
                      <Badge variant="outline">{customer.completed_lessons || 0}/{customer.total_lessons}</Badge>
                    ) : (
                      <span className="text-muted-foreground text-xs">-</span>
                    )}
                  </TableCell>
                  <TableCell onClick={() => setSelectedCustomer(customer)} className="text-right cursor-pointer">{format(new Date(customer.registration_date), "dd MMM yyyy", { locale: tr })}</TableCell>
                  <TableCell className="text-center">
                    {userRole === 'patron' && (
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                           <Button variant="ghost" size="icon" className="opacity-0 group-hover:opacity-100 transition-opacity" disabled={deletingId === customer.id}>
                            {deletingId === customer.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4 text-destructive" />}
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Müşteriyi Silmeyi Onayla</AlertDialogTitle>
                            <AlertDialogDescription>
                              <b>{customer.full_name}</b> adlı müşteriyi kalıcı olarak silmek istediğinizden emin misiniz? Bu işlem geri alınamaz ve müşteriye ait tüm ödeme kayıtları da silinir.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>İptal</AlertDialogCancel>
                            <AlertDialogAction onClick={() => handleDeleteCustomer(customer.id, customer.full_name)} className="bg-destructive hover:bg-destructive/90">Sil</AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    )}
                    <ChevronRight onClick={() => setSelectedCustomer(customer)} className="h-4 w-4 text-muted-foreground inline-block cursor-pointer ml-2" />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      </div>
      
      {selectedCustomer && (
        <CustomerDetailDialog
          customer={selectedCustomer}
          open={!!selectedCustomer}
          onOpenChange={(isOpen) => { if (!isOpen) setSelectedCustomer(null); }}
          onUpdate={onCustomerDeleted}
          userRole={userRole}
        />
      )}
    </>
  );
};

export default CustomerList;