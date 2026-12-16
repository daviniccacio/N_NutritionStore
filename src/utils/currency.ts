export function formatBRLInput(rawValue: string | number | null | undefined): string {
  if (rawValue === null || rawValue === undefined || rawValue === '') return ''

  if (typeof rawValue === 'number') {
    if (Number.isNaN(rawValue) || rawValue <= 0) return ''
    return rawValue.toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    })
  }

  const digits = rawValue.replace(/\D/g, '')
  if (!digits) return ''

  const numeric = Number(digits) / 100
  return numeric.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  })
}

export function parseBRLInput(maskedValue: string): number {
  const digits = maskedValue.replace(/\D/g, '')
  if (!digits) return 0
  return Number(digits) / 100
}