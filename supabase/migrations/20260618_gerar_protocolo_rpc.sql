-- Função SECURITY DEFINER para gerar protocolo.
-- Bypassa RLS (enxerga todos os chamados do município) e usa advisory lock
-- para evitar race condition entre requests concorrentes.
CREATE OR REPLACE FUNCTION public.gerar_proximo_protocolo(p_municipio_slug text)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_prefixo            text;
  v_ano                text;
  v_prefixo_completo   text;
  v_ultimo_protocolo   text;
  v_proximo            integer;
BEGIN
  -- Deriva prefixo de 3 letras (mesma lógica do client)
  IF lower(regexp_replace(p_municipio_slug, '[-\s]', '', 'g')) = 'santahelena' THEN
    v_prefixo := 'SHL';
  ELSE
    v_prefixo := upper(left(regexp_replace(p_municipio_slug, '[-\s]', '', 'g'), 3));
  END IF;

  v_ano              := to_char(now(), 'YYYY');
  v_prefixo_completo := v_prefixo || '-' || v_ano || '-';

  -- Advisory lock por prefixo: serializa geração concorrente para o mesmo município/ano.
  -- pg_advisory_xact_lock é liberado automaticamente ao fim da transação.
  PERFORM pg_advisory_xact_lock(hashtext(v_prefixo_completo));

  SELECT protocolo INTO v_ultimo_protocolo
  FROM public.chamados
  WHERE protocolo ILIKE v_prefixo_completo || '%'
  ORDER BY protocolo DESC
  LIMIT 1;

  v_proximo := 1;
  IF v_ultimo_protocolo IS NOT NULL THEN
    v_proximo := split_part(v_ultimo_protocolo, '-', 3)::integer + 1;
  END IF;

  RETURN v_prefixo_completo || lpad(v_proximo::text, 4, '0');
END;
$$;

GRANT EXECUTE ON FUNCTION public.gerar_proximo_protocolo(text) TO authenticated;
