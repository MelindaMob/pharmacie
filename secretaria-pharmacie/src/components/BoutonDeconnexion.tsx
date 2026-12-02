'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import Icon from '@/components/pharma/Icon'

export default function BoutonDeconnexion({
  className = '',
  label = 'Déconnexion',
}: {
  className?: string
  label?: string
}) {
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  const deconnecter = async () => {
    setLoading(true)
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/connexion')
    router.refresh()
  }

  return (
    <button
      type="button"
      onClick={deconnecter}
      disabled={loading}
      className={`ui-btn-ghost shrink-0 !py-1.5 !px-3 text-sm disabled:opacity-50 ${className}`.trim()}
    >
      {loading ? '…' : (
        <>
          <Icon name="logout" size={18} />
          {label}
        </>
      )}
    </button>
  )
}
