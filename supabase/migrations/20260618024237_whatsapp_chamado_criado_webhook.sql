-- Criação do Database Webhook para notificar a criação de um chamado
-- Substitua SEU_PROJECT_REF pelo project ref do seu projeto Supabase (a URL abaixo
-- aponta para a Edge Function whatsapp). Em ambiente local, ajuste a URL conforme o seu setup.

CREATE TRIGGER "whatsapp_chamado_criado"
  AFTER INSERT ON "public"."chamados"
  FOR EACH ROW
  EXECUTE FUNCTION "supabase_functions"."http_request"(
    'https://SEU_PROJECT_REF.supabase.co/functions/v1/whatsapp',
    'POST',
    '{"Content-type":"application/json"}',
    '{}',
    '5000'
  );
