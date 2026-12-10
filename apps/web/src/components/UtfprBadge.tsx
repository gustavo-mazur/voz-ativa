import { Center, Image } from '@chakra-ui/react'

interface UtfprBadgeProps {
  /** Largura de exibição em px — a altura acompanha a proporção 1024x407 do arquivo original. */
  width?: number
}

/** Selo institucional da UTFPR — exigido em toda tela de autenticação e na splash,
 *  já que o software é licenciado pela universidade. O PNG original é 1024x407;
 *  aqui só a exibição encolhe (via CSS), o arquivo servido mantém a resolução
 *  cheia para não perder nitidez.
 */
export function UtfprBadge({ width = 104 }: UtfprBadgeProps) {
  const height = Math.round((width * 407) / 1024)

  return (
    <Center opacity={0.85}>
      <Image
        src="/utfpr-logo.png"
        alt="Universidade Tecnológica Federal do Paraná"
        w={`${width}px`}
        h={`${height}px`}
        objectFit="contain"
      />
    </Center>
  )
}
