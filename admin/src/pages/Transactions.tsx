import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useUserRole } from "@/hooks/useUserRole";
import { Session } from "@supabase/supabase-js";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card"; // CardFooter eklendi
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Pagination, PaginationContent, PaginationItem } from "@/components/ui/pagination";
import AddTransactionDialog from "@/components/AddTransactionDialog";
import TransactionList from "@/components/TransactionList";
import { Plus, TrendingUp, TrendingDown, RefreshCw, DollarSign, FileDown, Loader2, ChevronDown, ChevronUp } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import { tr } from "date-fns/locale";
import * as XLSX from 'xlsx';

const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' }).format(amount);
};

const Transactions = () => {
  const navigate = useNavigate();
  const { role: userRole } = useUserRole();
  const [session, setSession] = useState<Session | null>(null);
  
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear().toString());
  const [selectedMonth, setSelectedMonth] = useState("total");
  const [sortBy, setSortBy] = useState("date_desc");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [transactionType, setTransactionType] = useState<"income" | "expense">("income");
  const [totalIncome, setTotalIncome] = useState(0);
  const [totalExpense, setTotalExpense] = useState(0);
  const [refreshKey, setRefreshKey] = useState(0);
  const [isExporting, setIsExporting] = useState(false);
  const [expandedCard, setExpandedCard] = useState<"income" | "expense" | null>(null);
  const [recentIncome, setRecentIncome] = useState<any[]>([]);
  const [recentExpense, setRecentExpense] = useState<any[]>([]);
  const [loadingRecent, setLoadingRecent] = useState(false);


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

  const handleRefresh = () => setRefreshKey(prev => prev + 1);

  const handleCardClick = async (type: "income" | "expense") => {
    if (expandedCard === type) {
      setExpandedCard(null);
      return;
    }
    setExpandedCard(type);
    setLoadingRecent(true);
    try {
      const params = {
        selected_year: selectedYear === 'total' ? 0 : parseInt(selectedYear),
        selected_month: selectedMonth === 'total' ? 0 : parseInt(selectedMonth),
        sort_by: 'date_desc',
        page_number: 1,
        page_size: 5,
      };
      const { data, error } = await supabase.rpc('get_transaction_list', params);
      if (error) throw error;
      const filtered = (data || []).filter((tx: any) => tx.type === type);
      if (type === "income") setRecentIncome(filtered.slice(0, 5));
      else setRecentExpense(filtered.slice(0, 5));
    } catch (e: any) {
      toast.error("Son işlemler yüklenemedi: " + e.message);
    } finally {
      setLoadingRecent(false);
    }
  };
  
  useEffect(() => { setCurrentPage(1); }, [selectedYear, selectedMonth, sortBy]);

  // GÜNCELLENDİ: Artık yeni ve basit 'get_transaction_totals' fonksiyonunu çağırıyor.
  useEffect(() => {
    const fetchTotals = async () => {
      try {
        const params = {
          selected_year: selectedYear === 'total' ? 0 : parseInt(selectedYear),
          selected_month: selectedMonth === 'total' ? 0 : parseInt(selectedMonth),
        };
        
        // Sadece toplamları döndüren yeni fonksiyonu çağır
        const { data, error } = await supabase.rpc('get_transaction_totals', params).single();

        if (error) throw error;

        setTotalIncome(data.total_income || 0);
        setTotalExpense(data.total_expense || 0);

      } catch (e: any) {
        toast.error("Toplamlar hesaplanırken bir hata oluştu: " + e.message);
        console.error(e);
      }
    };

    fetchTotals();
  }, [selectedMonth, selectedYear, refreshKey]);

  // Real-time listener (değişiklik yok)
  useEffect(() => {
    const channel = supabase.channel("transactions-realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "transactions" }, handleRefresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "customer_payments" }, handleRefresh)
      .subscribe();
      
    return () => { supabase.removeChannel(channel); };
  }, []);
  const handleExportToExcel = async () => {
    setIsExporting(true);
    toast.info("İşlem listesi hazırlanıyor, lütfen bekleyin...");
    try {
      // 1. Veritabanından TÜM filtrelenmiş veriyi çek (sayfalama olmadan)
      const params = {
        selected_year: selectedYear === 'total' ? 0 : parseInt(selectedYear),
        selected_month: selectedMonth === 'total' ? 0 : parseInt(selectedMonth),
        sort_by: sortBy,
        page_number: 1,
        page_size: 99999, // Tüm sonuçları getirmek için yüksek bir sayı
      };

      const { data, error } = await supabase.rpc('get_transaction_list', params);

      if (error) throw error;
      if (!data || data.length === 0) {
        toast.warning("Dışa aktarılacak işlem bulunamadı.");
        return;
      }

      // 2. Veriyi Excel için anlamlı bir formata dönüştür
      const formattedData = data.map(tx => ({
        "Tarih": new Date(tx.date).toLocaleDateString('tr-TR'),
        "Tür": tx.type === 'income' ? 'Gelir' : 'Gider',
        "Açıklama": tx.description,
        "Kategori": tx.category,
        "İşlemi Yapan": tx.created_by_email,
        "Miktar": tx.type === 'income' ? tx.amount : -tx.amount, // Giderleri negatif göster
      }));

      // 3. XLSX kütüphanesini kullanarak Excel dosyası oluştur
      const worksheet = XLSX.utils.json_to_sheet(formattedData);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "İşlemler");

      // Sütun genişliklerini ayarla
      worksheet["!cols"] = [
        { wch: 12 }, { wch: 10 }, { wch: 40 }, { wch: 20 }, { wch: 25 }, { wch: 15 }
      ];
      
      // 4. Dosyayı indir
      const fileName = `Islem_Listesi_${new Date().toLocaleDateString('tr-TR')}.xlsx`;
      XLSX.writeFile(workbook, fileName);

      toast.success("İşlem listesi başarıyla indirildi.");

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
    { value: "date_desc", label: "Tarihe Göre (Yeni)" }, { value: "date_asc", label: "Tarihe Göre (Eski)" },
    { value: "amount_desc", label: "Miktara Göre (Azalan)" }, { value: "amount_asc", label: "Miktara Göre (Artan)" },
  ];

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card/95 sticky top-0 z-10 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-3 flex items-center gap-3">
          <DollarSign className="h-6 w-6 text-primary" />
          <h1 className="text-xl font-bold text-foreground">Finansal İşlemler</h1>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 mb-6">
          <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => handleCardClick("income")}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Toplam Gelir</CardTitle>
              <div className="flex items-center gap-1">
                <TrendingUp className="h-4 w-4 text-green-500" />
                {expandedCard === "income" ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-500">{formatCurrency(totalIncome)}</div>
              {expandedCard === "income" && (
                <div className="mt-4 border-t pt-3 space-y-2">
                  <p className="text-xs font-medium text-muted-foreground mb-2">Son Gelirler</p>
                  {loadingRecent ? (
                    <div className="flex justify-center py-2"><Loader2 className="h-4 w-4 animate-spin" /></div>
                  ) : recentIncome.length === 0 ? (
                    <p className="text-xs text-muted-foreground">Kayıt bulunamadı</p>
                  ) : (
                    recentIncome.map((tx: any) => (
                      <div key={tx.id} className="flex justify-between items-center text-sm">
                        <div className="truncate flex-1 mr-2">
                          <span className="text-foreground">{tx.description}</span>
                          <span className="text-xs text-muted-foreground ml-1">
                            {format(new Date(tx.date), "dd MMM", { locale: tr })}
                          </span>
                        </div>
                        <span className="font-medium text-green-600 whitespace-nowrap">+{formatCurrency(tx.amount)}</span>
                      </div>
                    ))
                  )}
                </div>
              )}
            </CardContent>
          </Card>
          <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => handleCardClick("expense")}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Toplam Gider</CardTitle>
              <div className="flex items-center gap-1">
                <TrendingDown className="h-4 w-4 text-destructive" />
                {expandedCard === "expense" ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-destructive">{formatCurrency(totalExpense)}</div>
              {expandedCard === "expense" && (
                <div className="mt-4 border-t pt-3 space-y-2">
                  <p className="text-xs font-medium text-muted-foreground mb-2">Son Giderler</p>
                  {loadingRecent ? (
                    <div className="flex justify-center py-2"><Loader2 className="h-4 w-4 animate-spin" /></div>
                  ) : recentExpense.length === 0 ? (
                    <p className="text-xs text-muted-foreground">Kayıt bulunamadı</p>
                  ) : (
                    recentExpense.map((tx: any) => (
                      <div key={tx.id} className="flex justify-between items-center text-sm">
                        <div className="truncate flex-1 mr-2">
                          <span className="text-foreground">{tx.description}</span>
                          <span className="text-xs text-muted-foreground ml-1">
                            {format(new Date(tx.date), "dd MMM", { locale: tr })}
                          </span>
                        </div>
                        <span className="font-medium text-destructive whitespace-nowrap">-{formatCurrency(tx.amount)}</span>
                      </div>
                    ))
                  )}
                </div>
              )}
            </CardContent>
          </Card>
          <Card className="lg:col-span-1">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Net Kar</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent><div className="text-2xl font-bold">{formatCurrency(totalIncome - totalExpense)}</div></CardContent>
          </Card>
        </div>
      
        <Card className="mb-6">
          <CardContent className="p-4 flex flex-col md:flex-row gap-4 items-center justify-between">
            <div className="flex flex-col sm:flex-row sm:items-center gap-2">
              <Select value={selectedYear} onValueChange={setSelectedYear}><SelectTrigger className="w-full sm:w-auto"><SelectValue /></SelectTrigger><SelectContent>{generateYearOptions().map(y => <SelectItem key={y} value={y}>{y}</SelectItem>)}</SelectContent></Select>
              <Select value={selectedMonth} onValueChange={setSelectedMonth}><SelectTrigger className="w-full sm:w-auto"><SelectValue /></SelectTrigger><SelectContent>{months.map(m => <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>)}</SelectContent></Select>
              <Select value={sortBy} onValueChange={setSortBy}><SelectTrigger className="w-full sm:w-auto"><SelectValue /></SelectTrigger><SelectContent>{sortOptions.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent></Select>
            </div>
            <div className="flex items-center gap-2 w-full md:w-auto">
              {userRole === 'patron' && <>
                <Button className="w-full" onClick={() => { setTransactionType("income"); setIsAddDialogOpen(true); }}><Plus className="h-4 w-4 mr-2" />Gelir Ekle</Button>
                <Button className="w-full" variant="destructive" onClick={() => { setTransactionType("expense"); setIsAddDialogOpen(true); }}><Plus className="h-4 w-4 mr-2" />Gider Ekle</Button>
              </>}
              <Button variant="outline" size="icon" onClick={handleRefresh} className="h-10 w-10 flex-shrink-0"><RefreshCw className="h-4 w-4" /></Button>
            </div>
          </CardContent>
          <CardFooter className="p-4 border-t">
            <Button 
              variant="outline" 
              onClick={handleExportToExcel} 
              disabled={isExporting || totalPages === 0}
              className="w-full sm:w-auto"
            >
              {isExporting ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <FileDown className="mr-2 h-4 w-4" />
              )}
              Tümünü Excel'e Aktar
            </Button>
          </CardFooter>
        </Card>

        <TransactionList
          key={refreshKey}
          selectedYear={selectedYear}
          selectedMonth={selectedMonth}
          sortBy={sortBy}
          currentPage={currentPage}
          setTotalPages={setTotalPages}
          userRole={userRole}
          onTransactionDeleted={handleRefresh}
        />
        
        {totalPages > 1 && (
          <Pagination className="mt-6">
            <PaginationContent>
              <PaginationItem><Button variant="outline" size="sm" onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1}>Önceki</Button></PaginationItem>
              <PaginationItem className="font-medium text-sm text-muted-foreground">Sayfa {currentPage} / {totalPages}</PaginationItem>
              <PaginationItem><Button variant="outline" size="sm" onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages}>Sonraki</Button></PaginationItem>
            </PaginationContent>
          </Pagination>
        )}

      </main>

      <AddTransactionDialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen} type={transactionType} onTransactionAdded={handleRefresh}/>
    </div>
  );
};

export default Transactions;