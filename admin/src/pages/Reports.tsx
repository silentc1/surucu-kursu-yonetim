import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Session } from "@supabase/supabase-js";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { DollarSign, Users, TrendingUp, TrendingDown, FileText, PiggyBank, Loader2, AlertTriangle, FileDown, ChevronDown, ChevronUp } from "lucide-react";
import { format } from "date-fns";
import { tr } from "date-fns/locale";
import { toast } from "sonner";
import * as XLSX from 'xlsx';

const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('tr-TR', {
    style: 'currency',
    currency: 'TRY',
  }).format(amount);
};

interface ReportData {
  total_turnover: number;
  total_registrations: number;
  total_customer_payments: number;
  total_extra_income: number;
  total_expense: number;
  total_receivables: number;
}

const Reports = () => {
  const navigate = useNavigate();
  const [session, setSession] = useState<Session | null>(null);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear().toString());
  const [selectedMonth, setSelectedMonth] = useState("total");
  const [reportData, setReportData] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [expandedCard, setExpandedCard] = useState<string | null>(null);
  const [cardDetails, setCardDetails] = useState<any[]>([]);
  const [detailsLoading, setDetailsLoading] = useState(false);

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

  useEffect(() => {
    const fetchReportData = async () => {
      setLoading(true);
      try {
        const params = {
          selected_year: selectedYear === 'total' ? 0 : parseInt(selectedYear),
          selected_month: selectedMonth === 'total' ? 0 : parseInt(selectedMonth),
        };
        const { data, error } = await supabase.rpc('get_financial_report', params).single();
        if (error) throw error;
        setReportData(data);
      } catch (e: any) {
        toast.error("Rapor verileri getirilirken bir hata oluştu: " + e.message);
        setReportData(null);
      } finally {
        setLoading(false);
      }
    };
    if (session) fetchReportData();
  }, [selectedMonth, selectedYear, session]);

  const handleCardClick = async (type: string) => {
    if (expandedCard === type) {
      setExpandedCard(null);
      return;
    }
    setExpandedCard(type);
    setDetailsLoading(true);
    try {
      const { data, error } = await supabase.rpc('get_report_card_details', {
        detail_type: type,
        selected_year: selectedYear === 'total' ? 0 : parseInt(selectedYear),
        selected_month: selectedMonth === 'total' ? 0 : parseInt(selectedMonth),
      });
      if (error) throw error;
      setCardDetails(data || []);
    } catch (e: any) {
      toast.error("Detaylar yüklenemedi: " + e.message);
      setCardDetails([]);
    } finally {
      setDetailsLoading(false);
    }
  };

  const renderCardDetails = () => {
    if (detailsLoading) return <div className="flex justify-center py-2"><Loader2 className="h-4 w-4 animate-spin" /></div>;
    if (cardDetails.length === 0) return <p className="text-xs text-muted-foreground">Kayıt bulunamadı</p>;
    return (
      <div className="mt-3 border-t pt-3 space-y-2">
        {cardDetails.map((item: any, i: number) => (
          <div key={i} className="flex justify-between items-center text-sm">
            <div className="truncate flex-1 mr-2">
              <span className="text-foreground">{item.label}</span>
              {item.detail_date && (
                <span className="text-xs text-muted-foreground ml-1">
                  {format(new Date(item.detail_date), "dd MMM", { locale: tr })}
                </span>
              )}
              {item.extra_info && (
                <span className="text-xs text-muted-foreground ml-1">({item.extra_info})</span>
              )}
            </div>
            <span className="font-medium whitespace-nowrap">{formatCurrency(item.amount)}</span>
          </div>
        ))}
      </div>
    );
  };

  const months = [
    { value: "total", label: "Tüm Aylar" }, { value: "1", label: "Ocak" }, { value: "2", label: "Şubat" },
    { value: "3", label: "Mart" }, { value: "4", label: "Nisan" }, { value: "5", label: "Mayıs" },
    { value: "6", label: "Haziran" }, { value: "7", label: "Temmuz" }, { value: "8", label: "Ağustos" },
    { value: "9", label: "Eylül" }, { value: "10", label: "Ekim" }, { value: "11", label: "Kasım" },
    { value: "12", label: "Aralık" },
  ];

  const getPeriodLabel = () => {
    const yearLabel = selectedYear === "total" ? "Tüm Yıllar" : selectedYear;
    const monthLabel = months.find(m => m.value === selectedMonth)?.label;
    if (selectedMonth === "total" && selectedYear === "total") return "Tüm Zamanlar";
    if (selectedMonth === "total") return `${yearLabel} Yılı`;
    return `${monthLabel}, ${yearLabel}`;
  };

  const handleExportToExcel = () => {
    if (!reportData) {
      toast.warning("Dışa aktarılacak rapor verisi bulunamadı.");
      return;
    }
    setIsExporting(true);
    try {
      const period = getPeriodLabel();
      const totalIncome = reportData.total_customer_payments + reportData.total_extra_income;
      const finalCash = totalIncome - reportData.total_expense;

      const dataToExport = [
        { Kategori: `Raporlama Dönemi`, Değer: period },
        { Kategori: "--- FİNANSAL ÖZET ---", Değer: "" },
        { Kategori: "Toplam Gelir (Tahsilat + Ek Gelirler)", Değer: totalIncome },
        { Kategori: "Toplam Gider (Harici Giderler)", Değer: reportData.total_expense },
        { Kategori: "Kasa Kalan (Net Kar)", Değer: finalCash },
        { Kategori: "--- MÜŞTERİ AKTİVİTESİ ---", Değer: "" },
        { Kategori: "Yeni Kayıt Sayısı", Değer: reportData.total_registrations },
        { Kategori: "Dönem Cirosu (Yeni Müşterilerden Taahhüt Edilen)", Değer: reportData.total_turnover },
        { Kategori: "Toplam Tahsilat (Müşteri Ödemeleri)", Değer: reportData.total_customer_payments },
        { Kategori: "Toplam Alacak (Tüm Müşterilerden Kalan Bakiye)", Değer: reportData.total_receivables },
        { Kategori: "--- GELİR/GİDER DETAYI ---", Değer: "" },
        { Kategori: "Ek Gelirler", Değer: reportData.total_extra_income },
        { Kategori: "Ek Giderler", Değer: reportData.total_expense },
      ];

      const worksheet = XLSX.utils.json_to_sheet(dataToExport, { skipHeader: true }); // Başlıkları kendimiz oluşturduğumuz için atla
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Finansal Rapor");

      worksheet["!cols"] = [{ wch: 45 }, { wch: 20 }];
      
      const fileName = `Finansal_Rapor_${period.replace(/ /g, '_').replace(/,/g, '')}.xlsx`;
      XLSX.writeFile(workbook, fileName);

      toast.success("Rapor başarıyla indirildi.");
    } catch (error) {
      toast.error("Rapor dışa aktarılırken bir hata oluştu.");
      console.error(error);
    } finally {
      setIsExporting(false);
    }
  };
  
  if (!session) return null;

  const generateYearOptions = () => {
    const currentYear = new Date().getFullYear();
    const years = [];
    for (let i = 0; i < 5; i++) years.push((currentYear - i).toString());
    return years;
  };

  // İstenen yeni hesaplamalar
  const totalIncome = (reportData?.total_customer_payments || 0) + (reportData?.total_extra_income || 0);
  const finalCash = totalIncome - (reportData?.total_expense || 0);

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card/95 sticky top-0 z-10 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-3 flex items-center gap-3">
          <FileText className="h-6 w-6 text-primary" />
          <h1 className="text-xl font-bold text-foreground">Finansal Raporlar</h1>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6">
        <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <h2 className="text-lg font-semibold">Dönem: {getPeriodLabel()}</h2>
          <div className="flex flex-col sm:flex-row gap-2">
            <Select value={selectedYear} onValueChange={setSelectedYear}>
              <SelectTrigger className="w-full sm:w-[150px]"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="total">Tüm Yıllar</SelectItem>{generateYearOptions().map(y => <SelectItem key={y} value={y}>{y}</SelectItem>)}</SelectContent>
            </Select>
            <Select value={selectedMonth} onValueChange={setSelectedMonth}>
              <SelectTrigger className="w-full sm:w-[200px]"><SelectValue /></SelectTrigger>
              <SelectContent>{months.map(m => <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>)}</SelectContent>
            </Select>
            {/********************************************/}
            {/*           İNDİR BUTONU BURADA            */}
            {/********************************************/}
            <Button
              variant="outline"
              onClick={handleExportToExcel}
              disabled={isExporting || loading || !reportData}
              className="w-full sm:w-auto"
            >
              {isExporting ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <FileDown className="mr-2 h-4 w-4" />
              )}
              İndir
            </Button>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-10"><Loader2 className="h-8 w-8 animate-spin" /></div>
        ) : !reportData ? (
           <Card className="col-span-full"><CardContent className="p-8 text-center text-destructive"><AlertTriangle className="mx-auto mb-2" />Veri alınamadı.</CardContent></Card>
        ) : (
          <div className="space-y-6">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => handleCardClick("registrations")}>
                <CardHeader className="flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium">Yeni Kayıt Sayısı</CardTitle>
                  <div className="flex items-center gap-1"><Users className="h-4 w-4 text-muted-foreground" />{expandedCard === "registrations" ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}</div>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{reportData.total_registrations}</div>
                  <CardDescription>Seçilen dönemdeki yeni müşteri</CardDescription>
                  {expandedCard === "registrations" && renderCardDetails()}
                </CardContent>
              </Card>
              <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => handleCardClick("turnover")}>
                <CardHeader className="flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium">Dönem Cirosu</CardTitle>
                  <div className="flex items-center gap-1"><DollarSign className="h-4 w-4 text-muted-foreground" />{expandedCard === "turnover" ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}</div>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{formatCurrency(reportData.total_turnover)}</div>
                  <CardDescription>Yeni müşterilerden taahhüt edilen</CardDescription>
                  {expandedCard === "turnover" && renderCardDetails()}
                </CardContent>
              </Card>
              <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => handleCardClick("payments")}>
                <CardHeader className="flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium">Toplam Tahsilat</CardTitle>
                  <div className="flex items-center gap-1"><TrendingUp className="h-4 w-4 text-muted-foreground" />{expandedCard === "payments" ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}</div>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{formatCurrency(reportData.total_customer_payments)}</div>
                  <CardDescription>Müşterilerden alınan ödemeler</CardDescription>
                  {expandedCard === "payments" && renderCardDetails()}
                </CardContent>
              </Card>
              <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => handleCardClick("receivables")}>
                <CardHeader className="flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium">Toplam Alacak</CardTitle>
                  <div className="flex items-center gap-1"><TrendingDown className="h-4 w-4 text-muted-foreground" />{expandedCard === "receivables" ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}</div>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{formatCurrency(reportData.total_receivables)}</div>
                  <CardDescription>Tüm müşterilerden kalan bakiye</CardDescription>
                  {expandedCard === "receivables" && renderCardDetails()}
                </CardContent>
              </Card>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => handleCardClick("income")}>
                <CardHeader className="flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium">Toplam Gelir</CardTitle>
                  <div className="flex items-center gap-1"><TrendingUp className="h-4 w-4 text-green-500" />{expandedCard === "income" ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}</div>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-green-500">{formatCurrency(totalIncome)}</div>
                  <CardDescription>Tahsilat + Ek Gelirler</CardDescription>
                  {expandedCard === "income" && renderCardDetails()}
                </CardContent>
              </Card>
              <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => handleCardClick("expense")}>
                <CardHeader className="flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium">Toplam Gider</CardTitle>
                  <div className="flex items-center gap-1"><TrendingDown className="h-4 w-4 text-destructive" />{expandedCard === "expense" ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}</div>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-destructive">{formatCurrency(reportData.total_expense)}</div>
                  <CardDescription>Harici Giderler</CardDescription>
                  {expandedCard === "expense" && renderCardDetails()}
                </CardContent>
              </Card>
            </div>

            <Card className="border-primary bg-primary/5">
              <CardHeader className="flex-row items-center justify-between pb-2"><CardTitle className="text-lg font-semibold text-primary">Kasa Kalan (Net Kar)</CardTitle><PiggyBank className="h-5 w-5 text-primary" /></CardHeader>
              <CardContent><div className="text-3xl font-bold text-primary">{formatCurrency(finalCash)}</div><CardDescription>Toplam Gelir - Toplam Gider</CardDescription></CardContent>
            </Card>
          </div>
        )}
      </main>
    </div>
  );
};

export default Reports;