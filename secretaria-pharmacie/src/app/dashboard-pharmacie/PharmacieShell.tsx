'use client'

import Link from 'next/link'
import BoutonDeconnexion from '@/components/BoutonDeconnexion'
import Logo from '@/components/Logo'
import Icon, { type IconName } from '@/components/pharma/Icon'

export type PharmaTab = {
  key: string
  label: string
  labelCourt?: string
  href: string
  icon: IconName
  badge?: number
  disabled?: boolean
}

function Badge({ n }: { n: number }) {
  if (n <= 0) return null
  return <span className="ds-badge">{n > 99 ? '99+' : n}</span>
}

function NavLink({
  tab,
  isActif,
  court,
}: {
  tab: PharmaTab
  isActif: boolean
  court?: boolean
}) {
  const contenu = (
    <>
      <Icon name={tab.icon} size={22} />
      <span>{court ? (tab.labelCourt ?? tab.label) : tab.label}</span>
      {tab.badge != null ? <Badge n={tab.badge} /> : null}
    </>
  )

  if (tab.disabled) {
    return (
      <span
        className="ds-nav-off"
        title="Configurez d'abord vos horaires dans Paramètres"
        aria-disabled="true"
      >
        {contenu}
      </span>
    )
  }

  return (
    <Link href={tab.href} aria-current={isActif ? 'page' : undefined}>
      {contenu}
    </Link>
  )
}

export default function PharmacieShell({
  tabs,
  actif,
  nomPharmacie,
  children,
}: {
  tabs: PharmaTab[]
  actif: string
  nomPharmacie?: string
  children: React.ReactNode
}) {
  return (
    <div className="ds-app">
      <aside className="ds-side" aria-label="Navigation">
        <div className="ds-brand">
          <Logo className="h-8 w-auto" href="/dashboard-pharmacie" />
          {nomPharmacie ? (
            <div className="ds-mut" style={{ fontSize: 13 }}>
              {nomPharmacie}
            </div>
          ) : null}
        </div>
        {tabs.map((tab) => (
          <NavLink key={tab.key} tab={tab} isActif={actif === tab.key} />
        ))}
        <div className="ds-logout">
          <BoutonDeconnexion
            className="ds-nav-btn !shadow-none !justify-start w-full"
            label="Se déconnecter"
          />
        </div>
      </aside>

      <main className="ds-main">
        <div className="ds-page">{children}</div>
      </main>

      <nav className="ds-bottom" aria-label="Navigation">
        {tabs.map((tab) => (
          <NavLink key={tab.key} tab={tab} isActif={actif === tab.key} court />
        ))}
      </nav>
    </div>
  )
}
