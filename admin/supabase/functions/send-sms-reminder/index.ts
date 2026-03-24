import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface SmsRequest {
  lesson_id: string;
  customer_id: string;
  phone_number: string;
  message: string;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const body = (await req.json()) as SmsRequest;
    const lesson_id = body.lesson_id;
    const customer_id = body.customer_id;
    const phone_number = body.phone_number;
    const message = body.message;

    if (!phone_number || !message) {
      return new Response(
        JSON.stringify({ error: "phone_number ve message zorunludur" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { data: settings, error: settingsError } = await supabase
      .from("sms_settings")
      .select("*")
      .eq("is_active", true)
      .limit(1)
      .single();

    if (settingsError || !settings) {
      await supabase.from("sms_logs").insert({
        lesson_id,
        customer_id,
        phone_number,
        message,
        status: "failed",
        provider_response: "SMS ayarlari bulunamadi veya aktif degil",
      });

      return new Response(
        JSON.stringify({ error: "SMS ayarlari yapilandirilmamis. Ayarlar sayfasindan NetGSM bilgilerinizi girin." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const usercode = settings.usercode;
    const password = settings.password;
    const msgheader = settings.msgheader;

    let formattedPhone = phone_number.replace(/\s/g, "").replace(/[^0-9]/g, "");
    if (formattedPhone.startsWith("0")) {
      formattedPhone = "90" + formattedPhone.slice(1);
    } else if (!formattedPhone.startsWith("90")) {
      formattedPhone = "90" + formattedPhone;
    }

    const netgsmUrl = "https://api.netgsm.com.tr/sms/send/get"
      + "?usercode=" + encodeURIComponent(usercode)
      + "&password=" + encodeURIComponent(password)
      + "&gsmno=" + formattedPhone
      + "&message=" + encodeURIComponent(message)
      + "&msgheader=" + encodeURIComponent(msgheader);

    let smsStatus = "sent";
    let providerResponse = "";

    try {
      const netgsmRes = await fetch(netgsmUrl);
      providerResponse = await netgsmRes.text();

      if (!providerResponse.startsWith("00") && !providerResponse.startsWith("01")) {
        smsStatus = "failed";
      }
    } catch (fetchError) {
      smsStatus = "failed";
      providerResponse = "Baglanti hatasi: " + String(fetchError);
    }

    const { error: logError } = await supabase.from("sms_logs").insert({
      lesson_id,
      customer_id,
      phone_number: formattedPhone,
      message,
      status: smsStatus,
      provider_response: providerResponse,
      sent_at: smsStatus === "sent" ? new Date().toISOString() : null,
    });

    if (logError) {
      console.error("SMS log kaydi olusturulamadi:", logError);
    }

    return new Response(
      JSON.stringify({
        success: smsStatus === "sent",
        status: smsStatus,
        provider_response: providerResponse,
      }),
      { status: smsStatus === "sent" ? 200 : 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ error: String(error) }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
