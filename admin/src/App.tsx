import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/AppSidebar";

// GEREKLİ IMPORT'LARI EKLE
import { ProtectedRoute } from "@/components/ProtectedRoute"; // Gardiyan bileşeni
import Auth from "./pages/Auth";
import Dashboard from "./pages/Dashboard";
import Reports from "./pages/Reports";
import Transactions from "./pages/Transactions";
import Lessons from "./pages/Lessons";
import SmsSettings from "./pages/SmsSettings";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/auth" element={<Auth />} />
          <Route
            path="/*"
            element={
              <SidebarProvider>
                <div className="flex min-h-screen w-full">
                  <AppSidebar />
                  <div className="flex-1 flex flex-col">
                    <header className="h-12 flex items-center border-b bg-card px-4">
                      <SidebarTrigger />
                    </header>
                    <main className="flex-1">
                      {/* GÜNCELLENMİŞ ROTA YAPISI */}
                      <Routes>
                        {/* Dashboard'u herkes görebilir */}
                        <Route path="/" element={<Dashboard />} />

                        {/* Ders Takvimi - herkes görebilir */}
                        <Route path="/lessons" element={<Lessons />} />

                        {/* Raporlar sayfasını SADECE 'patron' rolü görebilir */}
                        <Route
                          path="/reports"
                          element={
                            <ProtectedRoute requiredRole="patron">
                              <Reports />
                            </ProtectedRoute>
                          }
                        />

                        {/* Gelir/Gider sayfasını SADECE 'patron' rolü görebilir */}
                        <Route
                          path="/transactions"
                          element={
                            <ProtectedRoute requiredRole="patron">
                              <Transactions />
                            </ProtectedRoute>
                          }
                        />

                        {/* SMS Ayarları - sadece patron */}
                        <Route
                          path="/sms-settings"
                          element={
                            <ProtectedRoute requiredRole="patron">
                              <SmsSettings />
                            </ProtectedRoute>
                          }
                        />

                        <Route path="*" element={<NotFound />} />
                      </Routes>
                    </main>
                  </div>
                </div>
              </SidebarProvider>
            }
          />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;