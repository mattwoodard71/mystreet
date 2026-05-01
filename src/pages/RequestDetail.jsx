import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../hooks/useAuth'
import { Avatar } from '../components/Layout'
import { formatDistanceToNow } from 'date-fns'
import styles from './RequestDetail.module.css'

export default function RequestDetail() {
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [request, setRequest] = useState(null)
  const [offers, setOffers] = useState([])
  const [loading, setLoading] = useState(true)
  const [myOffer, setMyOffer] = useState(null)
  const [offerMsg, setOfferMsg] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => { load() }, [id])

  async function load() {
    const [{ data: req }, { data: offs }] = await Promise.all([
      supabase.from('requests').select('*, profiles(name, address, email)').eq('id', id).single(),
      supabase.from('offers').select('*, profiles(name, address)').eq('request_id', id).order('created_at'),
    ])
    setRequest(req)
    setOffers(offs ?? [])
    setMyOffer(offs?.find(o => o.volunteer_id === user?.id) ?? null)
    setLoading(false)
  }

  const isOwner = request?.posted_by === user?.id

  async function submitOffer(e) {
    e.preventDefault()
    setSubmitting(true)
    setError('')
    const { error } = await supabase.from('offers').insert({
      request_id: id,
      volunteer_id: user.id,
      message: offerMsg.trim(),
      status: 'pending',
    })
    if (error) { setError(error.message); setSubmitting(false) }
    else { setOfferMsg(''); load() }
    setSubmitting(false)
  }

  async function acceptOffer(offerId) {
    await supabase.from('offers').update({ status: 'accepted' }).eq('id', offerId)
    await supabase.from('offers').update({ status: 'declined' }).eq('request_id', id).neq('id', offerId)
    await supabase.from('requests').update({ status: 'matched' }).eq('id', id)
    load()
  }

  async function markComplete() {
    await supabase.from('requests').update({ status: 'completed' }).eq('id', id)
    // Increment helps_given for accepted volunteer
    const accepted = offers.find(o => o.status === 'accepted')
    if (accepted) {
      await supabase.rpc('increment_helps_given', { user_id: accepted.volunteer_id })
    }
    load()
  }

  async function withdrawOffer() {
    await supabase.from('offers').delete().eq('id', myOffer.id)
    setMyOffer(null)
    load()
  }

  if (loading) return <div className={styles.loading}><div className={styles.spinner} /></div>
  if (!request) return <div className={styles.page}><p>Request not found.</p></div>

  const timeAgo = formatDistanceToNow(new Date(request.created_at), { addSuffix: true })

  return (
    <div className={styles.page}>
      <button className={styles.back} onClick={() => navigate('/requests')}>
        ← Back to requests
      </button>

      <div className={styles.layout}>
        <div className={styles.main}>
          <div className={styles.card}>
            <div className={styles.cardHeader}>
              <div>
                <span className={`${styles.status} ${styles[request.status]}`}>
                  {request.status.charAt(0).toUpperCase() + request.status.slice(1)}
                </span>
                <h1 className={styles.title}>{request.title}</h1>
              </div>
            </div>
            <p className={styles.desc}>{request.description}</p>
            {request.skill_needed && (
              <div className={styles.skillRow}>
                <span className={styles.skillLabel}>Skill needed:</span>
                <span className={styles.skillTag}>{request.skill_needed}</span>
              </div>
            )}
            <div className={styles.postedBy}>
              <Avatar name={request.profiles?.name} size={26} />
              <span>Posted by <strong>{isOwner ? 'you' : request.profiles?.name}</strong> {timeAgo}</span>
            </div>

            {isOwner && request.status === 'matched' && (
              <button className={styles.completeBtn} onClick={markComplete}>
                Mark as completed ✓
              </button>
            )}
          </div>

          {/* Offers section */}
          <div className={styles.offersSection}>
            <h2 className={styles.offersTitle}>
              {offers.length === 0 ? 'No offers yet' : `${offers.length} offer${offers.length !== 1 ? 's' : ''}`}
            </h2>

            {offers.map(offer => (
              <div key={offer.id} className={`${styles.offerCard} ${offer.status === 'accepted' ? styles.offerAccepted : ''} ${offer.status === 'declined' ? styles.offerDeclined : ''}`}>
                <div className={styles.offerTop}>
                  <div className={styles.offerVolunteer}>
                    <Avatar name={offer.profiles?.name} size={32} />
                    <div>
                      <div className={styles.volName}>{offer.volunteer_id === user?.id ? 'You' : offer.profiles?.name}</div>
                      <div className={styles.volAddress}>{offer.profiles?.address}</div>
                    </div>
                  </div>
                  <span className={`${styles.offerStatus} ${styles['os_' + offer.status]}`}>
                    {offer.status}
                  </span>
                </div>
                {offer.message && <p className={styles.offerMsg}>{offer.message}</p>}
                {isOwner && offer.status === 'pending' && request.status === 'open' && (
                  <button className={styles.acceptBtn} onClick={() => acceptOffer(offer.id)}>
                    Accept this offer
                  </button>
                )}
                {offer.volunteer_id === user?.id && offer.status === 'pending' && (
                  <button className={styles.withdrawBtn} onClick={withdrawOffer}>
                    Withdraw offer
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Offer form */}
        {!isOwner && request.status === 'open' && (
          <div className={styles.sidebar}>
            <div className={styles.offerForm}>
              <h3 className={styles.offerFormTitle}>Offer to help</h3>
              {myOffer ? (
                <div className={styles.alreadyOffered}>
                  <p>You've already offered to help.</p>
                  <button className={styles.withdrawBtn} onClick={withdrawOffer}>Withdraw offer</button>
                </div>
              ) : (
                <>
                  {error && <div className={styles.error}>{error}</div>}
                  <form onSubmit={submitOffer}>
                    <div className={styles.field}>
                      <label>Message <span className={styles.optional}>(optional)</span></label>
                      <textarea
                        className={styles.input}
                        placeholder="Introduce yourself, describe your experience, suggest a time…"
                        rows={4}
                        value={offerMsg}
                        onChange={e => setOfferMsg(e.target.value)}
                      />
                    </div>
                    <button type="submit" className={styles.submitOfferBtn} disabled={submitting}>
                      {submitting ? 'Sending…' : 'Send offer'}
                    </button>
                  </form>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
