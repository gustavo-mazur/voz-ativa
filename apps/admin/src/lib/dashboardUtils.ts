export interface ResumoDashboard {
  totalAbertos: number
  totalEmAndamento: number
  resolvidosSemana: number
  tempoMedioDias: number
  totalResolvidos: number
}

export interface PorCategoria {
  categoria: string
  icone: string
  total: number
  resolvidos: number
  percentualResolucao: number
}

export interface EvolucaoMensal {
  mes: string
  abertos: number
  resolvidos: number
}

export interface PorSecretaria {
  secretaria: string
  total: number
  resolvidos: number
  tempoMedioDias: number
}

export interface PorArea {
  endereco: string
  total: number
  urgencia: 'CRITICO' | 'ATENCAO' | 'NORMAL'
}

export interface DashboardData {
  resumo: ResumoDashboard
  porCategoria: PorCategoria[]
  evolucaoMensal: EvolucaoMensal[]
  porSecretaria: PorSecretaria[]
  porArea: PorArea[]
  municipio?: { nome: string; slug: string }
}

const MESES_PT = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez']

export function calcularTaxaResolucao(resolvidos: number, total: number): number {
  if (total === 0) return 0
  return Math.round((resolvidos / total) * 1000) / 10
}

export function calcularTempoMedio(
  items: Array<{ criado_em: string; resolvido_em: string | null }>,
): number {
  const resolvidos = items.filter((i) => i.resolvido_em !== null)
  if (resolvidos.length === 0) return 0

  const totalDias = resolvidos.reduce((acc, curr) => {
    const criado = new Date(curr.criado_em).getTime()
    const resolvido = new Date(curr.resolvido_em!).getTime()
    return acc + (resolvido - criado) / (1000 * 60 * 60 * 24)
  }, 0)

  return Math.round((totalDias / resolvidos.length) * 10) / 10
}

export function agruparPorMes(
  incidentes: Array<{ criado_em: string; status: string; resolvido_em: string | null }>,
  meses = 6,
): EvolucaoMensal[] {
  const agora = new Date()
  const resultado: EvolucaoMensal[] = []

  for (let i = meses - 1; i >= 0; i--) {
    const data = new Date(agora.getFullYear(), agora.getMonth() - i, 1)
    const ano = data.getFullYear()
    const mes = data.getMonth()

    const abertos = incidentes.filter((inc) => {
      const d = new Date(inc.criado_em)
      return d.getFullYear() === ano && d.getMonth() === mes
    }).length

    const resolvidos = incidentes.filter((inc) => {
      if (!inc.resolvido_em) return false
      const d = new Date(inc.resolvido_em)
      return d.getFullYear() === ano && d.getMonth() === mes
    }).length

    resultado.push({ mes: MESES_PT[mes]!, abertos, resolvidos })
  }

  return resultado
}
