import { useState, useEffect } from "react";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { format } from "date-fns";
import { tr } from "date-fns/locale";
import { Plus, Check, X, Trash2, Clock, Loader2, CalendarDays, Pencil } from "lucide-react";
import EditLessonDialog, { type LessonData } from "./EditLessonDialog";
import TimePicker from "./TimePicker";
import DatePicker from "./DatePicker";

interface DrivingLessonsSectionProps {
  customerId: string;
  userRole: string | null;
}

interface DrivingLesson {
  id: string;
  customer_id: string;
  lesson_date: string;
  lesson_time: string;
  duration_minutes: number;
  instructor_name: string | null;
  lesson_type: "practical" | "theory";
  status: "scheduled" | "completed" | "cancelled";
  notes: string | null;
  created_by: string | null;
  created_at: string | null;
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

const DrivingLessonsSection = ({ customerId, userRole }: DrivingLessonsSectionProps) => {
  const [lessons, setLessons] = useState<DrivingLesson[]>([]);
  const [loading, setLoading] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [editingLesson, setEditingLesson] = useState<LessonData | null>(null);

  // Form state
  const [lessonDate, setLessonDate] = useState("");
  const [lessonTime, setLessonTime] = useState("");
  const [durationMinutes, setDurationMinutes] = useState("60");
  const [lessonType, setLessonType] = useState<"practical" | "theory">("practical");
  const [instructorName, setInstructorName] = useState("");
  const [notes, setNotes] = useState("");

  const canManage = userRole === "patron" || userRole === "mudur";

  const fetchLessons = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("driving_lessons")
      .select("*")
      .eq("customer_id", customerId)
      .order("lesson_date", { ascending: true })
      .order("lesson_time", { ascending: true });

    if (error) {
      toast.error("Dersler yüklenirken hata oluştu");
    } else {
      setLessons((data as DrivingLesson[]) || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchLessons();
  }, [customerId]);

  const resetForm = () => {
    setLessonDate("");
    setLessonTime("");
    setDurationMinutes("60");
    setLessonType("practical");
    setInstructorName("");
    setNotes("");
    setShowAddForm(false);
  };

  const handleAddLesson = async () => {
    if (!lessonDate || !lessonTime) {
      toast.error("Tarih ve saat zorunludur");
      return;
    }

    setSubmitting(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      const { error } = await supabase.from("driving_lessons").insert({
        customer_id: customerId,
        lesson_date: lessonDate,
        lesson_time: lessonTime,
        duration_minutes: parseInt(durationMinutes),
        instructor_name: instructorName || null,
        lesson_type: lessonType,
        notes: notes || null,
        created_by: user?.id,
      });

      if (error) throw error;
      toast.success("Ders başarıyla eklendi");
      resetForm();
      fetchLessons();
    } catch (error: any) {
      toast.error("Ders eklenirken hata oluştu: " + error.message);
    } finally {
      setSubmitting(false);
    }
  };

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

  const scheduledLessons = lessons.filter((l) => l.status === "scheduled");
  const pastLessons = lessons.filter((l) => l.status !== "scheduled");

  const formatLessonDate = (dateStr: string) => {
    try {
      return format(new Date(dateStr), "dd MMM yyyy", { locale: tr });
    } catch {
      return dateStr;
    }
  };

  const formatLessonTime = (timeStr: string) => {
    return timeStr.slice(0, 5);
  };

  const renderLessonRow = (lesson: DrivingLesson, isScheduled: boolean) => (
    <div
      key={lesson.id}
      className={`flex items-center justify-between border rounded-md p-3 ${
        isScheduled ? "bg-background" : "bg-muted/20 opacity-75"
      }`}
    >
      <div className="flex items-center gap-3 min-w-0 flex-1">
        <div className="text-sm">
          <span className="font-medium">{formatLessonDate(lesson.lesson_date)}</span>
          <span className="text-muted-foreground ml-2">{formatLessonTime(lesson.lesson_time)}</span>
          <span className="text-muted-foreground ml-1">({lesson.duration_minutes} dk)</span>
        </div>
        <Badge
          variant={isScheduled ? "outline" : statusVariants[lesson.status]}
          className="text-xs shrink-0"
        >
          {isScheduled ? lessonTypeLabels[lesson.lesson_type] : statusLabels[lesson.status]}
        </Badge>
        {lesson.instructor_name && (
          <span className="text-xs text-muted-foreground truncate hidden sm:inline">
            {lesson.instructor_name}
          </span>
        )}
      </div>
      {canManage && (
        <div className="flex items-center gap-1 ml-2 shrink-0">
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            title="Düzenle"
            onClick={() => setEditingLesson(lesson)}
          >
            <Pencil className="h-3.5 w-3.5" />
          </Button>
          {isScheduled && (
            <>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-green-600 hover:text-green-700"
                title="Dersi Tamamla"
                onClick={() => handleUpdateStatus(lesson.id, "completed")}
              >
                <Check className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-orange-500 hover:text-orange-600"
                title="Dersi İptal Et (kayıt kalır)"
                onClick={() => handleUpdateStatus(lesson.id, "cancelled")}
              >
                <X className="h-4 w-4" />
              </Button>
            </>
          )}
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-muted-foreground hover:text-destructive"
                title="Kaydı tamamen sil"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Ders Kaydını Sil</AlertDialogTitle>
                <AlertDialogDescription>
                  Bu ders kaydı tamamen silinecek ve geri alınamayacak.{isScheduled ? " Dersin yapılmayacağını belirtmek istiyorsanız \"Dersi İptal Et\" seçeneğini kullanın." : ""}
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
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-base flex items-center gap-2">
          <CalendarDays className="h-4 w-4" />
          Sürüş Dersleri
        </h3>
        {canManage && !showAddForm && (
          <Button variant="outline" size="sm" onClick={() => setShowAddForm(true)}>
            <Plus className="h-4 w-4 mr-1" />
            Ders Ekle
          </Button>
        )}
      </div>

      {/* Ders Ekleme Formu */}
      {showAddForm && (
        <div className="border rounded-lg p-4 space-y-3 bg-muted/30">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-sm">Tarih *</Label>
              <DatePicker value={lessonDate} onChange={setLessonDate} />
            </div>
            <div>
              <Label className="text-sm">Saat *</Label>
              <TimePicker value={lessonTime} onChange={setLessonTime} />
            </div>
            <div>
              <Label className="text-sm">Süre</Label>
              <Select value={durationMinutes} onValueChange={setDurationMinutes}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="30">30 dk</SelectItem>
                  <SelectItem value="45">45 dk</SelectItem>
                  <SelectItem value="60">60 dk</SelectItem>
                  <SelectItem value="90">90 dk</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-sm">Ders Tipi</Label>
              <Select value={lessonType} onValueChange={(v) => setLessonType(v as "practical" | "theory")}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="practical">Uygulama</SelectItem>
                  <SelectItem value="theory">Teori</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-sm">Eğitmen</Label>
              <Input
                placeholder="Eğitmen adı (opsiyonel)"
                value={instructorName}
                onChange={(e) => setInstructorName(e.target.value)}
              />
            </div>
            <div>
              <Label className="text-sm">Not</Label>
              <Input
                placeholder="Not (opsiyonel)"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
          </div>
          <div className="flex gap-2 justify-end">
            <Button variant="ghost" size="sm" onClick={resetForm} disabled={submitting}>
              İptal
            </Button>
            <Button size="sm" onClick={handleAddLesson} disabled={submitting}>
              {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Kaydet
            </Button>
          </div>
        </div>
      )}

      {/* Yükleniyor */}
      {loading && (
        <div className="flex items-center justify-center py-4">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      )}

      {/* Ders Listesi */}
      {!loading && lessons.length === 0 && (
        <p className="text-sm text-muted-foreground text-center py-3">
          Henüz ders planlanmamış.
        </p>
      )}

      {/* Yaklaşan Dersler */}
      {scheduledLessons.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
            Yaklaşan Dersler
          </p>
          {scheduledLessons.map((lesson) => renderLessonRow(lesson, true))}
        </div>
      )}

      {/* Geçmiş Dersler */}
      {pastLessons.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
            Geçmiş Dersler
          </p>
          {pastLessons.map((lesson) => renderLessonRow(lesson, false))}
        </div>
      )}

      {/* Düzenleme Dialog'u */}
      <EditLessonDialog
        lesson={editingLesson}
        open={!!editingLesson}
        onOpenChange={(open) => !open && setEditingLesson(null)}
        onUpdated={fetchLessons}
      />
    </div>
  );
};

export default DrivingLessonsSection;
