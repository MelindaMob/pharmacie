import type { ReactNode } from 'react'
import { createClient } from '@/lib/supabase/server'
import { getUserRole } from '@/lib/auth/getRole'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import DashboardNav from '../DashboardNav'
import Icon from '@/components/pharma/Icon'

export const dynamic = 'force-dynamic'

function Section({
  id,
  titre,
  children,
}: {
  id: string
  titre: string
  children: ReactNode
}) {
  return (
    <section id={id} className="scroll-mt-20 mb-6 pb-6" style={{ borderBottom: '1px solid var(--ds-line)' }}>
      <h2 style={{ marginBottom: 8 }}>{titre}</h2>
      <div className="ds-mut" style={{ display: 'grid', gap: 8 }}>{children}</div>
    </section>
  )
}

export default async function AidePage() {
  const role = await getUserRole()
  if (!role || role.role !== 'pharmacie') redirect('/connexion')

  const supabase = await createClient()
  const { data: pharmacie } = await supabase
    .from('pharmacies')
    .select('garde_seule')
    .eq('id', role.id)
    .single()
  const gardeSeule = !!pharmacie?.garde_seule

  return (
    <DashboardNav actif="aide">
      <Link href="/dashboard-pharmacie/parametres" className="ds-back">
        <Icon name="chevronLeft" />
        Paramètres
      </Link>
      <div>
        <h1>Aide</h1>
        <p className="ds-mut" style={{ margin: '4px 0 24px' }}>
          {gardeSeule
            ? 'Ce que fait le mode garde et les paramètres disponibles.'
            : 'Ce que fait chaque section du tableau de bord.'}
        </p>

        {!gardeSeule && (
          <>
            <Section id="horaires" titre="Horaires d'ouverture">
              <p>
                Cochez les jours ouverts. Vous pouvez déclarer jusqu&apos;à 2 plages par jour (par
                exemple une le matin et une l&apos;après-midi, pour une pause déjeuner). Un jour
                décoché affiche &laquo; Fermé &raquo; — Léa (l&apos;assistant vocal) ne proposera
                jamais de créneau ce jour-là.
              </p>
              <p>
                À l&apos;enregistrement, les créneaux des 4 prochaines semaines sont régénérés
                automatiquement (les rendez-vous déjà pris sont conservés). Tant que ces horaires
                ne sont pas enregistrés, le reste du tableau de bord (Calendrier, Messages,
                Infos supplémentaires) reste grisé.
              </p>
            </Section>

            <Section id="exceptions" titre="Fermetures et horaires exceptionnels">
              <p>
                Pour un jour férié, une fermeture ponctuelle, ou des horaires différents sur une
                période donnée, sans toucher à vos horaires habituels. Les créneaux sont régénérés
                automatiquement dès l&apos;enregistrement.
              </p>
            </Section>
          </>
        )}

        <Section id="garde" titre="Mode garde">
          {gardeSeule ? (
            <>
              <p>
                Votre pharmacie est en mode garde. Léa trie les vraies urgences (transférées vers
                le numéro de garde) des autres appels. Chaque appel non urgent est résumé par
                écrit dans l&apos;onglet Garde, avec l&apos;heure ; vous décidez de rappeler ou non.
              </p>
              <p>
                Renseignez le numéro de transfert des urgences, et choisissez au bout de combien
                de temps les appels sont effacés automatiquement.
              </p>
            </>
          ) : (
            <p>
              Le mode garde a son propre onglet. Programmez-y les périodes où votre pharmacie est
              de garde, et renseignez le numéro de transfert des urgences. Pendant ces plages,
              Léa distingue les vraies urgences (transférées vers ce numéro) des autres appels.
              En dehors de ces périodes, Léa fonctionne normalement.
            </p>
          )}
        </Section>

        {gardeSeule && (
          <Section id="coordonnees" titre="Coordonnées">
            <p>
              Adresse et téléphone de la pharmacie, utilisés par Léa au téléphone.
            </p>
          </Section>
        )}

        {!gardeSeule && (
          <>
            <Section id="types-rdv" titre="Types de rendez-vous proposés">
              <p>
                Cochez les prestations que votre pharmacie propose. Vous pouvez ajuster la durée de
                chaque créneau, et le nombre de rendez-vous acceptés en même temps sur un même créneau
                (par exemple 3 vaccinations en parallèle, contre 1 seul dépistage). Décocher une
                prestation ne supprime rien : elle est simplement désactivée, et les créneaux déjà
                réservés restent visibles.
              </p>
              <p>
                Via « Créneaux spécifiques », vous pouvez limiter un type à certaines fenêtres
                (par exemple vaccination uniquement mardi et jeudi 10h–12h) ou poser une dérogation
                sur une période. Sans fenêtre définie, le type reste proposé sur toute l&apos;ouverture
                de la pharmacie.
              </p>
            </Section>

            <Section id="delai-annulation" titre="Délai d'annulation minimum">
              <p>
                Nombre d&apos;heures avant le rendez-vous en dessous duquel le patient ne peut plus
                annuler en ligne ni par téléphone.
              </p>
            </Section>

            <Section id="manquants" titre="Produits manquants">
              <p>
                Une fiche par patient, avec un ou plusieurs produits. Chaque produit se gère ensuite
                à part (manquant, disponible, délivré, ou suppression). Si un seul produit arrive,
                le patient reçoit un SMS pour celui-là. Si plusieurs arrivent en même temps, un seul
                SMS groupé liste ces produits.
              </p>
            </Section>

            <Section id="infos-supplementaires" titre="Infos supplémentaires">
              <p>
                Tout ce que vous écrivez ici, Léa peut le dire aux patients qui appellent — chargé
                silencieusement au début de chaque appel, comme vos horaires. Vous pouvez fixer une
                date de début (l&apos;info n&apos;est lue par Léa qu&apos;à partir de ce jour-là)
                et/ou une date de fin (elle disparaît toute seule après), ou laisser les deux vides
                pour une info à supprimer vous-même le moment venu.
              </p>
            </Section>
          </>
        )}
      </div>
    </DashboardNav>
  )
}
