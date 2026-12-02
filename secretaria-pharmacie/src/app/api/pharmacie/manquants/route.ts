import { createClient } from '@supabase/supabase-js'
import { getUserRole } from '@/lib/auth/getRole'
import { unwrapEmbed } from '@/lib/supabase/unwrap'
import { smsManquant } from '@/lib/messaging/contenus'
import { nomPharmacieAffiche } from '@/lib/pharmacie/nomAffiche'
import { envoyerSms, normaliserNumeroFrancais } from '@/lib/sms/envoyerSms'
import { NextRequest, NextResponse } from 'next/server'

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

type ProduitSaisi = { medicamentId?: string; produitLibre?: string }

function messageErreur(code: string | undefined, message: string | undefined): string {
  if (message?.trim()) return message
  return "Erreur lors de l'enregistrement"
}

function extraireProduits(body: Record<string, unknown>): ProduitSaisi[] {
  if (Array.isArray(body.produits)) {
    return body.produits
      .filter((p): p is Record<string, unknown> => !!p && typeof p === 'object')
      .map((p) => ({
        medicamentId: typeof p.medicamentId === 'string' ? p.medicamentId : '',
        produitLibre: typeof p.produitLibre === 'string' ? p.produitLibre.trim().slice(0, 120) : '',
      }))
  }
  return [
    {
      medicamentId: typeof body.medicamentId === 'string' ? body.medicamentId : '',
      produitLibre: typeof body.produitLibre === 'string' ? body.produitLibre.trim().slice(0, 120) : '',
    },
  ]
}

function produitValide(p: ProduitSaisi) {
  return !!(p.medicamentId || (p.produitLibre && p.produitLibre.length >= 2))
}

function nomProduit(row: {
  produit_libre: string | null
  medicaments: unknown
}): string {
  return unwrapEmbed<{ denomination: string }>(row.medicaments)?.denomination ?? row.produit_libre ?? ''
}

// POST : une ou plusieurs fiches pour le même patient (un produit = une ligne).
export async function POST(request: NextRequest) {
  const role = await getUserRole()
  if (!role || (role.role !== 'pharmacie' && role.role !== 'admin')) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 403 })
  }

  const body = await request.json()
  const pharmacieId = typeof body.pharmacieId === 'string' ? body.pharmacieId : ''
  const patientNom = typeof body.patientNom === 'string' ? body.patientNom.trim() : ''
  const patientTelephone =
    typeof body.patientTelephone === 'string' ? body.patientTelephone.trim() : ''
  const produits = extraireProduits(body).filter(produitValide)

  if (!pharmacieId || !patientNom || !patientTelephone || produits.length === 0) {
    return NextResponse.json({ error: 'Champs manquants' }, { status: 400 })
  }

  if (role.role === 'pharmacie' && role.id !== pharmacieId) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 403 })
  }

  const telephone = normaliserNumeroFrancais(patientTelephone)
  const { data, error } = await supabaseAdmin
    .from('manquants')
    .insert(
      produits.map((p) => ({
        pharmacie_id: pharmacieId,
        medicament_id: p.medicamentId || null,
        produit_libre: p.medicamentId ? null : p.produitLibre,
        patient_nom: patientNom,
        patient_telephone: telephone,
      }))
    )
    .select('id')

  if (error || !data) {
    return NextResponse.json({ error: messageErreur(error?.code, error?.message) }, { status: 400 })
  }

  return NextResponse.json({ success: true, manquantIds: data.map((r) => r.id) })
}

async function prevenirDisponibles(ids: string[], pharmacieId: string) {
  const { data, error } = await supabaseAdmin
    .from('manquants')
    .update({ disponible: true })
    .in('id', ids)
    .eq('pharmacie_id', pharmacieId)
    .select(
      `
      id, patient_telephone, sms_envoye, produit_libre,
      medicaments (denomination),
      pharmacies (nom)
    `
    )

  if (error || !data || data.length === 0) {
    return { error: messageErreur(error?.code, error?.message), smsEnvoye: false }
  }

  const aNotifier = data.filter((row) => !row.sms_envoye)
  if (aNotifier.length === 0) {
    return { smsEnvoye: true }
  }

  const telephone = normaliserNumeroFrancais(aNotifier[0].patient_telephone as string)
  const pharmacie = unwrapEmbed<{ nom: string }>(aNotifier[0].pharmacies)
  const produits = aNotifier
    .map((row) =>
      nomProduit({
        produit_libre: row.produit_libre as string | null,
        medicaments: row.medicaments,
      })
    )
    .filter((nom) => nom.trim().length > 0)

  const resultat = await envoyerSms(
    telephone,
    smsManquant({
      produits,
      pharmacie: nomPharmacieAffiche(pharmacie?.nom),
    }),
    { source: 'manquant', pharmacieId }
  )

  if (resultat.success) {
    await supabaseAdmin
      .from('manquants')
      .update({ sms_envoye: true })
      .in('id', aNotifier.map((row) => row.id))
  }

  return { smsEnvoye: resultat.success }
}

// PATCH : statut d'une ou plusieurs fiches.
// Plusieurs ids en « disponible » → un seul SMS groupé pour cette vague.
export async function PATCH(request: NextRequest) {
  const role = await getUserRole()
  if (!role || (role.role !== 'pharmacie' && role.role !== 'admin')) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 403 })
  }

  const body = await request.json()
  const pharmacieId = typeof body.pharmacieId === 'string' ? body.pharmacieId : ''
  const statut = body.statut
  const ids: string[] = Array.isArray(body.ids)
    ? body.ids.filter((id: unknown) => typeof id === 'string')
    : typeof body.id === 'string'
      ? [body.id]
      : []

  if (ids.length === 0) {
    return NextResponse.json({ error: 'Identifiant manquant' }, { status: 400 })
  }
  if (statut !== 'manquant' && statut !== 'disponible' && statut !== 'delivre') {
    return NextResponse.json({ error: 'Statut invalide' }, { status: 400 })
  }

  if (role.role === 'pharmacie' && role.id !== pharmacieId) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 403 })
  }

  if (statut === 'manquant') {
    const { error } = await supabaseAdmin
      .from('manquants')
      .update({ disponible: false, delivre: false, delivre_le: null })
      .in('id', ids)
      .eq('pharmacie_id', pharmacieId)

    if (error) {
      return NextResponse.json({ error: messageErreur(error.code, error.message) }, { status: 400 })
    }
    return NextResponse.json({ success: true })
  }

  if (statut === 'delivre') {
    const { error } = await supabaseAdmin
      .from('manquants')
      .update({ delivre: true })
      .in('id', ids)
      .eq('pharmacie_id', pharmacieId)

    if (error) {
      return NextResponse.json({ error: messageErreur(error.code, error.message) }, { status: 400 })
    }
    return NextResponse.json({ success: true })
  }

  const resultat = await prevenirDisponibles(ids, pharmacieId)
  if (resultat.error) {
    return NextResponse.json({ error: resultat.error }, { status: 400 })
  }
  return NextResponse.json({ success: true, smsEnvoye: resultat.smsEnvoye })
}

export async function DELETE(request: NextRequest) {
  const role = await getUserRole()
  if (!role || (role.role !== 'pharmacie' && role.role !== 'admin')) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 403 })
  }

  const body = await request.json()
  const pharmacieId = typeof body.pharmacieId === 'string' ? body.pharmacieId : ''
  const ids: string[] = Array.isArray(body.ids)
    ? body.ids.filter((id: unknown) => typeof id === 'string')
    : typeof body.id === 'string'
      ? [body.id]
      : []

  if (ids.length === 0 || !pharmacieId) {
    return NextResponse.json({ error: 'Identifiant manquant' }, { status: 400 })
  }
  if (role.role === 'pharmacie' && role.id !== pharmacieId) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 403 })
  }

  const { error } = await supabaseAdmin
    .from('manquants')
    .delete()
    .in('id', ids)
    .eq('pharmacie_id', pharmacieId)

  if (error) {
    return NextResponse.json({ error: messageErreur(error.code, error.message) }, { status: 400 })
  }
  return NextResponse.json({ success: true })
}
