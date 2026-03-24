import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Session } from "@supabase/supabase-js";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import { format } from "date-fns";
import { tr } from "date-fns/locale";
import { Loader2, MessageSquare, Save, Phone, CheckCircle, XCircle } from "lucide-react";

interface SmsLog {
  id: string;
  lesson_id: string | null;
  customer_id: string | null;
  phone_number: string;
  message: string;
  status: string;
  provider_response: string | null;
  sent_at: string | null;
  created_at: string | null;
}

interface SmsSettingsData {
  id: string;
  usercode: string;
  password: string;
  msgheader: string;
  message_template: string;
  is_active: boolean | null;
}

const DEFAULT_TEMPLATE = "Sayın {ad}, {tarih} tarihinde saat {saat}'de sürüş dersiniz bulunmaktadır. İyi dersler dileriz.";

const SmsSettings = () => {
  const navigate = useNavigate();
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Settings form
  const [settingsId, setSettingsId] = useState<string | null>(null);
  const [usercode, setUsercode] = useState("");
  const [password, setPassword] = useState("");
  const [msgheader, setMsgheader] = useState("");
  const [messageTemplate, setMessageTemplate] = useState(DEFAULT_TEMPLATE);

  // SMS logs
  const [logs, setLogs] = useState<SmsLog[]>([]);
  const [logsLoading, setLogsLoading] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (!session) navigate("/auth");
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (!session) navigate("/auth");
    });
    return () => subscription.unsubscribe();
  }, [navigate]);

  const fetchSettings = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("sms_settings")
      .select("*")
      .limit(1)
      .maybeSingle();

    if (!error && data) {
      const settings = data as SmsSettingsData;
      setSettingsId(settings.id);
      setUsercode(settings.usercode);
      setPassword(settings.password);
      setMsgheader(settings.msgheader);
      setMessageTemplate(settings.message_template || DEFAULT_TEMPLATE);
    }
    setLoading(false);
  };

  const fetchLogs = async () => {
    setLogsLoading(true);
    const { data, error } = await supabase
      .from("sms_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(50);

    if (!error) {
      setLogs((data as SmsLog[]) || []);
    }
    setLogsLoading(false);
  };

  useEffect(() => {
    if (session) {
      fetchSettings();
      fetchLogs();
    }
  }, [session]);

  const handleSave = async () => {
    if (!usercode || !password || !msgheader) {
      toast.error("Tüm alanlar zorunludur");
      return;
    }

    setSaving(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();

      if (settingsId) {
        const { error } = await supabase
          .from("sms_settings")
          .update({
            usercode,
            password,
            msgheader,
            message_template: messageTemplate,
            is_active: true,
            updated_by: user?.id,
            updated_at: new Date().toISOString(),
          })
          .eq("id", settingsId);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("sms_settings")
          .insert({
            usercode,
            password,
            msgheader,
            message_template: messageTemplate,
            is_active: true,
            updated_by: user?.id,
          });

        if (error) throw error;
      }

      toast.success("SMS ayarları kaydedildi");
      fetchSettings();
    } catch (error: any) {
      toast.error("Ayarlar kaydedilirken hata oluştu: " + error.message);
    } finally {
      setSaving(false);
    }
  };

  if (!session) return null;

  return (
    <div className="p-4 md:p-6 space-y-6">
      <h1 className="text-2xl font-bold flex items-center gap-2">
        <MessageSquare className="h-6 w-6" />
        SMS Ayarları
      </h1>

      {/* SMS Ayarları */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">SMS Yapılandırma</CardTitle>
          <CardDescription>
            SMS gönderimi için API bilgilerinizi girin.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <Label>Kullanıcı Kodu (usercode)</Label>
                  <Input
                    value={usercode}
                    onChange={(e) => setUsercode(e.target.value)}
                    placeholder="Kullanıcı kodu"
                  />
                </div>
                <div>
                  <Label>Şifre (password)</Label>
                  <Input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="API şifresi"
                  />
                </div>
                <div>
                  <Label>Mesaj Başlığı (msgheader)</Label>
                  <Input
                    value={msgheader}
                    onChange={(e) => setMsgheader(e.target.value)}
                    placeholder="SMS gönderici adı"
                  />
                </div>
              </div>

              <Separator />

              <div>
                <Label>Mesaj Şablonu</Label>
                <Textarea
                  value={messageTemplate}
                  onChange={(e) => setMessageTemplate(e.target.value)}
                  placeholder="SMS mesaj şablonu"
                  rows={3}
                  className="mt-1"
                />
                <div className="mt-2 space-y-1">
                  <p className="text-xs text-muted-foreground">
                    Kullanılabilir değişkenler:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Badge variant="outline" className="text-xs font-mono">{"{ad}"} = Öğrenci adı</Badge>
                    <Badge variant="outline" className="text-xs font-mono">{"{tarih}"} = Ders tarihi</Badge>
                    <Badge variant="outline" className="text-xs font-mono">{"{saat}"} = Ders saati</Badge>
                  </div>
                </div>
                <div className="mt-3 p-3 bg-muted/50 rounded-md">
                  <p className="text-xs font-medium text-muted-foreground mb-1">Önizleme:</p>
                  <p className="text-sm">
                    {messageTemplate
                      .replace("{ad}", "Ahmet Yılmaz")
                      .replace("{tarih}", "14 Mart 2026")
                      .replace("{saat}", "10:00")}
                  </p>
                </div>
              </div>

              <Button onClick={handleSave} disabled={saving}>
                {saving ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Save className="h-4 w-4 mr-2" />
                )}
                Kaydet
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* SMS Logları */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">SMS Geçmişi</CardTitle>
          <CardDescription>
            Gönderilen SMS hatırlatmalarının kayıtları (son 50).
          </CardDescription>
        </CardHeader>
        <CardContent>
          {logsLoading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : logs.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">
              Henüz SMS gönderilmemiş.
            </p>
          ) : (
            <div className="space-y-2">
              {logs.map((log) => (
                <div
                  key={log.id}
                  className="flex items-start justify-between border rounded-md p-3 gap-3"
                >
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                      <Phone className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                      <span className="text-sm font-medium">{log.phone_number}</span>
                      <Badge
                        variant={log.status === "sent" ? "secondary" : "destructive"}
                        className="text-xs"
                      >
                        {log.status === "sent" ? (
                          <><CheckCircle className="h-3 w-3 mr-1" />Gönderildi</>
                        ) : (
                          <><XCircle className="h-3 w-3 mr-1" />Başarısız</>
                        )}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground truncate">{log.message}</p>
                    {log.provider_response && log.status !== "sent" && (
                      <p className="text-xs text-destructive">{log.provider_response}</p>
                    )}
                  </div>
                  <span className="text-xs text-muted-foreground shrink-0">
                    {log.created_at
                      ? format(new Date(log.created_at), "dd MMM HH:mm", { locale: tr })
                      : ""}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default SmsSettings;
