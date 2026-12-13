import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import type { CreditRule } from '../api/types'
import { getCreditRules, updateCreditRule } from '../api/wallets'
import { Badge, Button, ErrorBox, Field, Input, Modal, PageHeader, Spinner, SuccessBox, Table, Td } from '../components/ui'
import { dateTime, money } from '../lib/format'

export default function CreditRulesPage() {
  const q = useQuery({ queryKey: ['credit-rules'], queryFn: getCreditRules })
  const [editing, setEditing] = useState<CreditRule | null>(null)

  return (
    <>
      <PageHeader title="Reglas de créditos" />
      <p className="mb-4 max-w-3xl text-sm text-slate-500">
        Crédito de bienvenida y de fidelidad por moneda. Cada usuario recibe los créditos en el monedero de su moneda;
        las reservas en monedas sin regla activa no generan crédito de fidelidad.
      </p>
      {q.isLoading ? <Spinner /> : q.error ? <ErrorBox error={q.error} /> : q.data && (
        <Table
          head={['Moneda', 'País', 'Bienvenida', 'Vence (días)', 'Fidelidad', 'Cada (reservas)', 'Vence (días)', 'Estado', 'Actualizada', '']}
          empty={!q.data.length}
        >
          {q.data.map((r) => (
            <tr key={r.currency} className="hover:bg-slate-50">
              <Td className="font-mono font-semibold">{r.currency}</Td>
              <Td>{r.countryCode ?? '—'}</Td>
              <Td className="font-medium">{money(r.welcomeAmount, r.currency)}</Td>
              <Td>{r.welcomeExpirationDays}</Td>
              <Td className="font-medium">{money(r.loyaltyAmount, r.currency)}</Td>
              <Td>{r.loyaltyEveryBookings}</Td>
              <Td>{r.loyaltyExpirationDays}</Td>
              <Td>{r.isActive ? <Badge tone="green">Activa</Badge> : <Badge tone="gray">Inactiva</Badge>}</Td>
              <Td>{dateTime(r.updatedAt)}</Td>
              <Td><Button variant="ghost" onClick={() => setEditing(r)}>Editar</Button></Td>
            </tr>
          ))}
        </Table>
      )}
      {editing && <EditDialog rule={editing} onClose={() => setEditing(null)} />}
    </>
  )
}

function EditDialog({ rule, onClose }: { rule: CreditRule; onClose: () => void }) {
  const qc = useQueryClient()
  const [f, setF] = useState({
    welcomeAmount: String(rule.welcomeAmount),
    welcomeExpirationDays: String(rule.welcomeExpirationDays),
    loyaltyAmount: String(rule.loyaltyAmount),
    loyaltyEveryBookings: String(rule.loyaltyEveryBookings),
    loyaltyExpirationDays: String(rule.loyaltyExpirationDays),
    isActive: rule.isActive,
  })
  const m = useMutation({
    mutationFn: () => updateCreditRule(rule.currency, {
      welcomeAmount: Number(f.welcomeAmount),
      welcomeExpirationDays: Number(f.welcomeExpirationDays),
      loyaltyAmount: Number(f.loyaltyAmount),
      loyaltyEveryBookings: Number(f.loyaltyEveryBookings),
      loyaltyExpirationDays: Number(f.loyaltyExpirationDays),
      isActive: f.isActive,
    }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['credit-rules'] }),
  })
  const set = (k: Exclude<keyof typeof f, 'isActive'>) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value })
  const step = rule.currency === 'COP' ? '1' : '0.01'

  return (
    <Modal title={`Reglas de créditos · ${rule.currency}`} onClose={onClose}>
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); m.mutate() }}>
        <div className="text-xs font-semibold uppercase tracking-wide text-slate-400">Bienvenida</div>
        <div className="grid grid-cols-2 gap-3">
          <Field label={`Monto (${rule.currency})`}><Input type="number" min="0" step={step} required value={f.welcomeAmount} onChange={set('welcomeAmount')} /></Field>
          <Field label="Vence en (días)"><Input type="number" min="1" step="1" required value={f.welcomeExpirationDays} onChange={set('welcomeExpirationDays')} /></Field>
        </div>
        <div className="text-xs font-semibold uppercase tracking-wide text-slate-400">Fidelidad</div>
        <div className="grid grid-cols-3 gap-3">
          <Field label={`Monto (${rule.currency})`}><Input type="number" min="0" step={step} required value={f.loyaltyAmount} onChange={set('loyaltyAmount')} /></Field>
          <Field label="Cada (reservas)"><Input type="number" min="1" step="1" required value={f.loyaltyEveryBookings} onChange={set('loyaltyEveryBookings')} /></Field>
          <Field label="Vence en (días)"><Input type="number" min="1" step="1" required value={f.loyaltyExpirationDays} onChange={set('loyaltyExpirationDays')} /></Field>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={f.isActive} onChange={(e) => setF({ ...f, isActive: e.target.checked })} /> Regla activa
        </label>
        {!f.isActive && rule.isActive && (
          <p className="text-xs text-amber-700">Sin regla activa la moneda deja de estar soportada: no se podrá depositar en ella.</p>
        )}
        <ErrorBox error={m.error} />
        {m.isSuccess && <SuccessBox>Regla guardada.</SuccessBox>}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>Cerrar</Button>
          <Button type="submit" disabled={m.isPending}>{m.isPending ? 'Guardando…' : 'Guardar'}</Button>
        </div>
      </form>
    </Modal>
  )
}
