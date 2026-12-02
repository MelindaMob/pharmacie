import { createClient } from '@/lib/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import PharmacieShell, { type PharmaTab } from './PharmacieShell'
import type { IconName } from '@/components/pharma/Icon'

export default async function DashboardNav({
  actif,
  nbNonLus = 0,
  bloque = false,
  children,
}: {
  actif:
    | 'accueil'
    | 'calendrier'
    | 'parametres'
    | 'messages'
    | 'manquants'
    | 'informations'
    | 'garde'
    | 'appels'
    | 'aide'
  nbNonLus?: number
  /** true tant que les horaires ne sont pas configurés : grise tous les onglets sauf Paramètres et Aide. */
  bloque?: boolean
  children: React.ReactNode
}) {
  let gardeSeule = false
  let nomPharmacie = ''
  let badgeMessages = nbNonLus
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (user) {
      const { data } = await supabase
        .from('pharmacies')
        .select('id, garde_seule, nom')
        .eq('auth_user_id', user.id)
        .maybeSingle()
      gardeSeule = !!data?.garde_seule
      nomPharmacie = data?.nom ?? ''
      if (data?.id) {
        const admin = createAdminClient(
          process.env.NEXT_PUBLIC_SUPABASE_URL!,
          process.env.SUPABASE_SERVICE_ROLE_KEY!
        )
        const { count } = await admin
          .from('messages_appels')
          .select('id', { count: 'exact', head: true })
          .eq('pharmacie_id', data.id)
          .eq('traite', false)
        badgeMessages = nbNonLus + (count ?? 0)
      }
    }
  } catch {
    gardeSeule = false
  }

  const navActif =
    actif === 'appels' || actif === 'messages'
      ? 'messages'
      : actif === 'informations' || actif === 'aide' || actif === 'parametres'
        ? 'parametres'
        : actif === 'calendrier'
          ? 'calendrier'
          : actif === 'garde'
            ? 'garde'
            : actif === 'manquants'
              ? 'manquants'
              : 'accueil'

  const tousLesOnglets: (PharmaTab & { keysVisibles?: string[] })[] = [
    {
      key: 'accueil',
      label: 'Accueil',
      href: '/dashboard-pharmacie',
      icon: 'home' as IconName,
    },
    {
      key: 'calendrier',
      label: 'Calendrier',
      labelCourt: 'Agenda',
      href: '/dashboard-pharmacie/agenda',
      icon: 'calendar' as IconName,
    },
    {
      key: 'garde',
      label: 'Garde',
      href: '/dashboard-pharmacie/garde-messages',
      icon: 'moon' as IconName,
    },
    {
      key: 'messages',
      label: 'Messages',
      href: '/dashboard-pharmacie/messages',
      icon: 'message' as IconName,
      badge: badgeMessages,
    },
    {
      key: 'manquants',
      label: 'Manquants',
      href: '/dashboard-pharmacie/manquants',
      icon: 'box' as IconName,
    },
    {
      key: 'parametres',
      label: 'Paramètres',
      href: '/dashboard-pharmacie/parametres',
      icon: 'settings' as IconName,
    },
  ]

  const tabs = tousLesOnglets
    .filter((tab) => !gardeSeule || ['garde', 'parametres'].includes(tab.key))
    .map((tab) => ({
      ...tab,
      disabled: bloque && tab.key !== 'parametres',
    }))

  return (
    <PharmacieShell tabs={tabs} actif={navActif} nomPharmacie={nomPharmacie}>
      {children}
    </PharmacieShell>
  )
}
