'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import Logo from '@/components/Logo'
import AuthFrame from '@/components/AuthFrame'
import Icon from '@/components/pharma/Icon'

export default function InscriptionClientPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [nom, setNom] = useState('')
  const [telephone, setTelephone] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    const res = await fetch('/api/inscription', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, nom, telephone }),
    })
    const data = await res.json()

    if (data.error) {
      setLoading(false)
      setError(data.error)
      return
    }

    const supabase = createClient()
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    setLoading(false)

    if (signInError) {
      setError(
        'Compte créé, mais erreur de connexion automatique. Essayez de vous connecter.'
      )
      return
    }

    router.push('/dashboard-client')
    router.refresh()
  }

  return (
    <AuthFrame>
      <div className="ui-panel p-6 sm:p-8">
        <Link
          href="/inscription"
          className="text-sm font-bold text-[var(--color-ink-soft)] hover:text-[var(--color-ink)] mb-4 inline-flex items-center gap-1"
        >
          <Icon name="chevronLeft" size={16} />
          Retour
        </Link>

        <div className="flex justify-center mb-6">
          <Logo className="h-9 sm:h-10 w-auto" href="/" />
        </div>
        <h1 className="text-[28px] text-center text-[var(--color-ink)] mb-6">
          Créer un compte client
        </h1>

        <form onSubmit={handleSubmit} className="space-y-4">
          {(
            [
              { label: 'Nom', value: nom, setter: setNom, type: 'text' as const },
              {
                label: 'Téléphone',
                value: telephone,
                setter: setTelephone,
                type: 'tel' as const,
                placeholder: '0652774261',
              },
              { label: 'Email', value: email, setter: setEmail, type: 'email' as const },
              {
                label: 'Mot de passe',
                value: password,
                setter: setPassword,
                type: 'password' as const,
              },
            ] as const
          ).map((f) => (
            <div key={f.label}>
              <label className="ui-label">{f.label}</label>
              <input
                type={f.type}
                value={f.value}
                onChange={(e) => f.setter(e.target.value)}
                required
                placeholder={'placeholder' in f ? f.placeholder : undefined}
                minLength={f.type === 'password' ? 6 : undefined}
                className="ui-input"
              />
            </div>
          ))}
          <p className="text-xs text-[var(--color-ink-soft)] leading-relaxed">
            Si vous avez déjà pris un RDV avec ce numéro, il sera automatiquement lié à votre
            compte.
          </p>

          {error && <p className="text-[var(--color-red)] text-sm font-bold">{error}</p>}

          <button type="submit" disabled={loading} className="ui-btn-primary w-full">
            {loading ? 'Création...' : 'Créer mon compte'}
          </button>
        </form>

        <p className="text-sm text-center mt-5 text-[var(--color-ink-soft)]">
          Déjà un compte ?{' '}
          <Link href="/connexion" className="text-[var(--color-primary)] font-bold hover:underline">
            Se connecter
          </Link>
        </p>
      </div>
    </AuthFrame>
  )
}
