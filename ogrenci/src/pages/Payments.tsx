import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '@/lib/supabase'
import Layout from '@/components/Layout'
import { CheckCircle, Clock } from 'lucide-react'

export default function Payments() {
  const navigate = useNavigate()
  const [student, setStudent] = useState<any>(null)
  const [payments, setPayments] = useState<any[]>([])
  const [installments, setInstallments] = useState<any[]>([])
  const [totalPaid, setTotalPaid] = useState(0)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const stored = localStorage.getItem('student')
    if (!stored) { navigate('/login'); return }
    const s = JSON.parse(stored)
    setStudent(s)
    fetchData(s.id)
  }, [navigate])

  const fetchData = async (customerId: string) => {
    const [paymentsRes, installmentsRes] = await Promise.all([
      supabase.from('customer_payments').select('*').eq('customer_id', customerId).order('payment_date', { ascending: false }),
      supabase.from('installments').select('*').eq('customer_id', customerId).order('due_date', { ascending: true }),
    ])

    const pays = paymentsRes.data || []
    setPayments(pays)
    setTotalPaid(pays.reduce((sum, p) => sum + p.amount, 0))
    setInstallments(installmentsRes.data || [])
    setLoading(false)
  }

  if (!student) return null

  const remaining = student.total_price - totalPaid

  return (
    <Layout>
      <div className="px-4 py-6 max-w-lg mx-auto">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">Borç Takibi</h1>

        {/* Özet */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 mb-6">
          <div className="space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Toplam Tutar</span>
              <span className="font-bold">₺{student.total_price?.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Toplam Ödenen</span>
              <span className="font-bold text-green-600">₺{totalPaid.toFixed(2)}</span>
            </div>
            <div className="border-t pt-3 flex justify-between">
              <span className="font-semibold">Kalan Borç</span>
              <span className={`text-xl font-bold ${remaining > 0 ? 'text-red-600' : 'text-green-600'}`}>
                ₺{remaining.toFixed(2)}
              </span>
            </div>
          </div>
        </div>

        {/* Taksitler */}
        {installments.length > 0 && (
          <div className="mb-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-3">Taksit Planı</h2>
            <div className="space-y-2">
              {installments.map((inst, i) => {
                const isOverdue = !inst.is_paid && new Date(inst.due_date) < new Date()
                return (
                  <div
                    key={inst.id}
                    className={`flex items-center justify-between p-4 rounded-xl border ${
                      inst.is_paid
                        ? 'bg-green-50 border-green-200'
                        : isOverdue
                        ? 'bg-red-50 border-red-200'
                        : 'bg-white border-gray-100'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      {inst.is_paid ? (
                        <CheckCircle className="w-5 h-5 text-green-500" />
                      ) : (
                        <Clock className={`w-5 h-5 ${isOverdue ? 'text-red-500' : 'text-gray-400'}`} />
                      )}
                      <div>
                        <p className="text-sm font-medium">{i + 1}. Taksit</p>
                        <p className="text-xs text-gray-400">
                          Vade: {new Date(inst.due_date).toLocaleDateString('tr-TR')}
                          {inst.paid_date && ` | Ödendi: ${new Date(inst.paid_date).toLocaleDateString('tr-TR')}`}
                        </p>
                      </div>
                    </div>
                    <span className={`font-bold text-sm ${inst.is_paid ? 'text-green-600' : isOverdue ? 'text-red-600' : 'text-gray-900'}`}>
                      ₺{inst.amount?.toFixed(2)}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* Ödeme Geçmişi */}
        <div>
          <h2 className="text-lg font-semibold text-gray-900 mb-3">Ödeme Geçmişi</h2>
          {loading ? (
            <p className="text-gray-400 text-center py-4">Yükleniyor...</p>
          ) : payments.length === 0 ? (
            <p className="text-gray-400 text-center py-4">Henüz ödeme yapılmamış</p>
          ) : (
            <div className="space-y-2">
              {payments.map((p) => (
                <div key={p.id} className="bg-white rounded-xl border border-gray-100 p-4 flex justify-between items-center">
                  <div>
                    <p className="text-sm font-medium text-gray-900">₺{p.amount?.toFixed(2)}</p>
                    <p className="text-xs text-gray-400">{new Date(p.payment_date).toLocaleDateString('tr-TR')}</p>
                  </div>
                  <CheckCircle className="w-5 h-5 text-green-500" />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Layout>
  )
}
