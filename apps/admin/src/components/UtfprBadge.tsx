import { Box, Image } from '@chakra-ui/react'

interface UtfprBadgeProps {
  /** Largura de exibição em px — a altura acompanha a proporção 1024x407 do arquivo original. */
  width?: number
}

/** Selo institucional da UTFPR — o painel é licenciado pela universidade.
 *  A arte é tinta escura sobre fundo TRANSPARENTE (confirmado pixel a pixel:
 *  alpha 0 nas bordas, RGB ~(26,23,27) no traço), ou seja, ela foi desenhada
 *  pra ficar sobre uma superfície clara. Por isso sempre embrulha num chip
 *  branco — sem isso, o traço escuro some sobre qualquer fundo escuro do
 *  painel (ex.: o navy institucional do login).
 */
export function UtfprBadge({ width = 104 }: UtfprBadgeProps) {
  const height = Math.round((width * 407) / 1024)

  return (
    <Box
      display="inline-flex"
      bg="white"
      borderRadius="lg"
      px={3}
      py={2}
      boxShadow="0 1px 2px rgba(13, 21, 48, 0.08)"
    >
      <Image
        src="/utfpr-logo.png"
        alt="Universidade Tecnológica Federal do Paraná"
        w={`${width}px`}
        h={`${height}px`}
        objectFit="contain"
      />
    </Box>
  )
}
