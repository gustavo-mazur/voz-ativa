/**
 * Rastreio da rota anterior da sessão (alimentado pelo _app em routeChangeComplete).
 * Vive num módulo leve — importar de @/pages/_app puxaria next/font e env.ts,
 * que quebram em testes e criam dependência circular componente → _app.
 */
let previousRoute: string | null = null

export const getPreviousRoute = () => previousRoute

export const setPreviousRoute = (route: string | null) => {
  previousRoute = route
}
