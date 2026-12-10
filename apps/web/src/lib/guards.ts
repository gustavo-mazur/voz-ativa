export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

export function getQueryParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value
}

export function getSafeRedirect(value: string | string[] | undefined): string {
  const target = getQueryParam(value)
  if (!target || !target.startsWith('/') || target.startsWith('//')) return '/'
  return target
}
