import { DEFAULT_CURRENCY, normalizeCurrency, type Currency } from '../lib/currency'
import { num } from '../lib/num'
import { request } from './http'
import type {
  BalanceBreakdown,
  BulkPromotionalCreditsResult,
  CreditRule,
  CreditRuleUpdate,
  PromotionalSegment,
  Wallet,
  WalletCreditType,
} from './types'

/* eslint-disable @typescript-eslint/no-explicit-any */
export const mapWallet = (j: any): Wallet => ({
  id: j.id,
  balance: num(j.balance),
  createdAt: j.createdAt,
  updatedAt: j.updatedAt,
  userId: j.userId ?? j.user?.id ?? '',
  userName: j.user?.name ?? undefined,
  userLastname: j.user?.lastname ?? undefined,
  currency: normalizeCurrency(j.currency),
})

// POST /wallets/admin/deposits/by-external-id
export async function depositByExternalId(p: {
  amount: number
  userId: number
  comment: string
  isRefund: boolean
  description?: string
  expiresAt?: string
  currency?: Currency
}) {
  const j = await request<any>('/wallets/admin/deposits/by-external-id', {
    method: 'POST',
    body: {
      amount: p.amount,
      userId: p.userId,
      comment: p.comment,
      type: p.isRefund ? 'REFUND' : 'DEPOSIT',
      currency: p.currency ?? DEFAULT_CURRENCY,
      ...(p.description ? { description: p.description } : {}),
      ...(p.expiresAt ? { expiresAt: p.expiresAt } : {}),
    },
    errors: {
      400: (b) =>
        b.toLowerCase().includes('user')
          ? 'Usuario no encontrado. Revisa el ID.'
          : 'Datos inválidos. Revisa los campos.',
    },
  })
  return mapWallet(j)
}

// POST /wallets/admin/withdraws/by-external-id
export async function withdrawByExternalId(p: {
  amount: number
  userId: number
  referenceId: number | string
  referenceType: string
  creditType: WalletCreditType
  description?: string
  currency?: Currency
}) {
  const j = await request<any>('/wallets/admin/withdraws/by-external-id', {
    method: 'POST',
    body: {
      amount: p.amount,
      userId: p.userId,
      referenceId: String(p.referenceId),
      referenceType: p.referenceType.toUpperCase(),
      creditType: p.creditType,
      currency: p.currency ?? DEFAULT_CURRENCY,
      ...(p.description ? { description: p.description } : {}),
    },
    errors: {
      400: (b) => {
        const l = b.toLowerCase()
        if (l.includes('positive')) return 'El monto debe ser positivo.'
        if (l.includes('insufficient')) return 'Fondos insuficientes en esa moneda.'
        if (l.includes('currency')) return 'Moneda no soportada.'
        return `Solicitud inválida: ${b}`
      },
      404: 'Usuario o billetera no encontrada.',
    },
  })
  return mapWallet(j)
}

// GET /wallets/admin/:walletId
export const getWalletById = async (walletId: string) =>
  mapWallet(await request<any>(`/wallets/admin/${walletId}`))

// GET /wallets/admin/balance-breakdown/:externalUserId?currency=
export async function getBalanceBreakdown(
  externalUserId: number,
  currency: Currency = DEFAULT_CURRENCY,
): Promise<BalanceBreakdown> {
  const j = await request<any>(`/wallets/admin/balance-breakdown/${externalUserId}`, {
    query: { currency },
    errors: { 404: 'Usuario no encontrado.' },
  })
  const b = j.breakdown ?? {}
  const d = j.details ?? {}
  return {
    currency: normalizeCurrency(j.currency ?? currency),
    total: num(j.total),
    giftcard: num(b.giftcard),
    credit: num(b.credit),
    refund: num(b.refund),
    review: num(b.reviewCredit),
    totalDeposited: num(d.totalDeposited),
    totalRefunded: num(d.totalRefunded),
    totalWithdrawn: num(d.totalWithdrawn),
    activeGiftcards: num(d.activeGiftcards),
    activePromotionalCredits: num(d.activePromotionalCredits),
  }
}

// POST /wallets/admin/promotional-credits/assign-bulk
export const assignBulkPromotionalCredits = (p: {
  amount: number
  expiresAt: string
  campaignName: string
  description?: string
  segmentId?: string
  userIds?: number[]
  currency?: Currency
}) =>
  request<BulkPromotionalCreditsResult>('/wallets/admin/promotional-credits/assign-bulk', {
    method: 'POST',
    body: {
      amount: p.amount,
      expiresAt: p.expiresAt,
      campaignName: p.campaignName,
      currency: p.currency ?? DEFAULT_CURRENCY,
      ...(p.description ? { description: p.description } : {}),
      ...(p.segmentId ? { segmentId: p.segmentId } : {}),
      ...(p.userIds ? { userIds: p.userIds } : {}),
    },
  })

// GET /wallets/admin/promotional-segments
export const getPromotionalSegments = () =>
  request<PromotionalSegment[]>('/wallets/admin/promotional-segments')

const mapCreditRule = (j: any): CreditRule => ({
  id: j.id ?? null,
  currency: normalizeCurrency(j.currency),
  countryCode: j.countryCode ?? j.country_code ?? null,
  welcomeAmount: num(j.welcomeAmount ?? j.welcome_amount),
  welcomeExpirationDays: num(j.welcomeExpirationDays ?? j.welcome_expiration_days),
  loyaltyAmount: num(j.loyaltyAmount ?? j.loyalty_amount),
  loyaltyEveryBookings: num(j.loyaltyEveryBookings ?? j.loyalty_every_bookings),
  loyaltyExpirationDays: num(j.loyaltyExpirationDays ?? j.loyalty_expiration_days),
  isActive: !!(j.isActive ?? j.is_active),
  createdAt: j.createdAt ?? j.created_at ?? null,
  updatedAt: j.updatedAt ?? j.updated_at ?? null,
})

// GET /wallets/admin/credit-rules
export async function getCreditRules(): Promise<CreditRule[]> {
  const j = await request<any>('/wallets/admin/credit-rules')
  const list: any[] = Array.isArray(j) ? j : (j?.data ?? [])
  return list.map(mapCreditRule)
}

// PATCH /wallets/admin/credit-rules/:currency
export const updateCreditRule = async (currency: string, u: CreditRuleUpdate) =>
  mapCreditRule(
    await request<any>(`/wallets/admin/credit-rules/${encodeURIComponent(currency)}`, {
      method: 'PATCH',
      body: u,
      errors: {
        400: 'Regla inválida. Revisa los valores.',
        404: 'No existe una regla para esa moneda.',
      },
    }),
  )
