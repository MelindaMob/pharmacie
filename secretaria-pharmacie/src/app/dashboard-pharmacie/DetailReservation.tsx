'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import Messagerie from '@/components/Messagerie'
import Icon, { type IconName } from '@/components/pharma/Icon'
import { formaterTelephoneFr, lienTel } from '@/lib/format/telephone'
import { formatCreneauFr } from '@/lib/pharmacie/statutOuverture'

function canalInfo(c?: string): { label: string; icon: IconName; classe: string } {
  if (c === 'vocal') {
    return { label: 'Pris par téléphone (Léa)', icon: 'vocal', classe: 'ds-canal-vocal' }
  }
  if (c === 'manuel') {
    return { label: 'Ajouté manuellement', icon: 'manuel', classe: 'ds-canal-manuel' }
  }
  return { label: 'Pris en ligne', icon: 'site', classe: 'ds-canal-web' }
}

export default function DetailReservation({
  reservationId,
  clientNom,
  clientTelephone,
  clientEmail,
  typeRdv,
  typeRdvId,
  pharmacieId,
  dateHeure,
  canal,
  variant = 'overlay',
  onClose,
}: {
  reservationId: string
  clientNom: string
  clientTelephone: string
  clientEmail?: string | null
  typeRdv: string
  typeRdvId: string
  pharmacieId: string
  dateHeure: string
  canal?: string
  variant?: 'overlay' | 'panel'
  onClose: () => void
}) {
  const [modeDeplacement, setModeDeplacement] = useState(false)
  const [creneauxDispo, setCreneauxDispo] = useState<{ id: string; debut: string }[]>([])
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [messagerieOuverte, setMessagerieOuverte] = useState(false)
  const router = useRouter()
  const canalAffiche = canalInfo(canal)

  useEffect(() => {
    if (!modeDeplacement) return
    const charger = async () => {
      const supabase = createClient()
      const { data } = await supabase
        .from('creneaux')
        .select('id, debut')
        .eq('pharmacie_id', pharmacieId)
        .eq('type_rdv_id', typeRdvId)
        .eq('statut', 'disponible')
        .gt('debut', new Date().toISOString())
        .order('debut', { ascending: true })
        .limit(20)
      setCreneauxDispo(data ?? [])
    }
    charger()
  }, [modeDeplacement, pharmacieId, typeRdvId])

  const deplacer = async (nouveauCreneauId: string) => {
    setLoading(true)
    setMessage('')
    const res = await fetch('/api/pharmacie/deplacer-rdv', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reservationId, nouveauCreneauId }),
    })
    const data = await res.json()
    setLoading(false)

    if (data.error) {
      setMessage(data.error)
      return
    }
    onClose()
    router.refresh()
  }

  const annuler = async () => {
    if (!confirm('Annuler ce rendez-vous ?')) return
    setLoading(true)
    const res = await fetch('/api/pharmacie/annuler-rdv', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reservationId }),
    })
    const data = await res.json()
    setLoading(false)

    if (data.error) {
      setMessage(data.error)
      return
    }
    onClose()
    router.refresh()
  }

  const contenu = (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <h3>Rendez-vous</h3>
        <button type="button" onClick={onClose} className="ds-btn ds-btn--ghost" style={{ padding: 8 }} aria-label="Fermer">
          <Icon name="close" />
        </button>
      </div>

      <dl style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '8px 14px', margin: '16px 0' }}>
        <dt className="ds-mut" style={{ fontWeight: 700, fontSize: 13 }}>
          Client
        </dt>
        <dd style={{ margin: 0 }}>
          <b>{clientNom}</b>
        </dd>
        <dt className="ds-mut" style={{ fontWeight: 700, fontSize: 13 }}>
          Téléphone
        </dt>
        <dd style={{ margin: 0 }}>
          <span className="ds-tel" style={{ fontSize: 18 }}>
            {formaterTelephoneFr(clientTelephone) || clientTelephone}
          </span>
        </dd>
        {clientEmail ? (
          <>
            <dt className="ds-mut" style={{ fontWeight: 700, fontSize: 13 }}>
              E-mail
            </dt>
            <dd style={{ margin: 0 }}>{clientEmail}</dd>
          </>
        ) : null}
        <dt className="ds-mut" style={{ fontWeight: 700, fontSize: 13 }}>
          Motif
        </dt>
        <dd style={{ margin: 0 }}>{typeRdv}</dd>
        <dt className="ds-mut" style={{ fontWeight: 700, fontSize: 13 }}>
          Créneau
        </dt>
        <dd className="ds-tn" style={{ margin: 0 }}>
          {dateHeure}
        </dd>
        <dt className="ds-mut" style={{ fontWeight: 700, fontSize: 13 }}>
          Canal
        </dt>
        <dd style={{ margin: 0 }}>
          <span className={`ds-pill ${canalAffiche.classe}`}>
            <Icon name={canalAffiche.icon} size={16} />
            {canalAffiche.label}
          </span>
        </dd>
      </dl>

      {!modeDeplacement ? (
        <div className="ds-acts" style={{ marginBottom: 12 }}>
          <a className="ds-btn ds-btn--teal" href={lienTel(clientTelephone)}>
            <Icon name="phone" />
            Appeler
          </a>
          <button type="button" onClick={() => setModeDeplacement(true)} className="ds-btn ds-btn--ghost">
            Déplacer
          </button>
          <button type="button" onClick={annuler} disabled={loading} className="ds-btn ds-btn--danger">
            Annuler le RDV
          </button>
        </div>
      ) : (
        <div style={{ marginBottom: 12 }}>
          <div className="ds-sec" style={{ marginBottom: 8 }}>
            Choisir un nouveau créneau
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
            {creneauxDispo.length === 0 ? (
              <p className="ds-mut" style={{ fontSize: 13 }}>
                Aucun créneau disponible.
              </p>
            ) : (
              creneauxDispo.map((c) => (
                <button
                  type="button"
                  key={c.id}
                  onClick={() => deplacer(c.id)}
                  disabled={loading}
                  className="ds-slot"
                >
                  {formatCreneauFr(c.debut)}
                </button>
              ))
            )}
          </div>
          {message && <p style={{ color: 'var(--ds-red)', fontSize: 13, marginBottom: 8 }}>{message}</p>}
          <button type="button" onClick={() => setModeDeplacement(false)} className="ds-back">
            Retour
          </button>
        </div>
      )}

      {message && !modeDeplacement && (
        <p style={{ color: 'var(--ds-red)', fontSize: 13, marginBottom: 12 }}>{message}</p>
      )}

      <button
        type="button"
        onClick={() => setMessagerieOuverte(true)}
        className="ds-btn"
        style={{ width: '100%' }}
      >
        <Icon name="message" />
        Envoyer un message
      </button>
    </>
  )

  const messagerie = messagerieOuverte ? (
    <div className="ds-ov" onClick={() => setMessagerieOuverte(false)}>
      <div className="ds-sheet" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
          <h2>Tchats</h2>
          <button
            type="button"
            onClick={() => setMessagerieOuverte(false)}
            className="ds-btn ds-btn--ghost"
            style={{ padding: 8 }}
            aria-label="Fermer"
          >
            <Icon name="close" />
          </button>
        </div>
        <p className="ds-mut" style={{ fontSize: 13, marginBottom: 8 }}>
          Discussion avec {clientNom}
        </p>
        <Messagerie reservationId={reservationId} role="pharmacie" embedded theme="ds" />
      </div>
    </div>
  ) : null

  if (variant === 'panel') {
    return (
      <>
        <div className="ds-card" style={{ padding: 20 }}>
          {contenu}
        </div>
        {messagerie}
      </>
    )
  }

  return (
    <>
      <div className="ds-ov" onClick={onClose}>
        <div className="ds-sheet" style={{ padding: 0, background: 'transparent' }} onClick={(e) => e.stopPropagation()}>
          <div className="ds-card" style={{ padding: 20 }}>
            {contenu}
          </div>
        </div>
      </div>
      {messagerie}
    </>
  )
}
