'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { format } from 'date-fns'
import { fr } from 'date-fns/locale'
import Icon from '@/components/pharma/Icon'

type Periode = { id: string; debut: string; fin: string }

/** Valeur par défaut pour <input type="datetime-local"> : "yyyy-MM-ddTHH:mm" (heure locale). */
function versInputLocal(d: Date) {
  return format(d, "yyyy-MM-dd'T'HH:mm")
}

export default function GardeForm({
  pharmacieId,
  numeroGarde,
  periodes,
}: {
  pharmacieId: string
  numeroGarde: string | null
  periodes: Periode[]
}) {
  const aujourdhui20h = new Date()
  aujourdhui20h.setHours(20, 0, 0, 0)
  const demain8h = new Date(aujourdhui20h)
  demain8h.setDate(demain8h.getDate() + 1)
  demain8h.setHours(8, 0, 0, 0)

  const [debut, setDebut] = useState(versInputLocal(aujourdhui20h))
  const [fin, setFin] = useState(versInputLocal(demain8h))
  const [numeroGardeSaisi, setNumeroGardeSaisi] = useState(numeroGarde ?? '')
  const [loadingNumero, setLoadingNumero] = useState(false)
  const [erreurNumero, setErreurNumero] = useState('')
  const [messageNumero, setMessageNumero] = useState('')
  const [loading, setLoading] = useState(false)
  const [erreur, setErreur] = useState('')
  const [message, setMessage] = useState('')
  const router = useRouter()

  const numeroOk = !!numeroGarde?.trim()
  // eslint-disable-next-line react-hooks/purity -- horodatage d'affichage des périodes en cours
  const maintenant = Date.now()

  const periodesAVenir = periodes
    .filter((p) => new Date(p.fin).getTime() > maintenant)
    .sort((a, b) => new Date(a.debut).getTime() - new Date(b.debut).getTime())

  const periodeEnCours = periodesAVenir.find((p) => new Date(p.debut).getTime() <= maintenant)
  const gardeActive = numeroOk && !!periodeEnCours
  const prochaine = periodesAVenir.find((p) => new Date(p.debut).getTime() > maintenant)

  const ajouter = async () => {
    if (!debut || !fin) {
      setErreur('Choisissez un début et une fin')
      return
    }
    setLoading(true)
    setErreur('')
    setMessage('')

    const res = await fetch('/api/pharmacie/garde-periodes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        pharmacieId,
        debut: new Date(debut).toISOString(),
        fin: new Date(fin).toISOString(),
      }),
    })
    const data = await res.json()
    setLoading(false)

    if (!res.ok) {
      setErreur(typeof data.error === 'string' ? data.error : "Erreur lors de l'ajout")
      return
    }

    setMessage('Période de garde programmée ✓')
    router.refresh()
  }

  const supprimer = async (id: string) => {
    setErreur('')
    setMessage('')

    const res = await fetch('/api/pharmacie/garde-periodes', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    })
    const data = await res.json()

    if (!res.ok) {
      setErreur(typeof data.error === 'string' ? data.error : 'Erreur lors de la suppression')
      return
    }

    setMessage('Période retirée ✓')
    router.refresh()
  }

  const enregistrerNumero = async () => {
    setLoadingNumero(true)
    setErreurNumero('')
    setMessageNumero('')

    const res = await fetch('/api/pharmacie/coordonnees', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ numeroGarde: numeroGardeSaisi }),
    })
    const data = await res.json()
    setLoadingNumero(false)

    if (!res.ok) {
      setErreurNumero(
        typeof data.error === 'string' ? data.error : "Erreur lors de l'enregistrement"
      )
      return
    }

    setMessageNumero('Numéro de garde enregistré')
    router.refresh()
  }

  const libellePeriode = (p: Periode) =>
    `${format(new Date(p.debut), "EEE d MMM 'à' H'h'mm", { locale: fr })}`

  return (
    <div className="ds-garde">
      <div className="ds-deco" style={{ top: -90, right: -70, width: 260, height: 260, background: 'var(--ds-indigo-soft)' }} />
      <div className="ds-deco" style={{ top: 34, right: 46, width: 14, height: 14, background: 'var(--ds-yellow)' }} />
      <div className="ds-gg">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <h2>Mode garde</h2>
          <p className="ds-mut" style={{ margin: 0, maxWidth: '44ch' }}>
            Pendant les périodes programmées, Paul fait le tri entre les vraies urgences
            (transférées à la pharmacie de garde) et les autres appels. En dehors de ces périodes,
            Paul fonctionne normalement.
          </p>
          <div className="ds-garde__box">
            <div className="ds-sec" style={{ color: 'var(--ds-yellow)' }}>
              Statut
            </div>
            <div style={{ fontFamily: 'var(--ds-display)', fontWeight: 800, fontSize: 26 }}>
              {gardeActive ? 'Garde active' : 'Garde inactive'}
            </div>
            <div className="ds-mut" style={{ fontSize: 13 }}>
              {gardeActive && periodeEnCours
                ? `Jusqu’à ${format(new Date(periodeEnCours.fin), "EEE d MMM 'à' H'h'mm", { locale: fr })}`
                : prochaine
                  ? `Prochaine garde : ${libellePeriode(prochaine)}`
                  : 'Aucune période programmée'}
            </div>
          </div>
          <div>
            <label className="ds-label" htmlFor="g1">
              Numéro de transfert des urgences (garde)
            </label>
            <input
              id="g1"
              type="tel"
              value={numeroGardeSaisi}
              onChange={(e) => setNumeroGardeSaisi(e.target.value)}
              className="ds-input"
              inputMode="tel"
              placeholder="Ex : +33652107571"
            />
            <span className="ds-mut" style={{ fontSize: 13 }}>
              Vérifiez-le avant chaque période de garde.
            </span>
            <div style={{ marginTop: 12 }}>
              <button
                type="button"
                onClick={enregistrerNumero}
                disabled={loadingNumero}
                className="ds-btn ds-btn--yellow"
              >
                {loadingNumero ? 'Enregistrement...' : 'Enregistrer le numéro'}
              </button>
            </div>
            {erreurNumero && <p style={{ color: '#FFB4A8', fontSize: 14, marginTop: 8 }}>{erreurNumero}</p>}
            {messageNumero && <p style={{ fontSize: 14, marginTop: 8 }}>{messageNumero}</p>}
          </div>
          {!numeroOk && (
            <div className="ds-alert">
              Le numéro de la pharmacie de garde n&apos;est pas encore renseigné. Enregistrez-le
              ci-dessus pour pouvoir programmer une période de garde.
            </div>
          )}
        </div>

        <div>
          <h2 style={{ marginBottom: 10 }}>Périodes de garde</h2>
          <div className="ds-garde__box" style={{ marginBottom: 12 }}>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <div style={{ flex: 1, minWidth: 140 }}>
                <label className="ds-label" htmlFor="g2">
                  Début
                </label>
                <input
                  id="g2"
                  type="datetime-local"
                  value={debut}
                  onChange={(e) => setDebut(e.target.value)}
                  className="ds-input"
                  disabled={!numeroOk}
                />
              </div>
              <div style={{ flex: 1, minWidth: 140 }}>
                <label className="ds-label" htmlFor="g3">
                  Fin
                </label>
                <input
                  id="g3"
                  type="datetime-local"
                  value={fin}
                  min={debut}
                  onChange={(e) => setFin(e.target.value)}
                  className="ds-input"
                  disabled={!numeroOk}
                />
              </div>
            </div>
            <button
              type="button"
              onClick={ajouter}
              disabled={loading || !numeroOk}
              className="ds-btn ds-btn--yellow"
              style={{ marginTop: 12 }}
            >
              <Icon name="plus" />
              {loading ? 'Enregistrement…' : 'Programmer'}
            </button>
            {erreur && <p style={{ color: '#FFB4A8', fontSize: 14, marginTop: 8 }}>{erreur}</p>}
            {message && <p style={{ fontSize: 14, marginTop: 8 }}>{message}</p>}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {periodesAVenir.length === 0 && <p className="ds-mut">Aucune période programmée.</p>}
            {periodesAVenir.map((p) => {
              const enCours = new Date(p.debut).getTime() <= maintenant
              return (
                <div key={p.id} className="ds-periode">
                  <div>
                    <b>{libellePeriode(p)}</b>
                    <div className="ds-mut" style={{ fontSize: 13 }}>
                      jusqu’à {format(new Date(p.fin), "EEE d MMM 'à' H'h'mm", { locale: fr })}
                    </div>
                  </div>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span className="ds-pill" style={{ background: enCours ? 'var(--ds-yellow)' : 'var(--ds-mint)' }}>
                      {enCours ? 'En cours' : 'À venir'}
                    </span>
                    <button
                      type="button"
                      onClick={() => supprimer(p.id)}
                      className="ds-btn ds-btn--ghost"
                      style={{ padding: '6px 10px' }}
                      aria-label="Retirer la période"
                    >
                      {enCours ? 'Arrêter / retirer' : 'Retirer'}
                    </button>
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
