/**
 * Banner flutuante que indica quantos chamados estão na fila de envio.
 *
 * Reage em tempo real ao evento 'outbox-changed' (disparado pelo outbox.ts)
 * e ao evento 'online' do navegador. Mostra-se apenas quando há pendentes.
 */

import { useCallback, useEffect, useState } from 'react'
import { Box, HStack, Text } from '@chakra-ui/react'
import { motion, AnimatePresence } from 'framer-motion'
import { CloudOff, Loader2 } from 'lucide-react'
import { contarPendentes, OUTBOX_CHANGED_EVENT } from '@/lib/outbox'

const MotionBox = motion(Box)

export function OutboxPendenteBanner() {
  const [count, setCount] = useState(0)
  const [online, setOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  )

  const atualizar = useCallback(async () => {
    try {
      const total = await contarPendentes()
      setCount(total)
    } catch {
      // IndexedDB indisponível — ignora silenciosamente
    }
  }, [])

  useEffect(() => {
    void atualizar()

    const handleOnline = () => { setOnline(true); void atualizar() }
    const handleOffline = () => setOnline(false)
    const handleOutboxChanged = () => void atualizar()

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)
    window.addEventListener(OUTBOX_CHANGED_EVENT, handleOutboxChanged)
    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
      window.removeEventListener(OUTBOX_CHANGED_EVENT, handleOutboxChanged)
    }
  }, [atualizar])

  const visivel = count > 0

  return (
    <AnimatePresence>
      {visivel && (
        <MotionBox
          position="fixed"
          top="calc(env(safe-area-inset-top, 0px) + 12px)"
          left="50%"
          zIndex="toast"
          initial={{ opacity: 0, y: -20, x: '-50%' }}
          animate={{ opacity: 1, y: 0, x: '-50%' }}
          exit={{ opacity: 0, y: -20, x: '-50%' }}
          transition={{ duration: 0.25, ease: 'easeOut' }}
        >
          <HStack
            spacing={2.5}
            bg={online ? 'orange.500' : 'gray.700'}
            color="white"
            px={4}
            py={2.5}
            borderRadius="full"
            boxShadow="0 4px 16px rgba(0, 0, 0, 0.2)"
            minH="40px"
          >
            {online ? (
              <Loader2 size={16} strokeWidth={2.4} className="outbox-spin" />
            ) : (
              <CloudOff size={16} strokeWidth={2.4} />
            )}
            <Text fontSize="sm" fontWeight="semibold" whiteSpace="nowrap">
              {count} {count === 1 ? 'chamado pendente' : 'chamados pendentes'}
              {online ? ' — enviando…' : ' — sem conexão'}
            </Text>
          </HStack>
        </MotionBox>
      )}
    </AnimatePresence>
  )
}
