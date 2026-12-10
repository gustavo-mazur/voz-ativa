-- Migration: 005_atualizar_funcao_mapa_publico.sql
-- Atualiza a função SECURITY DEFINER para incluir usuario_id e liberar detalhes de chamados abertos se for o autor.

DROP FUNCTION IF EXISTS public.chamados_mapa_publico(uuid);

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
  resolvido_em timestamptz,
  usuario_id uuid
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = extensions, public, pg_temp
AS $function$
  -- Chamados NÃO resolvidos: apenas localização + categoria (omite dados sensíveis, a menos que seja o próprio autor)
  SELECT
    c.id,
    ST_Y(c.localizacao::geometry) AS lat,
    ST_X(c.localizacao::geometry) AS lng,
    c.status,
    cat.nome AS categoria_nome,
    cat.icone AS categoria_icone,
    CASE WHEN c.usuario_id = auth.uid() THEN c.protocolo ELSE NULL END AS protocolo,
    CASE WHEN c.usuario_id = auth.uid() THEN c.titulo ELSE NULL END AS titulo,
    CASE WHEN c.usuario_id = auth.uid() THEN c.foto_url ELSE NULL END AS foto_url,
    CASE WHEN c.usuario_id = auth.uid() THEN c.endereco ELSE NULL END AS endereco,
    c.criado_em,
    NULL::timestamptz AS resolvido_em,
    CASE WHEN c.usuario_id = auth.uid() THEN c.usuario_id ELSE NULL END AS usuario_id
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
    c.resolvido_em,
    CASE WHEN c.usuario_id = auth.uid() THEN c.usuario_id ELSE NULL END AS usuario_id
  FROM public.chamados c
  JOIN public.categorias cat ON cat.id = c.categoria_id
  WHERE c.municipio_id = p_municipio_id
    AND c.status = 'RESOLVIDO'::public.status_chamado;
$function$;

GRANT EXECUTE ON FUNCTION public.chamados_mapa_publico(uuid) TO anon, authenticated;
