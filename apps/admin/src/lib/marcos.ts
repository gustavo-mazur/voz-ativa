export interface Marco {
  total: number
  mensagem: string
}

export function getMarcos(municipioNome: string): Marco[] {
  return [
    { total: 10,  mensagem: `🎉 10 problemas resolvidos em ${municipioNome}!` },
    { total: 25,  mensagem: '🏆 25 resoluções! A cidade está melhorando.' },
    { total: 50,  mensagem: '🌟 50 problemas resolvidos — marco histórico!' },
    { total: 100, mensagem: `🚀 100 resoluções! ${municipioNome} é referência.` },
  ]
}

const LS_KEY = 'urbana_total_resolvidos'

export function verificarMarco(
  totalAtual: number,
  totalAnterior: number,
  municipioNome: string,
): Marco | null {
  const marcos = getMarcos(municipioNome)
  const cruzados = marcos.filter((m) => m.total > totalAnterior && m.total <= totalAtual)
  if (cruzados.length === 0) return null
  return cruzados.reduce((prev, cur) => (cur.total > prev.total ? cur : prev))
}

export function lerTotalAnterior(): number {
  if (typeof window === 'undefined') return 0
  return parseInt(localStorage.getItem(LS_KEY) ?? '0', 10) || 0
}

export function salvarTotal(total: number): void {
  if (typeof window === 'undefined') return
  localStorage.setItem(LS_KEY, String(total))
}
