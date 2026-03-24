import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Session } from "@supabase/supabase-js";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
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
import { useUserRole } from "@/hooks/useUserRole";
import { toast } from "sonner";
import { format, addDays, startOfWeek, endOfWeek, isToday, isBefore, startOfDay } from "date-fns";
import { tr } from "date-fns/locale";
import {
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  Clock,
  User,
  Check,
  X,
  Loader2,
  Trash2,
  Phone,
  Pencil,
  MessageSquare,
} from "lucide-react";
import EditLessonDialog, { type LessonData } from "@/components/EditLessonDialog";

interface LessonWithCustomer {
  id: string;
  customer_id: string;
  lesson_date: string;
  lesson_time: string;
  duration_minutes: number;
  instructor_name: string | null;
  lesson_type: "practical" | "theory";
  status: "scheduled" | "completed" | "cancelled";
  notes: string | null;
  customers: {
    full_name: string;
    phone_number: string;
    license_type: string;
  };
}

const lessonTypeLabels: Record<string, string> = {
  practical: "Uygulama",
  theory: "Teori",
};

const statusLabels: Record<string, string> = {
  scheduled: "Planlandı",
  completed: "Tamamlandı",
  cancelled: "İptal Edildi",
};

const statusVariants: Record<string, "default" | "secondary" | "destructive"> = {
  scheduled: "default",
  completed: "secondary",
  cancelled: "destructive",
};

const licenseTypeLabels: Record<string, string> = {
  araba: "Araba",
  kamyon: "Kamyon",
  otobus: "Otobüs",
  motor: "Motor",
  ceviri: "Çeviri",
  diger: "Diğer",
};

const Lessons = () => {
  const navigate = useNavigate();
  const [session, setSession] = useState<Session | null>(null);
  const { role: userRole } = useUserRole();
  const [lessons, setLessons] = useState<LessonWithCustomer[]>([]);
  const [loading, setLoading] = useState(false);
  const [weekStart, setWeekStart] = useState(() =>
    startOfWeek(new Date(), { weekStartsOn: 1 })
  );
  const [selectedDay, setSelectedDay] = useState<Date | null>(null);
  const [editingLesson, setEditingLesson] = useState<LessonData | null>(null);

  const canManage = userRole === "patron" || userRole === "mudur";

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

  const fetchLessons = async () => {
    setLoading(true);
    const weekEnd = endOfWeek(weekStart, { weekStartsOn: 1 });

    const { data, error } = await supabase
      .from("driving_lessons")
      .select("*, customers(full_name, phone_number, license_type)")
      .gte("lesson_date", format(weekStart, "yyyy-MM-dd"))
      .lte("lesson_date", format(weekEnd, "yyyy-MM-dd"))
      .order("lesson_time", { ascending: true });

    if (error) {
      toast.error("Dersler yüklenirken hata oluştu");
    } else {
      setLessons((data as LessonWithCustomer[]) || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (session) fetchLessons();
  }, [session, weekStart]);

  const handleUpdateStatus = async (lessonId: string, newStatus: "completed" | "cancelled") => {
    const { error } = await supabase
      .from("driving_lessons")
      .update({ status: newStatus })
      .eq("id", lessonId);

    if (error) {
      toast.error("Durum güncellenirken hata oluştu");
    } else {
      toast.success(newStatus === "completed" ? "Ders tamamlandı" : "Ders iptal edildi");
      fetchLessons();
    }
  };

  const handleDeleteLesson = async (lessonId: string) => {
    const { error } = await supabase
      .from("driving_lessons")
      .delete()
      .eq("id", lessonId);

    if (error) {
      toast.error("Ders silinirken hata oluştu");
    } else {
      toast.success("Ders silindi");
      fetchLessons();
    }
  };

  const [sendingSmsFor, setSendingSmsFor] = useState<string | null>(null);

  const handleSendSmsReminder = async (lesson: LessonWithCustomer) => {
    setSendingSmsFor(lesson.id);
    try {
      // Mesaj sablonunu veritabanindan al
      const { data: settings } = await supabase
        .from("sms_settings")
        .select("message_template")
        .eq("is_active", true)
        .limit(1)
        .maybeSingle();

      const defaultTemplate = "Sayin {ad}, {tarih} tarihinde saat {saat}'de surus dersiniz bulunmaktadir. Iyi dersler dileriz.";
      const template = settings?.message_template || defaultTemplate;

      const lessonDateFormatted = format(new Date(lesson.lesson_date), "dd MMMM yyyy", { locale: tr });
      const lessonTime = lesson.lesson_time.slice(0, 5);
      const message = template
        .replace("{ad}", lesson.customers.full_name)
        .replace("{tarih}", lessonDateFormatted)
        .replace("{saat}", lessonTime);

      const { data, error } = await supabase.functions.invoke("send-sms-reminder", {
        body: {
          lesson_id: lesson.id,
          customer_id: lesson.customer_id,
          phone_number: lesson.customers.phone_number,
          message,
        },
      });

      if (error) throw error;

      if (data?.success) {
        toast.success("SMS hatırlatması gönderildi");
      } else {
        toast.error(data?.error || "SMS gönderilemedi");
      }
    } catch (error: any) {
      toast.error("SMS gönderilirken hata oluştu: " + (error.message || "Bilinmeyen hata"));
    } finally {
      setSendingSmsFor(null);
    }
  };

  const goToPrevWeek = () => setWeekStart((prev) => addDays(prev, -7));
  const goToNextWeek = () => setWeekStart((prev) => addDays(prev, 7));
  const goToThisWeek = () => setWeekStart(startOfWeek(new Date(), { weekStartsOn: 1 }));

  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  const getLessonsForDay = (date: Date) => {
    const dateStr = format(date, "yyyy-MM-dd");
    return lessons.filter((l) => l.lesson_date === dateStr);
  };

  const formatTime = (timeStr: string) => timeStr.slice(0, 5);

  const selectedDayLessons = selectedDay ? getLessonsForDay(selectedDay) : [];

  if (!session) return null;

  return (
    <div className="p-4 md:p-6 space-y-4">
      {/* Başlık ve Hafta Navigasyonu */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <CalendarDays className="h-6 w-6" />
          Ders Takvimi
        </h1>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={goToPrevWeek}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="sm" onClick={goToThisWeek}>
            Bu Hafta
          </Button>
          <Button variant="outline" size="icon" onClick={goToNextWeek}>
            <ChevronRight className="h-4 w-4" />
          </Button>
          <span className="text-sm text-muted-foreground ml-2 hidden sm:inline">
            {format(weekStart, "dd MMM", { locale: tr })} - {format(addDays(weekStart, 6), "dd MMM yyyy", { locale: tr })}
          </span>
        </div>
      </div>

      {/* Yükleniyor */}
      {loading && (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      )}

      {/* Haftalık Görünüm */}
      {!loading && (
        <div className="grid grid-cols-1 md:grid-cols-7 gap-3">
          {weekDays.map((day) => {
            const dayLessons = getLessonsForDay(day);
            const today = isToday(day);
            const isPast = isBefore(day, startOfDay(new Date())) && !today;

            return (
              <div
                key={day.toISOString()}
                onClick={() => setSelectedDay(day)}
                className={`rounded-lg border p-3 min-h-[120px] cursor-pointer transition-colors hover:border-primary/50 hover:bg-primary/5 ${
                  today
                    ? "border-primary bg-primary/5"
                    : isPast
                    ? "bg-muted/30 opacity-70"
                    : "bg-background"
                }`}
              >
                {/* Gün Başlığı */}
                <div className="text-center mb-3">
                  <p className="text-xs font-medium text-muted-foreground uppercase">
                    {format(day, "EEEE", { locale: tr })}
                  </p>
                  <p className={`text-lg font-bold ${today ? "text-primary" : ""}`}>
                    {format(day, "d")}
                  </p>
                  {dayLessons.length > 0 && (
                    <Badge variant="secondary" className="text-[10px] mt-1">
                      {dayLessons.length} ders
                    </Badge>
                  )}
                </div>

                {/* Ders Özet Kartları */}
                <div className="space-y-1.5">
                  {dayLessons.length === 0 && (
                    <p className="text-xs text-muted-foreground text-center py-2">—</p>
                  )}
                  {dayLessons.map((lesson) => (
                    <div
                      key={lesson.id}
                      className={`rounded bg-muted/50 px-2 py-1.5 text-xs ${
                        lesson.status === "cancelled" ? "opacity-50 line-through" : ""
                      } ${lesson.status === "completed" ? "opacity-75" : ""}`}
                    >
                      <div className="flex items-center gap-1 font-medium">
                        <Clock className="h-3 w-3 shrink-0" />
                        {formatTime(lesson.lesson_time)}
                        <span className="truncate text-muted-foreground">
                          {lesson.customers?.full_name}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Gün Detay Dialog'u */}
      <Dialog open={!!selectedDay} onOpenChange={(open) => !open && setSelectedDay(null)}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
          {selectedDay && (
            <>
              <DialogHeader>
                <DialogTitle className="text-xl">
                  {format(selectedDay, "dd MMMM yyyy, EEEE", { locale: tr })}
                </DialogTitle>
              </DialogHeader>

              <div className="space-y-3 py-2">
                {selectedDayLessons.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-6">
                    Bu gün için planlanmış ders yok.
                  </p>
                ) : (
                  selectedDayLessons.map((lesson, index) => (
                    <div key={lesson.id}>
                      {index > 0 && <Separator className="my-3" />}
                      <div
                        className={`space-y-2 ${
                          lesson.status === "cancelled" ? "opacity-50" : ""
                        }`}
                      >
                        {/* Saat ve Durum */}
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Clock className="h-4 w-4 text-muted-foreground" />
                            <span className="text-lg font-semibold">
                              {formatTime(lesson.lesson_time)}
                            </span>
                            <span className="text-sm text-muted-foreground">
                              ({lesson.duration_minutes} dk)
                            </span>
                          </div>
                          <Badge variant={statusVariants[lesson.status]}>
                            {statusLabels[lesson.status]}
                          </Badge>
                        </div>

                        {/* Öğrenci Bilgileri */}
                        <div className="bg-muted/40 rounded-lg p-3 space-y-1.5">
                          <div className="flex items-center gap-2">
                            <User className="h-4 w-4 text-muted-foreground" />
                            <span className="font-medium">{lesson.customers?.full_name}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Phone className="h-4 w-4 text-muted-foreground" />
                            <a
                              href={`tel:${lesson.customers?.phone_number}`}
                              className="text-sm text-primary hover:underline"
                            >
                              {lesson.customers?.phone_number}
                            </a>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge variant="outline" className="text-xs">
                              {licenseTypeLabels[lesson.customers?.license_type] || lesson.customers?.license_type}
                            </Badge>
                            <Badge variant="outline" className="text-xs">
                              {lessonTypeLabels[lesson.lesson_type]}
                            </Badge>
                          </div>
                        </div>

                        {/* Eğitmen */}
                        {lesson.instructor_name && (
                          <p className="text-sm text-muted-foreground">
                            Eğitmen: <span className="font-medium text-foreground">{lesson.instructor_name}</span>
                          </p>
                        )}

                        {/* Not */}
                        {lesson.notes && (
                          <p className="text-sm text-muted-foreground italic">
                            Not: {lesson.notes}
                          </p>
                        )}

                        {/* Aksiyonlar */}
                        {canManage && lesson.status === "scheduled" && (
                          <div className="space-y-2 pt-2">
                            {/* Birincil aksiyonlar */}
                            <div className="flex gap-2 flex-wrap">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setEditingLesson(lesson)}
                              >
                                <Pencil className="h-4 w-4 mr-1" />
                                Düzenle
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                className="text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                                onClick={() => handleSendSmsReminder(lesson)}
                                disabled={sendingSmsFor === lesson.id}
                              >
                                {sendingSmsFor === lesson.id ? (
                                  <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                                ) : (
                                  <MessageSquare className="h-4 w-4 mr-1" />
                                )}
                                SMS Gönder
                              </Button>
                              <Button
                                size="sm"
                                className="bg-green-600 hover:bg-green-700 text-white"
                                onClick={() => handleUpdateStatus(lesson.id, "completed")}
                              >
                                <Check className="h-4 w-4 mr-1" />
                                Dersi Tamamla
                              </Button>
                            </div>
                            {/* Ders iptal / Kayıt sil - ayrı satır */}
                            <div className="flex gap-2 items-center">
                              <Button
                                variant="ghost"
                                size="sm"
                                className="text-orange-500 hover:text-orange-600 hover:bg-orange-50"
                                onClick={() => handleUpdateStatus(lesson.id, "cancelled")}
                              >
                                <X className="h-4 w-4 mr-1" />
                                Dersi İptal Et
                              </Button>
                              <span className="text-muted-foreground text-xs">|</span>
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="text-muted-foreground hover:text-destructive"
                                  >
                                    <Trash2 className="h-3.5 w-3.5 mr-1" />
                                    Kaydı Sil
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>Ders Kaydını Sil</AlertDialogTitle>
                                    <AlertDialogDescription>
                                      Bu ders kaydı tamamen silinecek ve geri alınamayacak. Dersin yapılmayacağını belirtmek istiyorsanız "Dersi İptal Et" seçeneğini kullanın.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>Vazgeç</AlertDialogCancel>
                                    <AlertDialogAction onClick={() => handleDeleteLesson(lesson.id)}>
                                      Evet, Kaydı Sil
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            </div>
                          </div>
                        )}

                        {/* Tamamlanmış/iptal edilmiş dersler için düzenle ve sil */}
                        {canManage && lesson.status !== "scheduled" && (
                          <div className="flex gap-2 pt-2 items-center">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setEditingLesson(lesson)}
                            >
                              <Pencil className="h-4 w-4 mr-1" />
                              Düzenle
                            </Button>
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="text-muted-foreground hover:text-destructive ml-auto"
                                >
                                  <Trash2 className="h-3.5 w-3.5 mr-1" />
                                  Kaydı Sil
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>Ders Kaydını Sil</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    Bu ders kaydı tamamen silinecek ve geri alınamayacak.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>Vazgeç</AlertDialogCancel>
                                  <AlertDialogAction onClick={() => handleDeleteLesson(lesson.id)}>
                                    Evet, Kaydı Sil
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          </div>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Ders Düzenleme Dialog'u */}
      <EditLessonDialog
        lesson={editingLesson}
        open={!!editingLesson}
        onOpenChange={(open) => !open && setEditingLesson(null)}
        onUpdated={fetchLessons}
      />
    </div>
  );
};

export default Lessons;
