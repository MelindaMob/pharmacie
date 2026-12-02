import { createClient } from '@/lib/supabase/server'
import { getUserRole } from '@/lib/auth/getRole'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import AdminNav from './AdminNav'

export const dynamic = 'force-dynamic'

const LABELS_CANAL: Record<string, { label: string; couleur: string }> = {
  web: { label: 'En ligne', couleur: 'var(--color-sky)' },
  vocal: { label: 'Vocal (Paul)', couleur: 'var(--color-lilac)' },
  manuel: { label: 'Manuel', couleur: 'var(--color-yellow)' },
}

export default async function AdminPage() {
  const role = await getUserRole()
  if (!role || role.role !== 'admin') redirect('/connexion')

  const supabase = await createClient()

  const [
    { count: nbPharmacies },
    { count: nbGroupements },
    { count: nbReservations },
    { count: nbDemandesNouvelles },
    { count: nbDemandes },
    { data: statsCanal },
  ] = await Promise.all([
    supabase.from('pharmacies').select('*', { count: 'exact', head: true }),
    supabase.from('groupements').select('*', { count: 'exact', head: true }),
    supabase.from('reservations').select('*', { count: 'exact', head: true }).eq('statut', 'confirme'),
    supabase
      .from('demandes_contact')
      .select('*', { count: 'exact', head: true })
      .eq('statut', 'nouveau'),
    supabase.from('demandes_contact').select('*', { count: 'exact', head: true }),
    supabase.from('reservations').select('canal').eq('statut', 'confirme'),
  ])

  const compteursCanal = (statsCanal ?? []).reduce(
    (acc: Record<string, number>, r) => {
      const key = r.canal ?? 'web'
      acc[key] = (acc[key] ?? 0) + 1
      return acc
    },
    {} as Record<string, number>
  )

  const cartes = [
    {
      label: 'Pharmacies',
      value: nbPharmacies ?? 0,
      href: '/admin/pharmacies',
      couleur: 'var(--color-sky)',
    },
    {
      label: 'Groupements',
      value: nbGroupements ?? 0,
      href: '/admin/groupements',
      couleur: 'var(--color-lilac)',
    },
    {
      label: 'RDV confirmés',
      value: nbReservations ?? 0,
      href: '/admin/pharmacies',
      couleur: 'var(--color-mint)',
    },
    {
      label: 'Demandes',
      value: nbDemandes ?? 0,
      hint:
        nbDemandesNouvelles && nbDemandesNouvelles > 0
          ? `${nbDemandesNouvelles} nouvelle${nbDemandesNouvelles > 1 ? 's' : ''}`
          : undefined,
      href: '/admin/demandes',
      couleur: 'var(--color-yellow)',
    },
  ]

  const cartesCanal = (['web', 'vocal', 'manuel'] as const).map((canal) => ({
    ...LABELS_CANAL[canal],
    value: compteursCanal[canal] ?? 0,
  }))

  return (
    <AdminNav actif="accueil" nbDemandesNouvelles={nbDemandesNouvelles ?? 0}>
      <h1 className="text-[32px] text-[var(--color-ink)] mb-6">Back-office</h1>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6">
        {cartes.map((c) => (
          <Link
            key={c.label}
            href={c.href}
            className="rounded-[22px] p-4 min-h-[110px] flex flex-col justify-between"
            style={{ background: c.couleur }}
          >
            <p className="text-sm font-bold text-[var(--color-ink)]/70">{c.label}</p>
            <p className="text-3xl font-extrabold text-[var(--color-ink)] mt-1">{c.value}</p>
            {c.hint ? (
              <p className="text-xs font-bold text-[var(--color-ink)] mt-1">{c.hint}</p>
            ) : null}
          </Link>
        ))}
      </div>

      <h2 className="text-sm font-bold text-[var(--color-ink-soft)] mb-3">
        RDV confirmés par canal
      </h2>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        {cartesCanal.map((c) => (
          <div key={c.label} className="rounded-[22px] p-4" style={{ background: c.couleur }}>
            <p className="text-sm font-bold text-[var(--color-ink)]/70">{c.label}</p>
            <p className="text-3xl font-extrabold text-[var(--color-ink)] mt-1">{c.value}</p>
          </div>
        ))}
      </div>
    </AdminNav>
  )
}
