'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import Icon from '@/components/pharma/Icon'
import { formatCreneauFr } from '@/lib/pharmacie/statutOuverture'

type TypeRdv = { id: string; nom: string; duree_minutes: number }
type Creneau = { id: string; debut: string }

export default function AjouterRdvModal({
  pharmacieId,
  preselection,
  onClose,
  onCree,
}: {
  pharmacieId: string
  preselection?: {
    creneauId: string
    typeNom: string
    dateHeure: string
    options?: { creneauId: string; typeNom: string }[]
  }
  onClose: () => void
  onCree: () => void
}) {
  const [typesRdv, setTypesRdv] = useState<TypeRdv[]>([])
  const [typeSelectionne, setTypeSelectionne] = useState('')
  const [creneauxDispo, setCreneauxDispo] = useState<Creneau[]>([])
  const [creneauSelectionne, setCreneauSelectionne] = useState<Creneau | null>(
    preselection ? { id: preselection.creneauId, debut: preselection.dateHeure } : null
  )
  const [prenom, setPrenom] = useState('')
  const [nom, setNom] = useState('')
  const [telephone, setTelephone] = useState('')
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [erreur, setErreur] = useState('')

  useEffect(() => {
    if (preselection) return
    const charger = async () => {
      const supabase = createClient()
      const { data } = await supabase
        .from('types_rdv')
        .select('id, nom, duree_minutes')
        .eq('pharmacie_id', pharmacieId)
      setTypesRdv(data ?? [])
      if (data && data.length > 0) setTypeSelectionne(data[0].id)
    }
    charger()
  }, [pharmacieId, preselection])

  useEffect(() => {
    if (preselection || !typeSelectionne) return
    const chargerCreneaux = async () => {
      const supabase = createClient()
      const { data } = await supabase
        .from('creneaux')
        .select('id, debut')
        .eq('pharmacie_id', pharmacieId)
        .eq('type_rdv_id', typeSelectionne)
        .eq('statut', 'disponible')
        .gt('debut', new Date().toISOString())
        .order('debut', { ascending: true })
        .limit(30)
      setCreneauxDispo(data ?? [])
      setCreneauSelectionne(null)
    }
    chargerCreneaux()
  }, [typeSelectionne, pharmacieId, preselection])

  const creer = async () => {
    if (!creneauSelectionne || !prenom.trim() || !nom.trim() || !telephone) {
      setErreur('Renseignez un prénom, un nom et un téléphone')
      return
    }
    setLoading(true)
    setErreur('')

    const res = await fetch('/api/pharmacie/creer-rdv', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        creneauId: creneauSelectionne.id,
        prenom: prenom.trim(),
        nom: nom.trim(),
        telephone,
        email,
      }),
    })
    const data = await res.json()
    setLoading(false)

    if (data.error) {
      setErreur(data.error)
      return
    }
    onCree()
  }

  const motifsPreselection = preselection
    ? (preselection.options ?? [{ creneauId: preselection.creneauId, typeNom: preselection.typeNom }])
    : []

  return (
    <div className="ds-ov" onClick={onClose}>
      <form
        className="ds-sheet"
        id="addf"
        onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => {
          e.preventDefault()
          void creer()
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <h2>{preselection ? 'Réserver ce créneau' : 'Ajouter un rendez-vous'}</h2>
          <button
            type="button"
            onClick={onClose}
            className="ds-btn ds-btn--ghost"
            style={{ padding: 8 }}
            aria-label="Fermer"
          >
            <Icon name="close" />
          </button>
        </div>

        {preselection ? (
          <div className="ds-card" style={{ padding: '10px 14px', marginBottom: 12 }}>
            <b className="ds-tn">{preselection.dateHeure}</b>
          </div>
        ) : null}

        {preselection ? (
          <div style={{ marginBottom: 12 }}>
            <label className="ds-label">Motif</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {motifsPreselection.map((o) => (
                <button
                  key={o.creneauId}
                  type="button"
                  onClick={() => setCreneauSelectionne({ id: o.creneauId, debut: preselection.dateHeure })}
                  className={`ds-slot${creneauSelectionne?.id === o.creneauId ? ' is-on' : ''}`}
                >
                  {o.typeNom}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            <div style={{ marginBottom: 12 }}>
              <label className="ds-label" htmlFor="motif-rdv">
                Motif
              </label>
              <select
                id="motif-rdv"
                value={typeSelectionne}
                onChange={(e) => setTypeSelectionne(e.target.value)}
                className="ds-input"
              >
                {typesRdv.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.nom} ({t.duree_minutes} min)
                  </option>
                ))}
              </select>
            </div>
            <div style={{ marginBottom: 12 }}>
              <label className="ds-label">Créneau</label>
              {creneauxDispo.length === 0 ? (
                <p className="ds-mut" style={{ fontSize: 14 }}>
                  Aucun créneau disponible pour ce motif.
                </p>
              ) : (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, maxHeight: 160, overflowY: 'auto' }}>
                  {creneauxDispo.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setCreneauSelectionne(c)}
                      className={`ds-slot${creneauSelectionne?.id === c.id ? ' is-on' : ''}`}
                    >
                      {formatCreneauFr(c.debut)}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </>
        )}

        {creneauSelectionne && (
          <div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <div style={{ flex: 1, minWidth: 140, marginBottom: 12 }}>
                <label className="ds-label" htmlFor="f1">
                  Prénom
                </label>
                <input
                  id="f1"
                  className="ds-input"
                  type="text"
                  required
                  placeholder="Camille"
                  value={prenom}
                  onChange={(e) => setPrenom(e.target.value)}
                  autoComplete="given-name"
                />
              </div>
              <div style={{ flex: 1, minWidth: 140, marginBottom: 12 }}>
                <label className="ds-label" htmlFor="f2">
                  Nom de famille
                </label>
                <input
                  id="f2"
                  className="ds-input"
                  type="text"
                  required
                  placeholder="Martin"
                  value={nom}
                  onChange={(e) => setNom(e.target.value)}
                  autoComplete="family-name"
                />
              </div>
            </div>
            <div style={{ marginBottom: 12 }}>
              <label className="ds-label" htmlFor="f3">
                Téléphone
              </label>
              <input
                id="f3"
                className="ds-input"
                type="tel"
                required
                placeholder="06 12 34 56 78"
                value={telephone}
                onChange={(e) => setTelephone(e.target.value)}
              />
              <span className="ds-mut" style={{ fontSize: 13 }}>
                Un SMS de confirmation avec le lien de gestion sera envoyé à ce numéro.
              </span>
            </div>
            <div style={{ marginBottom: 12 }}>
              <label className="ds-label" htmlFor="f4">
                E-mail (optionnel)
              </label>
              <input
                id="f4"
                className="ds-input"
                type="email"
                placeholder="camille@mail.fr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            {erreur && <p style={{ color: 'var(--ds-red)', fontSize: 14, marginBottom: 8 }}>{erreur}</p>}
            <button type="submit" disabled={loading} className="ds-btn ds-btn--teal" style={{ width: '100%' }}>
              {loading ? 'Création...' : 'Créer le rendez-vous'}
            </button>
          </div>
        )}
      </form>
    </div>
  )
}
