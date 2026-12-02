/** "+33612345678" ou "0612345678" -> "06 12 34 56 78". Renvoie la valeur brute si le format est inconnu. */
export function formaterTelephoneFr(brut?: string | null): string {
  if (!brut) return ''
  let n = brut.replace(/[^\d+]/g, '')
  if (n.startsWith('+33')) n = '0' + n.slice(3)
  else if (n.startsWith('0033')) n = '0' + n.slice(4)
  n = n.replace(/\D/g, '')
  if (n.length === 10) return n.replace(/(\d{2})(?=\d)/g, '$1 ')
  return brut
}

/** Lien tel: au format international (ex. "tel:+33612345678"). */
export function lienTel(brut?: string | null): string {
  if (!brut) return ''
  let n = brut.replace(/[^\d+]/g, '')
  if (n.startsWith('0033')) n = '+33' + n.slice(4)
  else if (n.startsWith('0')) n = '+33' + n.slice(1)
  return `tel:${n}`
}
