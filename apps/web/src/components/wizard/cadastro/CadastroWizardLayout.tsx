import { Box, Container, Flex, Heading, Progress, Text, VStack, Button } from '@chakra-ui/react'
import { ArrowLeft } from 'lucide-react'
import type { ReactNode } from 'react'
import { UtfprBadge } from '@/components/UtfprBadge'

interface CadastroWizardLayoutProps {
  stepNumber: number
  totalSteps: number
  progress: number
  title: string
  subtitle?: string
  /** Rótulo do passo exibido sob a barra de progresso. Default: `Passo ${n} de ${total}`. */
  stepLabel?: string
  onBack?: () => void
  backLabel?: string
  footerActions?: ReactNode
  children: ReactNode
}

/** Layout próprio do wizard de cadastro. Distinto do AuthLayout (mono-form de login):
 *  - Header compacto com a marca.
 *  - Progress bar exatamente no topo (UX de 'quanto falta?').
 *  - Footer fixo com o botão de ação primária na thumb-zone inferior.
 *  Botão Voltar (à direita, no header) é contextual: só aparece de passo > 1.
 *  Safe-area insets para PWA notched.
 */
export function CadastroWizardLayout({
  stepNumber,
  totalSteps,
  progress,
  title,
  subtitle,
  stepLabel,
  onBack,
  backLabel = 'Voltar',
  footerActions,
  children,
}: CadastroWizardLayoutProps) {
  return (
    <Box minH="100dvh" bg="white" position="relative" display="flex" flexDirection="column">
      {/* Header: marca + progress */}
      <Box
        as="header"
        position="sticky"
        top={0}
        bg="white"
        zIndex="sticky"
        borderBottomWidth="1px"
        borderBottomColor="gray.100"
        pt="calc(env(safe-area-inset-top, 0px) + 12px)"
        pb={3}
        px={5}
      >
        <Container maxW="sm" p={0}>
          <Flex align="center" justify="space-between" minH="36px" mb={3}>
            {onBack ? (
              <Button
                variant="ghost"
                size="sm"
                h="36px"
                px={2}
                color="gray.600"
                _hover={{ bg: 'gray.100', color: 'gray.900' }}
                leftIcon={<ArrowLeft size={18} strokeWidth={2.2} />}
                onClick={onBack}
                aria-label={backLabel}
              >
                {backLabel}
              </Button>
            ) : (
              <Box />
            )}
            <UtfprBadge width={64} />
          </Flex>

          <Progress
            value={progress}
            size="xs"
            colorScheme="brand"
            borderRadius="full"
            bg="gray.100"
            aria-label={`Passo ${stepNumber} de ${totalSteps}`}
          />
          <Text fontSize="xs" color="gray.500" mt={1.5} textAlign="center" fontWeight="medium">
            {stepLabel ?? `Passo ${stepNumber} de ${totalSteps}`}
          </Text>
        </Container>
      </Box>

      {/* Conteúdo do passo — scroll independente do footer fixo */}
      <Box
        flex={1}
        overflowY="auto"
        px={5}
        py={6}
        pb="calc(env(safe-area-inset-bottom, 0px) + 120px)"
        tabIndex={-1}
      >
        <Container maxW="sm" p={0}>
          <VStack spacing={6} align="stretch">
            <Box>
              <Heading
                as="h1"
                color="gray.900"
                fontSize={{ base: '2xl', md: '3xl' }}
                fontWeight="800"
                letterSpacing="-0.02em"
                lineHeight="1.15"
                sx={{ textWrap: 'balance' }}
              >
                {title}
              </Heading>
              {subtitle ? (
                <Text color="gray.600" fontSize="md" lineHeight="24px" mt={2}>
                  {subtitle}
                </Text>
              ) : null}
            </Box>
            {children}
          </VStack>
        </Container>
      </Box>

      {/* Footer fixo — ação primária sempre na reach do polegar */}
      {footerActions ? (
        <Box
          as="footer"
          position="fixed"
          bottom={0}
          left={0}
          right={0}
          bg="white"
          borderTopWidth="1px"
          borderTopColor="gray.100"
          pb="calc(env(safe-area-inset-bottom, 0px) + 12px)"
          pt={3}
          px={5}
          zIndex="sticky"
        >
          <Container maxW="sm" p={0}>
            {footerActions}
          </Container>
        </Box>
      ) : null}
    </Box>
  )
}