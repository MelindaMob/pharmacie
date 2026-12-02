'use client'

import Logo from '@/components/Logo'
import DemandePharmacieForm from '@/components/DemandePharmacieForm'

function IconeCalendrier() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="5" width="18" height="16" rx="3" />
      <path d="M8 3v4M16 3v4M3 10h18" />
    </svg>
  )
}

function IconeMessage() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 5h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H9l-5 4V6a1 1 0 0 1 1-1z" />
    </svg>
  )
}

function IconeInfo() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v6M12 7.5v.5" />
    </svg>
  )
}

function IconeGarde() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 14.5A8.5 8.5 0 1 1 9.5 3 7 7 0 0 0 21 14.5z" />
    </svg>
  )
}

const BLOCS = [
  {
    titre: 'Prend les rendez-vous',
    texte:
      'Vaccinations, tests, conseils : les patients réservent par téléphone ou en ligne, directement dans votre agenda.',
    icone: IconeCalendrier,
  },
  {
    titre: 'Transmet les messages',
    texte:
      'Chaque appel est résumé par écrit, avec l\'heure. Les messages transférés indiquent aussi l\'horaire. Vous décidez de rappeler ou non.',
    icone: IconeMessage,
  },
  {
    titre: 'Renseigne les patients',
    texte:
      'Disponibilités, produits manquants et toutes les informations que votre pharmacie juge utiles.',
    icone: IconeInfo,
  },
  {
    titre: 'Régule la garde',
    texte:
      'Pendant vos gardes, les urgences sont triées et transférées à la pharmacie de garde. Les autres appels restent pris en charge.',
    icone: IconeGarde,
  },
] as const

export default function LandingPage() {
  return (
    <div className="relative flex-1 flex flex-col overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <span className="absolute -top-20 -left-10 w-72 h-72 rounded-full bg-[var(--color-sky)]" />
        <span className="absolute top-32 -right-16 w-64 h-64 rounded-full bg-[var(--color-lilac)]" />
        <span className="absolute bottom-10 left-[30%] w-40 h-40 rounded-full bg-[var(--color-yellow)]" />
      </div>

      <div className="relative z-[1] flex-1 flex flex-col items-center px-4 sm:px-6 pt-10 sm:pt-14 pb-16">
        <div className="max-w-3xl w-full text-center min-w-0">
          <div className="flex justify-center mb-5 animate-fade-up">
            <Logo className="h-12 sm:h-14 w-auto" href={null} priority />
          </div>
          <h1 className="text-[32px] sm:text-[40px] leading-[1.05] mb-4 animate-fade-up">
            Votre téléphoniste virtuelle, au service de votre pharmacie.
          </h1>
          <p className="text-[var(--color-ink-soft)] text-sm sm:text-base leading-relaxed mb-6 sm:mb-8 animate-fade-up-delay max-w-xl mx-auto">
            Une assistante vocale qui décroche pour votre pharmacie, répond aux patients et vous
            transmet l&apos;essentiel.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 mb-5 sm:mb-6 animate-fade-up-delay text-left min-w-0">
            {BLOCS.map((bloc) => (
              <article
                key={bloc.titre}
                className="ui-panel p-4 sm:p-5 min-w-0"
              >
                <span className="inline-flex w-9 h-9 items-center justify-center rounded-[13px] bg-[var(--color-ink)] text-white mb-3">
                  <bloc.icone />
                </span>
                <h2 className="text-base mb-1.5">{bloc.titre}</h2>
                <p className="text-sm text-[var(--color-ink-soft)] leading-relaxed">{bloc.texte}</p>
              </article>
            ))}
          </div>

          <p className="text-center text-xs sm:text-sm text-[var(--color-ink-soft)] mb-8 sm:mb-10 animate-fade-up-delay">
            Et en cas d&apos;indisponibilité, mise en relation avec votre groupement.
          </p>

          <div className="max-w-xl mx-auto">
            <DemandePharmacieForm className="animate-fade-up-delay text-left" />
          </div>
        </div>
      </div>
    </div>
  )
}
