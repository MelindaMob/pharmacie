'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { formatDistanceToNow } from 'date-fns'
import { fr } from 'date-fns/locale'
import Icon from '@/components/pharma/Icon'
import { formaterTelephoneFr, lienTel } from '@/lib/format/telephone'

export type MessageGarde = {
  id: string
  created_at: string
  priorite: 'P1' | 'P2' | 'P3' | 'U'
  appelant_type: string | null
  demandeur_nom: string | null
  patient_nom: string | null
  telephone: string | null
  age_patient: string | null
  ordonnance: string | null
  medicament: string | null
  categorie: string | null
  type_delivrance: string | null
  traitement_restant: string | null
  motif: string | null
  patient_a_risque: string | null
  delai_souhaite: string | null
  resume: string
  traite: boolean
}

const PRIORITES: Record<string, { label: string; couleur: string }> = {
  U: { label: 'U · Urgence médicale', couleur: '#7F1D1D' },
  P1: { label: 'P1 · Transmission immédiate', couleur: '#B33951' },
  P2: { label: 'P2 · Rappel prioritaire', couleur: '#B45309' },
  P3: { label: 'P3 · Message différé', couleur: '#6B6A85' },
}

const ORDONNANCE_LIBELLE: Record<string, string> = {
  aujourdhui: "Ordonnance d'aujourd'hui",
  anterieure: 'Ordonnance antérieure',
  date_inconnue: 'Ordonnance, date inconnue',
  illisible: 'Ordonnance illisible',
  absente: "Pas d'ordonnance",
}

const APPELANT_LIBELLE: Record<string, string> = {
  patient: 'Patient',
  proche: 'Proche du patient',
  professionnel_sante: 'Professionnel de santé',
  structure_soins: 'Structure de soins / autre pharmacie',
}

const ORDRE: Record<string, number> = { U: 0, P1: 1, P2: 2, P3: 3 }

export default function MessagesGardeList({ messages }: { messages: MessageGarde[] }) {
  const [enCours, setEnCours] = useState<string | null>(null)
  const [erreur, setErreur] = useState('')
  const [masquerTraites, setMasquerTraites] = useState(true)
  const [filtre, setFiltre] = useState<string>('tous')
  const [tri, setTri] = useState<'priorite' | 'recent' | 'ancien'>('priorite')
  const router = useRouter()

  const basculer = async (m: MessageGarde) => {
    setEnCours(m.id)
    setErreur('')
    const res = await fetch('/api/pharmacie/garde-messages', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: m.id, traite: !m.traite }),
    })
    setEnCours(null)
    if (!res.ok) {
      const data = await res.json().catch(() => ({}))
      setErreur(typeof data.error === 'string' ? data.error : 'Erreur')
      return
    }
    router.refresh()
  }

  const visibles = messages
    .filter((m) => !(masquerTraites && m.traite))
    .filter((m) => filtre === 'tous' || m.priorite === filtre)
    .sort((a, b) => {
      const parDate = new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      if (tri === 'recent') return parDate
      if (tri === 'ancien') return -parDate
      return (ORDRE[a.priorite] ?? 9) - (ORDRE[b.priorite] ?? 9) || parDate
    })

  return (
    <div>
      <div className="ds-tb">
        <label className="ds-ck">
          <input
            type="checkbox"
            checked={masquerTraites}
            onChange={(e) => setMasquerTraites(e.target.checked)}
          />
          Masquer les appels traités
        </label>
        <select
          value={filtre}
          onChange={(e) => setFiltre(e.target.value)}
          className="ds-input"
          aria-label="Filtrer par priorité"
          style={{ width: 'auto' }}
        >
          <option value="tous">Toutes les priorités</option>
          <option value="U">U · Urgence médicale</option>
          <option value="P1">P1 · Transmission immédiate</option>
          <option value="P2">P2 · Rappel prioritaire</option>
          <option value="P3">P3 · Message différé</option>
        </select>
        <select
          value={tri}
          onChange={(e) => setTri(e.target.value as 'priorite' | 'recent' | 'ancien')}
          className="ds-input"
          aria-label="Trier les appels"
          style={{ width: 'auto' }}
        >
          <option value="priorite">Trier par priorité</option>
          <option value="recent">Plus récents d&apos;abord</option>
          <option value="ancien">Plus anciens d&apos;abord</option>
        </select>
      </div>
      {erreur && <p style={{ color: 'var(--ds-red)', fontSize: 14, marginBottom: 12 }}>{erreur}</p>}
      {visibles.length === 0 && (
        <div className="ds-card" style={{ padding: 18 }}>
          <b>Aucun appel à afficher.</b>
        </div>
      )}
      <div className="ds-grid-msg">
        {visibles.map((m) => {
          const prio = PRIORITES[m.priorite] ?? PRIORITES.P3
          return (
            <article key={m.id} className={`ds-card ds-msg${m.traite ? ' dn' : ''}`}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                <span className="ds-pill" style={{ background: prio.couleur, color: '#fff' }}>
                  {prio.label}
                </span>
                <span className="ds-mut" style={{ fontSize: 13, whiteSpace: 'nowrap' }}>
                  {formatDistanceToNow(new Date(m.created_at), { addSuffix: true, locale: fr })}
                </span>
              </div>
              <div>
                <b style={{ fontSize: 17 }}>{m.demandeur_nom || m.patient_nom || 'Appelant'}</b>
                {m.appelant_type ? (
                  <div className="ds-mut" style={{ fontSize: 13 }}>
                    {APPELANT_LIBELLE[m.appelant_type] ?? m.appelant_type}
                  </div>
                ) : null}
              </div>
              {m.telephone ? (
                <div className="ds-numbox">
                  <Icon name="phone" />
                  <span className="ds-tel">{formaterTelephoneFr(m.telephone) || m.telephone}</span>
                </div>
              ) : null}
              <dl style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '4px 12px', fontSize: 14, margin: 0 }}>
                {m.patient_nom ? (
                  <>
                    <dt className="ds-mut" style={{ fontWeight: 700 }}>
                      Patient
                    </dt>
                    <dd style={{ margin: 0 }}>
                      {m.patient_nom}
                      {m.age_patient ? ` · ${m.age_patient}` : ''}
                    </dd>
                  </>
                ) : null}
                {m.medicament ? (
                  <>
                    <dt className="ds-mut" style={{ fontWeight: 700 }}>
                      Médicament
                    </dt>
                    <dd style={{ margin: 0 }}>{m.medicament}</dd>
                  </>
                ) : null}
                {m.ordonnance ? (
                  <>
                    <dt className="ds-mut" style={{ fontWeight: 700 }}>
                      Ordonnance
                    </dt>
                    <dd style={{ margin: 0 }}>{ORDONNANCE_LIBELLE[m.ordonnance] ?? m.ordonnance}</dd>
                  </>
                ) : null}
                {m.delai_souhaite ? (
                  <>
                    <dt className="ds-mut" style={{ fontWeight: 700 }}>
                      Délai souhaité
                    </dt>
                    <dd style={{ margin: 0 }}>{m.delai_souhaite}</dd>
                  </>
                ) : null}
                {m.categorie ? (
                  <>
                    <dt className="ds-mut" style={{ fontWeight: 700 }}>
                      Catégorie
                    </dt>
                    <dd style={{ margin: 0 }}>{m.categorie}</dd>
                  </>
                ) : null}
                {m.type_delivrance ? (
                  <>
                    <dt className="ds-mut" style={{ fontWeight: 700 }}>
                      Délivrance
                    </dt>
                    <dd style={{ margin: 0 }}>
                      {m.type_delivrance === 'premiere' ? 'Première délivrance' : 'Renouvellement'}
                    </dd>
                  </>
                ) : null}
                {m.traitement_restant ? (
                  <>
                    <dt className="ds-mut" style={{ fontWeight: 700 }}>
                      Traitement restant
                    </dt>
                    <dd style={{ margin: 0 }}>{m.traitement_restant}</dd>
                  </>
                ) : null}
                {m.motif ? (
                  <>
                    <dt className="ds-mut" style={{ fontWeight: 700 }}>
                      Motif
                    </dt>
                    <dd style={{ margin: 0 }}>{m.motif}</dd>
                  </>
                ) : null}
                {m.patient_a_risque ? (
                  <>
                    <dt className="ds-mut" style={{ fontWeight: 700 }}>
                      Patient à risque
                    </dt>
                    <dd style={{ margin: 0 }}>{m.patient_a_risque}</dd>
                  </>
                ) : null}
              </dl>
              <div>{m.resume}</div>
              <div className="ds-acts">
                {m.telephone ? (
                  <a className="ds-btn ds-btn--teal" href={lienTel(m.telephone)}>
                    <Icon name="phone" />
                    Rappeler
                  </a>
                ) : null}
                <button
                  type="button"
                  disabled={enCours === m.id}
                  onClick={() => void basculer(m)}
                  className="ds-btn ds-btn--ghost"
                >
                  {m.traite ? 'Remettre à traiter' : 'Marquer comme traité'}
                </button>
              </div>
            </article>
          )
        })}
      </div>
    </div>
  )
}
