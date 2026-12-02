'use client'

import Link from 'next/link'
import Logo from '@/components/Logo'
import AuthFrame from '@/components/AuthFrame'
import Icon from '@/components/pharma/Icon'

export default function InscriptionChoixPage() {
  return (
    <AuthFrame width="md">
      <div className="ui-panel p-6 sm:p-8">
        <div className="flex justify-center mb-6">
          <Logo className="h-9 sm:h-10 w-auto" href="/" />
        </div>

        <h1 className="text-[28px] text-center text-[var(--color-ink)] mb-2">S&apos;inscrire</h1>
        <p className="text-sm text-center text-[var(--color-ink-soft)] mb-6">
          Vous êtes une pharmacie ou un client ?
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Link
            href="/inscription/pharmacie"
            className="rounded-[22px] p-5 text-left bg-[var(--color-mint)] hover:brightness-95 transition group"
          >
            <span className="inline-flex w-10 h-10 items-center justify-center rounded-[13px] bg-[var(--color-ink)] text-white mb-3">
              <Icon name="plus" size={20} />
            </span>
            <p className="font-extrabold text-[var(--color-ink)]">Pharmacie</p>
            <p className="text-xs text-[var(--color-ink)]/70 mt-1 leading-relaxed">
              Demander une démo et rejoindre Secretar.IA
            </p>
          </Link>

          <Link
            href="/inscription/client"
            className="rounded-[22px] p-5 text-left bg-[var(--color-sky)] hover:brightness-95 transition group"
          >
            <span className="inline-flex w-10 h-10 items-center justify-center rounded-[13px] bg-[var(--color-ink)] text-white mb-3">
              <Icon name="users" size={20} />
            </span>
            <p className="font-extrabold text-[var(--color-ink)]">Client</p>
            <p className="text-xs text-[var(--color-ink)]/70 mt-1 leading-relaxed">
              Créer un compte pour gérer vos rendez-vous
            </p>
          </Link>
        </div>

        <p className="text-sm text-center mt-6 text-[var(--color-ink-soft)]">
          Déjà un compte ?{' '}
          <Link href="/connexion" className="text-[var(--color-primary)] font-bold hover:underline">
            Se connecter
          </Link>
        </p>
      </div>
    </AuthFrame>
  )
}
