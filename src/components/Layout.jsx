import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import styles from './Layout.module.css'

const NAV = [
  { to: '/neighbors', label: 'Neighbors', icon: PeopleIcon },
  { to: '/requests',  label: 'Requests',  icon: ListIcon   },
  { to: '/schedule',  label: 'Schedule',  icon: CalIcon    },
]

export default function Layout() {
  const { profile, signOut } = useAuth()
  const navigate = useNavigate()

  return (
    <div className={styles.shell}>
      <aside className={styles.sidebar}>
        <div className={styles.brand} onClick={() => navigate('/neighbors')}>
          <span className={styles.brandMark}>⌂</span>
          <span className={styles.brandName}>My Street</span>
        </div>

        <nav className={styles.nav}>
          {NAV.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} className={({ isActive }) =>
              `${styles.navItem} ${isActive ? styles.navActive : ''}`
            }>
              <Icon />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className={styles.sidebarBottom}>
          <NavLink to="/profile" className={({ isActive }) =>
            `${styles.profileLink} ${isActive ? styles.navActive : ''}`
          }>
            <Avatar name={profile?.name} size={32} />
            <div className={styles.profileMeta}>
              <span className={styles.profileName}>{profile?.name ?? 'You'}</span>
              <span className={styles.profileSub}>{profile?.address ?? 'View profile'}</span>
            </div>
          </NavLink>
          <button className={styles.signOut} onClick={signOut} title="Sign out">
            <SignOutIcon />
          </button>
        </div>
      </aside>

      <main className={styles.main}>
        <Outlet />
      </main>
    </div>
  )
}

export function Avatar({ name, size = 40 }) {
  const initials = name?.split(' ').map(w => w[0]).join('').slice(0,2).toUpperCase() ?? '?'
  const colors = ['#3d6b4f','#c8731a','#2a6080','#b8502a','#5a4a8a']
  const color = colors[(name?.charCodeAt(0) ?? 0) % colors.length]
  return (
    <div style={{
      width: size, height: size, borderRadius: '50%',
      background: color, color: '#fff',
      display:'flex', alignItems:'center', justifyContent:'center',
      fontSize: size * 0.36, fontWeight: 600, flexShrink: 0,
      fontFamily: 'var(--font-body)',
      letterSpacing: '0.02em'
    }}>
      {initials}
    </div>
  )
}

function PeopleIcon() {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
}
function ListIcon() {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>
}
function CalIcon() {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
}
function SignOutIcon() {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
}
