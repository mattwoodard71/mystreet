import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import styles from './Landing.module.css'

export default function Landing() {
  const { user, profile, loading, signInWithGoogle, signInWithMagicLink } = useAuth()
  const [email, setEmail] = useState('')
  const [magicSent, setMagicSent] = useState(false)
  const [emailMode, setEmailMode] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (loading) return null
  if (user && profile?.name) return <Navigate to="/neighbors" replace />
  if (user && !profile?.name) return <Navigate to="/onboarding" replace />

  async function handleMagicLink(e) {
    e.preventDefault()
    if (!email.trim()) return
    setSubmitting(true)
    setError('')
    const { error } = await signInWithMagicLink(email.trim())
    if (error) setError(error.message)
    else setMagicSent(true)
    setSubmitting(false)
  }

  async function handleGoogle() {
    setError('')
    const { error } = await signInWithGoogle()
    if (error) setError(error.message)
  }

  return (
    <div className={styles.page}>
      <div className={styles.leftPanel}>
        <div className={styles.heroContent}>
          <div className={styles.logoRow}>
            <span className={styles.logoMark}>⌂</span>
            <span className={styles.logoName}>My Street</span>
          </div>
          <h1 className={styles.headline}>
            Your neighbors<br />
            <em>have your back.</em>
          </h1>
          <p className={styles.sub}>
            A private community for your street — share skills, post projects, and help each other out.
          </p>
          <div className={styles.features}>
            {['List your skills & availability', 'Post home projects you need help with', 'Volunteer for your neighbors', 'Real email notifications'].map(f => (
              <div key={f} className={styles.feature}>
                <span className={styles.featureDot} />
                {f}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className={styles.rightPanel}>
        <div className={styles.card}>
          <h2 className={styles.cardTitle}>Join your street</h2>
          <p className={styles.cardSub}>Sign in to get started. Your street is invite-only.</p>

          {error && <div className={styles.error}>{error}</div>}

          {magicSent ? (
            <div className={styles.magicSent}>
              <div className={styles.magicIcon}>✉</div>
              <p><strong>Check your email.</strong></p>
              <p>We sent a sign-in link to <strong>{email}</strong></p>
            </div>
          ) : (
            <>
              <button className={styles.googleBtn} onClick={handleGoogle}>
                <GoogleIcon />
                Continue with Google
              </button>

              <div className={styles.divider}><span>or</span></div>

              {emailMode ? (
                <form onSubmit={handleMagicLink} className={styles.emailForm}>
                  <input
                    type="email"
                    placeholder="your@email.com"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    className={styles.input}
                    autoFocus
                    required
                  />
                  <button type="submit" className={styles.submitBtn} disabled={submitting}>
                    {submitting ? 'Sending…' : 'Send sign-in link'}
                  </button>
                  <button type="button" className={styles.textBtn} onClick={() => setEmailMode(false)}>
                    Cancel
                  </button>
                </form>
              ) : (
                <button className={styles.emailBtn} onClick={() => setEmailMode(true)}>
                  Continue with email
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
    </svg>
  )
}
