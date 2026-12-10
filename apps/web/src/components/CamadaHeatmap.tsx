import { useEffect } from 'react'
import { useMap } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet.heat'

export interface HeatmapPoint {
  lat: number
  lng: number
  total: number
}

interface CamadaHeatmapProps {
  pontos: HeatmapPoint[]
}

export function CamadaHeatmap({ pontos }: CamadaHeatmapProps) {
  const map = useMap()

  useEffect(() => {
    if (!map || !pontos.length) return

    // Converte pontos da API para o formato esperado pelo Leaflet [lat, lng, intensidade]
    const heatPoints: Array<[number, number, number]> = pontos.map((p) => [
      p.lat,
      p.lng,
      p.total,
    ])

    // Cria a camada de calor
    const heatLayerInstance = L.heatLayer(heatPoints, {
      radius: 25,
      blur: 15,
      maxZoom: 17,
      gradient: { 0.4: 'blue', 0.65: 'lime', 1: 'red' },
    })

    heatLayerInstance.addTo(map)

    // Cleanup ao desmontar ou atualizar pontos
    return () => {
      map.removeLayer(heatLayerInstance)
    }
  }, [map, pontos])

  return null
}
