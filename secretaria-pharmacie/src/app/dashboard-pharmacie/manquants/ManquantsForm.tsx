'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import MedicamentAutocomplete, { type Medicament } from './MedicamentAutocomplete'
import { formaterTelephoneFr } from '@/lib/format/telephone'

type Statut = 'manquant' | 'disponible' | 'delivre'

type Manquant = {
  id: string
  patient_nom: string
  patient_telephone: string
  disponible: boolean
  delivre: boolean
  medicament: Medicament | null
  produit_libre: string | null
}

type LigneProduit = {
  key: string
  medicament: Medicament | null
  produitLibre: string
}

function statutDe(m: Manquant): Statut {
  if (m.delivre) return 'delivre'
  if (m.disponible) return 'disponible'
  return 'manquant'
}

function nomProduit(m: Manquant) {
  return m.medicament?.denomination ?? m.produit_libre ?? 'Produit non précisé'
}

function nouvelleLigne(): LigneProduit {
  return { key: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, medicament: null, produitLibre: '' }
}

function ligneValide(l: LigneProduit) {
  return !!(l.medicament || l.produitLibre.trim().length >= 2)
}

const STATUTS: { key: Statut; label: string }[] = [
  { key: 'manquant', label: 'Manquant' },
  { key: 'disponible', label: 'Disponible' },
  { key: 'delivre', label: 'Délivré' },
]

export default function ManquantsForm({
  pharmacieId,
  manquants,
}: {
  pharmacieId: string
  manquants: Manquant[]
}) {
  const [patientNom, setPatientNom] = useState('')
  const [patientTelephone, setPatientTelephone] = useState('')
  const [lignes, setLignes] = useState<LigneProduit[]>([nouvelleLigne()])
  const [loading, setLoading] = useState(false)
  const [erreur, setErreur] = useState('')
  const [message, setMessage] = useState('')
  const [enCours, setEnCours] = useState<string | null>(null)
  const [selection, setSelection] = useState<Record<string, string[]>>({})
  const [ajoutPatient, setAjoutPatient] = useState<string | null>(null)
  const [ajoutLigne, setAjoutLigne] = useState<LigneProduit>(nouvelleLigne())
  const router = useRouter()

  const groupes = useMemo(() => {
    const map = new Map<string, Manquant[]>()
    for (const m of manquants) {
      const cle = m.patient_telephone
      const liste = map.get(cle) ?? []
      liste.push(m)
      map.set(cle, liste)
    }
    return Array.from(map.values())
  }, [manquants])

  const payloadProduits = (liste: LigneProduit[]) =>
    liste.filter(ligneValide).map((l) =>
      l.medicament ? { medicamentId: l.medicament.id } : { produitLibre: l.produitLibre.trim() }
    )

  const ajouter = async (opts?: { nom: string; telephone: string; produits: LigneProduit[] }) => {
    const nom = (opts?.nom ?? patientNom).trim()
    const tel = (opts?.telephone ?? patientTelephone).trim()
    const produits = payloadProduits(opts?.produits ?? lignes)
    if (!nom || !tel || produits.length === 0) {
      setErreur('Renseignez le nom, le téléphone du patient et au moins un produit')
      return
    }

    setLoading(true)
    setErreur('')
    setMessage('')

    const res = await fetch('/api/pharmacie/manquants', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        pharmacieId,
        patientNom: nom,
        patientTelephone: tel,
        produits,
      }),
    })
    const data = await res.json()
    setLoading(false)
    if (!res.ok) {
      setErreur(typeof data.error === 'string' ? data.error : "Erreur lors de l'ajout")
      return
    }

    setMessage(produits.length > 1 ? `${produits.length} produits ajoutés ✓` : 'Fiche créée ✓')
    if (!opts) {
      setPatientNom('')
      setPatientTelephone('')
      setLignes([nouvelleLigne()])
    } else {
      setAjoutPatient(null)
      setAjoutLigne(nouvelleLigne())
    }
    router.refresh()
  }

  const changerStatut = async (ids: string[], statut: Statut) => {
    if (ids.length === 0) return
    setErreur('')
    setMessage('')
    setEnCours(ids.join(','))

    const res = await fetch('/api/pharmacie/manquants', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ids, pharmacieId, statut }),
    })
    const data = await res.json()
    setEnCours(null)
    if (!res.ok) {
      setErreur(typeof data.error === 'string' ? data.error : 'Erreur lors de la mise à jour')
      return
    }

    if (statut === 'disponible') {
      setMessage(
        data.smsEnvoye
          ? ids.length > 1
            ? `Marqués disponibles — un SMS groupé a été envoyé (${ids.length} produits) ✓`
            : 'Marqué disponible — SMS envoyé au patient ✓'
          : "Marqué disponible — mais le SMS n'a pas pu être envoyé (vérifiez le téléphone du patient)"
      )
    } else if (statut === 'delivre') {
      setMessage('Marqué délivré — la fiche sera retirée automatiquement au bout de 7 jours ✓')
    } else {
      setMessage('Remis en attente ✓')
    }
    setSelection({})
    router.refresh()
  }

  const supprimer = async (ids: string[]) => {
    if (ids.length === 0) return
    const libelle = ids.length > 1 ? `ces ${ids.length} fiches` : 'cette fiche'
    if (!confirm(`Supprimer ${libelle} manquant${ids.length > 1 ? 's' : ''} ?`)) return

    setErreur('')
    setMessage('')
    setEnCours(ids.join(','))
    const res = await fetch('/api/pharmacie/manquants', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ids, pharmacieId }),
    })
    const data = await res.json()
    setEnCours(null)
    if (!res.ok) {
      setErreur(typeof data.error === 'string' ? data.error : 'Erreur lors de la suppression')
      return
    }
    setMessage(ids.length > 1 ? 'Fiches supprimées ✓' : 'Fiche supprimée ✓')
    router.refresh()
  }

  const toggleSelection = (telephone: string, id: string, idsManquants: string[]) => {
    setSelection((prev) => {
      const actuel = prev[telephone] ?? idsManquants
      const next = actuel.includes(id) ? actuel.filter((x) => x !== id) : [...actuel, id]
      return { ...prev, [telephone]: next }
    })
  }

  return (
    <div className="bg-[var(--color-surface)] border border-[var(--color-line)] rounded-xl p-4 mb-6">
      <h2 className="font-medium text-[var(--color-ink)] mb-1">Nouvelle fiche</h2>
      <p className="text-sm text-[var(--color-ink-soft)] mb-4">
        Un patient, plusieurs produits : chaque ligne se gère ensuite séparément. Si plusieurs
        produits arrivent en même temps, un seul SMS groupé part.
      </p>

      <div className="flex flex-col sm:flex-wrap sm:flex-row sm:items-end gap-3 mb-3">
        <div className="w-full sm:w-auto">
          <label className="ui-label">Nom du patient</label>
          <input
            type="text"
            value={patientNom}
            onChange={(e) => setPatientNom(e.target.value)}
            className="ui-input"
          />
        </div>
        <div className="w-full sm:w-auto">
          <label className="ui-label">Téléphone</label>
          <input
            type="tel"
            value={patientTelephone}
            onChange={(e) => setPatientTelephone(e.target.value)}
            className="ui-input"
            placeholder="06 12 34 56 78"
          />
        </div>
      </div>

      <div className="space-y-2 mb-4">
        {lignes.map((ligne, index) => (
          <div key={ligne.key} className="flex flex-col sm:flex-row sm:items-end gap-2">
            <div className="flex-1 min-w-0">
              <label className="ui-label">Produit {lignes.length > 1 ? index + 1 : 'concerné'}</label>
              <MedicamentAutocomplete
                key={ligne.key}
                onSelect={(medicament) =>
                  setLignes((prev) =>
                    prev.map((l) => (l.key === ligne.key ? { ...l, medicament, produitLibre: '' } : l))
                  )
                }
                onChangeTexte={(texte) =>
                  setLignes((prev) =>
                    prev.map((l) =>
                      l.key === ligne.key ? { ...l, produitLibre: texte, medicament: null } : l
                    )
                  )
                }
                onSelectLibre={(texte) =>
                  setLignes((prev) =>
                    prev.map((l) =>
                      l.key === ligne.key ? { ...l, produitLibre: texte, medicament: null } : l
                    )
                  )
                }
              />
            </div>
            {lignes.length > 1 && (
              <button
                type="button"
                onClick={() => setLignes((prev) => prev.filter((l) => l.key !== ligne.key))}
                className="ui-btn-ghost text-xs"
              >
                Retirer
              </button>
            )}
          </div>
        ))}
        <p className="text-[11px] text-[var(--color-ink-soft)]">
          Pas dans la liste ? Choisissez « Autre » en bas du menu.
        </p>
        <button
          type="button"
          onClick={() => setLignes((prev) => [...prev, nouvelleLigne()])}
          className="ui-btn-ghost text-sm"
        >
          + Ajouter un produit
        </button>
      </div>

      <button
        type="button"
        onClick={() => void ajouter()}
        disabled={loading || payloadProduits(lignes).length === 0}
        className="ui-btn-primary w-full sm:w-auto"
      >
        {loading ? 'Ajout…' : payloadProduits(lignes).length > 1 ? 'Ajouter les produits' : 'Ajouter'}
      </button>

      {erreur && <p className="text-red-600 text-sm mt-3 mb-1">{erreur}</p>}
      {message && <p className="text-sm text-[var(--color-accent)] mt-3 mb-1">{message}</p>}

      <div className="mt-6 space-y-4">
        {groupes.length === 0 && (
          <p className="text-sm text-[var(--color-ink-soft)]">Aucune fiche pour le moment.</p>
        )}
        {groupes.map((groupe) => {
          const tete = groupe[0]
          const idsManquants = groupe.filter((m) => statutDe(m) === 'manquant').map((m) => m.id)
          const choisis = selection[tete.patient_telephone] ?? idsManquants
          const nChoisis = choisis.filter((id) => idsManquants.includes(id)).length
          const occupe = enCours !== null

          return (
            <div
              key={tete.patient_telephone}
              className="rounded-xl border border-[var(--color-line)] p-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-2 mb-2">
                <div>
                  <span className="font-medium">{tete.patient_nom}</span>
                  <span className="text-[var(--color-ink-soft)] text-sm">
                    {' '}
                    · {formaterTelephoneFr(tete.patient_telephone) || tete.patient_telephone}
                  </span>
                  <div className="text-xs text-[var(--color-ink-soft)]">
                    {groupe.length} produit{groupe.length > 1 ? 's' : ''}
                  </div>
                </div>
                {idsManquants.length > 1 && (
                  <button
                    type="button"
                    disabled={occupe || nChoisis === 0}
                    onClick={() => void changerStatut(choisis.filter((id) => idsManquants.includes(id)), 'disponible')}
                    className="ui-btn-primary text-xs !py-1.5"
                  >
                    {nChoisis > 1
                      ? `Marquer ${nChoisis} comme disponibles (1 SMS)`
                      : 'Marquer comme disponible'}
                  </button>
                )}
              </div>

              <div className="space-y-1">
                {groupe.map((m) => {
                  const statutActuel = statutDe(m)
                  const coche = choisis.includes(m.id)
                  return (
                    <div
                      key={m.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-2 border-t border-[var(--color-line)]"
                    >
                      <label className="text-sm text-[var(--color-ink)] min-w-0 flex items-center gap-2">
                        {statutActuel === 'manquant' && idsManquants.length > 1 ? (
                          <input
                            type="checkbox"
                            checked={coche}
                            onChange={() => toggleSelection(tete.patient_telephone, m.id, idsManquants)}
                          />
                        ) : null}
                        <span>{nomProduit(m)}</span>
                      </label>
                      <div className="flex items-center gap-1 shrink-0 w-full sm:w-auto flex-wrap">
                        {STATUTS.map(({ key, label }) => {
                          const actif = statutActuel === key
                          return (
                            <button
                              key={key}
                              type="button"
                              onClick={() => void changerStatut([m.id], key)}
                              disabled={occupe || actif}
                              className="flex-1 sm:flex-none px-2.5 py-1.5 rounded text-xs font-medium border transition-colors disabled:cursor-default"
                              style={
                                actif
                                  ? {
                                      backgroundColor: 'var(--color-accent)',
                                      borderColor: 'var(--color-accent)',
                                      color: 'white',
                                    }
                                  : {
                                      backgroundColor: 'transparent',
                                      borderColor: 'var(--color-line)',
                                      color: 'var(--color-ink-soft)',
                                    }
                              }
                            >
                              {enCours === m.id ? '…' : label}
                            </button>
                          )
                        })}
                        <button
                          type="button"
                          onClick={() => void supprimer([m.id])}
                          disabled={occupe}
                          className="px-2.5 py-1.5 rounded text-xs font-medium border border-red-300 text-red-600"
                        >
                          Supprimer
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>

              {ajoutPatient === tete.patient_telephone ? (
                <div className="flex flex-col sm:flex-row sm:items-end gap-2 mt-3">
                  <div className="flex-1">
                    <label className="ui-label">Ajouter un produit</label>
                    <MedicamentAutocomplete
                      key={ajoutLigne.key}
                      onSelect={(medicament) => setAjoutLigne((l) => ({ ...l, medicament, produitLibre: '' }))}
                      onChangeTexte={(texte) => setAjoutLigne((l) => ({ ...l, produitLibre: texte, medicament: null }))}
                      onSelectLibre={(texte) => setAjoutLigne((l) => ({ ...l, produitLibre: texte, medicament: null }))}
                    />
                  </div>
                  <button
                    type="button"
                    disabled={loading || !ligneValide(ajoutLigne)}
                    onClick={() =>
                      void ajouter({
                        nom: tete.patient_nom,
                        telephone: tete.patient_telephone,
                        produits: [ajoutLigne],
                      })
                    }
                    className="ui-btn-primary text-sm"
                  >
                    Ajouter
                  </button>
                  <button type="button" onClick={() => setAjoutPatient(null)} className="ui-btn-ghost text-sm">
                    Annuler
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setAjoutPatient(tete.patient_telephone)
                    setAjoutLigne(nouvelleLigne())
                  }}
                  className="text-xs underline text-[var(--color-ink-soft)] mt-2"
                >
                  + Ajouter un produit pour ce patient
                </button>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
