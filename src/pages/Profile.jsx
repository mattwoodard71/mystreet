import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../hooks/useAuth'
import { Avatar } from '../components/Layout'
import styles from './Profile.module.css'

const SKILL_CATEGORIES = {
  'Indoor repairs': ['Plumbing','Electrical','Drywall','Painting','Flooring','HVAC','Appliances'],
  'Outdoor & yard': ['Landscaping','Gardening','Fence & deck','Roofing','Concrete','Tree work'],
  'Technical': ['Computers/Tech','Home networking','Security systems','Solar/EV'],
  'General help': ['Moving/lifting','Carpentry','Welding','Sewing/upholstery','Pet care'],
}
const DAYS = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun']
const SLOTS = ['Morning (8–12)','Afternoon (12–5)','Evening (5–9)']

export default function Profile() {
  const { id } = useParams()
  const { user, refetchProfile } = useAuth()
  const navigate = useNavigate()
  const [profile, setProfile] = useState(null)
  const [skills, setSkills] = useState([])
  const [availability, setAvailability] = useState([])
  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  // Edit state
  const [editName, setEditName] = useState('')
  const [editAddress, setEditAddress] = useState('')
  const [editBio, setEditBio] = useState('')
  const [editSkills, setEditSkills] = useState([])
  const [editAv, setEditAv] = useState({})

  const profileId = id || user?.id
  const isMe = profileId === user?.id

  useEffect(() => { load() }, [profileId])

  async function load() {
    const [{ data: p }, { data: s }, { data: a }, { data: r }] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', profileId).single(),
      supabase.from('skills').select('*').eq('profile_id', profileId),
      supabase.from('availability').select('*').eq('profile_id', profileId),
      supabase.from('requests').select('*').eq('posted_by', profileId).order('created_at', { ascending: false }).limit(5),
    ])
    setProfile(p)
    setSkills(s ?? [])
    setAvailability(a ?? [])
    setRequests(r ?? [])
    setLoading(false)
  }

  function startEdit() {
    setEditName(profile.name ?? '')
    setEditAddress(profile.address ?? '')
    setEditBio(profile.bio ?? '')
    setEditSkills(skills.map(s => s.skill_name))
    const av = {}
    availability.forEach(a => { av[`${a.day_label}|${a.slot_label}`] = true })
    setEditAv(av)
    setEditing(true)
  }

  async function saveEdit() {
    setSaving(true)
    setError('')
    try {
      await supabase.from('profiles').update({
        name: editName.trim(),
        address: editAddress.trim(),
        bio: editBio.trim(),
      }).eq('id', user.id)

      await supabase.from('skills').delete().eq('profile_id', user.id)
      if (editSkills.length > 0) {
        await supabase.from('skills').insert(editSkills.map(s => ({ profile_id: user.id, skill_name: s })))
      }

      await supabase.from('availability').delete().eq('profile_id', user.id)
      const avSlots = Object.entries(editAv).filter(([,on]) => on).map(([k]) => {
        const [day, slot] = k.split('|')
        return { profile_id: user.id, day_label: day, slot_label: slot }
      })
      if (avSlots.length > 0) await supabase.from('availability').insert(avSlots)

      await refetchProfile()
      await load()
      setEditing(false)
    } catch (e) {
      setError(e.message)
    }
    setSaving(false)
  }

  function toggleEditSkill(s) {
    setEditSkills(prev => prev.includes(s) ? prev.filter(x => x !== s) : [...prev, s])
  }

  function toggleEditAv(day, slot) {
    const key = `${day}|${slot}`
    setEditAv(prev => ({ ...prev, [key]: !prev[key] }))
  }

  if (loading) return <div className={styles.loading}><div className={styles.spinner} /></div>
  if (!profile) return <div className={styles.page}><p>Profile not found.</p></div>

  return (
    <div className={styles.page}>
      <div className={styles.hero}>
        <Avatar name={profile.name} size={72} />
        <div className={styles.heroInfo}>
          <h1 className={styles.name}>{profile.name}</h1>
          <div className={styles.address}>{profile.address}</div>
          {profile.helps_given > 0 && (
            <div className={styles.helps}>{profile.helps_given} helps given to neighbors</div>
          )}
          {profile.bio && <p className={styles.bio}>{profile.bio}</p>}
        </div>
        {isMe && !editing && (
          <button className={styles.editBtn} onClick={startEdit}>Edit profile</button>
        )}
      </div>

      {error && <div className={styles.error}>{error}</div>}

      {editing ? (
        <div className={styles.editSection}>
          <div className={styles.editBlock}>
            <h2 className={styles.sectionTitle}>Basic info</h2>
            <div className={styles.field}>
              <label>Name</label>
              <input className={styles.input} value={editName} onChange={e => setEditName(e.target.value)} />
            </div>
            <div className={styles.field}>
              <label>Address</label>
              <input className={styles.input} value={editAddress} onChange={e => setEditAddress(e.target.value)} />
            </div>
            <div className={styles.field}>
              <label>Bio <span className={styles.optional}>(optional)</span></label>
              <textarea className={styles.input} rows={3} value={editBio} onChange={e => setEditBio(e.target.value)} />
            </div>
          </div>

          <div className={styles.editBlock}>
            <h2 className={styles.sectionTitle}>Skills</h2>
            {Object.entries(SKILL_CATEGORIES).map(([cat, sks]) => (
              <div key={cat} className={styles.skillGroup}>
                <div className={styles.skillCat}>{cat}</div>
                <div className={styles.skillGrid}>
                  {sks.map(s => (
                    <button key={s} onClick={() => toggleEditSkill(s)}
                      className={`${styles.skillChip} ${editSkills.includes(s) ? styles.skillChipOn : ''}`}>
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className={styles.editBlock}>
            <h2 className={styles.sectionTitle}>Availability</h2>
            <div className={styles.avTable}>
              <div className={styles.avHeaderRow}>
                <div />
                {DAYS.map(d => <div key={d} className={styles.avDayHead}>{d}</div>)}
              </div>
              {SLOTS.map(slot => (
                <div key={slot} className={styles.avRow}>
                  <div className={styles.avSlotLabel}>{slot}</div>
                  {DAYS.map(day => {
                    const on = editAv[`${day}|${slot}`]
                    return (
                      <button key={day} onClick={() => toggleEditAv(day, slot)}
                        className={`${styles.avCell} ${on ? styles.avCellOn : ''}`} />
                    )
                  })}
                </div>
              ))}
            </div>
          </div>

          <div className={styles.editBtns}>
            <button className={styles.cancelEditBtn} onClick={() => setEditing(false)}>Cancel</button>
            <button className={styles.saveBtn} onClick={saveEdit} disabled={saving}>
              {saving ? 'Saving…' : 'Save changes'}
            </button>
          </div>
        </div>
      ) : (
        <div className={styles.sections}>
          <div className={styles.section}>
            <h2 className={styles.sectionTitle}>Skills</h2>
            {skills.length === 0 ? (
              <p className={styles.empty}>No skills listed yet.</p>
            ) : (
              <div className={styles.skillTags}>
                {skills.map(s => <span key={s.id} className={styles.skillTag}>{s.skill_name}</span>)}
              </div>
            )}
          </div>

          <div className={styles.section}>
            <h2 className={styles.sectionTitle}>Availability</h2>
            {availability.length === 0 ? (
              <p className={styles.empty}>No availability set.</p>
            ) : (
              <div className={styles.avChips}>
                {availability.map(a => (
                  <span key={a.id} className={styles.avChip}>{a.day_label} · {a.slot_label}</span>
                ))}
              </div>
            )}
          </div>

          {requests.length > 0 && (
            <div className={styles.section}>
              <h2 className={styles.sectionTitle}>{isMe ? 'My requests' : 'Recent requests'}</h2>
              <div className={styles.reqList}>
                {requests.map(r => (
                  <div key={r.id} className={styles.reqItem} onClick={() => navigate(`/requests/${r.id}`)}>
                    <span className={styles.reqTitle}>{r.title}</span>
                    <span className={`${styles.reqStatus} ${styles['rs_' + r.status]}`}>{r.status}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
