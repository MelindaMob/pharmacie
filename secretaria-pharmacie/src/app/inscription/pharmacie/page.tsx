'use client'

import Link from 'next/link'
import Logo from '@/components/Logo'
import AuthFrame from '@/components/AuthFrame'
import DemandePharmacieForm from '@/components/DemandePharmacieForm'
import Icon from '@/components/pharma/Icon'

export default function InscriptionPharmaciePage() {
  return (
    <AuthFrame width="xl">
      <Link
        href="/inscription"
        className="text-sm font-bold text-[var(--color-ink)] mb-4 inline-flex items-center gap-1"
      >
        <Icon name="chevronLeft" size={16} />
        Retour
      </Link>

      <div className="flex justify-center mb-6">
        <Logo className="h-9 sm:h-10 w-auto" href="/" />
      </div>

      <DemandePharmacieForm titre="Demander une démo" />

      <p className="text-sm text-center mt-5 text-[var(--color-ink-soft)]">
        Déjà un compte pharmacie ?{' '}
        <Link href="/connexion" className="text-[var(--color-primary)] font-bold hover:underline">
          Se connecter
        </Link>
      </p>
    </AuthFrame>
  )
}
