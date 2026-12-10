-- =============================================
-- Migration: 003_trigger_nivel_usuario
-- Description: Trigger que atualiza total_resolvidos e nivel do usuario
--              quando um incidente muda para RESOLVIDO.
-- Dependencia: 001_init (tabelas usuarios, chamados, incidentes, enum nivel_usuario)
-- Idempotente: usa CREATE OR REPLACE + DROP TRIGGER IF EXISTS.
-- =============================================

-- Funcao que incrementa total_resolvidos e recalcula nivel para cada cidadao
-- vinculado ao incidente que acabou de ser resolvido.
CREATE OR REPLACE FUNCTION public.atualizar_nivel_usuario()
RETURNS TRIGGER AS $$
DECLARE
  v_usuario_id UUID;
  v_total_resolvidos INT;
  v_novo_nivel public.nivel_usuario;
BEGIN
  -- Só age quando status muda para RESOLVIDO e o anterior não era RESOLVIDO
  IF NEW.status != 'RESOLVIDO' OR (OLD.status IS NOT NULL AND OLD.status = 'RESOLVIDO') THEN
    RETURN NEW;
  END IF;

  -- Para cada cidadão com chamado neste incidente
  FOR v_usuario_id IN
    SELECT DISTINCT usuario_id FROM public.chamados WHERE incidente_id = NEW.id
  LOOP
    -- Incrementar total_resolvidos
    UPDATE public.usuarios
    SET total_resolvidos = total_resolvidos + 1
    WHERE id = v_usuario_id
    RETURNING total_resolvidos INTO v_total_resolvidos;

    -- Calcular novo nível de acordo com as regras (F-01)
    v_novo_nivel := CASE
      WHEN v_total_resolvidos >= 10 THEN 'GUARDIAO'::public.nivel_usuario
      WHEN v_total_resolvidos >= 3  THEN 'FISCAL'::public.nivel_usuario
      ELSE 'OBSERVADOR'::public.nivel_usuario
    END;

    -- Atualizar nível do usuário
    UPDATE public.usuarios
    SET nivel = v_novo_nivel
    WHERE id = v_usuario_id;
  END LOOP;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Remover trigger anterior se existir (idempotencia)
DROP TRIGGER IF EXISTS on_incidente_resolvido ON public.incidentes;

-- Criar trigger que dispara apos UPDATE na tabela incidentes
CREATE TRIGGER on_incidente_resolvido
  AFTER UPDATE ON public.incidentes
  FOR EACH ROW EXECUTE FUNCTION public.atualizar_nivel_usuario();
