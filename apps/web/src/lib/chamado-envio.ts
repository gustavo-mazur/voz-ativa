/**
 * Núcleo de envio de chamado — extraído do useNovoChamadoSubmit para reuso
 * no useOutboxSync (drenagem offline) sem depender de hooks React.
 *
 * Fluxo: upload da foto → RPC de protocolo → insert no banco.
 * Se o protocolo ou insert falhar e a foto já subiu, limpa o asset órfão.
 */

import { supabase } from '@/lib/supabase'
import { env } from '@/env'
import { formatarLocalizacaoPoint } from '@/lib/chamado'
import { deleteCloudinaryAsset } from '@/lib/cloudinary'

export interface DadosEnvioChamado {
  categoriaId: string
  titulo: string
  descricao: string | null
  endereco: string | null
  lat: number
  lng: number
}

export interface OpcoesEnviarChamado {
  foto: File
  dados: DadosEnvioChamado
  /** Função de upload injetada (vem do usePhotoUpload) */
  upload: (f: File) => Promise<{ secureUrl: string; publicId: string }>
  userId: string
  municipioId: string
}

export interface ResultadoEnvio {
  protocolo: string
}

export async function enviarChamado({
  foto,
  dados,
  upload,
  userId,
  municipioId,
}: OpcoesEnviarChamado): Promise<ResultadoEnvio> {
  let publicIdParaLimpar: string | null = null

  try {
    const { secureUrl, publicId } = await upload(foto)
    publicIdParaLimpar = publicId

    // Busca protocolo via RPC SECURITY DEFINER (bypassa RLS + advisory lock no banco)
    const { data: protocoloData, error: protocoloError } = await supabase.rpc(
      'gerar_proximo_protocolo',
      { p_municipio_slug: env.NEXT_PUBLIC_MUNICIPIO_SLUG },
    )
    if (protocoloError) throw protocoloError
    const protocolo = protocoloData as string

    const { error: insertError } = await supabase.from('chamados').insert({
      protocolo,
      municipio_id: municipioId,
      usuario_id: userId,
      categoria_id: dados.categoriaId,
      titulo: dados.titulo,
      descricao: dados.descricao ?? null,
      foto_url: secureUrl,
      localizacao: formatarLocalizacaoPoint({ lat: dados.lat, lng: dados.lng }),
      endereco: dados.endereco?.trim() || null,
      status: 'ABERTO',
    })

    if (insertError) throw insertError

    return { protocolo }
  } catch (err) {
    // Foto já subiu mas o chamado não foi criado → remover asset órfão (best-effort)
    if (publicIdParaLimpar) void deleteCloudinaryAsset(publicIdParaLimpar)
    throw err
  }
}
