import { useNavigate } from 'react-router-dom'
import { Phone, MapPin, Facebook, Instagram, LogIn, BookOpen, FileText, ArrowRight } from 'lucide-react'

export default function Home() {
  const navigate = useNavigate()

  return (
    <div className="min-h-screen bg-white">
      {/* Hero */}
      <header className="bg-gradient-to-br from-blue-600 to-blue-800 text-white">
        <div className="max-w-5xl mx-auto px-4 py-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
              <BookOpen className="w-6 h-6" />
            </div>
            <span className="text-lg font-bold">Sürücü Kursu</span>
          </div>
          <button onClick={() => navigate('/login')} className="flex items-center gap-2 bg-white text-blue-600 px-4 py-2 rounded-xl font-medium text-sm hover:bg-blue-50 transition">
            <LogIn className="w-4 h-4" /> Giriş Yap
          </button>
        </div>
        <div className="max-w-5xl mx-auto px-4 py-16 text-center">
          <h1 className="text-4xl md:text-5xl font-bold mb-4">Sürücü Belgenizi Alın</h1>
          <p className="text-blue-100 text-lg mb-8 max-w-2xl mx-auto">
            Profesyonel eğitmenlerimiz ile güvenli sürüş eğitimi alın. KKTC ehliyet sınavlarına hazırlanın.
          </p>
          <button onClick={() => navigate('/login')} className="bg-white text-blue-600 px-8 py-3 rounded-xl font-medium text-lg hover:bg-blue-50 transition inline-flex items-center gap-2">
            Öğrenci Girişi <ArrowRight className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Ehliyet Bilgi */}
      <section className="max-w-5xl mx-auto px-4 py-16">
        <h2 className="text-2xl font-bold text-gray-900 text-center mb-10">Ehliyet Bilgileri</h2>
        <div className="grid md:grid-cols-3 gap-6">
          <div className="bg-blue-50 rounded-2xl p-6">
            <FileText className="w-8 h-8 text-blue-600 mb-3" />
            <h3 className="font-bold text-gray-900 mb-2">KKTC Ehliyeti Nasıl Alınır?</h3>
            <ul className="text-sm text-gray-600 space-y-2">
              <li>1. Sürücü kursuna kayıt olun</li>
              <li>2. Teorik ve pratik eğitimleri tamamlayın</li>
              <li>3. Sağlık raporu alın</li>
              <li>4. Teorik sınava girin</li>
              <li>5. Direksiyon sınavını geçin</li>
              <li>6. Ehliyetinizi alın</li>
            </ul>
          </div>
          <div className="bg-purple-50 rounded-2xl p-6">
            <FileText className="w-8 h-8 text-purple-600 mb-3" />
            <h3 className="font-bold text-gray-900 mb-2">Ehliyet Çevirme İşlemi</h3>
            <ul className="text-sm text-gray-600 space-y-2">
              <li>- Yabancı ehliyet aslı</li>
              <li>- Noter onaylı tercüme</li>
              <li>- 2 adet vesikalık fotoğraf</li>
              <li>- Kimlik/pasaport fotokopisi</li>
              <li>- Sağlık raporu</li>
              <li>- Başvuru formu</li>
            </ul>
          </div>
          <div className="bg-green-50 rounded-2xl p-6">
            <FileText className="w-8 h-8 text-green-600 mb-3" />
            <h3 className="font-bold text-gray-900 mb-2">Gerekli Evraklar</h3>
            <ul className="text-sm text-gray-600 space-y-2">
              <li>- Kimlik kartı / Pasaport</li>
              <li>- 4 adet biyometrik fotoğraf</li>
              <li>- Sağlık raporu (göz dahil)</li>
              <li>- İkametgah belgesi</li>
              <li>- Kan grubu belgesi</li>
              <li>- Kurs kayıt ücreti</li>
            </ul>
          </div>
        </div>
      </section>

      {/* Konum & İletişim */}
      <section className="bg-gray-50 py-16">
        <div className="max-w-5xl mx-auto px-4">
          <h2 className="text-2xl font-bold text-gray-900 text-center mb-10">Bize Ulaşın</h2>
          <div className="grid md:grid-cols-2 gap-8">
            {/* Harita */}
            <div className="bg-white rounded-2xl overflow-hidden shadow-sm border border-gray-100">
              <iframe
                src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d52236.63138584461!2d33.8!3d35.2!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x14de1767ca494d55%3A0x324c3b7550cf708!2sLefko%C5%9Fa!5e0!3m2!1str!2s!4v1"
                width="100%"
                height="300"
                style={{ border: 0 }}
                allowFullScreen
                loading="lazy"
              />
            </div>
            {/* İletişim Bilgileri */}
            <div className="space-y-4">
              <div className="bg-white rounded-2xl p-5 border border-gray-100 flex items-center gap-4">
                <div className="bg-blue-50 p-3 rounded-xl">
                  <MapPin className="w-6 h-6 text-blue-600" />
                </div>
                <div>
                  <p className="font-medium text-gray-900">Adres</p>
                  <p className="text-sm text-gray-500">Lefkoşa, KKTC</p>
                </div>
              </div>
              <div className="bg-white rounded-2xl p-5 border border-gray-100 flex items-center gap-4">
                <div className="bg-green-50 p-3 rounded-xl">
                  <Phone className="w-6 h-6 text-green-600" />
                </div>
                <div>
                  <p className="font-medium text-gray-900">Telefon</p>
                  <p className="text-sm text-gray-500">+90 548 XXX XX XX</p>
                </div>
              </div>

              {/* WhatsApp */}
              <a
                href="https://wa.me/90548XXXXXXX"
                target="_blank"
                rel="noopener noreferrer"
                className="bg-green-500 text-white rounded-2xl p-5 flex items-center gap-4 hover:bg-green-600 transition"
              >
                <svg className="w-8 h-8" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                </svg>
                <div>
                  <p className="font-medium">WhatsApp ile İletişim</p>
                  <p className="text-sm text-green-100">Hemen yazın, size yardımcı olalım</p>
                </div>
              </a>

              {/* Sosyal Medya */}
              <div className="flex gap-3">
                <a href="https://facebook.com" target="_blank" rel="noopener noreferrer" className="flex-1 bg-white rounded-2xl p-4 border border-gray-100 flex items-center justify-center gap-2 hover:bg-blue-50 transition">
                  <Facebook className="w-5 h-5 text-blue-600" />
                  <span className="text-sm font-medium text-gray-700">Facebook</span>
                </a>
                <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" className="flex-1 bg-white rounded-2xl p-4 border border-gray-100 flex items-center justify-center gap-2 hover:bg-pink-50 transition">
                  <Instagram className="w-5 h-5 text-pink-600" />
                  <span className="text-sm font-medium text-gray-700">Instagram</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-gray-400 text-center py-6 text-sm">
        Sürücü Kursu &copy; {new Date().getFullYear()}
      </footer>
    </div>
  )
}
