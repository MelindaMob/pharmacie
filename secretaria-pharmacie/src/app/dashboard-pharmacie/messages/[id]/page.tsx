import { createClient } from '@/lib/supabase/server'
import { getUserRole } from '@/lib/auth/getRole'
import { redirect, notFound } from 'next/navigation'
import Messagerie from '@/components/Messagerie'
import DashboardNav from '../../DashboardNav'
import Link from 'next/link'
import Icon from '@/components/pharma/Icon'
import { compterNonLusPharmacie } from '@/lib/messages/nonLus'
import { formatCreneauFr } from '@/lib/pharmacie/statutOuverture'
import { unwrapEmbed } from '@/lib/supabase/unwrap'
import { horairesSontConfigures } from '@/lib/pharmacie/onboarding'

export const dynamic = 'force-dynamic'

export default async function ConversationPharmaciePage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const role = await getUserRole()
  if (!role || role.role !== 'pharmacie') redirect('/connexion')

  if (!(await horairesSontConfigures(role.id))) {
    redirect('/dashboard-pharmacie/parametres')
  }

  const supabase = await createClient()

  const { data: reservation } = await supabase
    .from('reservations')
    .select('id, client_nom, creneaux(debut, pharmacie_id)')
    .eq('id', id)
    .single()

  if (!reservation) notFound()

  const creneau = unwrapEmbed<{ debut: string; pharmacie_id: string }>(reservation.creneaux)
  if (!creneau || creneau.pharmacie_id !== role.id) notFound()

  const nbNonLus = await compterNonLusPharmacie(role.id)

  return (
    <DashboardNav actif="messages" nbNonLus={nbNonLus}>
      <div>
        <Link href="/dashboard-pharmacie/messages?onglet=tchats" className="ds-back">
          <Icon name="chevronLeft" />
          Tchats
        </Link>
        <h2>Discussion avec {reservation.client_nom}</h2>
        <p className="ds-mut" style={{ fontSize: 13, marginBottom: 8 }}>
          Rendez-vous du {formatCreneauFr(creneau.debut)}
        </p>
        <Messagerie reservationId={reservation.id} role="pharmacie" theme="ds" />
      </div>
    </DashboardNav>
  )
}
