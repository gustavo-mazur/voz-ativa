-- =============================================
-- Migration: 20260618_trigger_total_chamados
-- Description: Trigger que incrementa usuarios.total_chamados a cada
--              novo chamado inserido. Corrige A-01 (contador sempre 0).
-- Dependencia: 001_init (tabelas usuarios, chamados)
-- Idempotente: CREATE OR REPLACE + DROP TRIGGER IF EXISTS.
-- =============================================

CREATE OR REPLACE FUNCTION public.incrementar_total_chamados()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.usuarios
  SET total_chamados = total_chamados + 1
  WHERE id = NEW.usuario_id;

  RETURN NEW;
END;
$$;

-- Remover trigger anterior se existir (idempotencia)
DROP TRIGGER IF EXISTS on_chamado_criado ON public.chamados;

-- Criar trigger que dispara apos INSERT na tabela chamados
CREATE TRIGGER on_chamado_criado
  AFTER INSERT ON public.chamados
  FOR EACH ROW EXECUTE FUNCTION public.incrementar_total_chamados();
