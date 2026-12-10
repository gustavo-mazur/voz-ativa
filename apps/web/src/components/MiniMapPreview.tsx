import { MapContainer as MapContainerOrig, Marker as MarkerOrig, TileLayer as TileLayerOrig } from 'react-leaflet'
import { criarPinIcon } from '@/lib/map-pin'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const MapContainer = MapContainerOrig as any
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const Marker = MarkerOrig as any
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TileLayer = TileLayerOrig as any

// Mesmo pin da marca usado no mapa público — nada de marcador genérico de CDN.
const ICON_PIN = criarPinIcon('NORMAL', false)

export default function MiniMapPreview({ lat, lng }: { lat: number; lng: number }) {
  return (
    <MapContainer
      key={`${lat}-${lng}`}
      center={[lat, lng]}
      zoom={15}
      scrollWheelZoom={false}
      dragging={false}
      zoomControl={false}
      doubleClickZoom={false}
      attributionControl={false}
      style={{ width: '100%', height: '100%' }}
    >
      <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      <Marker position={[lat, lng]} icon={ICON_PIN} interactive={false} />
    </MapContainer>
  )
}
