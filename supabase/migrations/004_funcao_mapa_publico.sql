-- Migration: 004_funcao_mapa_publico.sql
-- Função SECURITY DEFINER para retornar chamados públicos no mapa.
-- Anon e authenticated podem chamar.
-- Chamados não-resolvidos: apenas localização e categoria (LGPD).
-- Chamados resolvidos: dados completos (vitrine pública).

CREATE OR REPLACE FUNCTION public.chamados_mapa_publico(p_municipio_id uuid)
RETURNS TABLE(
  id uuid,
  lat double precision,
  lng double precision,
  status public.status_chamado,
  categoria_nome text,
  categoria_icone text,
  protocolo text,
  titulo text,
  foto_url text,
  endereco text,
  criado_em timestamptz,
  resolvido_em timestamptz
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = extensions, public, pg_temp
AS $function$
  -- Chamados NÃO resolvidos: apenas localização + categoria (omite dados sensíveis)
  SELECT
    c.id,
    ST_Y(c.localizacao::geometry) AS lat,
    ST_X(c.localizacao::geometry) AS lng,
    c.status,
    cat.nome AS categoria_nome,
    cat.icone AS categoria_icone,
    NULL::text AS protocolo,
    NULL::text AS titulo,
    NULL::text AS foto_url,
    NULL::text AS endereco,
    c.criado_em,
    NULL::timestamptz AS resolvido_em
  FROM public.chamados c
  JOIN public.categorias cat ON cat.id = c.categoria_id
  WHERE c.municipio_id = p_municipio_id
    AND c.status != 'RESOLVIDO'::public.status_chamado

  UNION ALL

  -- Chamados RESOLVIDOS: dados completos (vitrine pública)
  SELECT
    c.id,
    ST_Y(c.localizacao::geometry) AS lat,
    ST_X(c.localizacao::geometry) AS lng,
    c.status,
    cat.nome AS categoria_nome,
    cat.icone AS categoria_icone,
    c.protocolo,
    c.titulo,
    c.foto_url,
    c.endereco,
    c.criado_em,
    c.resolvido_em
  FROM public.chamados c
  JOIN public.categorias cat ON cat.id = c.categoria_id
  WHERE c.municipio_id = p_municipio_id
    AND c.status = 'RESOLVIDO'::public.status_chamado;
$function$;

-- Conceder acesso a anon e authenticated
GRANT EXECUTE ON FUNCTION public.chamados_mapa_publico(uuid) TO anon, authenticated;
