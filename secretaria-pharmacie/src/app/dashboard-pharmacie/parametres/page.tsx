import { createClient as createAdminClient } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'
import { getUserRole } from '@/lib/auth/getRole'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import DashboardNav from '../DashboardNav'
import HorairesForm from '../HorairesForm'
import HorairesExceptionnelsForm from './HorairesExceptionnelsForm'
import CoordonneesForm from './CoordonneesForm'
import EquipeForm from '../EquipeForm'
import TypesRdvForm from '../TypesRdvForm'
import ServicesForm from '../informations/ServicesForm'
import { compterNonLusPharmacie } from '@/lib/messages/nonLus'
import { auMoinsUnJourOuvert } from '@/lib/pharmacie/onboarding'
import Icon, { type IconName } from '@/components/pharma/Icon'

export const dynamic = 'force-dynamic'

// Tables à RLS sans policy (types_rdv_horaires, types_rdv_exceptions, gardes_periodes) :
// lues ici côté serveur avec la clé service role, toujours filtrées par la pharmacie connectée.
const supabaseAdmin = createAdminClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

const SECTIONS: {
  id: string
  label: string
  desc: string
  icon: IconName
  couleur: string
  href?: string
  gardeSeule?: boolean
}[] = [
  { id: 'coord', label: 'Coordonnées', desc: 'Adresse et téléphone de la pharmacie', icon: 'pharmacie', couleur: 'var(--ds-sky)', gardeSeule: true },
  { id: 'horaires', label: 'Horaires d’ouverture', desc: 'Plages du matin et de l’après-midi', icon: 'clock', couleur: 'var(--ds-yellow)' },
  { id: 'except', label: 'Fermetures et horaires exceptionnels', desc: 'Jours fériés, congés', icon: 'calendar', couleur: 'var(--ds-mint)' },
  { id: 'equipe', label: 'Équipe (agendas)', desc: 'Qui reçoit les patients', icon: 'users', couleur: 'var(--ds-coral)' },
  { id: 'types', label: 'Types de rendez-vous', desc: 'Durées, capacité, créneaux, équipe', icon: 'liste', couleur: 'var(--ds-sky)' },
  { id: 'services', label: 'Services sans rendez-vous', desc: 'Matériel médical, homéopathie, phyto…', icon: 'box', couleur: 'var(--ds-yellow)' },
  { id: 'infos', label: 'Infos supplémentaires', desc: 'Ce que Léa peut dire aux patients', icon: 'info', couleur: 'var(--ds-mint)', href: '/dashboard-pharmacie/informations' },
  { id: 'aide', label: 'Aide', desc: 'Ce que fait chaque section', icon: 'help', couleur: 'var(--ds-lilac)', href: '/dashboard-pharmacie/aide', gardeSeule: true },
]

export default async function ParametresPharmaciePage({
  searchParams,
}: {
  searchParams: Promise<{ section?: string }>
}) {
  const role = await getUserRole()
  if (!role || role.role !== 'pharmacie') redirect('/connexion')

  const supabase = await createClient()

  const { data: pharmacie } = await supabase
    .from('pharmacies')
    .select('horaires_ouverture, adresse, telephone, garde_seule, services_proposes')
    .eq('id', role.id)
    .single()

  const { data: catalogue } = await supabase
    .from('catalogue_types_rdv')
    .select('id, nom, categorie, duree_minutes_defaut')
    .order('categorie', { ascending: true })

  const { data: typesRdvData } = await supabase
    .from('types_rdv')
    .select('id, catalogue_id, duree_minutes, capacite, actif')
    .eq('pharmacie_id', role.id)
    .not('catalogue_id', 'is', null)

  const typeIds = (typesRdvData ?? []).map((t) => t.id)

  const [
    { data: fenetresData },
    { data: exceptionsData },
    { data: exceptions },
    { data: professionnelsData },
    { data: liensEquipeData },
    { data: horairesProsData },
  ] = await Promise.all([
      typeIds.length > 0
        ? supabaseAdmin
            .from('types_rdv_horaires')
            .select('id, type_rdv_id, jour, debut, fin')
            .in('type_rdv_id', typeIds)
        : Promise.resolve({ data: [] as { id: string; type_rdv_id: string; jour: string; debut: string; fin: string }[] }),
      typeIds.length > 0
        ? supabaseAdmin
            .from('types_rdv_exceptions')
            .select('id, type_rdv_id, date_debut, date_fin, ferme, debut, fin')
            .in('type_rdv_id', typeIds)
        : Promise.resolve({
            data: [] as {
              id: string
              type_rdv_id: string
              date_debut: string
              date_fin: string
              ferme: boolean
              debut: string | null
              fin: string | null
            }[],
          }),
      supabase
        .from('horaires_exceptionnels')
        .select('id, date, ferme, horaires_speciaux')
        .eq('pharmacie_id', role.id),
      supabaseAdmin
        .from('professionnels')
        .select('id, nom, actif')
        .eq('pharmacie_id', role.id)
        .order('created_at', { ascending: true }),
      typeIds.length > 0
        ? supabaseAdmin
            .from('types_rdv_professionnels')
            .select('type_rdv_id, professionnel_id')
            .in('type_rdv_id', typeIds)
        : Promise.resolve({ data: [] as { type_rdv_id: string; professionnel_id: string }[] }),
      supabaseAdmin
        .from('professionnels_horaires')
        .select('id, professionnel_id, jour, debut, fin, professionnels!inner(pharmacie_id)')
        .eq('professionnels.pharmacie_id', role.id),
    ])

  const horairesParPro: Record<string, { id: string; jour: string; debut: string; fin: string }[]> = {}
  for (const h of horairesProsData ?? []) {
    if (!horairesParPro[h.professionnel_id]) horairesParPro[h.professionnel_id] = []
    horairesParPro[h.professionnel_id].push({ id: h.id, jour: h.jour, debut: h.debut, fin: h.fin })
  }

  const equipeParTypeId: Record<string, string[]> = {}
  for (const l of liensEquipeData ?? []) {
    if (!equipeParTypeId[l.type_rdv_id]) equipeParTypeId[l.type_rdv_id] = []
    equipeParTypeId[l.type_rdv_id].push(l.professionnel_id)
  }

  const fenetresParTypeId: Record<string, { id: string; jour: string; debut: string; fin: string }[]> = {}
  for (const f of fenetresData ?? []) {
    if (!fenetresParTypeId[f.type_rdv_id]) fenetresParTypeId[f.type_rdv_id] = []
    fenetresParTypeId[f.type_rdv_id].push(f)
  }

  const exceptionsParTypeId: Record<
    string,
    { id: string; date_debut: string; date_fin: string; ferme: boolean; debut: string | null; fin: string | null }[]
  > = {}
  for (const e of exceptionsData ?? []) {
    if (!exceptionsParTypeId[e.type_rdv_id]) exceptionsParTypeId[e.type_rdv_id] = []
    exceptionsParTypeId[e.type_rdv_id].push(e)
  }

  const nbNonLus = await compterNonLusPharmacie(role.id)
  const { section } = await searchParams

  const gardeSeule = !!pharmacie?.garde_seule
  const bloque = !gardeSeule && !auMoinsUnJourOuvert(pharmacie?.horaires_ouverture)
  const sectionsVisibles = SECTIONS.filter((s) => !gardeSeule || s.gardeSeule)
  const pane = section && sectionsVisibles.some((s) => s.id === section) ? section : 'coord'

  return (
    <DashboardNav actif="parametres" nbNonLus={nbNonLus} bloque={bloque}>
      <div className="ds-dtop">
        <h1>Paramètres</h1>
      </div>
      {(!pharmacie?.adresse?.trim() || !pharmacie?.telephone?.trim()) && (
        <div className="ds-alert">
          Complétez votre adresse et votre téléphone : Léa les utilise au téléphone.
        </div>
      )}
      {bloque && (
        <div className="ds-alert">
          Configurez et enregistrez vos horaires d&apos;ouverture ci-dessous pour débloquer le
          reste du tableau de bord (calendrier, tchats, infos supplémentaires).
        </div>
      )}
      <div className={`ds-rg${section ? ' has-section' : ''}`}>
        <div className="ds-settings-list">
          {sectionsVisibles.map((s) => {
            const href = s.href ?? `/dashboard-pharmacie/parametres?section=${s.id}`
            const courant = !s.href && pane === s.id
            return (
              <Link
                key={s.id}
                href={href}
                className="ds-row-link"
                aria-current={courant ? 'true' : undefined}
              >
                <span className="ds-row-link__ico" style={{ background: s.couleur }}>
                  <Icon name={s.icon} />
                </span>
                <span style={{ flex: 1, minWidth: 0 }}>
                  <b style={{ display: 'block', fontSize: 16 }}>{s.label}</b>
                  <span className="ds-mut" style={{ fontSize: 13 }}>
                    {s.desc}
                  </span>
                </span>
                <Icon name="chevronRight" />
              </Link>
            )
          })}
        </div>
        <div className="ds-settings-pane">
          {section ? (
            <Link href="/dashboard-pharmacie/parametres" className="ds-back ds-back-params ds-mob">
              <Icon name="chevronLeft" />
              Paramètres
            </Link>
          ) : null}
          {pane === 'coord' && (
            <CoordonneesForm
              pharmacieId={role.id}
              adresseInitiale={pharmacie?.adresse ?? ''}
              telephoneInitial={pharmacie?.telephone ?? ''}
            />
          )}
          {!gardeSeule && pane === 'horaires' && (
            <HorairesForm
              pharmacieId={role.id}
              horairesInitiaux={pharmacie?.horaires_ouverture ?? {}}
            />
          )}
          {!gardeSeule && pane === 'except' && (
            <HorairesExceptionnelsForm pharmacieId={role.id} exceptions={exceptions ?? []} />
          )}
          {!gardeSeule && pane === 'equipe' && (
            <EquipeForm
              pharmacieId={role.id}
              professionnels={professionnelsData ?? []}
              horairesParPro={horairesParPro}
            />
          )}
          {!gardeSeule && pane === 'types' && (
            <TypesRdvForm
              pharmacieId={role.id}
              catalogue={catalogue ?? []}
              typesRdv={(typesRdvData ?? []).filter((t) => t.catalogue_id != null) as {
                id: string
                catalogue_id: string
                duree_minutes: number
                capacite: number
                actif: boolean
              }[]}
              fenetresParTypeId={fenetresParTypeId}
              exceptionsParTypeId={exceptionsParTypeId}
              equipe={professionnelsData ?? []}
              equipeParTypeId={equipeParTypeId}
            />
          )}
          {!gardeSeule && pane === 'services' && (
            <ServicesForm
              pharmacieId={role.id}
              servicesInitiaux={
                Array.isArray(pharmacie?.services_proposes)
                  ? (pharmacie.services_proposes as string[])
                  : []
              }
            />
          )}
        </div>
      </div>
    </DashboardNav>
  )
}
