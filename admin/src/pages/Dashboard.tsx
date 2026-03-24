import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Session } from "@supabase/supabase-js";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardFooter } from "@/components/ui/card"; // CardFooter eklendi
import { Plus, Search, LogOut, RefreshCw, Users, FileDown, Loader2 } from "lucide-react"; // FileDown ve Loader2 ikonları eklendi
import CustomerList from "@/components/CustomerList";
import AddCustomerDialog from "@/components/AddCustomerDialog";
import { toast } from "sonner";
import { debounce } from "lodash";
import { useUserRole } from "@/hooks/useUserRole"; // userRole hook'unu import et
import * as XLSX from 'xlsx'; // YENİ: Excel kütüphanesini import et

const Dashboard = () => {
  const navigate = useNavigate();
  const [session, setSession] = useState<Session | null>(null);
  
  // Artık userRole'ü merkezi hook'tan alıyoruz.
  const { role: userRole } = useUserRole();

  // Filtreleme, sıralama ve arama için state'ler
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState("");
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear().toString());
  const [selectedMonth, setSelectedMonth] = useState("total");
  const [sortBy, setSortBy] = useState("name_asc");
  const [customerCount, setCustomerCount] = useState(0);

  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [isExporting, setIsExporting] = useState(false); // YENİ: İndirme durumunu takip etmek için


  // Arama sorgusunu debounce ile geciktirme
  const debouncedSearch = useCallback(
    debounce((query: string) => {
      setDebouncedSearchQuery(query);
    }, 300),
    []
  );

  useEffect(() => {
    debouncedSearch(searchQuery);
  }, [searchQuery, debouncedSearch]);


  // Session yönetimi
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (!session) navigate("/auth");
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (!session) navigate("/auth");
    });

    return () => subscription.unsubscribe();
  }, [navigate]);

  const handleRefresh = () => {
    setRefreshKey(prev => prev + 1);
    toast.info("Müşteri listesi güncellendi.");
  };

  const handleLogout = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      toast.error("Çıkış yapılırken hata oluştu");
    } else {
      toast.success("Başarıyla çıkış yapıldı");
      navigate("/auth");
    }
  };
  const handleExportToExcel = async () => {
    setIsExporting(true);
    toast.info("Veriler hazırlanıyor, lütfen bekleyin...");
    try {
      // 1. Veritabanından TÜM filtrelenmiş veriyi çek
      const params = {
        search_query: debouncedSearchQuery,
        filter_year: selectedYear === 'total' ? 0 : parseInt(selectedYear),
        filter_month: selectedMonth === 'total' ? 0 : parseInt(selectedMonth),
        sort_by: sortBy,
      };
      // 'get_filtered_customers' fonksiyonunuzun tüm veriyi döndürdüğünü varsayıyoruz.
      // Eğer sayfalama yapıyorsa, bu RPC'nin sayfalama olmadan tüm veriyi döndüren bir versiyonu gerekebilir.
      // Şimdilik mevcut fonksiyonun tüm veriyi getirdiğini varsayalım.
      const { data, error } = await supabase.rpc('get_filtered_customers', params);

      if (error) throw error;
      if (!data || data.length === 0) {
        toast.warning("Dışa aktarılacak veri bulunamadı.");
        return;
      }

      // 2. Veriyi Excel için anlamlı bir formata dönüştür
      const formattedData = data.map(customer => ({
        "İsim Soyisim": customer.full_name,
        "Kayıt Tarihi": new Date(customer.registration_date).toLocaleDateString('tr-TR'),
        "Telefon Numarası": customer.phone_number,
        "Uyruk": customer.nationality,
        "Ehliyet Türü": customer.license_type,
        "Toplam Fiyat": customer.total_price,
        "Toplam Ödenen": customer.total_paid,
        "Kalan Bakiye": customer.real_remaining_balance,
        "Adres": customer.address,
        "Pasaport No": customer.passport_number,
        "Ek Notlar": customer.additional_notes,
      }));

      // 3. XLSX kütüphanesini kullanarak Excel dosyası oluştur
      const worksheet = XLSX.utils.json_to_sheet(formattedData);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Müşteriler");

      // Sütun genişliklerini ayarla (isteğe bağlı ama şık durur)
      worksheet["!cols"] = [
        { wch: 25 }, { wch: 15 }, { wch: 20 }, { wch: 15 }, { wch: 15 },
        { wch: 15 }, { wch: 15 }, { wch: 15 }, { wch: 30 }, { wch: 20 }, { wch: 40 }
      ];
      
      // 4. Dosyayı indir
      const fileName = `Musteri_Raporu_${new Date().toLocaleDateString('tr-TR')}.xlsx`;
      XLSX.writeFile(workbook, fileName);

      toast.success("Rapor başarıyla indirildi.");

    } catch (error: any) {
      toast.error("Veriler dışa aktarılırken bir hata oluştu: " + error.message);
    } finally {
      setIsExporting(false);
    }
  };


  if (!session) return null;

  const generateYearOptions = () => {
    const currentYear = new Date().getFullYear();
    const years = [];
    for (let i = 0; i < 5; i++) {
      years.push((currentYear - i).toString());
    }
    return years;
  };

  const months = [
    { value: "total", label: "Tüm Aylar" }, { value: "1", label: "Ocak" }, { value: "2", label: "Şubat" },
    { value: "3", label: "Mart" }, { value: "4", label: "Nisan" }, { value: "5", label: "Mayıs" },
    { value: "6", label: "Haziran" }, { value: "7", label: "Temmuz" }, { value: "8", label: "Ağustos" },
    { value: "9", label: "Eylül" }, { value: "10", label: "Ekim" }, { value: "11", label: "Kasım" },
    { value: "12", label: "Aralık" },
  ];

  const sortOptions = [
    { value: "name_asc", label: "İsme Göre (A-Z)" },
    { value: "name_desc", label: "İsme Göre (Z-A)" },
    { value: "date_asc", label: "Tarihe Göre (Eski → Yeni)" },
    { value: "date_desc", label: "Tarihe Göre (Yeni → Eski)" },
  ];

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card/95 sticky top-0 z-10 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Users className="h-6 w-6 text-primary" />
            <h1 className="text-xl font-bold text-foreground">Müşteri Yönetimi</h1>
          </div>
          <Button variant="outline" size="icon" onClick={handleLogout} aria-label="Çıkış Yap">
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6">
        <Card className="mb-6">
          <CardContent className="p-4 flex flex-col gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Müşteri adı ile ara..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 w-full"
              />
            </div>
            <div className="flex flex-col md:flex-row md:items-center gap-2 justify-between">
              <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                <Select value={selectedYear} onValueChange={setSelectedYear}>
                  <SelectTrigger className="w-full sm:w-auto"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="total">Tüm Yıllar</SelectItem>
                    {generateYearOptions().map(year => <SelectItem key={year} value={year}>{year}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Select value={selectedMonth} onValueChange={setSelectedMonth}>
                  <SelectTrigger className="w-full sm:w-auto"><SelectValue /></SelectTrigger>
                  <SelectContent>{months.map(m => <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>)}</SelectContent>
                </Select>
                <Select value={sortBy} onValueChange={setSortBy}>
                  <SelectTrigger className="w-full sm:w-auto"><SelectValue /></SelectTrigger>
                  <SelectContent>{sortOptions.map(opt => <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="flex items-center gap-2 mt-2 md:mt-0">
                <Button variant="outline" size="icon" onClick={handleRefresh} className="h-10 w-10 flex-shrink-0">
                  <RefreshCw className="h-4 w-4" />
                </Button>
                {/********************************************/}
                {/*         DEĞİŞİKLİK BURADA: disabled KALDIRILDI       */}
                {/********************************************/}
                <Button onClick={() => setIsAddDialogOpen(true)} className="w-full">
                  <Plus className="h-4 w-4 mr-2" />
                  Yeni Müşteri
                </Button>
              </div>
            </div>
          </CardContent>
          <CardFooter className="p-4 border-t flex flex-col sm:flex-row items-center justify-between gap-2">
            <p className="text-sm text-muted-foreground text-center sm:text-left">
              Filtrelere uygun <strong>{customerCount}</strong> müşteri bulundu.
            </p>
            <Button 
              variant="outline" 
              onClick={handleExportToExcel} 
              disabled={isExporting || customerCount === 0}
            >
              {isExporting ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <FileDown className="mr-2 h-4 w-4" />
              )}
              Excel Olarak İndir
            </Button>
          </CardFooter>
        </Card>
        
        <CustomerList
          key={refreshKey}
          searchQuery={debouncedSearchQuery}
          selectedYear={selectedYear}
          selectedMonth={selectedMonth}
          sortBy={sortBy}
          setCustomerCount={setCustomerCount}
          userRole={userRole}
          onCustomerDeleted={handleRefresh}
        />
      </main>

      <AddCustomerDialog 
        open={isAddDialogOpen} 
        onOpenChange={setIsAddDialogOpen}
        onCustomerAdded={handleRefresh}
      />
    </div>
  );
};
        

export default Dashboard;