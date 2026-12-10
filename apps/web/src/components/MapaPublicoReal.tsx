import 'leaflet/dist/leaflet.css'
import { useEffect, useState, useMemo } from 'react'
import { MapContainer as MapContainerOrig, Marker as MarkerOrig, TileLayer as TileLayerOrig } from 'react-leaflet'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const MapContainer = MapContainerOrig as any
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const Marker = MarkerOrig as any
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TileLayer = TileLayerOrig as any
import MarkerClusterGroup from 'react-leaflet-cluster'
import { Box, Skeleton, Text } from '@chakra-ui/react'
import { supabase } from '@/lib/supabase'
import { env } from '@/env'
import { isRecord } from '@/lib/guards'
import { MapaPopup } from './MapaPopup'
import { MapaFiltros } from './MapaFiltros'
import { CamadaHeatmap, type HeatmapPoint } from './CamadaHeatmap'
import { criarPinIcon } from '@/lib/map-pin'

// ── Tipos ─────────────────────────────────────────────────────────
interface ChamadoMapa {
  id: string
  lat: number
  lng: number
  status: string
  urgencia: 'NORMAL' | 'ATENCAO' | 'CRITICO'
  categoria_nome: string
  categoria_icone: string
  protocolo: string | null
  titulo: string | null
  foto_url: string | null
  endereco: string | null
  criado_em: string
  resolvido_em: string | null
  usuario_id: string | null
  categoria_id: string
}

// ── Centro padrão: Santa Helena - PR ──────────────────────────────
const CENTRO_PADRAO: [number, number] = [-24.8621, -54.3312]
const ZOOM_PADRAO = 14

// ── Componente principal ──────────────────────────────────────────
interface MapaPublicoRealProps {
  /** Oculta o trilho de filtros (ex.: enquanto o card de boas-vindas está aberto) */
  ocultarFiltros?: boolean
}

export default function MapaPublicoReal({ ocultarFiltros = false }: MapaPublicoRealProps) {
  const [chamados, setChamados] = useState<ChamadoMapa[]>([])
  const [categorias, setCategorias] = useState<{ id: string; nome: string; icone: string }[]>([])
  const [statusFiltro, setStatusFiltro] = useState<'TODOS' | 'ABERTOS' | 'RESOLVIDOS'>('TODOS')
  const [categoriaFiltro, setCategoriaFiltro] = useState<string | null>(null)
  const [exibirHeatmap, setExibirHeatmap] = useState(false)
  const [heatmapDados, setHeatmapDados] = useState<HeatmapPoint[]>([])
  const [municipioId, setMunicipioId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchDados = async () => {
      // 1. Buscar municipio_id pelo slug
      const { data: municipio } = await supabase
        .from('municipios')
        .select('id')
        .eq('slug', env.NEXT_PUBLIC_MUNICIPIO_SLUG)
        .single()

      if (!municipio || !isRecord(municipio) || typeof municipio['id'] !== 'string') {
        setLoading(false)
        return
      }

      const municipioIdVal = municipio['id']
      setMunicipioId(municipioIdVal)

      // 2. Buscar chamados e categorias em paralelo
      const [chamadosRes, categoriasRes] = await Promise.all([
        supabase.rpc('chamados_mapa_publico', {
          p_municipio_id: municipioIdVal,
        }),
        supabase
          .from('categorias')
          .select('id, nome, icone')
          .eq('municipio_id', municipioIdVal)
          .eq('ativa', true),
      ])

      if (!chamadosRes.error && Array.isArray(chamadosRes.data)) {
        setChamados(chamadosRes.data as ChamadoMapa[])
      }

      if (!categoriasRes.error && Array.isArray(categoriasRes.data)) {
        setCategorias(categoriasRes.data)
      }

      setLoading(false)
    }

    void fetchDados()
  }, [])

  useEffect(() => {
    if (exibirHeatmap && heatmapDados.length === 0 && municipioId) {
      const loadHeatmap = async () => {
        const { data, error } = await supabase.rpc('heatmap_municipio', {
          p_municipio_id: municipioId,
        })
        if (!error && Array.isArray(data)) {
          setHeatmapDados(data as HeatmapPoint[])
        }
      }
      void loadHeatmap()
    }
  }, [exibirHeatmap, municipioId, heatmapDados.length])

  const chamadosFiltrados = useMemo(() => {
    return chamados.filter((c) => {
      // Filtro por status
      if (statusFiltro === 'RESOLVIDOS' && c.status !== 'RESOLVIDO') return false
      if (statusFiltro === 'ABERTOS' && c.status === 'RESOLVIDO') return false

      // Filtro por categoria
      if (categoriaFiltro && c.categoria_id !== categoriaFiltro) return false

      return true
    })
  }, [chamados, statusFiltro, categoriaFiltro])

  if (loading) {
    return (
      <Box w="100%" h="100%" position="relative" bg="gray.100">
        <Skeleton w="100%" h="100%" startColor="gray.100" endColor="gray.200" />
        <Text
          position="absolute"
          top="50%"
          left="50%"
          transform="translate(-50%, -50%)"
          fontSize="sm"
          fontWeight="medium"
          color="gray.600"
        >
          Carregando mapa…
        </Text>
      </Box>
    )
  }

  return (
    <Box position="relative" w="100%" h="100%">
      <MapContainer
        center={CENTRO_PADRAO}
        zoom={ZOOM_PADRAO}
        scrollWheelZoom
        zoomControl={false}
        style={{ width: '100%', height: '100%' }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {exibirHeatmap && <CamadaHeatmap pontos={heatmapDados} />}

        <MarkerClusterGroup chunkedLoading>
          {chamadosFiltrados.map((c) => (
            <Marker
              key={c.id}
              position={[c.lat, c.lng]}
              icon={criarPinIcon(c.urgencia, c.status === 'RESOLVIDO')}
            >
              <MapaPopup
                chamado={{
                  id: c.id,
                  protocolo: c.protocolo || undefined,
                  status: c.status as 'ABERTO' | 'EM_ANALISE' | 'EM_EXECUCAO' | 'RESOLVIDO',
                  categoriaNome: c.categoria_nome,
                  categoriaIcone: c.categoria_icone,
                  lat: c.lat,
                  lng: c.lng,
                  fotoUrl: c.foto_url || undefined,
                  endereco: c.endereco || undefined,
                  criadoEm: c.criado_em,
                  resolvidoEm: c.resolvido_em || undefined,
                  usuarioId: c.usuario_id || undefined,
                }}
              />
            </Marker>
          ))}
        </MarkerClusterGroup>
      </MapContainer>

      {ocultarFiltros ? null : (
      <MapaFiltros
        categorias={categorias}
        statusFiltro={statusFiltro}
        setStatusFiltro={setStatusFiltro}
        categoriaFiltro={categoriaFiltro}
        setCategoriaFiltro={setCategoriaFiltro}
        totalResultados={chamadosFiltrados.length}
        exibirHeatmap={exibirHeatmap}
        setExibirHeatmap={setExibirHeatmap}
      />
      )}
    </Box>
  )
}
