import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import TimePicker from "./TimePicker";
import DatePicker from "./DatePicker";

export interface LessonData {
  id: string;
  customer_id: string;
  lesson_date: string;
  lesson_time: string;
  duration_minutes: number;
  instructor_name: string | null;
  lesson_type: "practical" | "theory";
  status: "scheduled" | "completed" | "cancelled";
  notes: string | null;
}

interface EditLessonDialogProps {
  lesson: LessonData | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdated: () => void;
}

const EditLessonDialog = ({ lesson, open, onOpenChange, onUpdated }: EditLessonDialogProps) => {
  const [lessonDate, setLessonDate] = useState("");
  const [lessonTime, setLessonTime] = useState("");
  const [durationMinutes, setDurationMinutes] = useState("60");
  const [lessonType, setLessonType] = useState<"practical" | "theory">("practical");
  const [status, setStatus] = useState<"scheduled" | "completed" | "cancelled">("scheduled");
  const [instructorName, setInstructorName] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (lesson) {
      setLessonDate(lesson.lesson_date);
      setLessonTime(lesson.lesson_time.slice(0, 5));
      setDurationMinutes(lesson.duration_minutes.toString());
      setLessonType(lesson.lesson_type);
      setStatus(lesson.status);
      setInstructorName(lesson.instructor_name || "");
      setNotes(lesson.notes || "");
    }
  }, [lesson]);

  const handleSave = async () => {
    if (!lesson) return;
    if (!lessonDate || !lessonTime) {
      toast.error("Tarih ve saat zorunludur");
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabase
        .from("driving_lessons")
        .update({
          lesson_date: lessonDate,
          lesson_time: lessonTime,
          duration_minutes: parseInt(durationMinutes),
          lesson_type: lessonType,
          status: status,
          instructor_name: instructorName || null,
          notes: notes || null,
        })
        .eq("id", lesson.id);

      if (error) throw error;
      toast.success("Ders başarıyla güncellendi");
      onOpenChange(false);
      onUpdated();
    } catch (error: any) {
      toast.error("Ders güncellenirken hata oluştu: " + error.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Ders Düzenle</DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-2 gap-3 py-2">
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
            <Label className="text-sm">Durum</Label>
            <Select value={status} onValueChange={(v) => setStatus(v as "scheduled" | "completed" | "cancelled")}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="scheduled">Planlandı</SelectItem>
                <SelectItem value="completed">Tamamlandı</SelectItem>
                <SelectItem value="cancelled">İptal Edildi</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-sm">Eğitmen</Label>
            <Input
              placeholder="Eğitmen adı"
              value={instructorName}
              onChange={(e) => setInstructorName(e.target.value)}
            />
          </div>
          <div className="col-span-2">
            <Label className="text-sm">Not</Label>
            <Input
              placeholder="Not (opsiyonel)"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>
        </div>

        <div className="flex gap-2 justify-end">
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={submitting}>
            İptal
          </Button>
          <Button onClick={handleSave} disabled={submitting}>
            {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Kaydet
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default EditLessonDialog;
