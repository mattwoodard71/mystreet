import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../hooks/useAuth'
import { Avatar } from '../components/Layout'
import { formatDistanceToNow } from 'date-fns'
import styles from './Requests.module.css'

const SKILL_OPTIONS = [
  'Plumbing','Electrical','Drywall','Painting','Flooring','HVAC','Appliances',
  'Landscaping','Gardening','Fence & deck','Roofing','Concrete','Tree work',
  'Computers/Tech','Home networking','Moving/lifting','Carpentry','General help',
]

const STATUS_LABELS = { open: 'Open', matched: 'Matched', completed: 'Completed' }
const STATUS_STYLES = { open: 'statusOpen', matched: 'statusMatched', completed: 'statusDone' }

export default function Requests() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [filter, setFilter] = useState('open')

  useEffect(() => { loadRequests() }, [])

  async function loadRequests() {
    const { data } = await supabase
      .from('requests')
      .select('*, profiles(name, address), offers(id, status)')
      .order('created_at', { ascending: false })
    setRequests(data ?? [])
    setLoading(false)
  }

  const filtered = filter === 'mine'
    ? requests.filter(r => r.posted_by === user?.id)
    : requests.filter(r => r.status === filter)

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.title}>Requests</h1>
          <p className={styles.sub}>Projects your neighbors need help with</p>
        </div>
        <button className={styles.postBtn} onClick={() => setShowModal(true)}>
          + Post a request
        </button>
      </div>

      <div className={styles.tabs}>
        {['open','matched','completed','mine'].map(t => (
          <button key={t} onClick={() => setFilter(t)} className={`${styles.tab} ${filter === t ? styles.tabActive : ''}`}>
            {t === 'mine' ? 'My requests' : STATUS_LABELS[t]}
          </button>
        ))}
      </div>

      {loading ? (
        <div className={styles.loadRow}>
          {[1,2,3].map(i => <div key={i} className={styles.skelCard} />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className={styles.empty}>
          {filter === 'mine' ? "You haven't posted any requests yet." : `No ${filter} requests right now.`}
        </div>
      ) : (
        <div className={styles.list}>
          {filtered.map(r => (
            <RequestCard key={r.id} request={r} currentUser={user} onClick={() => navigate(`/requests/${r.id}`)} />
          ))}
        </div>
      )}

      {showModal && (
        <PostModal onClose={() => setShowModal(false)} onPosted={() => { setShowModal(false); loadRequests() }} />
      )}
    </div>
  )
}

function RequestCard({ request, currentUser, onClick }) {
  const offerCount = request.offers?.length ?? 0
  const timeAgo = formatDistanceToNow(new Date(request.created_at), { addSuffix: true })
  const isOwn = request.posted_by === currentUser?.id

  return (
    <div className={styles.card} onClick={onClick}>
      <div className={styles.cardTop}>
        <div className={styles.cardLeft}>
          <div className={styles.cardTitle}>{request.title}</div>
          <p className={styles.cardDesc}>{request.description}</p>
        </div>
        <span className={`${styles.status} ${styles[STATUS_STYLES[request.status]]}`}>
          {STATUS_LABELS[request.status]}
        </span>
      </div>
      <div className={styles.cardMeta}>
        <div className={styles.metaLeft}>
          <Avatar name={request.profiles?.name} size={22} />
          <span>{isOwn ? 'You' : request.profiles?.name}</span>
          <span className={styles.dot}>·</span>
          <span>{timeAgo}</span>
          {request.skill_needed && (
            <>
              <span className={styles.dot}>·</span>
              <span className={styles.skillTag}>{request.skill_needed}</span>
            </>
          )}
        </div>
        {offerCount > 0 && (
          <span className={styles.offerCount}>{offerCount} offer{offerCount !== 1 ? 's' : ''}</span>
        )}
      </div>
    </div>
  )
}

function PostModal({ onClose, onPosted }) {
  const { user, profile } = useAuth()
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [skillNeeded, setSkillNeeded] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    if (!title.trim() || !description.trim()) return
    setSaving(true)
    setError('')
    const { error } = await supabase.from('requests').insert({
      posted_by: user.id,
      title: title.trim(),
      description: description.trim(),
      skill_needed: skillNeeded || null,
      status: 'open',
    })
    if (error) { setError(error.message); setSaving(false) }
    else onPosted()
  }

  return (
    <div className={styles.overlay} onClick={e => e.target === e.currentTarget && onClose()}>
      <div className={styles.modal}>
        <div className={styles.modalHeader}>
          <h2 className={styles.modalTitle}>Post a request</h2>
          <button className={styles.closeBtn} onClick={onClose}>✕</button>
        </div>
        {error && <div className={styles.error}>{error}</div>}
        <form onSubmit={handleSubmit} className={styles.form}>
          <div className={styles.field}>
            <label>What do you need help with?</label>
            <input className={styles.input} placeholder="e.g. Fix a leaky faucet" value={title} onChange={e => setTitle(e.target.value)} autoFocus required />
          </div>
          <div className={styles.field}>
            <label>More detail</label>
            <textarea className={styles.input} placeholder="Describe the project, what's already been tried, what tools are available…" rows={4} value={description} onChange={e => setDescription(e.target.value)} required />
          </div>
          <div className={styles.field}>
            <label>Skill needed <span className={styles.optional}>(optional)</span></label>
            <select className={styles.input} value={skillNeeded} onChange={e => setSkillNeeded(e.target.value)}>
              <option value="">Not sure / general help</option>
              {SKILL_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div className={styles.modalBtns}>
            <button type="button" className={styles.cancelBtn} onClick={onClose}>Cancel</button>
            <button type="submit" className={styles.submitBtn} disabled={saving || !title.trim() || !description.trim()}>
              {saving ? 'Posting…' : 'Post request'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
