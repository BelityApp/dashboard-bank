/** Monedas con monedero en ms-bank (una fila activa en credit_rules). */
export const CURRENCIES = ['PEN', 'COP'] as const
export type Currency = (typeof CURRENCIES)[number]
export const DEFAULT_CURRENCY: Currency = 'PEN'

export const currencyLabel: Record<Currency, string> = {
  PEN: 'PEN · Perú (S/)',
  COP: 'COP · Colombia ($)',
}

/** Código ISO 4217 en mayúsculas; vacío o ausente = PEN (respuestas viejas de ms-bank). */
export const normalizeCurrency = (v: unknown): string => {
  const s = typeof v === 'string' ? v.trim().toUpperCase() : ''
  return s.length === 3 ? s : DEFAULT_CURRENCY
}
