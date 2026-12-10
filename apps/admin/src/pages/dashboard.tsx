import Head from 'next/head'
import { useEffect, useState } from 'react'
import {
  Box,
  Button,
  Container,
  Flex,
  SimpleGrid,
  Skeleton,
  Text,
  useToast,
} from '@chakra-ui/react'
import { Activity, CircleCheck, FileDown, RefreshCw, Timer, TriangleAlert } from 'lucide-react'
import { AdminLayout } from '@/components/AdminLayout'
import { KpiCard } from '@/components/ui/KpiCard'
import { useDashboard, type DashboardData } from '@/hooks/useDashboard'
import { usePeriodoStore } from '@/stores/periodoStore'
import { FiltroPeriodo } from '@/components/FiltroPeriodo'
import { GraficoEvolucaoMensal } from '@/components/GraficoEvolucaoMensal'
import { GraficoPorCategoria } from '@/components/GraficoPorCategoria'
import { TabelaSecretarias } from '@/components/TabelaSecretarias'
import { ListaAreasCriticas } from '@/components/ListaAreasCriticas'
import { MetricasCidadaos } from '@/components/MetricasCidadaos'
import { gerarPdf } from '@/lib/gerarPdf'
import { lerTotalAnterior, salvarTotal, verificarMarco } from '@/lib/marcos'

export default function Dashboard() {
  const { periodo } = usePeriodoStore()
  const {
    resumo,
    evolucaoMensal,
    porCategoria,
    porSecretaria,
    porArea,
    municipio,
    isLoading,
    isFetching,
    refetch,
  } = useDashboard(periodo)

  const [isRefetching, setIsRefetching] = useState(false)
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false)
  const toast = useToast()

  useEffect(() => {
    if (resumo?.totalResolvidos == null) return
    const anterior = lerTotalAnterior()
    const municipioNome = municipio?.nome ?? 'sua cidade'
    const marco = verificarMarco(resumo.totalResolvidos, anterior, municipioNome)
    salvarTotal(resumo.totalResolvidos)
    if (marco) {
      toast({
        title: marco.mensagem,
        status: 'success',
        duration: 5000,
        isClosable: true,
        position: 'top',
      })
    }
  }, [resumo?.totalResolvidos, toast])

  function handleRefetch() {
    setIsRefetching(true)
    refetch()
    setTimeout(() => setIsRefetching(false), 1000)
  }

  async function handleExportPdf() {
    if (!resumo || isGeneratingPdf) return
    setIsGeneratingPdf(true)
    try {
      const dados: DashboardData = {
        resumo,
        porCategoria: porCategoria ?? [],
        evolucaoMensal: evolucaoMensal ?? [],
        porSecretaria: porSecretaria ?? [],
        porArea: porArea ?? [],
        municipio,
      }
      await gerarPdf(dados, periodo)
    } catch (err) {
      toast({
        title: 'Erro ao gerar PDF',
        description: String(err),
        status: 'error',
        duration: 4000,
        isClosable: true,
      })
    } finally {
      setIsGeneratingPdf(false)
    }
  }

  // Skeleton apenas sem dados; isFetching aparece como ícone girando no botão Atualizar
  const showLoading = isLoading

  return (
    <>
      <Head>
        <title>Dashboard Geral — Voz Ativa</title>
      </Head>

      <AdminLayout
        title="Resumo de Gestão"
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              bg="white"
              borderColor="gray.300"
              color="gray.700"
              onClick={handleRefetch}
              isDisabled={isRefetching}
              leftIcon={
                <Box
                  as="span"
                  display="inline-flex"
                  animation={
                    isRefetching || isFetching ? 'girar 0.9s linear infinite' : undefined
                  }
                  sx={{ '@keyframes girar': { to: { transform: 'rotate(360deg)' } } }}
                >
                  <RefreshCw size={15} />
                </Box>
              }
            >
              {isRefetching ? 'Atualizando…' : 'Atualizar'}
            </Button>
            <Button
              colorScheme="blue"
              size="sm"
              onClick={() => void handleExportPdf()}
              isDisabled={!resumo || isGeneratingPdf}
              isLoading={isGeneratingPdf}
              loadingText="Gerando PDF..."
              leftIcon={<FileDown size={15} />}
            >
              Exportar PDF
            </Button>
          </>
        }
      >
        <Container maxW="container.xl" py={{ base: 6, md: 8 }}>
          {/* Cabeçalho da página: contexto + período */}
          <Flex
            direction={{ base: 'column', md: 'row' }}
            justify="space-between"
            align={{ base: 'stretch', md: 'end' }}
            gap={4}
            mb={6}
          >
            <Box>
              <Text
                fontSize="2xs"
                fontWeight={700}
                textTransform="uppercase"
                letterSpacing="0.14em"
                color="brand.600"
              >
                Visão geral
              </Text>
              <Text fontSize="sm" color="gray.500" mt={1}>
                Acompanhamento dos chamados e do desempenho das secretarias
                {municipio ? ` — ${municipio.nome}` : ''}
              </Text>
            </Box>
            <FiltroPeriodo />
          </Flex>

          {/* 4 KPIs */}
          <SimpleGrid columns={{ base: 1, md: 2, lg: 4 }} spacing={5} mb={6}>
            {showLoading || !resumo ? (
              [1, 2, 3, 4].map((i) => <Skeleton key={i} height="150px" borderRadius="xl" />)
            ) : (
              <>
                <KpiCard
                  label="Incidentes Abertos"
                  value={resumo.totalAbertos}
                  hint="aguardando triagem"
                  icon={TriangleAlert}
                  scheme="red"
                />
                <KpiCard
                  label="Em Andamento"
                  value={resumo.totalEmAndamento}
                  hint="em análise ou execução"
                  icon={Activity}
                  scheme="blue"
                />
                <KpiCard
                  label="Resolvidos na semana"
                  value={resumo.resolvidosSemana}
                  hint="últimos 7 dias"
                  icon={CircleCheck}
                  scheme="green"
                />
                <KpiCard
                  label="Tempo médio"
                  value={resumo.tempoMedioDias.toFixed(1)}
                  hint="dias até a resolução"
                  icon={Timer}
                  scheme="amber"
                />
              </>
            )}
          </SimpleGrid>

          {/* Gráficos — 2 colunas no desktop, 1 no mobile */}
          <SimpleGrid columns={{ base: 1, lg: 2 }} spacing={5} mb={6}>
            <div id="pdf-grafico-evolucao">
              <GraficoEvolucaoMensal data={evolucaoMensal} isLoading={showLoading} />
            </div>
            <div id="pdf-grafico-categoria">
              <GraficoPorCategoria data={porCategoria} isLoading={showLoading} />
            </div>
            <TabelaSecretarias data={porSecretaria} isLoading={showLoading} />
            <ListaAreasCriticas data={porArea} isLoading={showLoading} />
          </SimpleGrid>

          {/* Engajamento dos cidadãos (H-07) */}
          <MetricasCidadaos />
        </Container>
      </AdminLayout>
    </>
  )
}
