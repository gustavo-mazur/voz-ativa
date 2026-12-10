import { randomInt } from 'node:crypto'

// Sem caracteres ambiguos (0/O, 1/l/I) para facilitar repassar a senha.
export const ALFABETO_SENHA =
  'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%&*'

export function gerarSenhaTemporaria(tamanho = 16): string {
  let senha = ''
  for (let i = 0; i < tamanho; i++) {
    senha += ALFABETO_SENHA[randomInt(ALFABETO_SENHA.length)]
  }
  return senha
}
