'use client'

import Logo from '@/components/Logo'
import DemandePharmacieForm from '@/components/DemandePharmacieForm'

export default function LandingPage() {
  return (
    <div className="relative flex-1 flex flex-col overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <span className="absolute -top-20 -left-10 w-72 h-72 rounded-full bg-[var(--color-sky)]" />
        <span className="absolute top-32 -right-16 w-64 h-64 rounded-full bg-[var(--color-lilac)]" />
        <span className="absolute bottom-10 left-[30%] w-40 h-40 rounded-full bg-[var(--color-yellow)]" />
      </div>

      <div className="relative z-[1] flex-1 flex flex-col items-center px-4 sm:px-6 pt-10 sm:pt-14 pb-16">
        <div className="max-w-xl w-full text-center">
          <div className="flex justify-center mb-5 animate-fade-up">
            <Logo className="h-12 sm:h-14 w-auto" href={null} priority />
          </div>
          <h1 className="text-[32px] sm:text-[40px] leading-[1.05] mb-4 animate-fade-up">
            L&apos;agenda de votre pharmacie, enfin simple.
          </h1>
          <p className="text-[var(--color-ink-soft)] text-sm sm:text-base leading-relaxed mb-8 sm:mb-10 animate-fade-up-delay">
            La solution de prise de rendez-vous pensée pour les pharmacies : agenda en ligne,
            gestion des créneaux, et mise en relation avec votre groupement en cas
            d&apos;indisponibilité.
          </p>

          <DemandePharmacieForm className="animate-fade-up-delay text-left" />
        </div>
      </div>
    </div>
  )
}
