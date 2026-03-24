import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '@/lib/supabase'
import Layout from '@/components/Layout'
import { CheckCircle, Clock, XCircle, AlertTriangle, CalendarIcon, Loader2, ArrowRight } from 'lucide-react'
import { Calendar } from '@/components/ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Button } from '@/components/ui/button'
import { format } from 'date-fns'
import { tr } from 'date-fns/locale'
import { cn } from '@/lib/utils'

const timeSlots = [
  '08:00', '09:00', '10:00', '11:00', '12:00',
  '13:00', '14:00', '15:00', '16:00', '17:00',
]

export default function MyLessons() {
  const navigate = useNavigate()
  const [lessons, setLessons] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [student, setStudent] = useState<any>(null)
  const [rescheduleLesson, setRescheduleLesson] = useState<any>(null)
  const [newDate, setNewDate] = useState('')
  const [newTime, setNewTime] = useState('')
  const [bookedSlots, setBookedSlots] = useState<string[]>([])
  const [calendarOpen, setCalendarOpen] = useState(false)
  const [rescheduling, setRescheduling] = useState(false)

  useEffect(() => {
    const stored = localStorage.getItem('student')
    if (!stored) { navigate('/login'); return }
    const s = JSON.parse(stored)
    setStudent(s)
    fetchLessons(s.id)
  }, [navigate])

  const fetchLessons = async (customerId: string) => {
    const { data } = await supabase
      .from('driving_lessons')
      .select('*, instructors(full_name)')
      .eq('customer_id', customerId)
      .order('lesson_date', { ascending: false })

    setLessons(data || [])
    setLoading(false)
  }

  // Dersin değişiklik yapılabilir olup olmadığını kontrol et
  const canReschedule = (lesson: any) => {
    if (lesson.status !== 'scheduled') return false
    if ((lesson.reschedule_count || 0) >= 1) return false
    const lessonDate = new Date(lesson.lesson_date + 'T' + (lesson.lesson_time || '00:00'))
    const now = new Date()
    const hoursUntil = (lessonDate.getTime() - now.getTime()) / (1000 * 60 * 60)
    return hoursUntil >= 24
  }

  // Aynı hafta içindeki kullanılabilir günleri hesapla
  const getAvailableDates = (lesson: any) => {
    const lessonDate = new Date(lesson.lesson_date)
    const dayOfWeek = lessonDate.getDay()

    // Haftanın pazartesisi
    const monday = new Date(lessonDate)
    monday.setDate(lessonDate.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1))

    // Haftanın pazarı
    const sunday = new Date(monday)
    sunday.setDate(monday.getDate() + 6)

    return { monday, sunday }
  }

  const handleStartReschedule = (lesson: any) => {
    setRescheduleLesson(lesson)
    setNewDate('')
    setNewTime('')
    setBookedSlots([])
  }

  useEffect(() => {
    if (newDate && rescheduleLesson) {
      fetchBookedSlots()
    }
  }, [newDate])

  const fetchBookedSlots = async () => {
    if (!rescheduleLesson) return
    const { data } = await supabase
      .from('driving_lessons')
      .select('lesson_time')
      .eq('instructor_id', rescheduleLesson.instructor_id)
      .eq('lesson_date', newDate)
      .neq('status', 'cancelled')
      .neq('id', rescheduleLesson.id)

    setBookedSlots(data?.map(d => d.lesson_time?.slice(0, 5)) || [])
  }

  const handleReschedule = async () => {
    if (!rescheduleLesson || !newDate || !newTime) return
    setRescheduling(true)
    try {
      const { error } = await supabase
        .from('driving_lessons')
        .update({
          lesson_date: newDate,
          lesson_time: newTime + ':00',
          reschedule_count: (rescheduleLesson.reschedule_count || 0) + 1,
        })
        .eq('id', rescheduleLesson.id)

      if (error) throw error

      setRescheduleLesson(null)
      setNewDate('')
      setNewTime('')
      if (student) fetchLessons(student.id)
    } catch (e: any) {
      alert('Değişiklik yapılamadı: ' + e.message)
    } finally {
      setRescheduling(false)
    }
  }

  const statusConfig: Record<string, { label: string; icon: any; color: string }> = {
    scheduled: { label: 'Planlandı', icon: Clock, color: 'text-blue-600 bg-blue-50' },
    completed: { label: 'Tamamlandı', icon: CheckCircle, color: 'text-green-600 bg-green-50' },
    cancelled: { label: 'İptal', icon: XCircle, color: 'text-red-600 bg-red-50' },
    no_show: { label: 'Katılmadı', icon: AlertTriangle, color: 'text-yellow-600 bg-yellow-50' },
  }

  const completed = lessons.filter(l => l.status === 'completed').length
  const total = student?.total_lessons || lessons.length

  return (
    <Layout>
      <div className="px-4 py-6 max-w-lg mx-auto">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Derslerim</h1>

        {/* Ders Durumu Özet */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 mb-6">
          <div className="flex justify-between items-center mb-3">
            <span className="text-sm text-gray-500">İlerleme</span>
            <span className="text-sm font-bold text-gray-900">{completed} / {total}</span>
          </div>
          <div className="w-full bg-gray-100 rounded-full h-3">
            <div
              className="bg-blue-600 h-3 rounded-full transition-all"
              style={{ width: `${total > 0 ? (completed / total) * 100 : 0}%` }}
            />
          </div>
          <p className="text-xs text-gray-400 mt-2">{total - completed} ders kaldı</p>
        </div>

        {/* Tarih Değiştirme Paneli */}
        {rescheduleLesson && (
          <div className="bg-blue-50 border border-blue-200 rounded-2xl p-5 mb-6">
            <h3 className="font-semibold text-blue-900 mb-1">Ders Tarihini Değiştir</h3>
            <p className="text-xs text-blue-600 mb-4">
              Aynı hafta içinde (Pazar dahil) yeni bir tarih ve saat seçin.
            </p>

            {/* Tarih Seçimi */}
            <div className="mb-3">
              <label className="block text-sm font-medium text-blue-800 mb-1">Yeni Tarih</label>
              <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "w-full justify-start text-left font-normal h-11 rounded-xl bg-white",
                      !newDate && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {newDate
                      ? format(new Date(newDate + 'T00:00:00'), "PPP", { locale: tr })
                      : "Tarih seçin"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    locale={tr}
                    selected={newDate ? new Date(newDate + 'T00:00:00') : undefined}
                    onSelect={(date) => {
                      if (date) {
                        const y = date.getFullYear()
                        const m = String(date.getMonth() + 1).padStart(2, '0')
                        const d = String(date.getDate()).padStart(2, '0')
                        setNewDate(`${y}-${m}-${d}`)
                        setNewTime('')
                        setCalendarOpen(false)
                      }
                    }}
                    disabled={(date) => {
                      const { monday, sunday } = getAvailableDates(rescheduleLesson)
                      const tomorrow = new Date()
                      tomorrow.setDate(tomorrow.getDate() + 1)
                      tomorrow.setHours(0, 0, 0, 0)
                      // Aynı hafta içinde, yarından itibaren, eski tarih hariç
                      return date < tomorrow || date < monday || date > sunday ||
                        date.toISOString().split('T')[0] === rescheduleLesson.lesson_date
                    }}
                    weekStartsOn={1}
                    className="pointer-events-auto"
                  />
                </PopoverContent>
              </Popover>
            </div>

            {/* Saat Seçimi */}
            {newDate && (
              <div className="mb-4">
                <label className="block text-sm font-medium text-blue-800 mb-1">Yeni Saat</label>
                <div className="grid grid-cols-5 gap-1.5">
                  {timeSlots.map((time) => {
                    const isBooked = bookedSlots.includes(time)
                    return (
                      <button
                        key={time}
                        onClick={() => !isBooked && setNewTime(time)}
                        disabled={isBooked}
                        className={`py-2 rounded-lg text-sm font-medium transition cursor-pointer ${
                          newTime === time
                            ? 'bg-blue-600 text-white'
                            : isBooked
                            ? 'bg-gray-100 text-gray-300 cursor-not-allowed'
                            : 'bg-white border border-gray-200 text-gray-700 hover:border-blue-300'
                        }`}
                      >
                        {time}
                      </button>
                    )
                  })}
                </div>
              </div>
            )}

            <div className="flex gap-2">
              <button
                onClick={() => setRescheduleLesson(null)}
                className="flex-1 py-2.5 rounded-xl border border-gray-300 text-gray-700 text-sm font-medium hover:bg-gray-50 cursor-pointer"
              >
                Vazgeç
              </button>
              {newTime && (
                <button
                  onClick={handleReschedule}
                  disabled={rescheduling}
                  className="flex-1 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 disabled:opacity-50 cursor-pointer flex items-center justify-center gap-1"
                >
                  {rescheduling ? <Loader2 className="w-4 h-4 animate-spin" /> : <><ArrowRight className="w-4 h-4" /> Onayla</>}
                </button>
              )}
            </div>
          </div>
        )}

        {loading ? (
          <div className="text-center py-10 text-gray-400">Yükleniyor...</div>
        ) : lessons.length === 0 ? (
          <div className="text-center py-10">
            <p className="text-gray-400">Henüz ders kaydınız yok</p>
            <button onClick={() => navigate('/book-lesson')} className="mt-3 text-blue-600 font-medium text-sm cursor-pointer">
              Ders Seç
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {lessons.map((lesson) => {
              const status = statusConfig[lesson.status] || statusConfig.scheduled
              const StatusIcon = status.icon
              const canChange = canReschedule(lesson)
              return (
                <div key={lesson.id} className="bg-white rounded-xl border border-gray-100 p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-medium text-gray-900">
                      {new Date(lesson.lesson_date).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', weekday: 'short' })}
                    </span>
                    <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium ${status.color}`}>
                      <StatusIcon className="w-3 h-3" />
                      {status.label}
                    </span>
                  </div>
                  <div className="flex items-center gap-4 text-sm text-gray-500">
                    <span>Saat: {lesson.lesson_time?.slice(0, 5)}</span>
                    <span>{lesson.duration_minutes} dk</span>
                    {lesson.instructors?.full_name && <span>Eğitmen: {lesson.instructors.full_name}</span>}
                  </div>
                  {lesson.notes && <p className="text-xs text-gray-400 mt-2">{lesson.notes}</p>}

                  {canChange && !rescheduleLesson && (
                    <button
                      onClick={() => handleStartReschedule(lesson)}
                      className="mt-3 text-sm text-blue-600 font-medium hover:underline cursor-pointer"
                    >
                      Tarih/Saat Değiştir
                    </button>
                  )}
                  {lesson.status === 'scheduled' && !canChange && (lesson.reschedule_count || 0) >= 1 && (
                    <p className="mt-2 text-xs text-gray-400">Değişiklik hakkınız kullanıldı</p>
                  )}
                  {lesson.status === 'scheduled' && !canChange && (lesson.reschedule_count || 0) < 1 && (
                    <p className="mt-2 text-xs text-red-400">24 saatten az kaldı — değişiklik yapılamaz</p>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </Layout>
  )
}
