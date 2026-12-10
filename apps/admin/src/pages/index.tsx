import Head from 'next/head'
import { useEffect, useState } from 'react'
import { Container, Flex, Skeleton, Text, VStack } from '@chakra-ui/react'
import { Inbox } from 'lucide-react'
import { useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { useAdminAuthStore } from '@/stores/adminAuthStore'
import { useIncidentes } from '@/hooks/useIncidentes'
import { calcularTempoAberto } from '@/utils/date'

import { AdminLayout } from '@/components/AdminLayout'
import { CardIncidente } from '@/components/ui/CardIncidente'
import { EmptyState } from '@/components/ui/EmptyState'
import { FiltroStatusChips, type OpcaoChip } from '@/components/ui/FiltroStatusChips'

type FiltroTab = 'TODOS' | 'ABERTO' | 'EM_ANDAMENTO' | 'RESOLVIDO'

const CHIPS: OpcaoChip<FiltroTab>[] = [
  { value: 'TODOS', label: 'Todos', dot: 'gray.400' },
  { value: 'ABERTO', label: 'Abertos', dot: 'brand.500' },
  { value: 'EM_ANDAMENTO', label: 'Em andamento', dot: 'amber.500' },
  { value: 'RESOLVIDO', label: 'Resolvidos', dot: 'green.500' },
]

export default function Home() {
  const [filtro, setFiltro] = useState<FiltroTab>('TODOS')
  const perfil = useAdminAuthStore((s) => s.perfil)
  const { data: incidentes, isLoading } = useIncidentes({ status: filtro })
  const queryClient = useQueryClient()

  // Realtime subscription (C-08)
  useEffect(() => {
    if (!perfil?.municipio_id) return

    const channel = supabase
      .channel('incidentes-realtime')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'incidentes',
          filter: `municipio_id=eq.${perfil.municipio_id}`,
        },
        () => {
          void queryClient.invalidateQueries({ queryKey: ['incidentes'] })
        },
      )
      .subscribe()

    return () => {
      void supabase.removeChannel(channel)
    }
  }, [perfil?.municipio_id, queryClient])

  return (
    <>
      <Head>
        <title>Painel — Voz Ativa</title>
      </Head>

      <AdminLayout title="Incidentes">
        <Container maxW="container.lg" py={{ base: 6, md: 8 }}>
          <VStack spacing={5} align="stretch">
            {/* Filtro por status + contador */}
            <Flex justify="space-between" align="center" gap={3} wrap="wrap">
              <FiltroStatusChips opcoes={CHIPS} value={filtro} onChange={setFiltro} />
              {!isLoading && incidentes ? (
                <Text fontSize="sm" color="gray.500">
                  <Text as="span" fontFamily="mono" fontWeight={700} color="gray.800">
                    {incidentes.length}
                  </Text>{' '}
                  {incidentes.length === 1 ? 'incidente' : 'incidentes'}
                </Text>
              ) : null}
            </Flex>

            {isLoading ? (
              <VStack spacing={3} align="stretch">
                {[1, 2, 3, 4].map((i) => (
                  <Skeleton key={i} height="96px" borderRadius="xl" />
                ))}
              </VStack>
            ) : incidentes?.length === 0 ? (
              <EmptyState
                icon={Inbox}
                title={
                  filtro === 'EM_ANDAMENTO'
                    ? 'Nenhum incidente em andamento no momento'
                    : 'Nenhum incidente encontrado'
                }
                description="Os incidentes reportados pelos cidadãos aparecem aqui em tempo real."
              />
            ) : (
              <VStack spacing={3} align="stretch">
                {incidentes?.map((incidente) => (
                  <CardIncidente
                    key={incidente.id}
                    href={`/incidentes/${incidente.id}`}
                    urgencia={incidente.urgencia}
                    score={incidente.score_urgencia}
                    status={incidente.status}
                    categoria={incidente.categorias.nome}
                    endereco={incidente.endereco_aproximado}
                    reportes={incidente.chamados[0]?.count || 0}
                    secretaria={incidente.secretaria}
                    tempo={calcularTempoAberto(incidente.criado_em)}
                  />
                ))}
              </VStack>
            )}
          </VStack>
        </Container>
      </AdminLayout>
    </>
  )
}
