'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import AdresseAutocomplete from '@/components/AdresseAutocomplete'
import { normaliserNumeroFrancais } from '@/lib/telephone'

type PharmacieAdmin = {
  id: string
  nom: string
  adresse: string
  telephone: string
  retell_phone_number: string | null
  numero_garde: string | null
  garde_seule: boolean
  rappel_sms_actif: boolean
  numero_sms_garde: string | null
  email: string
  groupement_nom: string | null
  horaires_ouverture: Record<
    string,
    { debut: string; fin: string }[] | { debut: string; fin: string } | null
  > | null
  types_rdv: { id: string; nom: string; duree_minutes: number }[]
}

type Plage = { debut: string; fin: string }

function versPlages(valeur: unknown): Plage[] {
  if (!valeur) return []
  if (Array.isArray(valeur)) {
    return valeur.filter(
      (p): p is Plage =>
        !!p && typeof p === 'object' && typeof p.debut === 'string' && typeof p.fin === 'string'
    )
  }
  if (typeof valeur === 'object' && valeur !== null && 'debut' in valeur && 'fin' in valeur) {
    const p = valeur as Plage
    if (typeof p.debut === 'string' && typeof p.fin === 'string') return [p]
  }
  return []
}

function libellePlage(p: Plage) {
  return `${p.debut.slice(0, 5)} – ${p.fin.slice(0, 5)}`
}

const JOURS = [
  ['lundi', 'Lundi'],
  ['mardi', 'Mardi'],
  ['mercredi', 'Mercredi'],
  ['jeudi', 'Jeudi'],
  ['vendredi', 'Vendredi'],
  ['samedi', 'Samedi'],
  ['dimanche', 'Dimanche'],
] as const

export default function FichePharmacieAdmin({ pharmacie }: { pharmacie: PharmacieAdmin }) {
  const router = useRouter()
  const [nom, setNom] = useState(pharmacie.nom)
  const [adresse, setAdresse] = useState(pharmacie.adresse ?? '')
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null)
  const [telephone, setTelephone] = useState(pharmacie.telephone ?? '')
  const [retellPhoneNumber, setRetellPhoneNumber] = useState(
    pharmacie.retell_phone_number ?? ''
  )
  const [numeroGarde, setNumeroGarde] = useState(
    pharmacie.numero_garde ? normaliserNumeroFrancais(pharmacie.numero_garde) : ''
  )
  const [gardeActive, setGardeActive] = useState(!!pharmacie.numero_garde?.trim())
  const [gardeSeule, setGardeSeule] = useState(!!pharmacie.garde_seule)
  const [rappelSms, setRappelSms] = useState(!!pharmacie.rappel_sms_actif)
  const [numeroSmsGarde, setNumeroSmsGarde] = useState(
    pharmacie.numero_sms_garde ? normaliserNumeroFrancais(pharmacie.numero_sms_garde) : ''
  )
  const [email, setEmail] = useState(pharmacie.email ?? '')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [erreur, setErreur] = useState('')
  const [loadingReset, setLoadingReset] = useState(false)
  const [messageReset, setMessageReset] = useState('')
  const [erreurReset, setErreurReset] = useState('')
  const [lienReset, setLienReset] = useState('')
  const [copieOk, setCopieOk] = useState(false)

  useEffect(() => {
    setNom(pharmacie.nom)
    setAdresse(pharmacie.adresse ?? '')
    setTelephone(pharmacie.telephone ?? '')
    setRetellPhoneNumber(pharmacie.retell_phone_number ?? '')
    setNumeroGarde(
      pharmacie.numero_garde ? normaliserNumeroFrancais(pharmacie.numero_garde) : ''
    )
    setGardeActive(!!pharmacie.numero_garde?.trim())
    setGardeSeule(!!pharmacie.garde_seule)
    setRappelSms(!!pharmacie.rappel_sms_actif)
    setNumeroSmsGarde(
      pharmacie.numero_sms_garde ? normaliserNumeroFrancais(pharmacie.numero_sms_garde) : ''
    )
    setEmail(pharmacie.email ?? '')
    setCoords(null)
  }, [pharmacie])

  const enregistrer = async () => {
    if (gardeActive && !numeroGarde.trim()) {
      setErreur('Indiquez le numéro de la pharmacie de garde, ou désactivez le mode garde')
      return
    }

    setLoading(true)
    setErreur('')
    setMessage('')

    const res = await fetch('/api/admin/modifier-pharmacie', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        pharmacieId: pharmacie.id,
        nom,
        adresse,
        telephone,
        retellPhoneNumber,
        numeroGarde: gardeActive ? normaliserNumeroFrancais(numeroGarde) : '',
        gardeSeule: gardeActive && gardeSeule,
        rappelSmsActif: rappelSms,
        numeroSmsGarde: gardeActive && numeroSmsGarde.trim() ? normaliserNumeroFrancais(numeroSmsGarde) : '',
        email,
        ...(coords ? { lat: coords.lat, lng: coords.lng } : {}),
      }),
    })
    const data = await res.json()
    setLoading(false)

    if (!res.ok || data.error) {
      setErreur(data.error ?? 'Erreur lors de l’enregistrement')
      return
    }

    setMessage('Informations enregistrées')
    setCoords(null)
    router.refresh()
  }

  const envoyerLienMdp = async () => {
    setLoadingReset(true)
    setErreurReset('')
    setMessageReset('')
    setLienReset('')
    setCopieOk(false)

    const res = await fetch('/api/admin/reinitialiser-mdp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pharmacieId: pharmacie.id }),
    })
    const data = await res.json()
    setLoadingReset(false)

    if (!res.ok || data.error) {
      setErreurReset(typeof data.error === 'string' ? data.error : 'Erreur lors de l’envoi')
      return
    }

    const emailEnvoye = typeof data.email === 'string' && data.email ? data.email : pharmacie.email
    if (emailEnvoye) setMessageReset(`Lien envoyé à ${emailEnvoye}`)
    if (typeof data.lien === 'string' && data.lien) setLienReset(data.lien)
  }

  const copierLien = async () => {
    if (!lienReset) return
    try {
      await navigator.clipboard.writeText(lienReset)
      setCopieOk(true)
    } catch {
      setCopieOk(false)
    }
  }

  return (
    <div className="max-w-2xl">
      <Link
        href="/admin/pharmacies"
        className="inline-flex items-center gap-1.5 text-sm text-[var(--color-ink-soft)] hover:text-[var(--color-ink)] mb-4"
      >
        <span aria-hidden>←</span> Retour aux pharmacies
      </Link>

      <h1 className="font-[family-name:var(--font-display)] text-2xl text-[var(--color-ink)] mb-1">
        Fiche pharmacie
      </h1>
      <p className="text-sm text-[var(--color-ink-soft)] mb-6">
        Vue admin — pas de prise de rendez-vous.
        {pharmacie.groupement_nom ? ` · Groupement : ${pharmacie.groupement_nom}` : ''}
      </p>

      {(!pharmacie.adresse?.trim() || !pharmacie.telephone?.trim()) && (
        <div className="mb-6 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 space-y-0.5">
          {!pharmacie.adresse?.trim() && <p>⚠ Adresse manquante</p>}
          {!pharmacie.telephone?.trim() && <p>⚠ Téléphone manquant</p>}
        </div>
      )}

      <div className="ui-panel p-4 sm:p-6 space-y-4 mb-6">
        <div>
          <label className="ui-label">Nom</label>
          <input
            type="text"
            value={nom}
            onChange={(e) => setNom(e.target.value)}
            className="ui-input"
          />
        </div>

        <div>
          <label className="ui-label">Adresse</label>
          <AdresseAutocomplete
            valeurInitiale={adresse}
            onSelect={(s) => {
              setAdresse(s.label)
              setCoords({ lat: s.lat, lng: s.lng })
            }}
          />
          {adresse && (
            <p className="text-xs text-[var(--color-ink-soft)] mt-1.5">{adresse}</p>
          )}
        </div>

        <div>
          <label className="ui-label">Email de connexion</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="ui-input"
            placeholder="email@pharmacie.fr"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="ui-label">Téléphone pharmacie</label>
            <input
              type="tel"
              value={telephone}
              onChange={(e) => setTelephone(e.target.value)}
              className="ui-input"
            />
          </div>
          <div>
            <label className="ui-label">Numéro vocal Léa (Telnyx/Retell)</label>
            <input
              type="tel"
              value={retellPhoneNumber}
              onChange={(e) => setRetellPhoneNumber(e.target.value)}
              className="ui-input"
              placeholder="Optionnel"
            />
          </div>
        </div>

        <label className="flex items-center gap-2 text-sm text-[var(--color-ink)] cursor-pointer select-none">
          <input
            type="checkbox"
            checked={gardeActive}
            onChange={(e) => {
              setGardeActive(e.target.checked)
              if (!e.target.checked) {
                setNumeroGarde('')
                setNumeroSmsGarde('')
                setGardeSeule(false)
              }
            }}
            className="rounded border-[var(--color-line)]"
          />
          Mode garde activé
        </label>
        {gardeActive && (
          <div>
            <label className="ui-label">Numéro de la pharmacie de garde (transfert des urgences)</label>
            <input
              type="tel"
              value={numeroGarde}
              onChange={(e) => setNumeroGarde(normaliserNumeroFrancais(e.target.value))}
              className="ui-input"
              placeholder="Ex : +33652107571"
              inputMode="tel"
            />
          </div>
        )}
        {gardeActive && (
          <div>
            <label className="ui-label">Mobile du pharmacien pour les alertes SMS (optionnel)</label>
            <input
              type="tel"
              value={numeroSmsGarde}
              onChange={(e) => setNumeroSmsGarde(normaliserNumeroFrancais(e.target.value))}
              className="ui-input"
              placeholder="Ex : +33612345678"
              inputMode="tel"
            />
          </div>
        )}
        {gardeActive && (
          <label className="flex items-center gap-2 text-sm text-[var(--color-ink)] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={gardeSeule}
              onChange={(e) => setGardeSeule(e.target.checked)}
              className="rounded border-[var(--color-line)]"
            />
            Garde seule (le numéro reste toujours en mode garde, sans prise de RDV)
          </label>
        )}

        <label className="flex items-center gap-2 text-sm text-[var(--color-ink)] cursor-pointer select-none">
          <input
            type="checkbox"
            checked={rappelSms}
            onChange={(e) => setRappelSms(e.target.checked)}
            className="rounded border-[var(--color-line)]"
          />
          Rappel par SMS avant le rendez-vous (option)
        </label>

        {erreur && <p className="text-red-600 text-sm">{erreur}</p>}
        {message && <p className="text-[var(--color-accent)] text-sm">{message}</p>}

        <button
          type="button"
          onClick={enregistrer}
          disabled={loading}
          className="ui-btn-primary w-full sm:w-auto"
        >
          {loading ? 'Enregistrement...' : 'Enregistrer les modifications'}
        </button>

        <div className="pt-4 border-t border-[var(--color-line)] space-y-3">
          {pharmacie.email ? (
            <p className="text-sm text-[var(--color-ink-soft)]">
              Compte :{' '}
              <span className="font-medium text-[var(--color-ink)]">{pharmacie.email}</span>
            </p>
          ) : null}
          <button
            type="button"
            onClick={() => void envoyerLienMdp()}
            disabled={loadingReset}
            className="ui-btn-ghost w-full sm:w-auto"
          >
            {loadingReset
              ? 'Envoi...'
              : 'Envoyer un lien de réinitialisation du mot de passe'}
          </button>
          {erreurReset && <p className="text-red-600 text-sm">{erreurReset}</p>}
          {messageReset && <p className="text-[var(--color-accent)] text-sm">{messageReset}</p>}
          {lienReset ? (
            <div className="space-y-2">
              <p className="text-sm text-[var(--color-ink-soft)]">
                L&apos;envoi d&apos;email a échoué, copie ce lien et transmets-le au pharmacien.
              </p>
              <input type="text" readOnly value={lienReset} className="ui-input" />
              <button type="button" onClick={() => void copierLien()} className="ui-btn-ghost">
                {copieOk ? 'Copié' : 'Copier'}
              </button>
            </div>
          ) : null}
        </div>
      </div>

      <div className="ui-panel p-4 sm:p-6 mb-6">
        <h2 className="font-medium text-[var(--color-ink)] mb-3">Horaires d&apos;ouverture</h2>
        {pharmacie.horaires_ouverture &&
        Object.keys(pharmacie.horaires_ouverture).length > 0 ? (
          <div className="space-y-1.5 font-[family-name:var(--font-mono)] text-sm">
            {JOURS.map(([key, label]) => {
              const plages = versPlages(pharmacie.horaires_ouverture?.[key])
              return (
                <div key={key} className="flex justify-between gap-4">
                  <span className="text-[var(--color-ink-soft)]">{label}</span>
                  <span
                    className={
                      plages.length > 0 ? 'text-[var(--color-ink)] text-right' : 'text-[var(--color-line)]'
                    }
                  >
                    {plages.length > 0 ? plages.map(libellePlage).join(' · ') : 'Fermé'}
                  </span>
                </div>
              )
            })}
          </div>
        ) : (
          <p className="text-sm text-[var(--color-ink-soft)]">Horaires non configurés.</p>
        )}
      </div>

      <div className="ui-panel p-4 sm:p-6">
        <h2 className="font-medium text-[var(--color-ink)] mb-3">Types de rendez-vous</h2>
        {pharmacie.types_rdv.length === 0 ? (
          <p className="text-sm text-[var(--color-ink-soft)]">Aucun type configuré.</p>
        ) : (
          <ul className="space-y-2 text-sm">
            {pharmacie.types_rdv.map((t) => (
              <li
                key={t.id}
                className="flex justify-between gap-3 border-b border-[var(--color-line)] last:border-0 pb-2 last:pb-0"
              >
                <span className="text-[var(--color-ink)]">{t.nom}</span>
                <span className="text-[var(--color-ink-soft)] font-[family-name:var(--font-mono)]">
                  {t.duree_minutes} min
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
