-- =============================================
-- Migration: 002_trigger_new_user
-- Description: Trigger que insere o usuário na tabela
--              `usuarios` após confirmação de OTP no Supabase Auth.
--              Referência: SPRINT-1, task A-06 (Opção A).
-- =============================================

-- Função chamada pelo trigger após cada INSERT em auth.users
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
-- search_path explícito por segurança (evita search_path injection)
SET search_path = public
AS $$
DECLARE
  v_municipio_id UUID;
  v_slug         TEXT;
BEGIN
  -- Lê o slug do município do metadata do usuário ou usa o setting da sessão.
  -- O metadata é passado via `supabase.auth.signUp({ options: { data: {...} } })`.
  v_slug := COALESCE(
    NEW.raw_user_meta_data->>'municipio_slug',
    current_setting('app.municipio_slug', true),
    'santahelena'
  );

  -- Resolve o municipio_id a partir do slug
  SELECT id INTO v_municipio_id
  FROM public.municipios
  WHERE slug = v_slug
  LIMIT 1;

  -- Fallback explícito do piloto: Santa Helena.
  IF v_municipio_id IS NULL THEN
    SELECT id INTO v_municipio_id
    FROM public.municipios
    WHERE slug = 'santahelena'
    LIMIT 1;
  END IF;

  -- Garante que não há inserção duplicada (idempotente para retries)
  INSERT INTO public.usuarios (
    id,
    municipio_id,
    telefone,
    nickname,
    consentimento_lgpd,
    consentimento_at
  )
  VALUES (
    NEW.id,
    v_municipio_id,
    COALESCE(NEW.raw_user_meta_data->>'telefone', ''),
    COALESCE(NEW.raw_user_meta_data->>'nickname', split_part(NEW.email, '@', 1)),
    true,
    now()
  )
  ON CONFLICT (id) DO NOTHING;  -- seguro para retries do Supabase Auth

  RETURN NEW;
END;
$$;

-- Remove o trigger caso já exista (para que a migration seja idempotente)
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Trigger: dispara APÓS INSERT confirmado em auth.users
-- (o INSERT ocorre quando o usuário verifica o OTP)
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();
