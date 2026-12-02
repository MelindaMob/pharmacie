'use client'

import { formatDistanceToNow } from 'date-fns'
import { fr } from 'date-fns/locale'

type Conversation = {
  id: string
  client_nom?: string
  token_gestion?: string
  creneaux: { debut: string; pharmacies?: { nom: string } | null } | null
  messages: { contenu: string; created_at: string; expediteur: string }[]
}

export default function ListeConversations({
  reservations,
  role,
}: {
  reservations: Conversation[]
  role: 'pharmacie' | 'client'
}) {
  const avecMessages = reservations
    .filter((r) => r.messages && r.messages.length > 0)
    .sort((a, b) => {
      const lastA = Math.max(...a.messages.map((m) => new Date(m.created_at).getTime()))
      const lastB = Math.max(...b.messages.map((m) => new Date(m.created_at).getTime()))
      return lastB - lastA
    })

  if (avecMessages.length === 0) {
    return (
      <p className={role === 'pharmacie' ? 'ds-mut' : 'text-[var(--color-ink-soft)] text-sm'}>
        Aucune conversation pour le moment.
      </p>
    )
  }

  return (
    <div className="space-y-2">
      {avecMessages.map((r) => {
        const dernierMessage = [...r.messages].sort(
          (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        )[0]
        const titre = role === 'pharmacie' ? r.client_nom : r.creneaux?.pharmacies?.nom
        const href =
          role === 'pharmacie'
            ? `/dashboard-pharmacie/messages/${r.id}`
            : `/rdv/gestion/${r.token_gestion}`

        const initiale = (titre ?? '?').replace(/^(Mme|M\.|Dr)\s+/i, '')[0]?.toUpperCase() ?? '?'
        const dateRdv = r.creneaux?.debut
          ? new Date(r.creneaux.debut).toLocaleDateString('fr-FR', {
              weekday: 'short',
              day: 'numeric',
              month: 'short',
              hour: '2-digit',
              minute: '2-digit',
            })
          : formatDistanceToNow(new Date(dernierMessage.created_at), {
              addSuffix: true,
              locale: fr,
            })

        return (
          <a
            key={r.id}
            href={href}
            className={
              role === 'pharmacie'
                ? 'ds-conv'
                : 'block ui-panel p-4 hover:border-[var(--color-primary)]/30 transition-colors'
            }
          >
            {role === 'pharmacie' ? <span className="ds-av">{initiale}</span> : null}
            <span style={{ flex: 1, minWidth: 0 }}>
              <span style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                <b>{titre ?? 'Conversation'}</b>
                <span className={role === 'pharmacie' ? 'ds-mut' : 'text-xs text-[var(--color-ink-soft)] whitespace-nowrap shrink-0'} style={{ fontSize: 12, whiteSpace: 'nowrap' }}>
                  {role === 'pharmacie' ? dateRdv : formatDistanceToNow(new Date(dernierMessage.created_at), { addSuffix: true, locale: fr })}
                </span>
              </span>
              <span className={role === 'pharmacie' ? 'ds-mut' : 'text-sm text-[var(--color-ink-soft)] truncate mt-1.5'} style={role === 'pharmacie' ? { display: 'block', fontSize: 14, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' } : undefined}>
                {dernierMessage.contenu}
              </span>
            </span>
          </a>
        )
      })}
    </div>
  )
}
