import { useState } from 'react'
import Layout from '@/components/Layout'
import { CheckCircle, XCircle, RotateCcw } from 'lucide-react'

interface Question {
  question: string
  options: string[]
  correct: number
  category: string
}

const questions: Question[] = [
  // Trafik Levhaları
  { question: 'Üçgen şeklinde, kenarları kırmızı olan levha ne anlama gelir?', options: ['Dur', 'Tehlike uyarısı', 'Yasak', 'Bilgi'], correct: 1, category: 'Levhalar' },
  { question: 'Daire içinde kırmızı çerçeveli levha ne tür bir levhadır?', options: ['Uyarı levhası', 'Bilgi levhası', 'Yasaklayıcı levha', 'Yön levhası'], correct: 2, category: 'Levhalar' },
  { question: 'Mavi zeminli daire levhalar ne anlama gelir?', options: ['Yasak', 'Zorunluluk', 'Uyarı', 'Bilgi'], correct: 1, category: 'Levhalar' },
  { question: 'Sekizgen (8 köşeli) kırmızı levha ne demektir?', options: ['Yavaşla', 'Dur', 'Park yasak', 'Dikkat'], correct: 1, category: 'Levhalar' },
  { question: 'Sarı zemin üzerinde siyah semboller hangi levha türüdür?', options: ['Yasaklayıcı', 'Bilgi', 'Geçici tehlike uyarısı', 'Zorunluluk'], correct: 2, category: 'Levhalar' },

  // Trafik Kuralları
  { question: 'Kavşaklarda geçiş önceliği kime aittir?', options: ['Soldan gelene', 'Sağdan gelene', 'Hızlı olana', 'Büyük araca'], correct: 1, category: 'Kurallar' },
  { question: 'Yerleşim yeri içinde azami hız sınırı kaç km/h\'dir?', options: ['30', '50', '70', '90'], correct: 1, category: 'Kurallar' },
  { question: 'Emniyet kemeri takmak zorunlu mudur?', options: ['Sadece ön koltukta', 'Sadece şehir dışında', 'Her zaman zorunlu', 'İsteğe bağlı'], correct: 2, category: 'Kurallar' },
  { question: 'Sarı ışık yandığında ne yapılmalıdır?', options: ['Hızlanılmalı', 'Güvenli şekilde durulmalı', 'Geçilmeli', 'Korna çalınmalı'], correct: 1, category: 'Kurallar' },
  { question: 'Okul önlerinde azami hız kaçtır?', options: ['20 km/h', '30 km/h', '40 km/h', '50 km/h'], correct: 1, category: 'Kurallar' },

  // Araç Bilgisi
  { question: 'Lastik basıncı ne zaman kontrol edilmelidir?', options: ['Lastik sıcakken', 'Lastik soğukken', 'Yağmurda', 'Farketmez'], correct: 1, category: 'Araç' },
  { question: 'Motor yağı ne renk olmalıdır?', options: ['Siyah', 'Açık kahverengi/bal rengi', 'Kırmızı', 'Yeşil'], correct: 1, category: 'Araç' },
  { question: 'ABS fren sistemi ne işe yarar?', options: ['Hızlanmaya yardım eder', 'Frenleme sırasında tekerleklerin kilitlenmesini önler', 'Yakıt tasarrufu sağlar', 'Motor performansını artırır'], correct: 1, category: 'Araç' },
  { question: 'Direksiyon simidi ne kadar çevrilerek kontrol edilir?', options: ['Tek elle', 'İki elle (9-3 veya 10-2 pozisyonu)', 'Avuç içiyle', 'Farketmez'], correct: 1, category: 'Araç' },
  { question: 'Araçta kırmızı uyarı lambası yanarsa ne yapılmalıdır?', options: ['Yoluna devam et', 'Güvenli bir yerde dur ve kontrol et', 'Hızlan', 'Farları aç'], correct: 1, category: 'Araç' },
]

export default function Quiz() {
  const [currentQ, setCurrentQ] = useState(0)
  const [selected, setSelected] = useState<number | null>(null)
  const [score, setScore] = useState(0)
  const [finished, setFinished] = useState(false)
  const [answers, setAnswers] = useState<(number | null)[]>([])

  const handleAnswer = (optionIndex: number) => {
    if (selected !== null) return
    setSelected(optionIndex)
    const newAnswers = [...answers, optionIndex]
    setAnswers(newAnswers)
    if (optionIndex === questions[currentQ].correct) {
      setScore(s => s + 1)
    }
  }

  const handleNext = () => {
    if (currentQ + 1 >= questions.length) {
      setFinished(true)
    } else {
      setCurrentQ(q => q + 1)
      setSelected(null)
    }
  }

  const handleRestart = () => {
    setCurrentQ(0)
    setSelected(null)
    setScore(0)
    setFinished(false)
    setAnswers([])
  }

  if (finished) {
    const percentage = Math.round((score / questions.length) * 100)
    return (
      <Layout>
        <div className="px-4 py-6 max-w-lg mx-auto text-center">
          <div className={`w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-4 ${percentage >= 70 ? 'bg-green-100' : 'bg-red-100'}`}>
            <span className={`text-3xl font-bold ${percentage >= 70 ? 'text-green-600' : 'text-red-600'}`}>
              {percentage}%
            </span>
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            {percentage >= 70 ? 'Tebrikler!' : 'Tekrar Deneyin'}
          </h1>
          <p className="text-gray-500 mb-2">{questions.length} sorudan {score} tanesini doğru cevapladınız</p>
          <p className="text-sm text-gray-400 mb-6">{percentage >= 70 ? 'Harika bir skor!' : 'Geçme notu %70\'tir. Tekrar çalışmanız önerilir.'}</p>

          <button onClick={handleRestart} className="inline-flex items-center gap-2 bg-blue-600 text-white px-6 py-3 rounded-xl font-medium">
            <RotateCcw className="w-4 h-4" /> Tekrar Başla
          </button>

          {/* Sonuç detayı */}
          <div className="mt-8 text-left space-y-3">
            {questions.map((q, i) => {
              const isCorrect = answers[i] === q.correct
              return (
                <div key={i} className={`p-4 rounded-xl border ${isCorrect ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
                  <div className="flex items-start gap-2">
                    {isCorrect ? <CheckCircle className="w-5 h-5 text-green-500 mt-0.5" /> : <XCircle className="w-5 h-5 text-red-500 mt-0.5" />}
                    <div>
                      <p className="text-sm font-medium text-gray-900">{q.question}</p>
                      {!isCorrect && <p className="text-xs text-green-600 mt-1">Doğru cevap: {q.options[q.correct]}</p>}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </Layout>
    )
  }

  const q = questions[currentQ]

  return (
    <Layout>
      <div className="px-4 py-6 max-w-lg mx-auto">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Mini Test</h1>
          <span className="text-sm font-medium text-gray-400 bg-gray-100 px-3 py-1 rounded-full">
            {currentQ + 1} / {questions.length}
          </span>
        </div>

        {/* Progress bar */}
        <div className="w-full bg-gray-100 rounded-full h-2 mb-6">
          <div className="bg-blue-600 h-2 rounded-full transition-all" style={{ width: `${((currentQ + 1) / questions.length) * 100}%` }} />
        </div>

        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 mb-4">
          <span className="text-xs font-medium text-blue-600 bg-blue-50 px-2 py-1 rounded-full">{q.category}</span>
          <p className="text-lg font-medium text-gray-900 mt-3 mb-5">{q.question}</p>

          <div className="space-y-2">
            {q.options.map((option, i) => {
              let style = 'bg-white border-gray-200 text-gray-700 hover:border-blue-300'
              if (selected !== null) {
                if (i === q.correct) style = 'bg-green-50 border-green-500 text-green-700'
                else if (i === selected) style = 'bg-red-50 border-red-500 text-red-700'
              } else if (selected === null) {
                style = 'bg-white border-gray-200 text-gray-700 hover:border-blue-300 cursor-pointer'
              }

              return (
                <button
                  key={i}
                  onClick={() => handleAnswer(i)}
                  disabled={selected !== null}
                  className={`w-full text-left p-4 rounded-xl border transition ${style}`}
                >
                  <span className="text-sm font-medium">{option}</span>
                </button>
              )
            })}
          </div>
        </div>

        {selected !== null && (
          <button onClick={handleNext} className="w-full bg-blue-600 text-white py-3 rounded-xl font-medium hover:bg-blue-700 transition">
            {currentQ + 1 >= questions.length ? 'Sonuçları Gör' : 'Sonraki Soru'}
          </button>
        )}
      </div>
    </Layout>
  )
}
