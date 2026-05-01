import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { supabase } from '../lib/supabase'
import styles from './Onboarding.module.css'

const SKILL_CATEGORIES = {
  'Indoor repairs': ['Plumbing','Electrical','Drywall','Painting','Flooring','HVAC','Appliances'],
  'Outdoor & yard': ['Landscaping','Gardening','Fence & deck','Roofing','Concrete','Tree work'],
  'Technical': ['Computers/Tech','Home networking','Security systems','Solar/EV'],
  'General help': ['Moving/lifting','Carpentry','Welding','Sewing/upholstery','Pet care'],
}

const DAYS = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun']
const SLOTS = ['Morning (8–12)','Afternoon (12–5)','Evening (5–9)']

const STEPS = ['Profile', 'Skills', 'Availability']

export default function Onboarding() {
  const { user, refetchProfile } = useAuth()
  const navigate = useNavigate()
  const [step, setStep] = useState(0)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const [name, setName] = useState('')
  const [address, setAddress] = useState('')
  const [bio, setBio] = useState('')
  const [selectedSkills, setSelectedSkills] = useState([])
  const [availability, setAvailability] = useState({})

  function toggleSkill(skill) {
    setSelectedSkills(prev =>
      prev.includes(skill) ? prev.filter(s => s !== skill) : [...prev, skill]
    )
  }

  function toggleSlot(day, slot) {
    const key = `${day}|${slot}`
    setAvailability(prev => ({ ...prev, [key]: !prev[key] }))
  }

  async function handleFinish() {
    setSaving(true)
    setError('')
    try {
      // Upsert profile
      const { error: pErr } = await supabase.from('profiles').upsert({
        id: user.id,
        name: name.trim(),
        address: address.trim(),
        bio: bio.trim(),
        email: user.email,
        helps_given: 0,
      })
      if (pErr) throw pErr

      // Insert skills
      if (selectedSkills.length > 0) {
        const { error: sErr } = await supabase.from('skills').insert(
          selectedSkills.map(s => ({ profile_id: user.id, skill_name: s }))
        )
        if (sErr) throw sErr
      }

      // Insert availability
      const avSlots = Object.entries(availability)
        .filter(([,on]) => on)
        .map(([key]) => {
          const [day, slot] = key.split('|')
          return { profile_id: user.id, day_label: day, slot_label: slot }
        })
      if (avSlots.length > 0) {
        const { error: aErr } = await supabase.from('availability').insert(avSlots)
        if (aErr) throw aErr
      }

      await refetchProfile()
      navigate('/neighbors', { replace: true })
    } catch (e) {
      setError(e.message)
      setSaving(false)
    }
  }

  const canNext0 = name.trim().length > 1 && address.trim().length > 2

  return (
    <div className={styles.page}>
      <div className={styles.card}>
        <div className={styles.header}>
          <span className={styles.logoMark}>⌂</span>
          <h1 className={styles.title}>Welcome to My Street</h1>
          <p className={styles.sub}>Let's set up your neighbor profile.</p>
        </div>

        <div className={styles.stepper}>
          {STEPS.map((s, i) => (
            <div key={s} className={`${styles.stepItem} ${i === step ? styles.stepActive : ''} ${i < step ? styles.stepDone : ''}`}>
              <div className={styles.stepDot}>{i < step ? '✓' : i + 1}</div>
              <span>{s}</span>
            </div>
          ))}
        </div>

        {error && <div className={styles.error}>{error}</div>}

        {step === 0 && (
          <div className={styles.stepBody}>
            <div className={styles.field}>
              <label>Your name</label>
              <input className={styles.input} placeholder="Jane Smith" value={name} onChange={e => setName(e.target.value)} autoFocus />
            </div>
            <div className={styles.field}>
              <label>Street address</label>
              <input className={styles.input} placeholder="14 Maplewood Circle" value={address} onChange={e => setAddress(e.target.value)} />
            </div>
            <div className={styles.field}>
              <label>Short bio <span className={styles.optional}>(optional)</span></label>
              <textarea className={styles.input} placeholder="A bit about yourself…" rows={3} value={bio} onChange={e => setBio(e.target.value)} />
            </div>
            <button className={styles.nextBtn} disabled={!canNext0} onClick={() => setStep(1)}>
              Next: Skills →
            </button>
          </div>
        )}

        {step === 1 && (
          <div className={styles.stepBody}>
            <p className={styles.hint}>Pick everything you're comfortable helping with. You can change this anytime.</p>
            {Object.entries(SKILL_CATEGORIES).map(([cat, skills]) => (
              <div key={cat} className={styles.skillGroup}>
                <div className={styles.skillCat}>{cat}</div>
                <div className={styles.skillGrid}>
                  {skills.map(skill => (
                    <button
                      key={skill}
                      onClick={() => toggleSkill(skill)}
                      className={`${styles.skillChip} ${selectedSkills.includes(skill) ? styles.skillChipOn : ''}`}
                    >
                      {skill}
                    </button>
                  ))}
                </div>
              </div>
            ))}
            <div className={styles.btnRow}>
              <button className={styles.backBtn} onClick={() => setStep(0)}>← Back</button>
              <button className={styles.nextBtn} onClick={() => setStep(2)}>
                Next: Availability →
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className={styles.stepBody}>
            <p className={styles.hint}>When are you generally available to help neighbors? This is a guideline, not a commitment.</p>
            <div className={styles.avTable}>
              <div className={styles.avHeaderRow}>
                <div className={styles.avCorner} />
                {DAYS.map(d => <div key={d} className={styles.avDayHead}>{d}</div>)}
              </div>
              {SLOTS.map(slot => (
                <div key={slot} className={styles.avRow}>
                  <div className={styles.avSlotLabel}>{slot}</div>
                  {DAYS.map(day => {
                    const on = availability[`${day}|${slot}`]
                    return (
                      <button
                        key={day}
                        onClick={() => toggleSlot(day, slot)}
                        className={`${styles.avCell} ${on ? styles.avCellOn : ''}`}
                        title={`${day} ${slot}`}
                      />
                    )
                  })}
                </div>
              ))}
            </div>
            <div className={styles.btnRow}>
              <button className={styles.backBtn} onClick={() => setStep(1)}>← Back</button>
              <button className={styles.finishBtn} onClick={handleFinish} disabled={saving}>
                {saving ? 'Saving…' : 'Join My Street ✓'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
