'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { formatDistanceToNow } from 'date-fns'
import { fr } from 'date-fns/locale'
import Icon from '@/components/pharma/Icon'
import { formaterTelephoneFr, lienTel } from '@/lib/format/telephone'

export type MessageAppel = {
  id: string
  created_at: string
  categorie: 'demarchage' | 'professionnel_sante' | 'patient' | 'fournisseur' | 'autre'
  demandeur_nom: string | null
  organisme: string | null
  telephone: string | null
  resume: string
  traite: boolean
}

const CATEGORIES: Record<string, { label: string; couleur: string }> = {
  professionnel_sante: { label: 'Professionnel de santé', couleur: 'var(--ds-coral)' },
  patient: { label: 'Patient', couleur: 'var(--ds-yellow)' },
  fournisseur: { label: 'Fournisseur', couleur: 'var(--ds-sky)' },
  autre: { label: 'Autre', couleur: 'var(--ds-lilac)' },
  demarchage: { label: 'Démarchage', couleur: '#E3DFD3' },
}

export default function AppelsList({ messages }: { messages: MessageAppel[] }) {
  const [enCours, setEnCours] = useState<string | null>(null)
  const [erreur, setErreur] = useState('')
  const [masquerTraites, setMasquerTraites] = useState(true)
  const [filtre, setFiltre] = useState<string>('tous')
  const [tri, setTri] = useState<'recent' | 'ancien' | 'categorie'>('recent')
  const router = useRouter()

  const basculer = async (m: MessageAppel) => {
    setEnCours(m.id)
    setErreur('')
    const res = await fetch('/api/pharmacie/appels', {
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

  const ordreCategories = Object.keys(CATEGORIES)
  const compte = (cle: string) =>
    messages.filter((m) => !(masquerTraites && m.traite) && (cle === 'tous' || m.categorie === cle)).length

  const visibles = messages
    .filter((m) => !(masquerTraites && m.traite))
    .filter((m) => filtre === 'tous' || m.categorie === filtre)
    .sort((a, b) => {
      const ta = new Date(a.created_at).getTime()
      const tb = new Date(b.created_at).getTime()
      if (tri === 'ancien') return ta - tb
      if (tri === 'categorie') {
        return ordreCategories.indexOf(a.categorie) - ordreCategories.indexOf(b.categorie) || tb - ta
      }
      return tb - ta
    })

  return (
    <div>
      <div className="ds-tb" style={{ flexWrap: 'wrap' }}>
        {['tous', ...ordreCategories].map((cle) => (
          <button
            key={cle}
            type="button"
            onClick={() => setFiltre(cle)}
            className="ds-chip"
            aria-pressed={filtre === cle}
          >
            {cle === 'tous' ? 'Tous' : CATEGORIES[cle].label} ({compte(cle)})
          </button>
        ))}
      </div>
      <div className="ds-tb">
        <label className="ds-ck">
          <input
            type="checkbox"
            checked={masquerTraites}
            onChange={(e) => setMasquerTraites(e.target.checked)}
          />
          Masquer les messages traités
        </label>
        <select
          value={tri}
          onChange={(e) => setTri(e.target.value as 'recent' | 'ancien' | 'categorie')}
          className="ds-input"
          aria-label="Trier les messages"
          style={{ width: 'auto' }}
        >
          <option value="recent">Plus récents d&apos;abord</option>
          <option value="ancien">Plus anciens d&apos;abord</option>
          <option value="categorie">Par catégorie</option>
        </select>
      </div>
      {erreur && <p style={{ color: 'var(--ds-red)', fontSize: 14, marginBottom: 12 }}>{erreur}</p>}
      {visibles.length === 0 && (
        <div className="ds-card" style={{ padding: 18 }}>
          <b>Aucun message à afficher.</b>
        </div>
      )}
      <div className="ds-grid-msg">
        {visibles.map((m) => {
          const cat = CATEGORIES[m.categorie] ?? CATEGORIES.autre
          const qui = m.demandeur_nom || 'Appelant'
          return (
            <article key={m.id} className={`ds-card ds-msg${m.traite ? ' dn' : ''}`}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <span className="ds-pill" style={{ background: cat.couleur }}>
                  {cat.label}
                </span>
                <span className="ds-mut" style={{ fontSize: 13 }}>
                  {formatDistanceToNow(new Date(m.created_at), { addSuffix: true, locale: fr })}
                </span>
              </div>
              <b style={{ fontSize: 17 }}>
                {qui}
                {m.organisme ? (
                  <span className="ds-mut" style={{ fontWeight: 500, fontSize: 14 }}>
                    {' '}
                    · {m.organisme}
                  </span>
                ) : null}
              </b>
              {m.telephone ? (
                <div className="ds-numbox">
                  <Icon name="phone" />
                  <span className="ds-tel">{formaterTelephoneFr(m.telephone) || m.telephone}</span>
                </div>
              ) : null}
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
