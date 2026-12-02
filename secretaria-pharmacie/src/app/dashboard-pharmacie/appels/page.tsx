import { redirect } from 'next/navigation'

export default function AppelsPage() {
  redirect('/dashboard-pharmacie/messages?onglet=recus')
}
