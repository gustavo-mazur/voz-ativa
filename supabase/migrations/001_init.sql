-- =============================================
-- Migration: 001_init
-- Description: Schema base do MVP Supabase com PostGIS, RLS e RPCs.
-- =============================================

-- Extensoes usadas pelo schema e pelas funcoes PostGIS.
CREATE SCHEMA IF NOT EXISTS extensions;
CREATE EXTENSION IF NOT EXISTS postgis WITH SCHEMA extensions;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA extensions;

-- Enums idempotentes.
DO $$
BEGIN
  CREATE TYPE public.nivel_usuario AS ENUM ('OBSERVADOR', 'FISCAL', 'GUARDIAO');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  CREATE TYPE public.nivel_risco AS ENUM ('ALTO', 'MEDIO', 'BAIXO');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  CREATE TYPE public.status_chamado AS ENUM ('ABERTO', 'EM_ANALISE', 'EM_EXECUCAO', 'RESOLVIDO');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  CREATE TYPE public.urgencia_chamado AS ENUM ('NORMAL', 'ATENCAO', 'CRITICO');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  CREATE TYPE public.role_admin AS ENUM ('OPERADOR', 'GESTOR', 'SUPERADMIN');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- Tabelas principais.
CREATE TABLE IF NOT EXISTS public.municipios (
  id uuid PRIMARY KEY DEFAULT extensions.uuid_generate_v4(),
  slug text UNIQUE NOT NULL,
  nome text NOT NULL,
  estado text NOT NULL DEFAULT 'PR',
  primary_color text NOT NULL DEFAULT '#1A56DB',
  logo_url text,
  ativo boolean NOT NULL DEFAULT true,
  criado_em timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.usuarios (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  municipio_id uuid NOT NULL REFERENCES public.municipios(id),
  telefone text NOT NULL,
  nickname text UNIQUE NOT NULL,
  consentimento_lgpd boolean NOT NULL DEFAULT false,
  consentimento_at timestamptz,
  nivel public.nivel_usuario NOT NULL DEFAULT 'OBSERVADOR',
  total_chamados integer NOT NULL DEFAULT 0,
  total_resolvidos integer NOT NULL DEFAULT 0,
  criado_em timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.categorias (
  id uuid PRIMARY KEY DEFAULT extensions.uuid_generate_v4(),
  municipio_id uuid NOT NULL REFERENCES public.municipios(id),
  nome text NOT NULL,
  icone text NOT NULL,
  nivel_risco public.nivel_risco NOT NULL DEFAULT 'MEDIO',
  ativa boolean NOT NULL DEFAULT true
);

CREATE TABLE IF NOT EXISTS public.incidentes (
  id uuid PRIMARY KEY DEFAULT extensions.uuid_generate_v4(),
  municipio_id uuid NOT NULL REFERENCES public.municipios(id),
  categoria_id uuid NOT NULL REFERENCES public.categorias(id),
  status public.status_chamado NOT NULL DEFAULT 'ABERTO',
  urgencia public.urgencia_chamado NOT NULL DEFAULT 'NORMAL',
  score_urgencia double precision NOT NULL DEFAULT 0,
  secretaria text,
  resolvido_em timestamptz,
  criado_em timestamptz NOT NULL DEFAULT now(),
  atualizado_em timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.chamados (
  id uuid PRIMARY KEY DEFAULT extensions.uuid_generate_v4(),
  protocolo text UNIQUE NOT NULL,
  municipio_id uuid NOT NULL REFERENCES public.municipios(id),
  usuario_id uuid NOT NULL REFERENCES public.usuarios(id),
  categoria_id uuid NOT NULL REFERENCES public.categorias(id),
  incidente_id uuid REFERENCES public.incidentes(id),
  titulo text NOT NULL,
  descricao text,
  foto_url text NOT NULL,
  localizacao extensions.geography(POINT, 4326) NOT NULL,
  endereco text,
  status public.status_chamado NOT NULL DEFAULT 'ABERTO',
  urgencia public.urgencia_chamado NOT NULL DEFAULT 'NORMAL',
  score_urgencia double precision NOT NULL DEFAULT 0,
  resolvido_em timestamptz,
  criado_em timestamptz NOT NULL DEFAULT now(),
  atualizado_em timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.historico_chamados (
  id uuid PRIMARY KEY DEFAULT extensions.uuid_generate_v4(),
  chamado_id uuid NOT NULL REFERENCES public.chamados(id) ON DELETE CASCADE,
  status_antes public.status_chamado NOT NULL,
  status_depois public.status_chamado NOT NULL,
  nota text,
  admin_id uuid,
  criado_em timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.historico_incidentes (
  id uuid PRIMARY KEY DEFAULT extensions.uuid_generate_v4(),
  incidente_id uuid NOT NULL REFERENCES public.incidentes(id) ON DELETE CASCADE,
  status_antes public.status_chamado NOT NULL,
  status_depois public.status_chamado NOT NULL,
  nota text,
  admin_id uuid,
  criado_em timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.admins (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  municipio_id uuid NOT NULL REFERENCES public.municipios(id),
  nome text NOT NULL,
  role public.role_admin NOT NULL DEFAULT 'OPERADOR',
  criado_em timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.notificacoes_pendentes (
  id uuid PRIMARY KEY DEFAULT extensions.uuid_generate_v4(),
  chamado_id uuid REFERENCES public.chamados(id),
  telefone text NOT NULL,
  mensagem text NOT NULL,
  tentativas integer NOT NULL DEFAULT 0,
  enviado boolean NOT NULL DEFAULT false,
  erro text,
  criado_em timestamptz NOT NULL DEFAULT now(),
  proximo_em timestamptz NOT NULL DEFAULT now()
);

-- Indices essenciais.
CREATE INDEX IF NOT EXISTS idx_admins_municipio_id ON public.admins (municipio_id);
CREATE INDEX IF NOT EXISTS idx_categorias_municipio_id ON public.categorias (municipio_id);
CREATE INDEX IF NOT EXISTS idx_chamados_categoria_id ON public.chamados (categoria_id);
CREATE INDEX IF NOT EXISTS idx_chamados_incidente_id ON public.chamados (incidente_id);
CREATE INDEX IF NOT EXISTS idx_chamados_localizacao ON public.chamados USING gist (localizacao);
CREATE INDEX IF NOT EXISTS idx_chamados_municipio_status ON public.chamados (municipio_id, status);
CREATE INDEX IF NOT EXISTS idx_chamados_usuario_id ON public.chamados (usuario_id);
CREATE INDEX IF NOT EXISTS idx_historico_chamados_chamado_id ON public.historico_chamados (chamado_id);
CREATE INDEX IF NOT EXISTS idx_historico_incidentes_incidente_id ON public.historico_incidentes (incidente_id);
CREATE INDEX IF NOT EXISTS idx_incidentes_categoria_id ON public.incidentes (categoria_id);
CREATE INDEX IF NOT EXISTS idx_incidentes_municipio_status ON public.incidentes (municipio_id, status);
CREATE INDEX IF NOT EXISTS idx_notificacoes_pendentes_chamado_id ON public.notificacoes_pendentes (chamado_id);
CREATE INDEX IF NOT EXISTS idx_usuarios_municipio_id ON public.usuarios (municipio_id);

-- Grants basicos para Supabase Auto API. RLS continua decidindo o que cada papel acessa.
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT SELECT ON public.municipios, public.categorias TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;

-- RLS.
ALTER TABLE public.municipios ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.usuarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categorias ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chamados ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.incidentes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.historico_chamados ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.historico_incidentes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notificacoes_pendentes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "public_read_municipios" ON public.municipios;
CREATE POLICY "public_read_municipios" ON public.municipios
  FOR SELECT TO public
  USING (ativo = true);

DROP POLICY IF EXISTS "public_read_categorias" ON public.categorias;
CREATE POLICY "public_read_categorias" ON public.categorias
  FOR SELECT TO public
  USING (ativa = true);

DROP POLICY IF EXISTS "usuarios_self_access" ON public.usuarios;
CREATE POLICY "usuarios_self_access" ON public.usuarios
  FOR ALL TO public
  USING (id = (SELECT auth.uid()))
  WITH CHECK (id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "admin_self_access" ON public.admins;
CREATE POLICY "admin_self_access" ON public.admins
  FOR ALL TO public
  USING (id = (SELECT auth.uid()))
  WITH CHECK (id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "combined_select_chamados" ON public.chamados;
CREATE POLICY "combined_select_chamados" ON public.chamados
  FOR SELECT TO public
  USING (
    EXISTS (SELECT 1 FROM public.admins WHERE id = (SELECT auth.uid()) AND municipio_id = chamados.municipio_id)
    OR (SELECT auth.uid()) = usuario_id
    OR status = 'RESOLVIDO'::public.status_chamado
  );

DROP POLICY IF EXISTS "combined_insert_chamados" ON public.chamados;
CREATE POLICY "combined_insert_chamados" ON public.chamados
  FOR INSERT TO public
  WITH CHECK (
    (SELECT auth.uid()) = usuario_id
    OR EXISTS (SELECT 1 FROM public.admins WHERE id = (SELECT auth.uid()) AND municipio_id = chamados.municipio_id)
  );

DROP POLICY IF EXISTS "combined_update_chamados" ON public.chamados;
CREATE POLICY "combined_update_chamados" ON public.chamados
  FOR UPDATE TO public
  USING (EXISTS (SELECT 1 FROM public.admins WHERE id = (SELECT auth.uid()) AND municipio_id = chamados.municipio_id))
  WITH CHECK (EXISTS (SELECT 1 FROM public.admins WHERE id = (SELECT auth.uid()) AND municipio_id = chamados.municipio_id));

DROP POLICY IF EXISTS "admin_gerenciar_incidentes" ON public.incidentes;
CREATE POLICY "admin_gerenciar_incidentes" ON public.incidentes
  FOR ALL TO public
  USING (EXISTS (SELECT 1 FROM public.admins WHERE id = (SELECT auth.uid()) AND municipio_id = incidentes.municipio_id))
  WITH CHECK (EXISTS (SELECT 1 FROM public.admins WHERE id = (SELECT auth.uid()) AND municipio_id = incidentes.municipio_id));

DROP POLICY IF EXISTS "admin_ver_historico_chamados" ON public.historico_chamados;
CREATE POLICY "admin_ver_historico_chamados" ON public.historico_chamados
  FOR ALL TO public
  USING (EXISTS (
    SELECT 1 FROM public.chamados c
    JOIN public.admins a ON a.municipio_id = c.municipio_id
    WHERE c.id = historico_chamados.chamado_id AND a.id = (SELECT auth.uid())
  ));

DROP POLICY IF EXISTS "admin_ver_historico_incidentes" ON public.historico_incidentes;
CREATE POLICY "admin_ver_historico_incidentes" ON public.historico_incidentes
  FOR ALL TO public
  USING (EXISTS (
    SELECT 1 FROM public.incidentes i
    JOIN public.admins a ON a.municipio_id = i.municipio_id
    WHERE i.id = historico_incidentes.incidente_id AND a.id = (SELECT auth.uid())
  ));

DROP POLICY IF EXISTS "admin_ver_notificacoes" ON public.notificacoes_pendentes;
CREATE POLICY "admin_ver_notificacoes" ON public.notificacoes_pendentes
  FOR ALL TO public
  USING (EXISTS (
    SELECT 1 FROM public.chamados c
    JOIN public.admins a ON a.municipio_id = c.municipio_id
    WHERE c.id = notificacoes_pendentes.chamado_id AND a.id = (SELECT auth.uid())
  ));

-- RPCs PostGIS usadas pelo app e Edge Functions.
CREATE OR REPLACE FUNCTION public.chamados_no_raio(
  lat double precision,
  lng double precision,
  p_categoria_id uuid,
  raio_metros integer DEFAULT 200
)
RETURNS TABLE(id uuid, incidente_id uuid, distancia_metros double precision)
LANGUAGE sql
STABLE
SET search_path = extensions, public, pg_temp
AS $function$
  SELECT
    c.id,
    c.incidente_id,
    ST_Distance(c.localizacao::geography, ST_MakePoint(lng, lat)::geography) AS distancia_metros
  FROM public.chamados c
  WHERE c.status != 'RESOLVIDO'::public.status_chamado
    AND c.categoria_id = p_categoria_id
    AND ST_DWithin(c.localizacao::geography, ST_MakePoint(lng, lat)::geography, raio_metros)
  ORDER BY distancia_metros ASC;
$function$;

CREATE OR REPLACE FUNCTION public.heatmap_municipio(p_municipio_id uuid)
RETURNS TABLE(total bigint, lat double precision, lng double precision)
LANGUAGE sql
STABLE
SET search_path = extensions, public, pg_temp
AS $function$
  SELECT
    COUNT(*)::bigint AS total,
    ST_Y(ST_Centroid(ST_Collect(localizacao::geometry))) AS lat,
    ST_X(ST_Centroid(ST_Collect(localizacao::geometry))) AS lng
  FROM public.chamados
  WHERE municipio_id = p_municipio_id AND status != 'RESOLVIDO'::public.status_chamado
  GROUP BY ST_SnapToGrid(localizacao::geometry, 0.005);
$function$;

CREATE OR REPLACE FUNCTION public.chamado_clustering_context(p_chamado_id uuid)
RETURNS TABLE(
  id uuid,
  municipio_id uuid,
  categoria_id uuid,
  nivel_risco public.nivel_risco,
  lat double precision,
  lng double precision
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = extensions, public, pg_temp
AS $function$
  SELECT
    c.id,
    c.municipio_id,
    c.categoria_id,
    cat.nivel_risco,
    ST_Y(c.localizacao::geometry) AS lat,
    ST_X(c.localizacao::geometry) AS lng
  FROM public.chamados c
  JOIN public.categorias cat ON cat.id = c.categoria_id
  WHERE c.id = p_chamado_id
  LIMIT 1;
$function$;

CREATE OR REPLACE FUNCTION public.chamado_comprovante(p_protocolo text)
RETURNS TABLE(
  id uuid,
  protocolo text,
  titulo text,
  descricao text,
  foto_url text,
  endereco text,
  status public.status_chamado,
  criado_em timestamptz,
  categoria_nome text,
  categoria_icone text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
  SELECT
    c.id,
    c.protocolo,
    c.titulo,
    c.descricao,
    c.foto_url,
    c.endereco,
    c.status,
    c.criado_em,
    cat.nome AS categoria_nome,
    cat.icone AS categoria_icone
  FROM public.chamados c
  LEFT JOIN public.categorias cat ON cat.id = c.categoria_id
  WHERE c.protocolo = p_protocolo
  LIMIT 1;
$function$;

GRANT EXECUTE ON FUNCTION public.chamados_no_raio(double precision, double precision, uuid, integer) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.heatmap_municipio(uuid) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.chamado_clustering_context(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.chamado_comprovante(text) TO anon, authenticated;
