import { createClient as createAdminClient } from '@supabase/supabase-js'
import { getUserRole } from '@/lib/auth/getRole'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import DashboardNav from '../DashboardNav'
import InformationsForm from './InformationsForm'
import { compterNonLusPharmacie } from '@/lib/messages/nonLus'
import { horairesSontConfigures } from '@/lib/pharmacie/onboarding'
import Icon from '@/components/pharma/Icon'

export const dynamic = 'force-dynamic'

const supabaseAdmin = createAdminClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

export default async function InformationsPage() {
  const role = await getUserRole()
  if (!role || role.role !== 'pharmacie') redirect('/connexion')

  const { data: pharmacie } = await supabaseAdmin
    .from('pharmacies')
    .select('garde_seule')
    .eq('id', role.id)
    .single()

  if (pharmacie?.garde_seule || !(await horairesSontConfigures(role.id))) {
    redirect('/dashboard-pharmacie/parametres')
  }

  const nbNonLus = await compterNonLusPharmacie(role.id)

  const { data } = await supabaseAdmin
    .from('infos_pharmacie')
    .select('id, contenu, date_debut, date_fin, active, created_at')
    .eq('pharmacie_id', role.id)
    .order('created_at', { ascending: false })

  return (
    <DashboardNav actif="informations" nbNonLus={nbNonLus}>
      <Link href="/dashboard-pharmacie/parametres" className="ds-back">
        <Icon name="chevronLeft" />
        Paramètres
      </Link>
      <div className="ds-dtop">
        <h1>Infos supplémentaires</h1>
        <a href="/dashboard-pharmacie/aide#infos-supplementaires" className="ds-mut" style={{ fontSize: 13 }}>
          Aide
        </a>
      </div>
      <InformationsForm pharmacieId={role.id} infos={data ?? []} />
    </DashboardNav>
  )
}
