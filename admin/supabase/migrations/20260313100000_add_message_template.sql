-- sms_settings tablosuna mesaj sablonu alani ekle
ALTER TABLE public.sms_settings
ADD COLUMN message_template TEXT NOT NULL DEFAULT 'Sayin {ad}, {tarih} tarihinde saat {saat}''de surus dersiniz bulunmaktadir. Iyi dersler dileriz.';
