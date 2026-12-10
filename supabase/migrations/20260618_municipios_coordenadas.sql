-- =============================================
-- Migration: 20260618_municipios_coordenadas
-- Description: Adiciona centro (lat/lng) a municipios para tornar
--              o centro do mapa multi-tenant (A-05).
-- Idempotente: ADD COLUMN IF NOT EXISTS.
-- =============================================

ALTER TABLE public.municipios ADD COLUMN IF NOT EXISTS latitude  double precision;
ALTER TABLE public.municipios ADD COLUMN IF NOT EXISTS longitude double precision;

UPDATE public.municipios
SET latitude = -24.8621, longitude = -54.3312
WHERE slug = 'santahelena';
