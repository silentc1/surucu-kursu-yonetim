import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '@/lib/supabase'
import Layout from '@/components/Layout'
import { BookOpen, CreditCard, Calendar, GraduationCap } from 'lucide-react'

export default function Dashboard() {
  const navigate = useNavigate()
  const [student, setStudent] = useState<any>(null)
  const [stats, setStats] = useState({ totalLessons: 0, completedLessons: 0, remainingBalance: 0, nextLesson: null as any })

  useEffect(() => {
    const stored = localStorage.getItem('student')
    if (!stored) { navigate('/login'); return }
    const s = JSON.parse(stored)
    setStudent(s)
    fetchStats(s.id)
  }, [navigate])

  const fetchStats = async (customerId: string) => {
    // Güncel müşteri verisini DB'den çek
    const { data: freshStudent } = await supabase
      .from('customers')
      .select('*')
      .eq('id', customerId)
      .single()

    if (freshStudent) {
      localStorage.setItem('student', JSON.stringify(freshStudent))
      setStudent(freshStudent)
    }

    const currentStudent = freshStudent || JSON.parse(localStorage.getItem('student') || '{}')

    // Toplam ödenen
    const { data: payments } = await supabase
      .from('customer_payments')
      .select('amount')
      .eq('customer_id', customerId)

    const totalPaid = payments?.reduce((sum, p) => sum + p.amount, 0) || 0

    // Dersler
    const { data: lessons } = await supabase
      .from('driving_lessons')
      .select('*')
      .eq('customer_id', customerId)
      .order('lesson_date', { ascending: true })

    const completed = lessons?.filter(l => l.status === 'completed').length || 0

    // Sonraki ders
    const today = new Date().toISOString().split('T')[0]
    const next = lessons?.find(l => l.lesson_date >= today && l.status === 'scheduled')

    setStats({
      totalLessons: currentStudent.total_lessons || 0,
      completedLessons: completed,
      remainingBalance: currentStudent.total_price - totalPaid,
      nextLesson: next,
    })
  }

  if (!student) return null

  const cards = [
    {
      title: 'Toplam Ders',
      value: `${stats.completedLessons} / ${stats.totalLessons}`,
      subtitle: `${stats.totalLessons - stats.completedLessons} ders kaldı`,
      icon: BookOpen,
      color: 'bg-blue-500',
    },
    {
      title: 'Kalan Borç',
      value: `₺${stats.remainingBalance.toFixed(2)}`,
      subtitle: stats.remainingBalance > 0 ? 'Ödenmemiş bakiye' : 'Tamamı ödendi',
      icon: CreditCard,
      color: stats.remainingBalance > 0 ? 'bg-red-500' : 'bg-green-500',
    },
    {
      title: 'Sonraki Ders',
      value: stats.nextLesson ? new Date(stats.nextLesson.lesson_date).toLocaleDateString('tr-TR') : 'Planlanmadı',
      subtitle: stats.nextLesson ? `Saat: ${stats.nextLesson.lesson_time?.slice(0, 5)}` : 'Ders seçin',
      icon: Calendar,
      color: 'bg-purple-500',
    },
  ]

  return (
    <Layout>
      <div className="px-4 py-6 max-w-4xl mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Merhaba, {student.full_name}</h1>
          <p className="text-gray-500">Öğrenci paneline hoş geldiniz</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          {cards.map((card, i) => (
            <div key={i} className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-medium text-gray-500">{card.title}</span>
                <div className={`${card.color} p-2 rounded-xl`}>
                  <card.icon className="w-4 h-4 text-white" />
                </div>
              </div>
              <p className="text-2xl font-bold text-gray-900">{card.value}</p>
              <p className="text-sm text-gray-400 mt-1">{card.subtitle}</p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { label: 'Ders Seç', path: '/book-lesson', icon: GraduationCap, color: 'bg-blue-50 text-blue-600' },
            { label: 'Derslerim', path: '/my-lessons', icon: BookOpen, color: 'bg-purple-50 text-purple-600' },
            { label: 'Borçlarım', path: '/payments', icon: CreditCard, color: 'bg-red-50 text-red-600' },
            { label: 'Mini Test', path: '/quiz', icon: BookOpen, color: 'bg-green-50 text-green-600' },
          ].map((item, i) => (
            <button
              key={i}
              onClick={() => navigate(item.path)}
              className={`${item.color} rounded-2xl p-4 flex flex-col items-center gap-2 hover:opacity-80 transition`}
            >
              <item.icon className="w-6 h-6" />
              <span className="text-sm font-medium">{item.label}</span>
            </button>
          ))}
        </div>
      </div>
    </Layout>
  )
}
