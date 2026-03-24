import { Home, FileText, DollarSign, LogOut, CalendarDays, MessageSquare } from "lucide-react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useUserRole } from "@/hooks/useUserRole"; // YENİ: Rol hook'unu import et
import { Skeleton } from "@/components/ui/skeleton"; // YENİ: Yüklenme efekti için

// Menü elemanlarına "roles" adında yeni bir özellik ekliyoruz.
// Bu özellik, bu linki hangi rollerin görebileceğini belirtir.
// Eğer "roles" belirtilmemişse, tüm roller görebilir.
const menuItems = [
  { title: "Ana Sayfa", url: "/", icon: Home }, // Herkes görebilir
  { title: "Ders Takvimi", url: "/lessons", icon: CalendarDays }, // Herkes görebilir
  { title: "Raporlar", url: "/reports", icon: FileText, roles: ['patron'] }, // Sadece patron
  { title: "Gelir / Gider", url: "/transactions", icon: DollarSign, roles: ['patron'] }, // Sadece patron
  { title: "SMS Ayarları", url: "/sms-settings", icon: MessageSquare, roles: ['patron'] }, // Sadece patron
];

export function AppSidebar() {
  const { state } = useSidebar();
  const navigate = useNavigate();
  
  // YENİ: Kullanıcının rolünü ve yüklenme durumunu al
  const { role, loading } = useUserRole();

  const handleLogout = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      toast.error("Çıkış yapılırken hata oluştu");
    } else {
      toast.success("Çıkış yapıldı");
      navigate("/auth");
    }
  };

  // YENİ: Rol bilgisi yüklenirken bir iskelet (skeleton) göster
  if (loading) {
    return (
      <Sidebar>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>Menü</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {[...Array(3)].map((_, i) => (
                  <SidebarMenuItem key={i} className="flex items-center gap-2 p-2">
                    <Skeleton className="h-4 w-4 rounded" />
                    {state === "expanded" && <Skeleton className="h-4 w-full" />}
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
      </Sidebar>
    );
  }

  // YENİ: Kullanıcının rolüne göre menü elemanlarını filtrele
  const filteredMenuItems = menuItems.filter(item => {
    // Eğer bir elemanın "roles" özelliği yoksa, herkes görebilir.
    if (!item.roles) {
      return true;
    }
    // Eğer kullanıcının rolü, elemanın "roles" dizisinde varsa, göster.
    return role && item.roles.includes(role);
  });

  return (
    <Sidebar>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Menü</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {filteredMenuItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild>
                    <NavLink 
                      to={item.url} 
                      end
                      // NavLink'in kendi isActive özelliğini kullanmak daha doğru
                      className={({ isActive }) => 
                        `flex items-center gap-2 ${isActive ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground"}`
                      }
                    >
                      <item.icon className="h-4 w-4 flex-shrink-0" />
                      {state === "expanded" && <span>{item.title}</span>}
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <div className="mt-auto p-2">
          <Button
            variant="ghost"
            className="w-full justify-start gap-2"
            onClick={handleLogout}
          >
            <LogOut className="h-4 w-4" />
            {state === "expanded" && <span>Çıkış Yap</span>}
          </Button>
        </div>
      </SidebarContent>
    </Sidebar>
  );
}