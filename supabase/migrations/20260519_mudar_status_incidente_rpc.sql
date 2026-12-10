-- RPC transacional para mudanca de status de incidente pelo admin.
-- Mantem SECURITY INVOKER para preservar RLS nas tabelas expostas.

CREATE OR REPLACE FUNCTION public.mudar_status_incidente(
  p_incidente_id uuid,
  p_novo_status public.status_chamado,
  p_secretaria text DEFAULT NULL,
  p_nota_interna text DEFAULT NULL
)
RETURNS TABLE(chamados_afetados integer)
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public, pg_temp
AS $function$
DECLARE
  v_admin_id uuid;
  v_admin_municipio_id uuid;
  v_status_atual public.status_chamado;
  v_incidente_municipio_id uuid;
  v_secretaria text;
  v_nota text;
  v_agora timestamptz := now();
BEGIN
  v_admin_id := auth.uid();

  IF v_admin_id IS NULL THEN
    RAISE EXCEPTION 'Usuario autenticado obrigatorio'
      USING ERRCODE = '42501';
  END IF;

  SELECT a.municipio_id
    INTO v_admin_municipio_id
  FROM public.admins a
  WHERE a.id = v_admin_id;

  IF v_admin_municipio_id IS NULL THEN
    RAISE EXCEPTION 'Usuario nao e admin'
      USING ERRCODE = '42501';
  END IF;

  SELECT i.status, i.municipio_id
    INTO v_status_atual, v_incidente_municipio_id
  FROM public.incidentes i
  WHERE i.id = p_incidente_id
    AND i.municipio_id = v_admin_municipio_id
  FOR UPDATE;

  IF v_status_atual IS NULL THEN
    RAISE EXCEPTION 'Incidente nao encontrado para este municipio'
      USING ERRCODE = '42501';
  END IF;

  IF NOT (
    (v_status_atual = 'ABERTO'::public.status_chamado AND p_novo_status IN ('EM_ANALISE'::public.status_chamado, 'EM_EXECUCAO'::public.status_chamado))
    OR (v_status_atual = 'EM_ANALISE'::public.status_chamado AND p_novo_status = 'EM_EXECUCAO'::public.status_chamado)
    OR (v_status_atual = 'EM_EXECUCAO'::public.status_chamado AND p_novo_status = 'RESOLVIDO'::public.status_chamado)
  ) THEN
    RAISE EXCEPTION 'Transicao de status invalida'
      USING ERRCODE = '22023';
  END IF;

  v_secretaria := NULLIF(btrim(COALESCE(p_secretaria, '')), '');
  v_nota := NULLIF(btrim(COALESCE(p_nota_interna, '')), '');

  IF p_novo_status = 'EM_EXECUCAO'::public.status_chamado AND v_secretaria IS NULL THEN
    RAISE EXCEPTION 'Secretaria e obrigatoria para EM_EXECUCAO'
      USING ERRCODE = '22023';
  END IF;

  UPDATE public.incidentes
  SET
    status = p_novo_status,
    secretaria = CASE
      WHEN p_novo_status = 'EM_EXECUCAO'::public.status_chamado THEN v_secretaria
      ELSE secretaria
    END,
    atualizado_em = v_agora,
    resolvido_em = CASE
      WHEN p_novo_status = 'RESOLVIDO'::public.status_chamado THEN v_agora
      ELSE NULL
    END
  WHERE id = p_incidente_id
    AND municipio_id = v_incidente_municipio_id;

  INSERT INTO public.historico_incidentes (
    incidente_id,
    status_antes,
    status_depois,
    nota,
    admin_id
  )
  VALUES (
    p_incidente_id,
    v_status_atual,
    p_novo_status,
    v_nota,
    v_admin_id
  );

  UPDATE public.chamados
  SET
    status = p_novo_status,
    atualizado_em = v_agora,
    resolvido_em = CASE
      WHEN p_novo_status = 'RESOLVIDO'::public.status_chamado THEN v_agora
      ELSE NULL
    END
  WHERE incidente_id = p_incidente_id
    AND municipio_id = v_incidente_municipio_id;

  GET DIAGNOSTICS chamados_afetados = ROW_COUNT;

  RETURN NEXT;
END;
$function$;

REVOKE EXECUTE ON FUNCTION public.mudar_status_incidente(uuid, public.status_chamado, text, text) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.mudar_status_incidente(uuid, public.status_chamado, text, text) FROM anon;
GRANT EXECUTE ON FUNCTION public.mudar_status_incidente(uuid, public.status_chamado, text, text) TO authenticated;
