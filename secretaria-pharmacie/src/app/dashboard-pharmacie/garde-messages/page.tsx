import { createClient as createAdminClient } from '@supabase/supabase-js'
import { getUserRole } from '@/lib/auth/getRole'
import { redirect } from 'next/navigation'
import DashboardNav from '../DashboardNav'
import MessagesGardeList, { type MessageGarde } from './MessagesGardeList'
import RetentionGarde from './RetentionGarde'
import GardeForm from '../parametres/GardeForm'
import { compterNonLusPharmacie } from '@/lib/messages/nonLus'

export const dynamic = 'force-dynamic'

const supabaseAdmin = createAdminClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

export default async function MessagesGardePage() {
  const role = await getUserRole()
  if (!role || role.role !== 'pharmacie') redirect('/connexion')

  await supabaseAdmin.rpc('purger_messages_garde', { p_pharmacie_id: role.id })

  const [nbNonLus, { data }, { data: pharmacie }, { data: gardesData }] = await Promise.all([
    compterNonLusPharmacie(role.id),
    supabaseAdmin
      .from('messages_garde')
      .select(
        'id, created_at, priorite, appelant_type, demandeur_nom, patient_nom, telephone, age_patient, ordonnance, medicament, categorie, type_delivrance, traitement_restant, motif, patient_a_risque, delai_souhaite, resume, traite'
      )
      .eq('pharmacie_id', role.id)
      .order('created_at', { ascending: false })
      .limit(200),
    supabaseAdmin
      .from('pharmacies')
      .select('garde_retention_heures, numero_garde')
      .eq('id', role.id)
      .single(),
    supabaseAdmin
      .from('gardes_periodes')
      .select('id, debut, fin')
      .eq('pharmacie_id', role.id)
      .gt('fin', new Date().toISOString()),
  ])

  return (
    <DashboardNav actif="garde" nbNonLus={nbNonLus}>
      <div className="ds-dtop">
        <h1>Garde</h1>
      </div>
      <GardeForm
        pharmacieId={role.id}
        numeroGarde={pharmacie?.numero_garde ?? null}
        periodes={gardesData ?? []}
      />
      <h2 style={{ margin: '26px 0 8px' }}>Appels reçus pendant la garde</h2>
      <p className="ds-mut" style={{ margin: '0 0 14px', maxWidth: '60ch' }}>
        Résumé écrit de chaque appel reçu pendant la garde, à rappeler si vous le jugez nécessaire.
      </p>
      <RetentionGarde valeur={pharmacie?.garde_retention_heures ?? 48} />
      <MessagesGardeList messages={(data ?? []) as MessageGarde[]} />
    </DashboardNav>
  )
}
