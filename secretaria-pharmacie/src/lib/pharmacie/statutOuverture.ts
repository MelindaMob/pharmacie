import { format } from 'date-fns'
import { fr } from 'date-fns/locale'
import { toZonedTime } from 'date-fns-tz'

type Plage = { debut: string; fin: string }

const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'] as const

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

function minutes(hhmm: string) {
  const [h, m] = hhmm.slice(0, 5).split(':').map(Number)
  return h * 60 + m
}

function libelleHeure(hhmm: string) {
  const [h, m] = hhmm.slice(0, 5).split(':')
  return `${Number(h)}h${m}`
}

export function resumeOuvertureAujourdhui(
  horaires: Record<string, unknown> | null | undefined,
  exceptions: { date: string; ferme: boolean; horaires_speciaux?: unknown }[]
): { ouvert: boolean; libelle: string } {
  const now = toZonedTime(new Date(), 'Europe/Paris')
  const dateStr = format(now, 'yyyy-MM-dd')
  const exception = exceptions.find((e) => e.date === dateStr)
  if (exception?.ferme) return { ouvert: false, libelle: 'Fermée aujourd’hui' }

  const jour = JOURS[now.getDay()]
  const plages = exception?.horaires_speciaux
    ? versPlages(exception.horaires_speciaux)
    : versPlages(horaires?.[jour])
  if (plages.length === 0) return { ouvert: false, libelle: 'Fermée aujourd’hui' }

  const maintenant = now.getHours() * 60 + now.getMinutes()
  const plageEnCours = plages.find((p) => maintenant >= minutes(p.debut) && maintenant < minutes(p.fin))
  if (plageEnCours) {
    return { ouvert: true, libelle: `Ouverte jusqu’à ${libelleHeure(plageEnCours.fin)}` }
  }
  const prochaine = plages.find((p) => maintenant < minutes(p.debut))
  if (prochaine) {
    return { ouvert: false, libelle: `Ouvre à ${libelleHeure(prochaine.debut)}` }
  }
  return { ouvert: false, libelle: 'Fermée aujourd’hui' }
}

export function formatHeureParis(iso: string) {
  const d = toZonedTime(new Date(iso), 'Europe/Paris')
  return `${d.getHours()}h${String(d.getMinutes()).padStart(2, '0')}`
}

export function formatCreneauFr(isoOuDate: string | Date) {
  const d = typeof isoOuDate === 'string' ? new Date(isoOuDate) : isoOuDate
  return format(d, "EEEE d MMMM 'à' H'h'mm", { locale: fr })
}

export function formatHeureCourte(isoOuDate: string | Date) {
  const d = typeof isoOuDate === 'string' ? new Date(isoOuDate) : isoOuDate
  return format(d, "H'h'mm")
}
