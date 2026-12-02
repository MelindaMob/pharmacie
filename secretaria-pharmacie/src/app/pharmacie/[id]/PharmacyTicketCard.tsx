import Logo from '@/components/Logo'
import Icon from '@/components/pharma/Icon'
import { formaterTelephoneFr, lienTel } from '@/lib/format/telephone'

const JOURS_ORDRE = [
  ['lundi', 'Lun'],
  ['mardi', 'Mar'],
  ['mercredi', 'Mer'],
  ['jeudi', 'Jeu'],
  ['vendredi', 'Ven'],
  ['samedi', 'Sam'],
  ['dimanche', 'Dim'],
] as const

type Plage = { debut: string; fin: string }

/** Nouveau format : tableau de plages ; ancien : un seul {debut, fin}. */
function versPlages(valeur: unknown): Plage[] {
  if (!valeur) return []
  if (Array.isArray(valeur)) {
    return valeur.filter(
      (p): p is Plage =>
        !!p && typeof p === 'object' && typeof p.debut === 'string' && typeof p.fin === 'string'
    )
  }
  if (typeof valeur === 'object' && valeur !== null && 'debut' in valeur && 'fin' in valeur) {
    const p = valeur as Plage
    if (typeof p.debut === 'string' && typeof p.fin === 'string') return [p]
  }
  return []
}

function libellePlage(p: Plage) {
  return `${p.debut.slice(0, 5)} – ${p.fin.slice(0, 5)}`
}

export default function PharmacyTicketCard({
  nom,
  adresse,
  telephone,
  horaires,
}: {
  nom: string
  adresse: string
  telephone: string
  horaires: Record<string, unknown> | null
}) {
  const telAffiche = formaterTelephoneFr(telephone) || telephone

  return (
    <div className="ui-panel p-5 sm:p-6">
      <div className="mb-4">
        <Logo className="h-7 w-auto" href={null} />
      </div>
      <h1 className="text-[26px] leading-tight mb-2">{nom}</h1>
      <div>
        {adresse ? (
          <p className="text-sm text-[var(--color-ink-soft)] leading-relaxed mb-3">{adresse}</p>
        ) : null}

        {telephone ? (
          <a
            href={lienTel(telephone)}
            className="inline-flex items-center gap-2 font-bold tabular-nums text-[var(--color-ink)] mb-4"
          >
            <Icon name="phone" size={18} />
            {telAffiche}
          </a>
        ) : null}

        {horaires && Object.keys(horaires).length > 0 && (
          <div className="pt-4 border-t border-[var(--color-line)]">
            <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-ink-soft)] mb-2">
              Horaires
            </p>
            <div className="space-y-1 text-sm tabular-nums">
              {JOURS_ORDRE.map(([key, label]) => {
                const plages = versPlages(horaires[key])
                const ouvert = plages.length > 0
                return (
                  <div key={key} className="flex justify-between gap-3">
                    <span className="text-[var(--color-ink-soft)] font-bold">{label}</span>
                    <span className={`text-right ${ouvert ? 'text-[var(--color-ink)]' : 'text-[var(--color-ink-soft)]'}`}>
                      {ouvert ? plages.map(libellePlage).join(' · ') : 'Fermé'}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
