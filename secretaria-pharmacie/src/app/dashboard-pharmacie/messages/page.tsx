import { createClient as createAdminClient } from '@supabase/supabase-js'
import { getUserRole } from '@/lib/auth/getRole'
import { redirect } from 'next/navigation'
import ListeConversations from '@/components/ListeConversations'
import DashboardNav from '../DashboardNav'
import AppelsList, { type MessageAppel } from '../appels/AppelsList'
import MessagesOnglets from './MessagesOnglets'
import { compterNonLusPharmacie } from '@/lib/messages/nonLus'
import { unwrapEmbed } from '@/lib/supabase/unwrap'
import { horairesSontConfigures } from '@/lib/pharmacie/onboarding'

export const dynamic = 'force-dynamic'

export default async function MessagesPharmaciePage({
  searchParams,
}: {
  searchParams: Promise<{ onglet?: string }>
}) {
  const role = await getUserRole()
  if (!role || role.role !== 'pharmacie') redirect('/connexion')

  if (!(await horairesSontConfigures(role.id))) {
    redirect('/dashboard-pharmacie/parametres')
  }

  const { onglet: ongletBrut } = await searchParams
  const onglet = ongletBrut === 'tchats' ? 'tchats' : 'recus'

  const supabaseAdmin = createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )

  await supabaseAdmin.rpc('purger_messages_appels')

  const [{ data: reservationsBrutes }, nbNonLus, { data: appels }] = await Promise.all([
    supabaseAdmin
      .from('reservations')
      .select(
        'id, client_nom, token_gestion, creneaux!inner(debut, pharmacie_id), messages(contenu, created_at, expediteur)'
      )
      .eq('creneaux.pharmacie_id', role.id)
      .order('created_at', { ascending: false }),
    compterNonLusPharmacie(role.id),
    supabaseAdmin
      .from('messages_appels')
      .select('id, created_at, categorie, demandeur_nom, organisme, telephone, resume, traite')
      .eq('pharmacie_id', role.id)
      .order('created_at', { ascending: false })
      .limit(300),
  ])

  const reservations = (reservationsBrutes ?? []).map((r) => ({
    id: r.id,
    client_nom: r.client_nom,
    token_gestion: r.token_gestion,
    creneaux: unwrapEmbed<{ debut: string }>(r.creneaux),
    messages: r.messages ?? [],
  }))

  return (
    <DashboardNav actif="messages" nbNonLus={nbNonLus}>
      <MessagesOnglets
        onglet={onglet}
        nbNonLus={nbNonLus}
        tchats={
          <div className="ds-conv-list">
            <ListeConversations reservations={reservations} role="pharmacie" />
          </div>
        }
        recus={
          <>
            <p className="ds-mut" style={{ margin: '0 0 14px', maxWidth: '60ch' }}>
              Messages laissés à l&apos;assistant vocal (démarchage, professionnels de santé, autres
              demandes). Vous décidez de rappeler ou non. Effacés automatiquement après 30 jours.
            </p>
            <AppelsList messages={(appels ?? []) as MessageAppel[]} />
          </>
        }
      />
    </DashboardNav>
  )
}
