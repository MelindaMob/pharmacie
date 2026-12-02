import { createClient as createAdminClient } from '@supabase/supabase-js'
import { getUserRole } from '@/lib/auth/getRole'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { format, startOfDay, endOfDay, formatDistanceToNow } from 'date-fns'
import { fr } from 'date-fns/locale'
import { toZonedTime, fromZonedTime } from 'date-fns-tz'
import DashboardNav from './DashboardNav'
import Icon from '@/components/pharma/Icon'
import { compterNonLusPharmacie } from '@/lib/messages/nonLus'
import { unwrapEmbed } from '@/lib/supabase/unwrap'
import { horairesSontConfigures } from '@/lib/pharmacie/onboarding'
import { formatHeureParis, resumeOuvertureAujourdhui } from '@/lib/pharmacie/statutOuverture'
import { formaterTelephoneFr, lienTel } from '@/lib/format/telephone'

export const dynamic = 'force-dynamic'

const TZ = 'Europe/Paris'

const supabaseAdmin = createAdminClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

function initiale(nom: string) {
  const sansTitre = nom.replace(/^(Mme|M\.|Dr)\s+/i, '')
  return (sansTitre[0] ?? '?').toUpperCase()
}

export default async function AccueilPharmaciePage() {
  const role = await getUserRole()
  if (!role || role.role !== 'pharmacie') redirect('/connexion')

  const { data: pharmacie } = await supabaseAdmin
    .from('pharmacies')
    .select('nom, garde_seule, horaires_ouverture')
    .eq('id', role.id)
    .maybeSingle()

  if (pharmacie?.garde_seule) redirect('/dashboard-pharmacie/garde-messages')
  if (!(await horairesSontConfigures(role.id))) {
    redirect('/dashboard-pharmacie/parametres')
  }

  const maintenantParis = toZonedTime(new Date(), TZ)
  const debutJour = fromZonedTime(startOfDay(maintenantParis), TZ).toISOString()
  const finJour = fromZonedTime(endOfDay(maintenantParis), TZ).toISOString()
  const maintenantIso = new Date().toISOString()

  const [
    { data: rdvsJour },
    nbNonLus,
    { count: nbAppelsNonTraites },
    { data: appels },
    { data: prochaineGarde },
    { data: exceptions },
  ] = await Promise.all([
    supabaseAdmin
      .from('reservations')
      .select('id, client_nom, client_telephone, statut, creneaux!inner(debut, pharmacie_id, types_rdv(nom))')
      .eq('creneaux.pharmacie_id', role.id)
      .eq('statut', 'confirme')
      .gte('creneaux.debut', debutJour)
      .lte('creneaux.debut', finJour)
      .order('creneaux.debut', { ascending: true })
      .limit(50),
    compterNonLusPharmacie(role.id),
    supabaseAdmin
      .from('messages_appels')
      .select('id', { count: 'exact', head: true })
      .eq('pharmacie_id', role.id)
      .eq('traite', false),
    supabaseAdmin
      .from('messages_appels')
      .select('id, created_at, demandeur_nom, organisme, telephone, resume, traite')
      .eq('pharmacie_id', role.id)
      .eq('traite', false)
      .order('created_at', { ascending: false })
      .limit(3),
    supabaseAdmin
      .from('gardes_periodes')
      .select('debut, fin')
      .eq('pharmacie_id', role.id)
      .gt('fin', maintenantIso)
      .order('debut', { ascending: true })
      .limit(1)
      .maybeSingle(),
    supabaseAdmin
      .from('horaires_exceptionnels')
      .select('date, ferme, horaires_speciaux')
      .eq('pharmacie_id', role.id)
      .eq('date', format(maintenantParis, 'yyyy-MM-dd')),
  ])

  const rdvs = (rdvsJour ?? []).map((r) => {
    const creneau = unwrapEmbed<{ debut: string; types_rdv: unknown }>(r.creneaux)
    const type = unwrapEmbed<{ nom: string }>(creneau?.types_rdv)
    return {
      nom: r.client_nom as string,
      telephone: r.client_telephone as string,
      debut: creneau?.debut ?? '',
      motif: type?.nom ?? '',
    }
  }).filter((r) => r.debut)

  const prochain = rdvs.find((r) => new Date(r.debut).getTime() > Date.parse(maintenantIso))
  const ouverture = resumeOuvertureAujourdhui(
    pharmacie?.horaires_ouverture as Record<string, unknown> | null,
    exceptions ?? []
  )
  const aTraiter = (nbNonLus ?? 0) + (nbAppelsNonTraites ?? 0)
  const gardeTuile = prochaineGarde?.debut
    ? `Prochaine : ${format(toZonedTime(new Date(prochaineGarde.debut), TZ), 'd MMM', { locale: fr })}`
    : 'Aucune programmée'

  const dernierAppel = appels?.[0]

  return (
    <DashboardNav actif="accueil" nbNonLus={nbNonLus}>
      <div className="ds-dtop" style={{ marginBottom: 12 }}>
        <div>
          <div className="ds-mut">Bonjour l&apos;équipe</div>
          <h1>{pharmacie?.nom ?? 'Pharmacie'}</h1>
        </div>
        <span className="ds-pill" style={{ background: ouverture.ouvert ? 'var(--ds-mint)' : 'var(--ds-lilac)' }}>
          <span
            style={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              background: ouverture.ouvert ? 'var(--ds-teal)' : 'var(--ds-ink2)',
            }}
          />
          {ouverture.libelle}
        </span>
      </div>

      <div className="ds-home-grid">
        <div>
          <Link href="/dashboard-pharmacie/agenda" className="ds-hero">
            <span className="ds-sec" style={{ color: '#fff' }}>
              Aujourd&apos;hui
            </span>
            <div className="ds-hero__big">
              {rdvs.length} rendez-vous
            </div>
            <div>
              {prochain
                ? `Prochain à ${formatHeureParis(prochain.debut)} · ${prochain.motif}`
                : 'Journée terminée'}
            </div>
          </Link>

          <h2 style={{ margin: '20px 0 12px' }}>Vos modules</h2>
          <div className="ds-tiles">
            <Link href="/dashboard-pharmacie/agenda" className="ds-tile ds-tile--yellow">
              <Icon name="calendar" size={30} />
              <div>
                <b>Calendrier</b>
                <small>{rdvs.length} aujourd&apos;hui</small>
              </div>
            </Link>
            <Link href="/dashboard-pharmacie/messages" className="ds-tile ds-tile--coral">
              <Icon name="message" size={30} />
              <div>
                <b>Messages</b>
                <small>{aTraiter} à traiter</small>
              </div>
            </Link>
            <Link href="/dashboard-pharmacie/garde-messages" className="ds-tile ds-tile--indigo">
              <Icon name="moon" size={30} />
              <div>
                <b>Garde</b>
                <small>{gardeTuile}</small>
              </div>
            </Link>
            <Link href="/dashboard-pharmacie/manquants" className="ds-tile ds-tile--mint">
              <Icon name="box" size={30} />
              <div>
                <b>Manquants</b>
                <small>Ajouter et suivre</small>
              </div>
            </Link>
            <Link href="/dashboard-pharmacie/parametres" className="ds-tile ds-tile--sky">
              <Icon name="settings" size={30} />
              <div>
                <b>Paramètres</b>
                <small>Horaires, équipe, motifs</small>
              </div>
            </Link>
          </div>
        </div>

        <div className="ds-desk ds-home-side">
          <section className="ds-card" style={{ padding: 18 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4, alignItems: 'center' }}>
              <h2>À rappeler</h2>
              <Link href="/dashboard-pharmacie/messages?onglet=recus" className="ds-btn ds-btn--ghost" style={{ padding: '7px 12px', minHeight: 36 }}>
                Tout voir
              </Link>
            </div>
            {(appels ?? []).length === 0 ? (
              <p className="ds-mut">Tout est traité.</p>
            ) : (
              (appels ?? []).map((m) => (
                <div key={m.id} className="ds-row-sep" style={{ borderTop: '1px solid var(--ds-line)' }}>
                  <span className="ds-av">{initiale(m.demandeur_nom || '?')}</span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                      <b>{m.demandeur_nom || 'Appelant'}</b>
                      <span className="ds-mut" style={{ fontSize: 12, whiteSpace: 'nowrap' }}>
                        {formatDistanceToNow(new Date(m.created_at), { addSuffix: true, locale: fr })}
                      </span>
                    </div>
                    {m.telephone && (
                      <a href={lienTel(m.telephone)} className="ds-tel">
                        {formaterTelephoneFr(m.telephone)}
                      </a>
                    )}
                    <div className="ds-mut" style={{ fontSize: 14 }}>
                      {m.resume}
                    </div>
                  </div>
                </div>
              ))
            )}
          </section>

          <section className="ds-card" style={{ padding: 18 }}>
            <h2 style={{ marginBottom: 4 }}>Rendez-vous du jour</h2>
            {rdvs.length === 0 ? (
              <p className="ds-mut">Aucun rendez-vous aujourd&apos;hui.</p>
            ) : (
              rdvs.map((r) => (
                <div key={`${r.debut}-${r.nom}`} className="ds-row-sep">
                  <b className="ds-tn" style={{ width: 50 }}>
                    {formatHeureParis(r.debut)}
                  </b>
                  <div style={{ flex: 1 }}>
                    <b>{r.nom}</b>
                    <div className="ds-mut" style={{ fontSize: 14 }}>
                      {r.motif}
                    </div>
                    {r.telephone && (
                      <a href={lienTel(r.telephone)} className="ds-tel" style={{ fontSize: 14 }}>
                        {formaterTelephoneFr(r.telephone)}
                      </a>
                    )}
                  </div>
                </div>
              ))
            )}
          </section>
        </div>

        {dernierAppel ? (
          <Link
            href="/dashboard-pharmacie/messages?onglet=recus"
            className="ds-card ds-msgmini"
          >
            <span className="ds-av">L</span>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: '#4B3BC4' }}>
                Dernier message reçu
              </div>
              <div style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {dernierAppel.demandeur_nom || 'Appelant'}
                {dernierAppel.telephone ? ` · ${formaterTelephoneFr(dernierAppel.telephone)}` : ''}
              </div>
            </div>
          </Link>
        ) : null}
      </div>
    </DashboardNav>
  )
}
