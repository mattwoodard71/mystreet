import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../hooks/useAuth'
import { Avatar } from '../components/Layout'
import styles from './Neighbors.module.css'

export default function Neighbors() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [neighbors, setNeighbors] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filterSkill, setFilterSkill] = useState('')

  useEffect(() => {
    async function load() {
      const { data } = await supabase
        .from('profiles')
        .select('*, skills(*), availability(*)')
        .order('name')
      setNeighbors(data ?? [])
      setLoading(false)
    }
    load()
  }, [])

  const allSkills = [...new Set(neighbors.flatMap(n => n.skills?.map(s => s.skill_name) ?? []))]

  const filtered = neighbors.filter(n => {
    const matchSearch = !search || n.name?.toLowerCase().includes(search.toLowerCase()) || n.address?.toLowerCase().includes(search.toLowerCase())
    const matchSkill = !filterSkill || n.skills?.some(s => s.skill_name === filterSkill)
    return matchSearch && matchSkill
  })

  const available = filtered.filter(n => n.availability?.length > 0)
  const others = filtered.filter(n => !n.availability?.length)

  if (loading) return <PageSkeleton />

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.title}>Neighbors</h1>
          <p className={styles.sub}>{neighbors.length} member{neighbors.length !== 1 ? 's' : ''} on your street</p>
        </div>
      </div>

      <div className={styles.filters}>
        <input
          className={styles.search}
          placeholder="Search by name or address…"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        <select className={styles.skillFilter} value={filterSkill} onChange={e => setFilterSkill(e.target.value)}>
          <option value="">All skills</option>
          {allSkills.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      {available.length > 0 && (
        <section className={styles.section}>
          <div className={styles.sectionLabel}>
            <span className={styles.dot} />
            Available this week
          </div>
          <div className={styles.grid}>
            {available.map(n => <NeighborCard key={n.id} neighbor={n} isMe={n.id === user?.id} onClick={() => navigate(`/profile/${n.id}`)} />)}
          </div>
        </section>
      )}

      {others.length > 0 && (
        <section className={styles.section}>
          <div className={styles.sectionLabel}>Other neighbors</div>
          <div className={styles.grid}>
            {others.map(n => <NeighborCard key={n.id} neighbor={n} isMe={n.id === user?.id} onClick={() => navigate(`/profile/${n.id}`)} />)}
          </div>
        </section>
      )}

      {filtered.length === 0 && (
        <div className={styles.empty}>No neighbors match your search.</div>
      )}
    </div>
  )
}

function NeighborCard({ neighbor, isMe, onClick }) {
  const topSkills = neighbor.skills?.slice(0, 4) ?? []
  const avSlots = neighbor.availability ?? []

  return (
    <div className={styles.card} onClick={onClick}>
      <div className={styles.cardTop}>
        <Avatar name={neighbor.name} size={44} />
        <div className={styles.cardInfo}>
          <div className={styles.cardName}>
            {neighbor.name}
            {isMe && <span className={styles.youBadge}>You</span>}
          </div>
          <div className={styles.cardAddress}>{neighbor.address}</div>
          {(neighbor.helps_given ?? 0) > 0 && (
            <div className={styles.helps}>{neighbor.helps_given} help{neighbor.helps_given !== 1 ? 's' : ''} given</div>
          )}
        </div>
      </div>

      {topSkills.length > 0 && (
        <div className={styles.skills}>
          {topSkills.map(s => (
            <span key={s.id} className={styles.skillTag}>{s.skill_name}</span>
          ))}
          {(neighbor.skills?.length ?? 0) > 4 && (
            <span className={styles.skillMore}>+{neighbor.skills.length - 4} more</span>
          )}
        </div>
      )}

      {avSlots.length > 0 && (
        <div className={styles.avRow}>
          {avSlots.slice(0,3).map(a => (
            <span key={a.id} className={styles.avChip}>{a.day_label} {a.slot_label.split(' ')[0]}</span>
          ))}
          {avSlots.length > 3 && <span className={styles.avMore}>+{avSlots.length - 3}</span>}
        </div>
      )}
    </div>
  )
}

function PageSkeleton() {
  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <div className={styles.skelTitle} />
      </div>
      <div className={styles.grid} style={{ marginTop: 24 }}>
        {[1,2,3,4].map(i => <div key={i} className={styles.skelCard} />)}
      </div>
    </div>
  )
}
