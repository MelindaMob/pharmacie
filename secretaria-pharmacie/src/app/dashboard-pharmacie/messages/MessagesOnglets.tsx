'use client'

import { useRouter } from 'next/navigation'
import type { ReactNode } from 'react'

export default function MessagesOnglets({
  onglet,
  nbNonLus,
  tchats,
  recus,
}: {
  onglet: 'tchats' | 'recus'
  nbNonLus: number
  tchats: ReactNode
  recus: ReactNode
}) {
  const router = useRouter()

  return (
    <>
      <div className="ds-dtop">
        <h1>Messages</h1>
      </div>
      <div className="ds-tb">
        <div className="ds-seg" role="group" aria-label="Type de messages">
          <button
            type="button"
            aria-pressed={onglet === 'recus'}
            onClick={() => router.push('/dashboard-pharmacie/messages')}
          >
            Messages reçus
          </button>
          <button
            type="button"
            aria-pressed={onglet === 'tchats'}
            onClick={() => router.push('/dashboard-pharmacie/messages?onglet=tchats')}
          >
            Tchats
            {nbNonLus > 0 ? (
              <span className="ds-badge" style={{ position: 'static', display: 'inline-flex', marginLeft: 4 }}>
                {nbNonLus > 99 ? '99+' : nbNonLus}
              </span>
            ) : null}
          </button>
        </div>
      </div>
      {onglet === 'recus' ? recus : tchats}
    </>
  )
}
