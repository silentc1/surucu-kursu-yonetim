import { Navigate } from 'react-router-dom';
import { useUserRole } from '@/hooks/useUserRole';
import { Loader2 } from 'lucide-react';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredRole: string;
}

export const ProtectedRoute = ({ children, requiredRole }: ProtectedRouteProps) => {
  const { role, loading } = useUserRole();

  // Rol bilgisi henüz yükleniyorsa, bir yüklenme animasyonu göster
  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  // Yüklenme bittiğinde, rol kontrolü yap.
  // Eğer kullanıcının rolü istenen rol değilse, ana sayfaya yönlendir.
  if (role !== requiredRole) {
    // 'replace' prop'u, kullanıcının geri tuşuyla bu sayfaya tekrar gelmesini engeller.
    return <Navigate to="/" replace />;
  }

  // Tüm kontrollerden geçerse, istenen sayfayı göster.
  return <>{children}</>;
};