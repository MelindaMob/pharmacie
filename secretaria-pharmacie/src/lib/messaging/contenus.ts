import { nomPharmacieAffiche } from '@/lib/pharmacie/nomAffiche'

export function lienGestionRdv(token: string): string {
  return `${process.env.NEXT_PUBLIC_SITE_URL}/rdv/gestion/${token}`
}

/** Textes d’origine Twilio : date longue + lien de gestion. */
export function smsConfirmation(params: {
  pharmacie: string
  dateFormatee: string
  lienGestion: string
}): string {
  return `RDV confirmé chez ${nomPharmacieAffiche(params.pharmacie)} le ${params.dateFormatee}. Gérer/annuler : ${params.lienGestion}`
}

export function smsDeplace(params: {
  pharmacie: string
  dateFormatee: string
  lienGestion: string
}): string {
  return `RDV déplacé chez ${nomPharmacieAffiche(params.pharmacie)} : ${params.dateFormatee}. Gérer/annuler : ${params.lienGestion}`
}

export function smsModifie(params: {
  pharmacie: string
  dateFormatee: string
  lienGestion: string
}): string {
  return `RDV modifié chez ${nomPharmacieAffiche(params.pharmacie)} : ${params.dateFormatee}. Gérer/annuler : ${params.lienGestion}`
}

export function smsRappel(params: {
  pharmacie: string
  dateFormatee: string
  lienGestion: string
}): string {
  return `Rappel : RDV chez ${nomPharmacieAffiche(params.pharmacie)} le ${params.dateFormatee}. Gérer/annuler : ${params.lienGestion}`
}

function listerProduitsFr(produits: string[]): string {
  const noms = produits.map((p) => p.trim()).filter(Boolean)
  if (noms.length <= 1) return noms[0] ?? 'commandé'
  if (noms.length === 2) return `${noms[0]} et ${noms[1]}`
  return `${noms.slice(0, -1).join(', ')} et ${noms[noms.length - 1]}`
}

/** Un produit : « votre produit X ». Plusieurs arrivés ensemble : un seul SMS groupé. */
export function smsManquant(params: {
  produit?: string
  produits?: string[]
  pharmacie: string
}): string {
  const noms = (params.produits?.length ? params.produits : [params.produit ?? '']).filter(
    (p): p is string => typeof p === 'string' && p.trim().length > 0
  )
  const pharmacie = nomPharmacieAffiche(params.pharmacie)
  if (noms.length <= 1) {
    return `Bonjour, votre produit ${noms[0] ?? ''} est disponible à ${pharmacie}.`
  }
  return `Bonjour, vos produits ${listerProduitsFr(noms)} sont disponibles à ${pharmacie}.`
}
