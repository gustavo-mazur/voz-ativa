import { type StatusChamado, type UrgenciaChamado } from '../hooks/useIncidentes'

type MudarStatusIncidenteInput = {
  incidenteId: string
  novoStatus: StatusChamado
  secretaria: string
  nota: string
}

export type MudarStatusIncidenteRpcArgs = {
  p_incidente_id: string
  p_novo_status: StatusChamado
  p_secretaria: string | null
  p_nota_interna: string | null
}

export function proximoStatusPermitido(statusAtual: StatusChamado): StatusChamado[] {
  const transicoes: Record<StatusChamado, StatusChamado[]> = {
    ABERTO: ['EM_ANALISE', 'EM_EXECUCAO'],
    EM_ANALISE: ['EM_EXECUCAO'],
    EM_EXECUCAO: ['RESOLVIDO'],
    RESOLVIDO: [],
  }
  return transicoes[statusAtual] || []
}

export function criarPayloadMudarStatusIncidente({
  incidenteId,
  novoStatus,
  secretaria,
  nota,
}: MudarStatusIncidenteInput): MudarStatusIncidenteRpcArgs {
  const secretariaNormalizada = secretaria.trim()
  const notaNormalizada = nota.trim()

  if (novoStatus === 'EM_EXECUCAO' && !secretariaNormalizada) {
    throw new Error('Secretaria é obrigatória para este status')
  }

  return {
    p_incidente_id: incidenteId,
    p_novo_status: novoStatus,
    p_secretaria: secretariaNormalizada || null,
    p_nota_interna: notaNormalizada || null,
  }
}

export function descricaoChamadosAtualizados(total: number): string {
  return `${total} ${total === 1 ? 'chamado atualizado' : 'chamados atualizados'}.`
}

export function queryKeysAposMudarStatusIncidente(incidenteId: string): string[][] {
  return [['incidente', incidenteId], ['incidentes'], ['dashboard']]
}

export function scoreParaUrgencia(score: number): UrgenciaChamado {
  if (score > 70) return 'CRITICO'
  if (score >= 30) return 'ATENCAO'
  return 'NORMAL'
}

export function ordenarPorUrgencia(incidentes: Array<{ urgencia: UrgenciaChamado }>) {
  const peso = {
    CRITICO: 3,
    ATENCAO: 2,
    NORMAL: 1,
  }

  return [...incidentes].sort((a, b) => peso[b.urgencia] - peso[a.urgencia])
}

type Coordenadas = {
  lat: number
  lng: number
}

function parseHexEwkbPoint(value: string): Coordenadas | null {
  if (!/^[0-9a-f]+$/i.test(value) || value.length < 42) return null

  const bytes = new Uint8Array(value.match(/.{2}/g)?.map((byte) => Number.parseInt(byte, 16)) ?? [])
  const view = new DataView(bytes.buffer)
  const littleEndian = view.getUint8(0) === 1
  const geometryType = view.getUint32(1, littleEndian)
  const hasSrid = (geometryType & 0x20000000) !== 0
  const baseType = geometryType & 0xffff

  if (baseType !== 1) return null

  const coordinateOffset = hasSrid ? 9 : 5
  if (bytes.length < coordinateOffset + 16) return null

  return {
    lng: view.getFloat64(coordinateOffset, littleEndian),
    lat: view.getFloat64(coordinateOffset + 8, littleEndian),
  }
}

export function parseCoordenadasPostgis(localizacao: unknown): Coordenadas | null {
  if (typeof localizacao === 'string') {
    const pointMatch = localizacao.match(/^(?:SRID=\d+;)?POINT\s*\(\s*(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)\s*\)$/i)
    if (pointMatch?.[1] && pointMatch[2]) {
      return {
        lng: Number(pointMatch[1]),
        lat: Number(pointMatch[2]),
      }
    }

    return parseHexEwkbPoint(localizacao)
  }

  if (localizacao && typeof localizacao === 'object') {
    const coordinates = (localizacao as { coordinates?: unknown }).coordinates
    if (
      Array.isArray(coordinates) &&
      typeof coordinates[0] === 'number' &&
      typeof coordinates[1] === 'number'
    ) {
      return {
        lng: coordinates[0],
        lat: coordinates[1],
      }
    }
  }

  return null
}
