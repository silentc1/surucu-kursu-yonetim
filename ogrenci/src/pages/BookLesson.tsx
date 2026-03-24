import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '@/lib/supabase'
import Layout from '@/components/Layout'
import { CheckCircle, AlertCircle, Loader2, CalendarIcon } from 'lucide-react'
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

export default function BookLesson() {
  const navigate = useNavigate()
  const [student, setStudent] = useState<any>(null)
  const [instructors, setInstructors] = useState<any[]>([])
  const [selectedInstructor, setSelectedInstructor] = useState('')
  const [selectedDate, setSelectedDate] = useState('')
  const [selectedTime, setSelectedTime] = useState('')
  const [bookedSlots, setBookedSlots] = useState<string[]>([])
  const [canBook, setCanBook] = useState(true)
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState('')
  const [calendarOpen, setCalendarOpen] = useState(false)
  const [completedLessons, setCompletedLessons] = useState(0)
  const [totalLessons, setTotalLessons] = useState(0)
  const [lastLessonsWarning, setLastLessonsWarning] = useState(false)

  useEffect(() => {
    const stored = localStorage.getItem('student')
    if (!stored) { navigate('/login'); return }
    setStudent(JSON.parse(stored))
    fetchInstructors()
  }, [navigate])

  useEffect(() => {
    if (student) {
      checkWeeklyBooking()
      checkLessonCount()
    }
  }, [student])

  useEffect(() => {
    if (selectedInstructor && selectedDate) fetchBookedSlots()
  }, [selectedInstructor, selectedDate])

  const checkLessonCount = async () => {
    if (!student) return
    const total = student.total_lessons || 0
    setTotalLessons(total)

    const { data } = await supabase
      .from('driving_lessons')
      .select('id')
      .eq('customer_id', student.id)
      .in('status', ['completed', 'scheduled', 'no_show'])

    const booked = data?.length || 0
    setCompletedLessons(booked)

    // Son 2 ders kaldıysa uyarı ver ve engelle
    if (total > 0 && (total - booked) <= 2) {
      setLastLessonsWarning(true)
      setCanBook(false)
    }
  }

  const fetchInstructors = async () => {
    const { data } = await supabase.from('instructors').select('*').eq('is_active', true)
    setInstructors(data || [])
  }

  const checkWeeklyBooking = async () => {
    if (!student) return
    const now = new Date()
    const dayOfWeek = now.getDay()
    const monday = new Date(now)
    monday.setDate(now.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1))
    const sunday = new Date(monday)
    sunday.setDate(monday.getDate() + 6)

    const { data } = await supabase
      .from('driving_lessons')
      .select('id')
      .eq('customer_id', student.id)
      .gte('lesson_date', monday.toISOString().split('T')[0])
      .lte('lesson_date', sunday.toISOString().split('T')[0])
      .neq('status', 'cancelled')

    setCanBook(!data || data.length === 0)
  }

  const fetchBookedSlots = async () => {
    const { data } = await supabase
      .from('driving_lessons')
      .select('lesson_time')
      .eq('instructor_id', selectedInstructor)
      .eq('lesson_date', selectedDate)
      .neq('status', 'cancelled')

    setBookedSlots(data?.map(d => d.lesson_time?.slice(0, 5)) || [])
  }

  const getMinDate = () => {
    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    return tomorrow.toISOString().split('T')[0]
  }

  const handleBook = async () => {
    if (!student || !selectedInstructor || !selectedDate || !selectedTime) return
    setLoading(true)
    setError('')

    try {
      const { error: dbError } = await supabase.from('driving_lessons').insert({
        customer_id: student.id,
        instructor_id: selectedInstructor,
        lesson_date: selectedDate,
        lesson_time: selectedTime + ':00',
        duration_minutes: 60,
        lesson_type: 'practical',
        status: 'scheduled',
      })

      if (dbError) throw dbError
      setSuccess(true)
      setCanBook(false)
    } catch (e: any) {
      setError(e.message || 'Ders kaydedilemedi')
    } finally {
      setLoading(false)
    }
  }

  if (!student) return null

  if (success) {
    return (
      <Layout>
        <div className="flex flex-col items-center justify-center min-h-[60vh] px-4">
          <CheckCircle className="w-16 h-16 text-green-500 mb-4" />
          <h2 className="text-xl font-bold text-gray-900 mb-2">Ders Kaydedildi!</h2>
          <p className="text-gray-500 text-center mb-6">
            {selectedDate} tarihinde saat {selectedTime} için dersiniz planlandı.
          </p>
          <button onClick={() => navigate('/my-lessons')} className="bg-blue-600 text-white px-6 py-3 rounded-xl font-medium">
            Derslerimi Gör
          </button>
        </div>
      </Layout>
    )
  }

  return (
    <Layout>
      <div className="px-4 py-6 max-w-lg mx-auto">
        <h1 className="text-2xl font-bold text-gray-900 mb-4">Ders Seç</h1>

        {/* Ders Durumu */}
        {totalLessons > 0 && (
          <div className="bg-white rounded-xl border border-gray-100 p-4 mb-4">
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm text-gray-500">Ders Durumu</span>
              <span className="text-sm font-bold">{completedLessons} / {totalLessons}</span>
            </div>
            <div className="w-full bg-gray-100 rounded-full h-2">
              <div className="bg-blue-600 h-2 rounded-full transition-all" style={{ width: `${(completedLessons / totalLessons) * 100}%` }} />
            </div>
            <p className="text-xs text-gray-400 mt-1">{totalLessons - completedLessons} ders kaldı</p>
          </div>
        )}

        {lastLessonsWarning && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-4 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 mt-0.5" />
            <div>
              <p className="font-medium text-red-800">Son 2 dersiniz kaldı</p>
              <p className="text-sm text-red-600">Kalan dersleriniz için kurs yönetimi ile iletişime geçin.</p>
            </div>
          </div>
        )}

        {!canBook && !lastLessonsWarning && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 mb-6 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-yellow-600 mt-0.5" />
            <div>
              <p className="font-medium text-yellow-800">Bu hafta zaten ders seçtiniz</p>
              <p className="text-sm text-yellow-600">Haftada yalnızca 1 ders seçebilirsiniz. İptal için kurs yönetimi ile iletişime geçin.</p>
            </div>
          </div>
        )}

        {/* Eğitmen Seçimi */}
        <div className="mb-5">
          <label className="block text-sm font-medium text-gray-700 mb-2">1. Eğitmen Seçin</label>
          <div className="grid grid-cols-1 gap-2">
            {instructors.map((inst) => (
              <button
                key={inst.id}
                onClick={() => setSelectedInstructor(inst.id)}
                disabled={!canBook}
                className={`p-4 rounded-xl border text-left transition ${
                  selectedInstructor === inst.id
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-gray-200 bg-white hover:border-gray-300'
                } disabled:opacity-50`}
              >
                <p className="font-medium text-gray-900">{inst.full_name}</p>
                {inst.phone_number && <p className="text-sm text-gray-400">{inst.phone_number}</p>}
              </button>
            ))}
            {instructors.length === 0 && <p className="text-gray-400 text-sm">Eğitmen bulunamadı</p>}
          </div>
        </div>

        {/* Tarih Seçimi */}
        {selectedInstructor && (
          <div className="mb-5">
            <label className="block text-sm font-medium text-gray-700 mb-2">2. Tarih Seçin</label>
            <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  disabled={!canBook}
                  className={cn(
                    "w-full justify-start text-left font-normal h-12 rounded-xl",
                    !selectedDate && "text-muted-foreground"
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {selectedDate
                    ? format(new Date(selectedDate + 'T00:00:00'), "PPP", { locale: tr })
                    : "Tarih seçin"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  locale={tr}
                  selected={selectedDate ? new Date(selectedDate + 'T00:00:00') : undefined}
                  onSelect={(date) => {
                    if (date) {
                      const y = date.getFullYear()
                      const m = String(date.getMonth() + 1).padStart(2, '0')
                      const d = String(date.getDate()).padStart(2, '0')
                      setSelectedDate(`${y}-${m}-${d}`)
                      setSelectedTime('')
                      setCalendarOpen(false)
                    }
                  }}
                  disabled={[
                    { before: new Date(new Date().setDate(new Date().getDate() + 1)) },
                    { dayOfWeek: [0] },
                  ]}
                  weekStartsOn={1}
                  className="pointer-events-auto"
                />
              </PopoverContent>
            </Popover>
          </div>
        )}

        {/* Saat Seçimi */}
        {selectedDate && (
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">3. Saat Seçin</label>
            <div className="grid grid-cols-5 gap-2">
              {timeSlots.map((time) => {
                const isBooked = bookedSlots.includes(time)
                return (
                  <button
                    key={time}
                    onClick={() => !isBooked && setSelectedTime(time)}
                    disabled={isBooked || !canBook}
                    className={`py-2 rounded-lg text-sm font-medium transition ${
                      selectedTime === time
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

        {error && (
          <div className="bg-red-50 text-red-600 text-sm px-4 py-3 rounded-xl mb-4">{error}</div>
        )}

        {selectedTime && canBook && (
          <button
            onClick={handleBook}
            disabled={loading}
            className="w-full bg-blue-600 text-white py-3 rounded-xl font-medium hover:bg-blue-700 transition disabled:opacity-50"
          >
            {loading ? <Loader2 className="w-5 h-5 animate-spin mx-auto" /> : 'Dersi Onayla'}
          </button>
        )}

        <p className="text-xs text-gray-400 text-center mt-4">
          Son dakika iptal edilen dersler yapılmış sayılacaktır. İptal için kurs yönetimi ile iletişime geçin.
        </p>
      </div>
    </Layout>
  )
}
