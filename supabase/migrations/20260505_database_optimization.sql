-- =============================================
-- Migration: database_optimization_20260505
-- Description: Security and performance improvements
-- =============================================

-- =============================================
-- 1. CRIAR INDICES PARA FOREIGN KEYS (Performance)
-- =============================================

CREATE INDEX IF NOT EXISTS idx_admins_municipio_id ON public.admins (municipio_id);
CREATE INDEX IF NOT EXISTS idx_categorias_municipio_id ON public.categorias (municipio_id);
CREATE INDEX IF NOT EXISTS idx_chamados_categoria_id ON public.chamados (categoria_id);
CREATE INDEX IF NOT EXISTS idx_chamados_incidente_id ON public.chamados (incidente_id);
CREATE INDEX IF NOT EXISTS idx_chamados_usuario_id ON public.chamados (usuario_id);
CREATE INDEX IF NOT EXISTS idx_historico_chamados_chamado_id ON public.historico_chamados (chamado_id);
CREATE INDEX IF NOT EXISTS idx_historico_incidentes_incidente_id ON public.historico_incidentes (incidente_id);
CREATE INDEX IF NOT EXISTS idx_incidentes_categoria_id ON public.incidentes (categoria_id);
CREATE INDEX IF NOT EXISTS idx_notificacoes_pendentes_chamado_id ON public.notificacoes_pendentes (chamado_id);
CREATE INDEX IF NOT EXISTS idx_usuarios_municipio_id ON public.usuarios (municipio_id);

-- =============================================
-- 2. RLS: Criar policies para tabelas ja com RLS
-- =============================================

-- historico_chamados: admins veem historico dos chamados do municipio
DROP POLICY IF EXISTS "admin_ver_historico_chamados" ON public.historico_chamados;
CREATE POLICY "admin_ver_historico_chamados" ON public.historico_chamados
  FOR ALL TO public
  USING (EXISTS (
    SELECT 1 FROM public.chamados c
    JOIN public.admins a ON a.municipio_id = c.municipio_id
    WHERE c.id = historico_chamados.chamado_id AND a.id = (SELECT auth.uid())
  ));

-- usuarios: usuarios veem apenas seus proprios dados
DROP POLICY IF EXISTS "usuarios_self_access" ON public.usuarios;
CREATE POLICY "usuarios_self_access" ON public.usuarios
  FOR ALL TO public
  USING (id = (SELECT auth.uid()));

-- notificacoes_pendentes: admins veem notificacoes dos chamados do municipio
DROP POLICY IF EXISTS "admin_ver_notificacoes" ON public.notificacoes_pendentes;
CREATE POLICY "admin_ver_notificacoes" ON public.notificacoes_pendentes
  FOR ALL TO public
  USING (EXISTS (
    SELECT 1 FROM public.chamados c
    JOIN public.admins a ON a.municipio_id = c.municipio_id
    WHERE c.id = notificacoes_pendentes.chamado_id AND a.id = (SELECT auth.uid())
  ));

-- =============================================
-- 3. RLS: Habilitar nas tabelas que nao tinham
-- =============================================

ALTER TABLE public.municipios ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categorias ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.historico_incidentes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admins ENABLE ROW LEVEL SECURITY;

-- =============================================
-- 4. Policies para tabelas que acabaram de ter RLS habilitado
-- =============================================

-- municipios: leitura publica para municipios ativos
DROP POLICY IF EXISTS "public_read_municipios" ON public.municipios;
CREATE POLICY "public_read_municipios" ON public.municipios
  FOR SELECT TO public
  USING (ativo = true);

-- categorias: leitura publica de categorias ativas
DROP POLICY IF EXISTS "public_read_categorias" ON public.categorias;
CREATE POLICY "public_read_categorias" ON public.categorias
  FOR SELECT TO public
  USING (ativa = true);

-- admins: apenas o proprio admin acessa
DROP POLICY IF EXISTS "admin_self_access" ON public.admins;
CREATE POLICY "admin_self_access" ON public.admins
  FOR ALL TO public
  USING (id = (SELECT auth.uid()));

-- historico_incidentes: admins veem historico dos incidentes do municipio
DROP POLICY IF EXISTS "admin_ver_historico_incidentes" ON public.historico_incidentes;
CREATE POLICY "admin_ver_historico_incidentes" ON public.historico_incidentes
  FOR ALL TO public
  USING (EXISTS (
    SELECT 1 FROM public.incidentes i
    JOIN public.admins a ON a.municipio_id = i.municipio_id
    WHERE i.id = historico_incidentes.incidente_id AND a.id = (SELECT auth.uid())
  ));

-- =============================================
-- 5. Consolidar policies em chamados
-- Remover policies antigas e criar novas consolidadas
-- =============================================

DROP POLICY IF EXISTS "admin_ver_chamados_municipio" ON public.chamados;
DROP POLICY IF EXISTS "cidadao_ver_proprios_chamados" ON public.chamados;
DROP POLICY IF EXISTS "mapa_publico_resolvidos" ON public.chamados;
DROP POLICY IF EXISTS "cidadao_criar_chamado" ON public.chamados;
DROP POLICY IF EXISTS "combined_select_chamados" ON public.chamados;
DROP POLICY IF EXISTS "combined_insert_chamados" ON public.chamados;
DROP POLICY IF EXISTS "combined_update_chamados" ON public.chamados;

-- Policy consolidada de SELECT
CREATE POLICY "combined_select_chamados" ON public.chamados
  FOR SELECT TO public
  USING (
    EXISTS (SELECT 1 FROM admins WHERE id = (SELECT auth.uid()) AND municipio_id = chamados.municipio_id)
    OR (SELECT auth.uid()) = usuario_id
    OR status = 'RESOLVIDO'::status_chamado
  );

-- Policy consolidada de INSERT
CREATE POLICY "combined_insert_chamados" ON public.chamados
  FOR INSERT TO public
  WITH CHECK (
    (SELECT auth.uid()) = usuario_id
    OR EXISTS (SELECT 1 FROM admins WHERE id = (SELECT auth.uid()) AND municipio_id = chamados.municipio_id)
  );

-- Policy de UPDATE
CREATE POLICY "combined_update_chamados" ON public.chamados
  FOR UPDATE TO public
  USING (
    EXISTS (SELECT 1 FROM admins WHERE id = (SELECT auth.uid()) AND municipio_id = chamados.municipio_id)
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM admins WHERE id = (SELECT auth.uid()) AND municipio_id = chamados.municipio_id)
  );

-- =============================================
-- 6. Corrigir RLS em incidentes
-- =============================================

DROP POLICY IF EXISTS "admin_gerenciar_incidentes" ON public.incidentes;

CREATE POLICY "admin_gerenciar_incidentes" ON public.incidentes
  FOR ALL TO public
  USING (EXISTS (
    SELECT 1 FROM admins WHERE id = (SELECT auth.uid()) AND municipio_id = incidentes.municipio_id
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM admins WHERE id = (SELECT auth.uid()) AND municipio_id = incidentes.municipio_id
  ));

-- =============================================
-- 7. Corrigir functions com search_path
-- =============================================

CREATE OR REPLACE FUNCTION public.chamados_no_raio(lat double precision, lng double precision, p_categoria_id uuid, raio_metros integer DEFAULT 200)
RETURNS TABLE(id uuid, incidente_id uuid, distancia_metros double precision)
LANGUAGE sql
STABLE
SET search_path = extensions, public, pg_temp
AS $function$
  SELECT
    id,
    incidente_id,
    ST_Distance(
      localizacao::geography,
      ST_MakePoint(lng, lat)::geography
    ) AS distancia_metros
  FROM public.chamados
  WHERE status != 'RESOLVIDO'::status_chamado
    AND categoria_id = p_categoria_id
    AND ST_DWithin(
      localizacao::geography,
      ST_MakePoint(lng, lat)::geography,
      raio_metros
    )
  ORDER BY distancia_metros ASC;
$function$;

CREATE OR REPLACE FUNCTION public.heatmap_municipio(p_municipio_id uuid)
RETURNS TABLE(total bigint, lat double precision, lng double precision)
LANGUAGE sql
STABLE
SET search_path = extensions, public, pg_temp
AS $function$
  SELECT
    COUNT(*)::BIGINT AS total,
    ST_Y(ST_Centroid(ST_Collect(localizacao::geometry))) AS lat,
    ST_X(ST_Centroid(ST_Collect(localizacao::geometry))) AS lng
  FROM public.chamados
  WHERE municipio_id = p_municipio_id AND status != 'RESOLVIDO'::status_chamado
  GROUP BY ST_SnapToGrid(localizacao::geometry, 0.005);
$function$;

-- Contexto normalizado para a Edge Function `clustering`.
-- DB Webhook entrega a linha de chamados, mas lat/lng e nivel_risco vivem em PostGIS/categorias.
CREATE OR REPLACE FUNCTION public.chamado_clustering_context(p_chamado_id uuid)
RETURNS TABLE(
  id uuid,
  municipio_id uuid,
  categoria_id uuid,
  nivel_risco nivel_risco,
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

GRANT EXECUTE ON FUNCTION public.chamado_clustering_context(uuid) TO service_role;

-- Sprint 1: comprovante publico por protocolo, sem abrir SELECT amplo na tabela.
CREATE OR REPLACE FUNCTION public.chamado_comprovante(p_protocolo text)
RETURNS TABLE(
  id uuid,
  protocolo text,
  titulo text,
  descricao text,
  foto_url text,
  endereco text,
  status status_chamado,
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

GRANT EXECUTE ON FUNCTION public.chamado_comprovante(text) TO anon, authenticated;
