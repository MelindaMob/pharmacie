import type { Metadata } from 'next'
import Link from 'next/link'
import Logo from '@/components/Logo'

export const metadata: Metadata = {
  title: 'Page introuvable',
}

export default function NotFound() {
  return (
    <div className="relative flex-1 flex flex-col overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <span className="absolute -top-20 -left-10 w-72 h-72 rounded-full bg-[var(--color-coral)]" />
        <span className="absolute top-32 -right-16 w-64 h-64 rounded-full bg-[var(--color-lilac)]" />
      </div>

      <div className="relative z-[1] flex-1 flex flex-col items-center justify-center px-4 sm:px-6 py-16 sm:py-24">
        <div className="max-w-md w-full text-center animate-fade-up">
          <div className="flex justify-center mb-6">
            <Logo className="h-10 sm:h-11 w-auto" />
          </div>

          <p className="text-6xl sm:text-7xl font-extrabold text-[var(--color-ink)]/15 mb-2">404</p>
          <h1 className="text-xl sm:text-2xl text-[var(--color-ink)] mb-2">Page introuvable</h1>
          <p className="text-sm sm:text-base text-[var(--color-ink-soft)] leading-relaxed mb-8">
            Cette adresse n&apos;existe pas ou a été déplacée. Vérifiez l&apos;URL ou
            revenez à l&apos;accueil.
          </p>

          <div className="ui-panel p-6 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link href="/" className="ui-btn-primary w-full sm:w-auto">
              Retour à l&apos;accueil
            </Link>
            <Link href="/connexion" className="ui-btn-ghost w-full sm:w-auto">
              Se connecter
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
