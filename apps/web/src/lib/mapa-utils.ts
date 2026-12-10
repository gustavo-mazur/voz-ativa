export interface ChamadoMinimal {
  id: string
  localizacao: string
  status: string
  categoria_id: string
}

export interface LatLngTuple {
  lat: number
  lng: number
}

export const CENTRO_PADRAO: [number, number] = [-24.8621, -54.3312]

// Converte POINT(lng lat) do PostGIS para [lat, lng] compatível com Leaflet
export function parseCoordenadas(
  geography: string,
  fallback: [number, number] = CENTRO_PADRAO,
): [number, number] {
  if (!geography) return fallback
  const match = geography.match(/POINT\((.+)\)/i)
  if (!match || !match[1]) return fallback

  const parts = match[1].trim().split(/\s+/)
  const lng = Number(parts[0])
  const lat = Number(parts[1])

  if (isNaN(lng) || isNaN(lat)) return fallback
  return [lat, lng]
}

// Mantido para compatibilidade com o componente MapaEmbedReal
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function parseLocalizacao(
  localizacao: any,
  fallback: [number, number] = CENTRO_PADRAO,
): [number, number] {
  // Caso 1: string WKT (ex: "POINT(-54.3312 -24.8621)")
  if (typeof localizacao === 'string') {
    const match = localizacao.match(/POINT\(([-\d.]+)\s+([-\d.]+)\)/i)
    if (match) {
      const lng = parseFloat(match[1] || '0')
      const lat = parseFloat(match[2] || '0')
      return [lat, lng]
    }
  }

  // Caso 2: objeto GeoJSON (ex: { type: "Point", coordinates: [lng, lat] })
  if (
    localizacao &&
    typeof localizacao === 'object' &&
    Array.isArray(localizacao.coordinates) &&
    localizacao.coordinates.length >= 2
  ) {
    const lng = localizacao.coordinates[0]
    const lat = localizacao.coordinates[1]
    if (typeof lat === 'number' && typeof lng === 'number') {
      return [lat, lng]
    }
  }

  // Fallback: Santa Helena - PR
  return fallback
}

// Filtro por status
export function filtrarChamadosPorStatus(chamados: ChamadoMinimal[], status?: string): ChamadoMinimal[] {
  if (!status || status === 'TODOS') return chamados
  if (status === 'RESOLVIDOS') return chamados.filter(c => c.status === 'RESOLVIDO')
  if (status === 'ABERTOS') return chamados.filter(c => c.status !== 'RESOLVIDO')
  return chamados
}

// Filtro por categoria
export function filtrarChamadosPorCategoria(chamados: ChamadoMinimal[], categoriaId: string | null): ChamadoMinimal[] {
  if (!categoriaId) return chamados
  return chamados.filter(c => c.categoria_id === categoriaId)
}

// Combina múltiplos filtros (AND)
export function combinarFiltros(
  chamados: ChamadoMinimal[],
  filtros: { status?: string; categoriaId?: string | null }
): ChamadoMinimal[] {
  let resultado = [...chamados]
  resultado = filtrarChamadosPorStatus(resultado, filtros.status)
  resultado = filtrarChamadosPorCategoria(resultado, filtros.categoriaId ?? null)
  return resultado
}

// Calcula centro médio dos chamados exibidos
export function calcularCentroMapa(
  chamados: ChamadoMinimal[],
  fallback: [number, number] = CENTRO_PADRAO,
): [number, number] {
  if (!chamados || chamados.length === 0) return fallback

  let totalLat = 0
  let totalLng = 0

  chamados.forEach((c) => {
    const [lat, lng] = parseCoordenadas(c.localizacao, fallback)
    totalLat += lat
    totalLng += lng
  })

  return [totalLat / chamados.length, totalLng / chamados.length]
}
