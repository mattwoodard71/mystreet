import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'

export default function AuthCallback() {
  const navigate = useNavigate()

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        // Check if profile exists
        supabase.from('profiles').select('name').eq('id', session.user.id).single()
          .then(({ data }) => {
            navigate(data?.name ? '/neighbors' : '/onboarding', { replace: true })
          })
      } else {
        navigate('/', { replace: true })
      }
    })
  }, [navigate])

  return (
    <div style={{ display:'flex', alignItems:'center', justifyContent:'center', minHeight:'100vh', background:'var(--cream)' }}>
      <div style={{ textAlign:'center' }}>
        <div style={{ width:32, height:32, border:'2px solid var(--border)', borderTopColor:'var(--moss)', borderRadius:'50%', animation:'spin 0.7s linear infinite', margin:'0 auto 16px' }} />
        <p style={{ color:'var(--ink-muted)', fontSize:'0.9rem' }}>Signing you in…</p>
      </div>
    </div>
  )
}
