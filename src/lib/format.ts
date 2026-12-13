import { normalizeCurrency } from './currency'

const moneyFormats: Record<string, { locale: string; decimals: number }> = {
  PEN: { locale: 'es-PE', decimals: 2 }, // S/ 10.00
  COP: { locale: 'es-CO', decimals: 0 }, // $ 5.000
}

/** Monto con su moneda. Sin moneda (respuestas viejas) se asume PEN. */
export const money = (n: number | null | undefined, currency?: string | null) => {
  if (n == null) return '—'
  const code = normalizeCurrency(currency)
  const f = moneyFormats[code]
  try {
    return new Intl.NumberFormat(f?.locale ?? 'es', {
      style: 'currency',
      currency: code,
      ...(f ? { minimumFractionDigits: f.decimals, maximumFractionDigits: f.decimals } : {}),
    }).format(n)
  } catch {
    return `${code} ${n}`
  }
}

export const dateTime = (s: string | null | undefined) =>
  s ? new Date(s).toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' }) : '—'

export const dateOnly = (s: string | null | undefined) =>
  s ? new Date(s).toLocaleDateString('es-MX', { dateStyle: 'medium' }) : '—'

export const startOfDayIso = (d: string) => (d ? `${d}T00:00:00.000Z` : undefined)
export const endOfDayIso = (d: string) => (d ? `${d}T23:59:59.999Z` : undefined)
export const toIso = (localDateTime: string) =>
  localDateTime ? new Date(localDateTime).toISOString() : undefined
export const toInt = (s: string) => (s.trim() === '' ? undefined : Number.parseInt(s, 10))
export const errMsg = (e: unknown) => (e instanceof Error ? e.message : String(e))
