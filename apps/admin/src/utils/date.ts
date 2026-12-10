export function calcularTempoAberto(dataAbertura: string | Date): string {
  const d = new Date(dataAbertura)
  const agora = new Date()
  const diferencaMs = agora.getTime() - d.getTime()
  
  const minutos = Math.floor(diferencaMs / (1000 * 60))
  const horas = Math.floor(minutos / 60)
  const dias = Math.floor(horas / 24)

  if (dias > 0) {
    return dias === 1 ? 'há 1 dia' : `há ${dias} dias`
  }
  if (horas > 0) {
    return horas === 1 ? 'há 1 hora' : `há ${horas} horas`
  }
  if (minutos > 0) {
    return minutos === 1 ? 'há 1 minuto' : `há ${minutos} minutos`
  }
  return 'agora mesmo'
}
