import { createClient } from '@supabase/supabase-js'
import { NextRequest, NextResponse } from 'next/server'
import { getUserRole } from '@/lib/auth/getRole'

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

export async function POST(request: NextRequest) {
  const role = await getUserRole()
  if (!role || role.role !== 'admin') {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 403 })
  }

  const body = await request.json()
  const pharmacieId = typeof body.pharmacieId === 'string' ? body.pharmacieId : ''
  if (!pharmacieId) {
    return NextResponse.json({ error: 'pharmacieId manquant' }, { status: 400 })
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL
  if (!siteUrl) {
    return NextResponse.json(
      { error: 'NEXT_PUBLIC_SITE_URL manquant dans les variables d’environnement' },
      { status: 500 }
    )
  }

  const { data: pharmacie, error: findError } = await supabaseAdmin
    .from('pharmacies')
    .select('auth_user_id')
    .eq('id', pharmacieId)
    .single()

  if (findError || !pharmacie?.auth_user_id) {
    return NextResponse.json({ error: 'Pharmacie ou compte introuvable' }, { status: 404 })
  }

  const { data: authUser, error: userError } = await supabaseAdmin.auth.admin.getUserById(
    pharmacie.auth_user_id
  )
  const email = authUser.user?.email
  if (userError || !email) {
    return NextResponse.json({ error: 'Compte introuvable' }, { status: 404 })
  }

  const redirectTo = `${siteUrl}/auth/definir-mot-de-passe`

  const envoi = await supabaseAdmin.auth.resetPasswordForEmail(email, { redirectTo })
  if (!envoi.error) {
    return NextResponse.json({ success: true, email })
  }

  const link = await supabaseAdmin.auth.admin.generateLink({
    type: 'recovery',
    email,
    options: { redirectTo },
  })
  const actionLink =
    link.data?.properties?.action_link ??
    (link.data as { action_link?: string } | undefined)?.action_link ??
    null

  if (actionLink) {
    return NextResponse.json({ success: true, lien: actionLink, email })
  }

  return NextResponse.json(
    {
      error:
        link.error?.message ?? envoi.error.message ?? 'Impossible de générer le lien',
    },
    { status: 400 }
  )
}
