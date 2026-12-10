/**
 * Hook global de sincronização do outbox offline.
 *
 * Montado uma vez no AppContent (_app.tsx). Drena a fila de chamados
 * pendentes quando user + perfil estão prontos, na montagem e no evento
 * `online`. Guarda contra execuções concorrentes com um ref.
 */

import { useCallback, useEffect, useRef } from 'react'
import { useToast } from '@chakra-ui/react'
import { useAuthStore } from '@/stores/authStore'
import { usePhotoUpload } from '@/hooks/usePhotoUpload'
import { listarPendentes, removerPendente } from '@/lib/outbox'
import { enviarChamado } from '@/lib/chamado-envio'

export function useOutboxSync() {
  const sincronizandoRef = useRef(false)
  const user = useAuthStore((s) => s.user)
  const perfil = useAuthStore((s) => s.perfil)
  const { upload } = usePhotoUpload()
  const toast = useToast()

  const sincronizar = useCallback(async () => {
    if (sincronizandoRef.current || !user || !perfil || !navigator.onLine) return
    sincronizandoRef.current = true

    try {
      const { pendentes, expirados } = await listarPendentes()

      if (expirados > 0) {
        toast({
          title: `${expirados} chamado${expirados > 1 ? 's' : ''} expirado${expirados > 1 ? 's' : ''} descartado${expirados > 1 ? 's' : ''}`,
          description: 'Chamados pendentes há mais de 7 dias foram removidos.',
          status: 'info',
          duration: 6000,
          isClosable: true,
        })
      }

      for (const item of pendentes) {
        const foto = new File([item.foto], item.fotoNome, { type: item.fotoTipo })

        const { protocolo } = await enviarChamado({
          foto,
          dados: item.dados,
          upload,
          userId: user.id,
          municipioId: perfil.municipio_id,
        })

        await removerPendente(item.id)

        toast({
          title: `Chamado ${protocolo} enviado!`,
          description: 'Um chamado salvo no aparelho foi sincronizado com sucesso.',
          status: 'success',
          duration: 5000,
          isClosable: true,
        })
      }
    } catch {
      // Falha: para e espera a próxima janela de conexão
    } finally {
      sincronizandoRef.current = false
    }
  }, [user, perfil, upload, toast])

  useEffect(() => {
    void sincronizar()
    window.addEventListener('online', sincronizar)
    return () => window.removeEventListener('online', sincronizar)
  }, [sincronizar])
}
