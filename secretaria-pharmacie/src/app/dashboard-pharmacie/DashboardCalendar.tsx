'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Calendar, dateFnsLocalizer, type View } from 'react-big-calendar'
import { format, parse, startOfWeek, getDay } from 'date-fns'
import { fr } from 'date-fns/locale'
import 'react-big-calendar/lib/css/react-big-calendar.css'
import DetailReservation from './DetailReservation'
import AjouterRdvModal from './AjouterRdvModal'
import Icon from '@/components/pharma/Icon'
import { formatCreneauFr, formatHeureCourte } from '@/lib/pharmacie/statutOuverture'

const locales = { fr }
const localizer = dateFnsLocalizer({
  format,
  parse,
  startOfWeek: () => startOfWeek(new Date(), { locale: fr }),
  getDay,
  locales,
})

type ReservationInfo = {
  id: string
  client_nom: string
  client_telephone: string
  client_email: string | null
  statut: string
  canal?: string
  professionnel_id?: string | null
}

type Creneau = {
  id: string
  debut: string
  fin: string
  statut: string
  type_rdv_id: string
  types_rdv: { nom: string } | null
  reservations: ReservationInfo[]
}

type FiltreStatut = 'confirme' | 'disponible'

type CalendarEvent = {
  id: string
  title: string
  start: Date
  end: Date
  resource: {
    estDispo: boolean
    reservation: ReservationInfo | undefined
    typeId: string
    typeNom: string
    debut: string
    proNom?: string
    options?: { creneauId: string; typeNom: string }[]
  }
}

const OPTIONS_FILTRE: { key: FiltreStatut; label: string }[] = [
  { key: 'confirme', label: 'Confirmés' },
  { key: 'disponible', label: 'Disponibles' },
]

const MESSAGES_FR = {
  today: "Aujourd'hui",
  previous: 'Précédent',
  next: 'Suivant',
  month: 'Mois',
  week: 'Semaine',
  day: 'Jour',
  agenda: 'Agenda',
  date: 'Date',
  time: 'Heure',
  event: 'Événement',
  noEventsInRange: 'Aucun rendez-vous sur cette période.',
  showMore: (total: number) => `+ ${total} de plus`,
}

function couleurCanal(canal?: string) {
  if (canal === 'vocal') return 'var(--ds-lilac)'
  if (canal === 'manuel') return 'var(--ds-yellow)'
  return 'var(--ds-sky)'
}

function CalendarToolbar({
  label,
  onNavigate,
  onView,
  view,
}: {
  label: string
  onNavigate: (action: 'PREV' | 'NEXT' | 'TODAY') => void
  onView: (view: View) => void
  view: View
}) {
  const vues: { key: View; label: string }[] = [
    { key: 'week', label: 'Semaine' },
    { key: 'day', label: 'Jour' },
    { key: 'agenda', label: 'Agenda' },
  ]

  return (
    <div className="ds-tb" style={{ justifyContent: 'space-between' }}>
      <button type="button" onClick={() => onNavigate('TODAY')} className="ds-btn ds-btn--ghost">
        Aujourd&apos;hui
      </button>
      <div className="ds-nav2">
        <button
          type="button"
          onClick={() => onNavigate('PREV')}
          aria-label="Période précédente"
          className="ds-btn ds-btn--ghost"
          style={{ padding: '9px 12px' }}
        >
          <Icon name="chevronLeft" />
        </button>
        <b style={{ minWidth: 150, textAlign: 'center' }}>{label}</b>
        <button
          type="button"
          onClick={() => onNavigate('NEXT')}
          aria-label="Période suivante"
          className="ds-btn ds-btn--ghost"
          style={{ padding: '9px 12px' }}
        >
          <Icon name="chevronRight" />
        </button>
      </div>
      <div className="ds-seg" role="group" aria-label="Affichage">
        {vues.map((v) => (
          <button
            key={v.key}
            type="button"
            onClick={() => onView(v.key)}
            aria-pressed={view === v.key}
          >
            {v.label}
          </button>
        ))}
      </div>
    </div>
  )
}

function CalendarEventCard({ event }: { event: CalendarEvent }) {
  return (
    <div className="ds-event-inner">
      <b>{event.title}</b>
      <span>
        {formatHeureCourte(event.start)}
        {event.resource.proNom ? ` · ${event.resource.proNom}` : ''}
      </span>
    </div>
  )
}

function reservationsPourFiltre(creneau: Creneau, filtre: FiltreStatut): ReservationInfo[] {
  const resas = creneau.reservations ?? []
  if (filtre === 'disponible') return []
  return resas.filter((r) => r.statut === 'confirme')
}

export default function DashboardCalendar({
  creneaux,
  pharmacieId,
  professionnels = [],
  equipeParTypeId = {},
}: {
  creneaux: Creneau[]
  pharmacieId: string
  professionnels?: { id: string; nom: string; actif: boolean }[]
  equipeParTypeId?: Record<string, string[]>
}) {
  const router = useRouter()
  const [filtre, setFiltre] = useState<FiltreStatut>('confirme')
  const [filtrePros, setFiltrePros] = useState<string[]>(['tous'])
  const [view, setView] = useState<View>('week')
  const [date, setDate] = useState(() => new Date())
  const [desktop, setDesktop] = useState(false)
  const [reservationOuverte, setReservationOuverte] = useState<{
    id: string
    clientNom: string
    clientTelephone: string
    clientEmail?: string | null
    typeRdv: string
    typeRdvId: string
    dateHeure: string
    canal?: string
  } | null>(null)
  const [creationOuverte, setCreationOuverte] = useState<{
    creneauId: string
    typeNom: string
    dateHeure: string
    options?: { creneauId: string; typeNom: string }[]
  } | null>(null)
  const [ajoutLibreOuvert, setAjoutLibreOuvert] = useState(false)

  const appliquerFiltre = (nouveau: FiltreStatut) => {
    setFiltre(nouveau)
    setReservationOuverte(null)
    const isMobile = window.matchMedia('(max-width: 768px)').matches
    setView(nouveau === 'disponible' || isMobile ? 'day' : 'week')
  }

  useEffect(() => {
    const mqMobile = window.matchMedia('(max-width: 768px)')
    const mqDesk = window.matchMedia('(min-width: 900px)')
    const onMobile = () => {
      if (mqMobile.matches) setView('day')
      else if (filtre !== 'disponible') setView('week')
    }
    const onDesk = () => setDesktop(mqDesk.matches)
    onDesk()
    mqMobile.addEventListener('change', onMobile)
    mqDesk.addEventListener('change', onDesk)
    return () => {
      mqMobile.removeEventListener('change', onMobile)
      mqDesk.removeEventListener('change', onDesk)
    }
  }, [filtre])

  const nomParPro = useMemo(
    () => new Map(professionnels.map((p) => [p.id, p.nom])),
    [professionnels]
  )

  const correspondAuPro = useCallback(
    (r: ReservationInfo) => {
      if (filtrePros.includes('tous')) return true
      if (filtrePros.includes('aucun') && !r.professionnel_id) return true
      return !!r.professionnel_id && filtrePros.includes(r.professionnel_id)
    },
    [filtrePros]
  )

  const creneauCorrespondAuPro = useCallback(
    (typeRdvId: string) => {
      if (filtrePros.includes('tous')) return true
      const assigns = equipeParTypeId[typeRdvId] ?? []
      if (filtrePros.includes('aucun') && assigns.length === 0) return true
      return assigns.some((id) => filtrePros.includes(id))
    },
    [filtrePros, equipeParTypeId]
  )

  const toggleAgenda = (id: string) => {
    if (id === 'tous') {
      setFiltrePros(['tous'])
      return
    }
    setFiltrePros((prev) => {
      const actif = prev.filter((x) => x !== 'tous')
      const next = actif.includes(id) ? actif.filter((x) => x !== id) : [...actif, id]
      return next.length === 0 ? ['tous'] : next
    })
  }

  const creneauxFiltres = useMemo(() => {
    if (filtre === 'disponible') {
      return creneaux.filter(
        (c) => c.statut === 'disponible' && creneauCorrespondAuPro(c.type_rdv_id)
      )
    }
    return creneaux.filter((c) =>
      c.reservations?.some((r) => r.statut === 'confirme' && correspondAuPro(r))
    )
  }, [creneaux, filtre, correspondAuPro, creneauCorrespondAuPro])

  const events: CalendarEvent[] = useMemo(() => {
    if (filtre === 'disponible') {
      const parHoraire = new Map<string, Creneau[]>()
      creneauxFiltres.forEach((c) => {
        const key = new Date(c.debut).toISOString()
        const liste = parHoraire.get(key) ?? []
        liste.push(c)
        parHoraire.set(key, liste)
      })

      return Array.from(parHoraire.entries()).map(([, liste]) => {
        const premier = liste[0]
        const finMs = Math.min(...liste.map((c) => new Date(c.fin).getTime()))
        const options = liste.map((c) => ({
          creneauId: c.id,
          typeNom: c.types_rdv?.nom ?? 'Disponible',
        }))
        return {
          id: premier.id,
          title: options.length > 1 ? `${options.length} motifs` : options[0].typeNom,
          start: new Date(premier.debut),
          end: new Date(finMs - 1000),
          resource: {
            estDispo: true,
            reservation: undefined,
            typeId: premier.type_rdv_id,
            typeNom: options[0].typeNom,
            debut: premier.debut,
            options,
          },
        }
      })
    }

    return creneauxFiltres.flatMap((c) => {
      const resas = reservationsPourFiltre(c, filtre).filter(correspondAuPro)
      if (resas.length === 0) return []

      return resas.map((reservation) => ({
        id: reservation.id,
        title: reservation.client_nom || 'Réservé',
        start: new Date(c.debut),
        end: new Date(c.fin),
        resource: {
          estDispo: false,
          reservation,
          typeId: c.type_rdv_id,
          typeNom: c.types_rdv?.nom ?? '',
          debut: c.debut,
          proNom: reservation.professionnel_id
            ? nomParPro.get(reservation.professionnel_id)
            : undefined,
        },
      }))
    })
  }, [creneauxFiltres, filtre, correspondAuPro, nomParPro])

  const calendarComponents = useMemo(
    () => ({
      event: ({ event }: { event: CalendarEvent }) => <CalendarEventCard event={event} />,
      toolbar: CalendarToolbar,
    }),
    []
  )

  const nomAgendaAffiche = useMemo(() => {
    if (filtrePros.includes('tous')) return 'Tous les agendas'
    const noms = filtrePros
      .map((id) => (id === 'aucun' ? 'Sans attribution' : nomParPro.get(id)))
      .filter((n): n is string => !!n)
    if (noms.length === 1 && filtrePros[0] !== 'aucun') return `Agenda de ${noms[0]}`
    return noms.join(', ')
  }, [filtrePros, nomParPro])

  const optionsAgenda = useMemo(
    () => [
      { id: 'tous', label: 'Tous les agendas' },
      ...professionnels.map((p) => ({ id: p.id, label: p.nom })),
      { id: 'aucun', label: 'Sans attribution' },
    ],
    [professionnels]
  )

  const rafraichir = () => router.refresh()

  const ouvrirEvenement = (event: CalendarEvent) => {
    if (event.resource.estDispo) {
      const options = event.resource.options ?? [
        { creneauId: event.id, typeNom: event.resource.typeNom },
      ]
      setCreationOuverte({
        creneauId: options[0].creneauId,
        typeNom: options[0].typeNom,
        dateHeure: formatCreneauFr(event.resource.debut),
        options,
      })
    } else if (event.resource.reservation) {
      setReservationOuverte({
        id: event.resource.reservation.id,
        clientNom: event.resource.reservation.client_nom,
        clientTelephone: event.resource.reservation.client_telephone,
        clientEmail: event.resource.reservation.client_email,
        typeRdv: event.resource.typeNom,
        typeRdvId: event.resource.typeId,
        dateHeure: formatCreneauFr(event.resource.debut),
        canal: event.resource.reservation.canal,
      })
    }
  }

  const detail = reservationOuverte ? (
    <DetailReservation
      reservationId={reservationOuverte.id}
      clientNom={reservationOuverte.clientNom}
      clientTelephone={reservationOuverte.clientTelephone}
      clientEmail={reservationOuverte.clientEmail}
      typeRdv={reservationOuverte.typeRdv}
      typeRdvId={reservationOuverte.typeRdvId}
      pharmacieId={pharmacieId}
      dateHeure={reservationOuverte.dateHeure}
      canal={reservationOuverte.canal}
      variant={desktop ? 'panel' : 'overlay'}
      onClose={() => setReservationOuverte(null)}
    />
  ) : null

  return (
    <div>
      <div className="ds-dtop">
        <h1>Calendrier</h1>
        <button
          type="button"
          onClick={() => setAjoutLibreOuvert(true)}
          className="ds-btn ds-btn--teal ds-desk-inline"
        >
          <Icon name="plus" />
          Ajouter un rendez-vous
        </button>
      </div>

      <div className="ds-tb">
        <div className="ds-seg" role="group" aria-label="Statut">
          {OPTIONS_FILTRE.map((o) => (
            <button
              key={o.key}
              type="button"
              onClick={() => appliquerFiltre(o.key)}
              aria-pressed={filtre === o.key}
            >
              {o.label}
            </button>
          ))}
        </div>
      </div>

      {professionnels.length > 0 && (
        <div className="ds-tb">
          <div className="ds-seg" role="group" aria-label="Agenda">
            {optionsAgenda.map((o) => (
              <button
                key={o.id}
                type="button"
                onClick={() => toggleAgenda(o.id)}
                aria-pressed={filtrePros.includes(o.id)}
              >
                {o.label}
              </button>
            ))}
          </div>
        </div>
      )}

      <h2 style={{ margin: '4px 0 12px' }}>{nomAgendaAffiche}</h2>

      <div className="ds-legend">
        {filtre === 'confirme' ? (
          <>
            <span>
              <i style={{ background: 'var(--ds-sky)' }} />
              Pris en ligne
            </span>
            <span>
              <i style={{ background: 'var(--ds-lilac)' }} />
              Pris par téléphone (Léa)
            </span>
            <span>
              <i style={{ background: 'var(--ds-yellow)' }} />
              Ajouté manuellement
            </span>
          </>
        ) : (
          <span>
            <i style={{ background: 'var(--ds-mint)' }} />
            Créneau disponible
          </span>
        )}
      </div>

      <div className="ds-agd">
        <div className="min-w-0 h-[min(75dvh,650px)] sm:h-[650px]">
          <Calendar
            localizer={localizer}
            events={events}
            startAccessor="start"
            endAccessor="end"
            components={calendarComponents}
            eventPropGetter={(event: CalendarEvent) => ({
              style: {
                backgroundColor: event.resource.estDispo
                  ? 'var(--ds-mint)'
                  : couleurCanal(event.resource.reservation?.canal),
                border: 'none',
                boxShadow: 'none',
                padding: 0,
                color: 'var(--ds-ink)',
                borderRadius: 10,
              },
              className:
                reservationOuverte?.id === event.resource.reservation?.id ? 'rbc-selected' : '',
            })}
            views={['week', 'day', 'agenda']}
            view={view}
            date={date}
            onView={setView}
            onNavigate={setDate}
            step={15}
            timeslots={2}
            culture="fr"
            messages={MESSAGES_FR}
            formats={{
              timeGutterFormat: (d: Date) => format(d, "H'h'"),
            }}
            onSelectEvent={ouvrirEvenement}
          />
        </div>
        <aside className="ds-aside">
          {detail && desktop ? (
            detail
          ) : (
            <div className="ds-card" style={{ padding: 20 }}>
              <h3>Rendez-vous</h3>
              <p className="ds-mut">
                Cliquez sur un rendez-vous pour voir ses détails, le déplacer ou l&apos;annuler.
              </p>
            </div>
          )}
        </aside>
      </div>

      {detail && !desktop ? detail : null}

      <button
        type="button"
        className="ds-fab"
        aria-label="Ajouter un rendez-vous"
        onClick={() => setAjoutLibreOuvert(true)}
      >
        <Icon name="plus" size={26} />
      </button>

      {creationOuverte && (
        <AjouterRdvModal
          pharmacieId={pharmacieId}
          preselection={creationOuverte}
          onClose={() => setCreationOuverte(null)}
          onCree={() => {
            setCreationOuverte(null)
            rafraichir()
          }}
        />
      )}

      {ajoutLibreOuvert && (
        <AjouterRdvModal
          pharmacieId={pharmacieId}
          onClose={() => setAjoutLibreOuvert(false)}
          onCree={() => {
            setAjoutLibreOuvert(false)
            rafraichir()
          }}
        />
      )}
    </div>
  )
}
