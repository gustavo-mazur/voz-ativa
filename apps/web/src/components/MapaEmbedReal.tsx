import { useEffect, useState } from 'react'
import { useRouter } from 'next/router'
import { MapContainer as MapContainerOrig, TileLayer as TileLayerOrig, Marker as MarkerOrig } from 'react-leaflet'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const MapContainer = MapContainerOrig as any
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TileLayer = TileLayerOrig as any
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const Marker = MarkerOrig as any
import L from 'leaflet'
import { supabase } from '@/lib/supabase'
import { env } from '@/env'
import { parseLocalizacao } from '@/lib/mapa-utils'
import { MapaPopup } from './MapaPopup'

// Ícone verde de resolvido
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const ICON_RESOLVIDO = new (L as any).Icon({
  iconUrl:
    'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png',
  shadowUrl:
    'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
})

interface ChamadoEmbed {
  id: string
  protocolo: string | null
  localizacao: unknown
  foto_url: string | null
  endereco: string | null
  criado_em: string
  resolvido_em: string | null
  categorias: {
    nome: string
    icone: string
  } | null
}

export default function MapaEmbedReal() {
  const router = useRouter()
  const { meses } = router.query
  const [chamados, setChamados] = useState<ChamadoEmbed[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!router.isReady) return

    const fetchResolvidos = async () => {
      // 1. Obter id do município
      const { data: mun } = await supabase
        .from('municipios')
        .select('id')
        .eq('slug', env.NEXT_PUBLIC_MUNICIPIO_SLUG)
        .single()

      if (!mun) {
        setLoading(false)
        return
      }

      // 2. Query base apenas de RESOLVIDOS
      let query = supabase
        .from('chamados')
        .select(
          'id, protocolo, localizacao, foto_url, endereco, criado_em, resolvido_em, categorias(nome, icone)'
        )
        .eq('municipio_id', mun.id)
        .eq('status', 'RESOLVIDO')

      // 3. Filtro de meses se fornecido e válido
      const qtdeMeses = Number(meses)
      if (qtdeMeses > 0) {
        const limite = new Date()
        limite.setMonth(limite.getMonth() - qtdeMeses)
        query = query.gte('resolvido_em', limite.toISOString())
      }

      const { data } = await query
      if (data) {
        setChamados(data as unknown as ChamadoEmbed[])
      }
      setLoading(false)
    }

    void fetchResolvidos()
  }, [router.isReady, meses])

  if (loading) {
    return <BoxLoading />
  }

  return (
    <MapContainer
      center={[-24.8621, -54.3312] as [number, number]}
      zoom={14}
      style={{ height: '100%', width: '100%' }}
      zoomControl={false}
      scrollWheelZoom={false}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {chamados.map((c) => {
        const pos = parseLocalizacao(c.localizacao)
        const cat = Array.isArray(c.categorias) ? c.categorias[0] : c.categorias

        return (
          <Marker key={c.id} position={pos} icon={ICON_RESOLVIDO}>
            <MapaPopup
              chamado={{
                id: c.id,
                protocolo: c.protocolo || undefined,
                status: 'RESOLVIDO',
                categoriaNome: cat?.nome || '',
                categoriaIcone: cat?.icone || '',
                lat: pos[0],
                lng: pos[1],
                fotoUrl: c.foto_url || undefined,
                endereco: c.endereco || undefined,
                criadoEm: c.criado_em,
                resolvidoEm: c.resolvido_em || undefined,
              }}
            />
          </Marker>
        )
      })}
    </MapContainer>
  )
}

function BoxLoading() {
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#F9FAFB',
        color: '#6B7280',
        fontSize: '14px',
        fontFamily: 'sans-serif',
      }}
    >
      Carregando mapa…
    </div>
  )
}
