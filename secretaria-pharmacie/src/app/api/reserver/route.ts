import { createClient } from '@supabase/supabase-js'
import { format } from 'date-fns'
import { toZonedTime } from 'date-fns-tz'
import { NextRequest, NextResponse } from 'next/server'
import { getUserRole } from '@/lib/auth/getRole'
import { lienGestionRdv, smsConfirmation } from '@/lib/messaging/contenus'
import { nomPharmacieAffiche } from '@/lib/pharmacie/nomAffiche'
import { envoyerSms, normaliserNumeroFrancais } from '@/lib/sms/envoyerSms'
import { unwrapEmbed } from '@/lib/supabase/unwrap'
import { creneauADeLaPlace, recalculerStatutCreneau } from '@/lib/creneaux/recalculerStatutCreneau'
import { variantesTelephone } from '@/lib/clients/lierReservations'

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

export async function POST(request: NextRequest) {
  const { creneauId, nom, telephone } = await request.json()

  const nomTrim = typeof nom === 'string' ? nom.trim() : ''

  if (!creneauId || !nomTrim || !telephone) {
    return NextResponse.json({ error: 'Champs manquants' }, { status: 400 })
  }

  const { data: creneau } = await supabaseAdmin
    .from('creneaux')
    .select('id, debut, pharmacie_id, pharmacies(nom, adresse, telephone)')
    .eq('id', creneauId)
    .single()

  if (!creneau) {
    return NextResponse.json({ error: "Ce créneau n'est plus disponible" }, { status: 409 })
  }

  // Capacité plutôt que statut binaire : plusieurs réservations actives
  // peuvent coexister sur ce créneau selon la capacité de son type de RDV.
  if (!(await creneauADeLaPlace(creneauId))) {
    return NextResponse.json({ error: "Ce créneau n'est plus disponible" }, { status: 409 })
  }

  const dateCreneau = format(toZonedTime(new Date(creneau.debut), 'Europe/Paris'), 'yyyy-MM-dd')
  const { data: exceptionFermeture } = await supabaseAdmin
    .from('horaires_exceptionnels')
    .select('ferme')
    .eq('pharmacie_id', creneau.pharmacie_id)
    .eq('date', dateCreneau)
    .maybeSingle()

  if (exceptionFermeture?.ferme) {
    return NextResponse.json(
      { error: 'Cette pharmacie est fermée à cette date' },
      { status: 409 }
    )
  }

  const telephoneNormalise = normaliserNumeroFrancais(telephone)
  const role = await getUserRole()

  let clientId: string

  if (role?.role === 'client') {
    clientId = role.id
    await supabaseAdmin
      .from('clients')
      .update({ nom: nomTrim, telephone: telephoneNormalise })
      .eq('id', role.id)
  } else {
    const { data: invites } = await supabaseAdmin
      .from('clients')
      .select('id')
      .is('auth_user_id', null)
      .in('telephone', variantesTelephone(telephone))
      .limit(1)

    const inviteExistant = invites?.[0]

    if (inviteExistant) {
      await supabaseAdmin
        .from('clients')
        .update({ nom: nomTrim })
        .eq('id', inviteExistant.id)
      clientId = inviteExistant.id
    } else {
      const { data: client, error: clientError } = await supabaseAdmin
        .from('clients')
        .insert({
          nom: nomTrim,
          telephone: telephoneNormalise,
        })
        .select('id')
        .single()

      if (clientError || !client) {
        return NextResponse.json({ error: 'Erreur création client' }, { status: 500 })
      }
      clientId = client.id
    }
  }

  const { data: reservation, error: resaError } = await supabaseAdmin
    .from('reservations')
    .insert({
      creneau_id: creneauId,
      client_id: clientId,
      client_nom: nomTrim,
      client_telephone: telephoneNormalise,
      canal: 'web',
      statut: 'confirme',
    })
    .select('id, token_gestion')
    .single()

  if (resaError?.code === 'P0001' || resaError?.code === '23505') {
    // Plus aucun professionnel libre sur ce créneau (pris entre-temps)
    return NextResponse.json({ error: "Ce créneau n'est plus disponible" }, { status: 409 })
  }

  if (resaError || !reservation) {
    return NextResponse.json({ error: 'Erreur création réservation' }, { status: 500 })
  }

  await recalculerStatutCreneau(creneauId)

  const pharmacie = unwrapEmbed<{ nom: string; adresse: string; telephone: string }>(creneau.pharmacies)
  const dateFormatee = new Intl.DateTimeFormat('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Europe/Paris',
  }).format(new Date(creneau.debut))

  await envoyerSms(
    telephoneNormalise,
    smsConfirmation({
      pharmacie: nomPharmacieAffiche(pharmacie?.nom),
      dateFormatee,
      lienGestion: lienGestionRdv(reservation.token_gestion),
    }),
    { source: 'confirmation', pharmacieId: creneau.pharmacie_id }
  )

  return NextResponse.json({
    success: true,
    tokenGestion: reservation.token_gestion,
    dateFormatee,
  })
}
