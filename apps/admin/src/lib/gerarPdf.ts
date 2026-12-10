import jsPDF from 'jspdf'
import html2canvas from 'html2canvas'
import type { DashboardData } from './dashboardUtils'
import type { Periodo } from '@/hooks/useDashboard'

const MESES_PT = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
]

export function gerarNomePdf(slug: string, inicio: Date): string {
  const mes = MESES_PT[inicio.getMonth()]!
  const ano = inicio.getFullYear()
  return `relatorio-${slug}-${mes}-${ano}.pdf`
}

async function capturarElemento(id: string): Promise<string | null> {
  const el = document.getElementById(id)
  if (!el) return null
  try {
    const canvas = await html2canvas(el, {
      scale: 2,
      useCORS: true,
      logging: false,
      backgroundColor: '#ffffff',
    })
    return canvas.toDataURL('image/jpeg', 0.92)
  } catch {
    return null
  }
}

export async function gerarPdf(dados: DashboardData, periodo: Periodo | undefined): Promise<void> {
  const municipioNome = dados.municipio?.nome ?? 'Município'
  const municipioSlug = dados.municipio?.slug ?? 'municipio'

  const doc = new jsPDF({ format: 'a4', orientation: 'portrait', unit: 'mm' })
  const pageW = 210
  const pageH = 297
  const margin = 15
  const contentW = pageW - margin * 2
  let y = margin

  function rule() {
    doc.setDrawColor(200, 200, 200)
    doc.setLineWidth(0.3)
    doc.line(margin, y, pageW - margin, y)
    y += 5
  }

  // ── Cabeçalho ────────────────────────────────────────────────
  doc.setFontSize(16)
  doc.setFont('helvetica', 'bold')
  doc.setTextColor(30, 30, 30)
  doc.text('RELATÓRIO DE DEMANDAS URBANAS', pageW / 2, y, { align: 'center' })
  y += 7

  doc.setFontSize(10)
  doc.setFont('helvetica', 'normal')
  doc.setTextColor(80, 80, 80)
  doc.text(`Prefeitura de ${municipioNome}`, pageW / 2, y, { align: 'center' })
  y += 5

  if (periodo) {
    const ini = periodo.inicio.toLocaleDateString('pt-BR')
    const fim = periodo.fim.toLocaleDateString('pt-BR')
    doc.text(`Período: ${ini} a ${fim}`, pageW / 2, y, { align: 'center' })
    y += 5
  }

  y += 2
  rule()

  // ── KPIs ─────────────────────────────────────────────────────
  doc.setFontSize(10)
  doc.setFont('helvetica', 'bold')
  doc.setTextColor(30, 30, 30)
  doc.text('RESUMO DO PERÍODO', margin, y)
  y += 7

  const boxCount = 4
  const gap = 3
  const boxW = (contentW - gap * (boxCount - 1)) / boxCount
  const boxH = 18

  const kpis: Array<{ label: string; value: string; r: number; g: number; b: number }> = [
    { label: 'Abertos',          value: String(dados.resumo.totalAbertos),                r: 220, g: 53,  b: 69  },
    { label: 'Em Andamento',     value: String(dados.resumo.totalEmAndamento),            r: 66,  g: 133, b: 244 },
    { label: 'Resolvidos/semana',value: String(dados.resumo.resolvidosSemana),            r: 52,  g: 168, b: 83  },
    { label: 'Tempo Médio',      value: `${dados.resumo.tempoMedioDias.toFixed(1)} dias`, r: 117, g: 63,  b: 188 },
  ]

  kpis.forEach((kpi, i) => {
    const x = margin + i * (boxW + gap)
    doc.setFillColor(248, 249, 250)
    doc.setDrawColor(kpi.r, kpi.g, kpi.b)
    doc.setLineWidth(0.5)
    doc.roundedRect(x, y, boxW, boxH, 2, 2, 'FD')

    doc.setFontSize(6.5)
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(100, 100, 100)
    doc.text(kpi.label.toUpperCase(), x + boxW / 2, y + 6, { align: 'center' })

    doc.setFontSize(12)
    doc.setFont('helvetica', 'bold')
    doc.setTextColor(kpi.r, kpi.g, kpi.b)
    doc.text(kpi.value, x + boxW / 2, y + 14, { align: 'center' })
  })

  y += boxH + 7
  rule()

  // ── Gráficos ──────────────────────────────────────────────────
  const [imgEvolucao, imgCategoria] = await Promise.all([
    capturarElemento('pdf-grafico-evolucao'),
    capturarElemento('pdf-grafico-categoria'),
  ])

  const grafH = 58
  const grafW = (contentW - 5) / 2

  if (imgEvolucao) {
    doc.addImage(imgEvolucao, 'JPEG', margin, y, grafW, grafH)
  } else {
    doc.setFontSize(8)
    doc.setTextColor(150, 150, 150)
    doc.text('Gráfico indisponível', margin + grafW / 2, y + grafH / 2, { align: 'center' })
  }

  if (imgCategoria) {
    doc.addImage(imgCategoria, 'JPEG', margin + grafW + 5, y, grafW, grafH)
  } else {
    doc.setFontSize(8)
    doc.setTextColor(150, 150, 150)
    doc.text('Gráfico indisponível', margin + grafW + 5 + grafW / 2, y + grafH / 2, { align: 'center' })
  }

  y += grafH + 7
  rule()

  // ── Secretarias ───────────────────────────────────────────────
  doc.setFontSize(10)
  doc.setFont('helvetica', 'bold')
  doc.setTextColor(30, 30, 30)
  doc.text('POR SECRETARIA RESPONSÁVEL', margin, y)
  y += 6

  const colSecW = 88
  const colAbW = 18
  const colResW = 22
  const colTmpW = 28
  const colTaxW = 16

  doc.setFontSize(7.5)
  doc.setFont('helvetica', 'bold')
  doc.setTextColor(80, 80, 80)
  doc.text('Secretaria',    margin, y)
  doc.text('Abertos',       margin + colSecW, y, { align: 'right' })
  doc.text('Resolvidos',    margin + colSecW + colAbW + colResW, y, { align: 'right' })
  doc.text('Tempo médio',   margin + colSecW + colAbW + colResW + colTmpW, y, { align: 'right' })
  doc.text('Taxa',          margin + contentW, y, { align: 'right' })
  y += 2

  doc.setDrawColor(180, 180, 180)
  doc.setLineWidth(0.2)
  doc.line(margin, y, pageW - margin, y)
  y += 4

  doc.setFont('helvetica', 'normal')
  doc.setTextColor(40, 40, 40)
  doc.setFontSize(7.5)

  for (const sec of dados.porSecretaria) {
    const nome = sec.secretaria.length > 52 ? `${sec.secretaria.slice(0, 51)}…` : sec.secretaria
    const abertos = sec.total - sec.resolvidos
    const taxa = sec.total > 0 ? `${Math.round((sec.resolvidos / sec.total) * 100)}%` : '0%'

    doc.text(nome,                                                          margin, y)
    doc.text(String(abertos),                                               margin + colSecW, y, { align: 'right' })
    doc.text(String(sec.resolvidos),                                        margin + colSecW + colAbW + colResW, y, { align: 'right' })
    doc.text(`${sec.tempoMedioDias.toFixed(1)} dias`,                       margin + colSecW + colAbW + colResW + colTmpW, y, { align: 'right' })
    doc.text(taxa,                                                          margin + contentW, y, { align: 'right' })
    y += 6
  }

  // ── Rodapé ────────────────────────────────────────────────────
  const now = new Date()
  const dataHora = `${now.toLocaleDateString('pt-BR')} às ${now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`

  doc.setDrawColor(200, 200, 200)
  doc.setLineWidth(0.2)
  doc.line(margin, pageH - 14, pageW - margin, pageH - 14)

  doc.setFontSize(7)
  doc.setFont('helvetica', 'normal')
  doc.setTextColor(160, 160, 160)
  doc.text(`Gerado em ${dataHora} · urbana.app`, pageW / 2, pageH - 10, { align: 'center' })

  // ── Download ──────────────────────────────────────────────────
  const nome = gerarNomePdf(municipioSlug, periodo?.inicio ?? new Date())
  doc.save(nome)
}
