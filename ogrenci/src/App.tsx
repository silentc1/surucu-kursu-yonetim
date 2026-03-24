import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Home from '@/pages/Home'
import Login from '@/pages/Login'
import Dashboard from '@/pages/Dashboard'
import BookLesson from '@/pages/BookLesson'
import MyLessons from '@/pages/MyLessons'
import Payments from '@/pages/Payments'
import Quiz from '@/pages/Quiz'

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const student = localStorage.getItem('student')
  if (!student) return <Navigate to="/login" replace />
  return <>{children}</>
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
        <Route path="/book-lesson" element={<ProtectedRoute><BookLesson /></ProtectedRoute>} />
        <Route path="/my-lessons" element={<ProtectedRoute><MyLessons /></ProtectedRoute>} />
        <Route path="/payments" element={<ProtectedRoute><Payments /></ProtectedRoute>} />
        <Route path="/quiz" element={<ProtectedRoute><Quiz /></ProtectedRoute>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
