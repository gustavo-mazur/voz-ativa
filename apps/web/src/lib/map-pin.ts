import L from 'leaflet'

export type UrgenciaPin = 'NORMAL' | 'ATENCAO' | 'CRITICO'

// Cores dos pins seguem o vocabulário de status/urgência do design system:
// brand (neutro), red (crítico), amber (atenção), green (resolvido).
const COR_PIN: Record<'normal' | 'critico' | 'atencao' | 'resolvido', string> = {
  normal: '#1A56DB',
  critico: '#E02424',
  atencao: '#C27803',
  resolvido: '#057A55',
}

/** Pin SVG da marca usado em todos os mapas do app (mapa público e mini-mapas). */
export function criarPinIcon(urgencia: UrgenciaPin, resolvido: boolean, selecionado = false) {
  let cor = COR_PIN.normal
  if (resolvido) cor = COR_PIN.resolvido
  else if (urgencia === 'CRITICO') cor = COR_PIN.critico
  else if (urgencia === 'ATENCAO') cor = COR_PIN.atencao

  const svgIcon = `
    <svg width="40" height="52" viewBox="0 0 24 30" fill="none" xmlns="http://www.w3.org/2000/svg" style="
      filter: ${selecionado ? 'drop-shadow(0 0 8px ' + cor + ')' : 'none'};
      transform: ${selecionado ? 'scale(1.15)' : 'none'};
      transition: transform 0.2s, filter 0.2s;
    ">
      <path d="M12 0C5.37 0 0 5.37 0 12C0 21 12 30 12 30C12 30 24 21 24 12C24 5.37 18.63 0 12 0Z" fill="${cor}"/>
      ${resolvido
        ? '<path d="M9 12L11 14L15 10" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>'
        : '<circle cx="12" cy="12" r="5" fill="white"/>'
      }
    </svg>
  `

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (L as any).divIcon({
    html: svgIcon,
    className: 'custom-map-pin',
    iconSize: [40, 52],
    iconAnchor: [20, 52],
    popupAnchor: [0, -45],
  })
}
