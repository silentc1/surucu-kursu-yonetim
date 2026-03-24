import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2, AlertTriangle, Trash2, TrendingUp, TrendingDown, User, Tag, Calendar } from "lucide-react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "sonner";
import { format } from "date-fns";
import { tr } from "date-fns/locale";

interface TransactionRow {
  id: string;
  type: 'income' | 'expense';
  amount: number;
  description: string;
  category: string;
  date: string;
  source: 'transaction' | 'payment';
  created_by_email: string;
  total_count?: number;
}

interface TransactionListProps {
  selectedYear: string;
  selectedMonth: string;
  sortBy: string;
  currentPage: number;
  setTotalPages: (pages: number) => void;
  userRole: string | null;
  onTransactionDeleted: () => void;
}

const PAGE_SIZE = 15;

const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' }).format(amount);
};

// *******************************************************************
// HATA DÜZELTMESİ: Eksik olan prop tanımları buraya tam olarak eklendi.
// *******************************************************************
const TransactionList = ({
  selectedYear,
  selectedMonth,
  sortBy,
  currentPage,
  setTotalPages,
  userRole,
  onTransactionDeleted
}: TransactionListProps) => {
  const [transactions, setTransactions] = useState<TransactionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    const fetchTransactions = async () => {
      setLoading(true);
      try {
        const params = {
          selected_year: selectedYear === 'total' ? 0 : parseInt(selectedYear),
          selected_month: selectedMonth === 'total' ? 0 : parseInt(selectedMonth),
          sort_by: sortBy,
          page_number: currentPage,
          page_size: PAGE_SIZE,
        };
        const { data, error } = await supabase.rpc('get_transaction_list', params);
        if (error) throw error;
        const totalCount = data?.[0]?.total_count ?? 0;
        setTotalPages(Math.ceil(totalCount / PAGE_SIZE));
        setTransactions((data || []).map((tx: any) => ({ ...tx, source: 'transaction' })) as TransactionRow[]);
      } catch (error: any) {
        toast.error("İşlemler listelenirken bir hata oluştu: " + error.message);
      } finally {
        setLoading(false);
      }
    };
    fetchTransactions();
  }, [selectedYear, selectedMonth, sortBy, currentPage, setTotalPages]);

  const handleDelete = async (id: string, source: string) => {
    setDeletingId(id);
    try {
      if (source !== 'transaction') {
        toast.error("Müşteri ödemeleri bu ekrandan silinemez.");
        setDeletingId(null);
        return;
      }
      const { error } = await supabase.from("transactions").delete().eq("id", id);
      if (error) throw error;
      toast.success("İşlem başarıyla silindi.");
      onTransactionDeleted();
    } catch (error: any) {
      toast.error(`Silme başarısız: ${error.message}`);
    } finally {
      setDeletingId(null);
    }
  };

  if (loading) return <div className="flex justify-center py-10"><Loader2 className="h-8 w-8 animate-spin" /></div>;
  if (transactions.length === 0) return <Card><CardContent className="p-8 text-center text-muted-foreground">Filtre kriterlerine uygun işlem bulunamadı.</CardContent></Card>;

  const TransactionDetails = ({ tx }: { tx: TransactionRow }) => (
    <div className="grid grid-cols-2 gap-x-4 gap-y-2 mt-3 pt-3 border-t text-sm text-muted-foreground">
      <div className="flex items-center gap-2 truncate"><Calendar className="h-4 w-4 flex-shrink-0" /><span>{format(new Date(tx.date), "dd MMM yyyy", { locale: tr })}</span></div>
      <div className="flex items-center gap-2 truncate"><Tag className="h-4 w-4 flex-shrink-0" /><span>{tx.category || 'Kategorisiz'}</span></div>
      <div className="flex items-center gap-2 col-span-2 truncate"><User className="h-4 w-4 flex-shrink-0" /><span>{tx.created_by_email || 'Bilinmiyor'}</span></div>
    </div>
  );

  return (
    <>
      {/* MOBİL GÖRÜNÜM */}
      <div className="space-y-3 md:hidden">
        {transactions.map((tx) => (
          <Card key={tx.id} className="flex flex-col">
            <CardContent className="p-4 flex-1">
              <div className="flex justify-between items-start gap-4">
                <div className="flex-1 space-y-1">
                  <div className={`font-semibold flex items-center gap-2 ${tx.type === 'income' ? 'text-green-600' : 'text-destructive'}`}>
                    {tx.type === 'income' ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
                    <span>{formatCurrency(tx.amount)}</span>
                  </div>
                  <p className="text-sm text-foreground break-words">{tx.description}</p>
                </div>
                {userRole === 'patron' && tx.source === 'transaction' && (
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-8 w-8 flex-shrink-0" disabled={deletingId === tx.id}>
                        {deletingId === tx.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader><AlertDialogTitle>İşlemi Silmeyi Onayla</AlertDialogTitle><AlertDialogDescription><b>{tx.description}</b> adlı işlemi kalıcı olarak silmek istediğinizden emin misiniz? Bu işlem geri alınamaz.</AlertDialogDescription></AlertDialogHeader>
                      <AlertDialogFooter><AlertDialogCancel>İptal</AlertDialogCancel><AlertDialogAction onClick={() => handleDelete(tx.id, tx.source)} className="bg-destructive hover:bg-destructive/90">Sil</AlertDialogAction></AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                )}
              </div>
              <TransactionDetails tx={tx} />
            </CardContent>
          </Card>
        ))}
      </div>

      {/* MASAÜSTÜ GÖRÜNÜM */}
      <div className="hidden md:block">
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Açıklama</TableHead>
                <TableHead>Kategori</TableHead>
                <TableHead>İşlemi Yapan</TableHead>
                <TableHead className="text-right">Tarih</TableHead>
                <TableHead className="text-right">Miktar</TableHead>
                {userRole === 'patron' && <TableHead className="w-[50px]"></TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {transactions.map((tx) => (
                <TableRow key={tx.id}>
                  <TableCell className="font-medium">{tx.description}</TableCell>
                  <TableCell><Badge variant="outline">{tx.category || 'Kategorisiz'}</Badge></TableCell>
                  <TableCell className="text-muted-foreground">{tx.created_by_email}</TableCell>
                  <TableCell className="text-right text-muted-foreground">{format(new Date(tx.date), "dd MMM yyyy", { locale: tr })}</TableCell>
                  <TableCell className={`text-right font-bold ${tx.type === 'income' ? 'text-green-600' : 'text-destructive'}`}>
                    {tx.type === 'income' ? '+' : '-'} {formatCurrency(tx.amount)}
                  </TableCell>
                  {userRole === 'patron' && (
                    <TableCell>
                      {tx.source === 'transaction' && (
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="ghost" size="icon" disabled={deletingId === tx.id}>
                              {deletingId === tx.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4 text-destructive" />}
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader><AlertDialogTitle>İşlemi Silmeyi Onayla</AlertDialogTitle><AlertDialogDescription><b>{tx.description}</b> adlı işlemi kalıcı olarak silmek istediğinizden emin misiniz? Bu işlem geri alınamaz.</AlertDialogDescription></AlertDialogHeader>
                            <AlertDialogFooter><AlertDialogCancel>İptal</AlertDialogCancel><AlertDialogAction onClick={() => handleDelete(tx.id, tx.source)} className="bg-destructive hover:bg-destructive/90">Sil</AlertDialogAction></AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      )}
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      </div>
    </>
  );
};

export default TransactionList;