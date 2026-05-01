import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { Avatar } from '../components/Layout'
import styles from './Schedule.module.css'

const DAYS = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun']
const SLOTS = ['Morning (8–12)','Afternoon (12–5)','Evening (5–9)']

export default function Schedule() {
  const navigate = useNavigate()
  const [availability, setAvailability] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedCell, setSelectedCell] = useState(null)

  useEffect(() => {
    async function load() {
      const { data } = await supabase
        .from('availability')
        .select('*, profiles(id, name, address)')
      setAvailability(data ?? [])
      setLoading(false)
    }
    load()
  }, [])

  function getPeopleForCell(day, slot) {
    return availability
      .filter(a => a.day_label === day && a.slot_label === slot)
      .map(a => a.profiles)
      .filter(Boolean)
  }

  function getCellKey(day, slot) { return `${day}|${slot}` }

  const selectedPeople = selectedCell
    ? getPeopleForCell(...selectedCell.split('|'))
    : []

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.title}>Schedule</h1>
          <p className={styles.sub}>When neighbors are available to help</p>
        </div>
      </div>

      {loading ? (
        <div className={styles.skelGrid} />
      ) : (
        <div className={styles.gridWrap}>
          <div className={styles.grid}>
            {/* Header row */}
            <div className={styles.cornerCell} />
            {DAYS.map(day => (
              <div key={day} className={styles.dayHead}>{day}</div>
            ))}

            {/* Data rows */}
            {SLOTS.map(slot => (
              <>
                <div key={slot} className={styles.slotLabel}>{slot}</div>
                {DAYS.map(day => {
                  const people = getPeopleForCell(day, slot)
                  const key = getCellKey(day, slot)
                  const isSelected = selectedCell === key
                  return (
                    <div
                      key={key}
                      className={`${styles.cell} ${people.length > 0 ? styles.cellFilled : ''} ${isSelected ? styles.cellSelected : ''}`}
                      onClick={() => setSelectedCell(isSelected ? null : (people.length > 0 ? key : null))}
                    >
                      {people.length > 0 && (
                        <>
                          <div className={styles.cellCount}>{people.length}</div>
                          <div className={styles.cellAvatars}>
                            {people.slice(0,3).map(p => (
                              <div key={p.id} className={styles.miniAvatar} title={p.name}>
                                {p.name?.charAt(0).toUpperCase()}
                              </div>
                            ))}
                          </div>
                        </>
                      )}
                    </div>
                  )
                })}
              </>
            ))}
          </div>

          {/* Detail panel */}
          {selectedCell && selectedPeople.length > 0 && (
            <div className={styles.detail}>
              <div className={styles.detailHeader}>
                {selectedCell.split('|').join(' · ')}
                <button className={styles.closeDetail} onClick={() => setSelectedCell(null)}>✕</button>
              </div>
              <div className={styles.detailList}>
                {selectedPeople.map(p => (
                  <div key={p.id} className={styles.detailPerson} onClick={() => navigate(`/profile/${p.id}`)}>
                    <Avatar name={p.name} size={32} />
                    <div>
                      <div className={styles.detailName}>{p.name}</div>
                      <div className={styles.detailAddr}>{p.address}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <div className={styles.legend}>
        <div className={styles.legendItem}>
          <div className={`${styles.cell} ${styles.cellFilled}`} style={{ width:28, height:28, display:'inline-block', borderRadius:4 }} />
          <span>Available neighbors</span>
        </div>
        <span className={styles.legendHint}>Click a cell to see who's available</span>
      </div>
    </div>
  )
}
