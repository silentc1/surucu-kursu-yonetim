import { useNavigate, useLocation } from 'react-router-dom'
import { Home, BookOpen, CreditCard, GraduationCap, ClipboardList, LogOut } from 'lucide-react'
import type { ReactNode } from 'react'

const navItems = [
  { path: '/dashboard', label: 'Ana Sayfa', icon: Home },
  { path: '/book-lesson', label: 'Ders Seç', icon: GraduationCap },
  { path: '/my-lessons', label: 'Derslerim', icon: BookOpen },
  { path: '/payments', label: 'Borçlarım', icon: CreditCard },
  { path: '/quiz', label: 'Mini Test', icon: ClipboardList },
]

export default function Layout({ children }: { children: ReactNode }) {
  const navigate = useNavigate()
  const location = useLocation()

  const handleNav = (path: string) => {
    if (location.pathname === path) {
      window.location.reload()
    } else {
      navigate(path)
    }
  }

  const handleLogout = () => {
    localStorage.removeItem('student')
    navigate('/login')
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-20 md:pb-0">
      {/* Desktop header */}
      <header className="hidden md:block bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
          <button onClick={() => navigate('/dashboard')} className="flex items-center gap-3 hover:opacity-80 transition">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
              <GraduationCap className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-gray-900">Sürücü Kursu</span>
          </button>
          <nav className="flex items-center gap-1">
            {navItems.map((item) => (
              <button
                key={item.path}
                onClick={() => handleNav(item.path)}
                className={`px-3 py-2 rounded-lg text-sm font-medium transition cursor-pointer ${
                  location.pathname === item.path
                    ? 'bg-blue-50 text-blue-600'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                {item.label}
              </button>
            ))}
            <button onClick={handleLogout} className="ml-2 px-3 py-2 text-sm text-red-500 hover:bg-red-50 rounded-lg transition cursor-pointer">
              <LogOut className="w-4 h-4" />
            </button>
          </nav>
        </div>
      </header>

      {/* Content */}
      <main>{children}</main>

      {/* Mobile bottom nav */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 z-50">
        <div className="flex justify-around py-2">
          {navItems.map((item) => (
            <button
              key={item.path}
              onClick={() => handleNav(item.path)}
              className={`flex flex-col items-center gap-0.5 px-2 py-1 rounded-lg transition cursor-pointer ${
                location.pathname === item.path ? 'text-blue-600' : 'text-gray-400'
              }`}
            >
              <item.icon className="w-5 h-5" />
              <span className="text-[10px] font-medium">{item.label}</span>
            </button>
          ))}
          <button onClick={handleLogout} className="flex flex-col items-center gap-0.5 px-2 py-1 text-gray-400 cursor-pointer">
            <LogOut className="w-5 h-5" />
            <span className="text-[10px] font-medium">Çıkış</span>
          </button>
        </div>
      </nav>
    </div>
  )
}
