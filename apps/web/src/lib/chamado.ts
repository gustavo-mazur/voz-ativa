import { z } from 'zod'

export const novoChamadoSchema = z.object({
  titulo: z
    .string()
    .min(1, { message: 'Título é obrigatório' })
    .max(80, { message: 'Título deve ter no máximo 80 caracteres' }),
  descricao: z
    .string()
    .max(500, { message: 'Descrição deve ter no máximo 500 caracteres' })
    .optional(),
  endereco: z.string().max(160).optional(),
  latManual: z.string().optional(),
  lngManual: z.string().optional(),
})

export type NovoChamadoFormData = z.infer<typeof novoChamadoSchema>

export function formatarLocalizacaoPoint({
  lat,
  lng,
}: {
  lat: number
  lng: number
}): string {
  return `POINT(${lng} ${lat})`
}

export function parseCoordenadaManual(value: string | undefined): number | null {
  if (!value?.trim()) return null

  const parsed = Number(value.replace(',', '.'))
  return Number.isFinite(parsed) ? parsed : null
}

export function validarRequisitosChamado({
  temFoto,
  categoriaId,
  lat,
  lng,
}: {
  temFoto: boolean
  categoriaId: string | null
  lat: number | null
  lng: number | null
}): string | null {
  if (!temFoto) return 'Adicione uma foto'
  if (!categoriaId) return 'Selecione uma categoria'
  if (lat === null || lng === null) return 'Informe a localização do chamado'
  return null
}
