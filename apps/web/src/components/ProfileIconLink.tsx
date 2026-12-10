import NextLink from 'next/link'
import { IconButton } from '@chakra-ui/react'
import { User } from 'lucide-react'

export function ProfileIconLink() {
  return (
    <IconButton
      as={NextLink}
      href="/perfil"
      aria-label="Meu perfil"
      icon={<User size={20} />}
      size="sm"
      variant="ghost"
      color="gray.600"
      _hover={{ color: 'brand.600' }}
      minW="44px"
      minH="44px"
    />
  )
}
