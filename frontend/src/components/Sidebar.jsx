import { useNavigate, useLocation } from 'react-router-dom'
import './Sidebar.css'

const NAV_ITEMS = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    page: 'home',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="7" height="7" /><rect x="14" y="3" width="7" height="7" />
        <rect x="14" y="14" width="7" height="7" /><rect x="3" y="14" width="7" height="7" />
      </svg>
    ),
  },
  {
    id: 'posts',
    label: 'Postingan',
    page: 'Postingan',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
      </svg>
    ),
  },
  {
    id: 'calendar',
    label: 'Kalender',
    page: 'calendar',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
        <line x1="16" y1="2" x2="16" y2="6"/>
        <line x1="8" y1="2" x2="8" y2="6"/>
        <line x1="3" y1="10" x2="21" y2="10"/>
      </svg>
    ),
  },
  {
    id: 'analytics',
    label: 'Analitik',
    page: 'analytics',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <line x1="18" y1="20" x2="18" y2="10" /><line x1="12" y1="20" x2="12" y2="4" />
        <line x1="6" y1="20" x2="6" y2="14" />
      </svg>
    ),
  },
  {
    id: 'settings',
    label: 'Pengaturan',
    page: 'settings',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="3" />
        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
      </svg>
    ),
  },
]

// Threads-style icon nav (bottom of sidebar)
const THREADS_NAV = [
  {
    id: 'home',
    label: 'Home',
    icon: (active) => (
      <svg width="22" height="22" viewBox="0 0 24 24" fill={active ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
        <polyline points="9 22 9 12 15 12 15 22"/>
      </svg>
    ),
  },
  {
    id: 'search',
    label: 'Cari',
    icon: (active) => (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={active ? 2.5 : 2} strokeLinecap="round" strokeLinejoin="round">
        <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
      </svg>
    ),
  },
  {
    id: 'create',
    label: 'Buat',
    icon: (active) => (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={active ? 2.5 : 2} strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="18" height="18" rx="3"/>
        <line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/>
      </svg>
    ),
  },
  {
    id: 'activity',
    label: 'Aktivitas',
    icon: (active) => (
      <svg width="22" height="22" viewBox="0 0 24 24" fill={active ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
      </svg>
    ),
  },
  {
    id: 'profile',
    label: 'Profil',
    icon: (active) => (
      <svg width="22" height="22" viewBox="0 0 24 24" fill={active ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
        <circle cx="12" cy="7" r="4"/>
      </svg>
    ),
  },
]

export default function Sidebar({ onLogout, mobileOpen, onClose, activePage, onPageChange }) {
  const navigate = useNavigate()
  const location = useLocation()

  return (
    <>
      {mobileOpen && <div className="sidebar-overlay" onClick={onClose} />}

      <aside className={`sidebar ${mobileOpen ? 'sidebar--open' : ''}`}>
        {/* Brand */}
        <div className="sidebar-brand">
          <div className="sidebar-brand-icon">
            <svg width="18" height="18" viewBox="0 0 192 192" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M141.537 88.9883C140.71 88.5919 139.87 88.2104 139.019 87.8451C137.537 60.5382 122.616 44.905 97.5542 44.7489C97.4524 44.7483 97.3505 44.7483 97.2493 44.7483C82.5916 44.7483 70.3178 51.1495 62.9452 62.7301L75.1079 70.8356C80.5917 62.3487 89.5618 60.0847 97.2496 60.0847C97.3338 60.0847 97.4181 60.0847 97.5027 60.0858C107.405 60.1472 114.8 63.0969 119.489 68.8325C122.943 73.1197 125.253 78.9652 126.408 86.252C120.019 85.1511 113.111 84.8193 105.74 85.2592C82.1066 86.6177 68.0552 100.153 68.973 118.447C69.4396 127.747 74.1861 135.68 82.3498 141.102C89.3137 145.715 98.3104 147.955 107.645 147.482C120.157 146.846 129.964 142.094 136.741 133.332C141.934 126.541 145.084 117.728 146.288 106.636C151.498 109.726 155.293 113.994 157.388 119.309C160.953 128.398 161.138 143.231 150.129 154.21C140.549 163.769 128.985 167.993 112.457 168.108C94.0713 167.979 79.9516 162.168 70.5255 150.837C61.6898 140.169 57.1459 124.818 57.0325 105.284C57.1459 85.7501 61.6898 70.3993 70.5255 59.7311C79.9516 48.4004 94.0713 42.5892 112.457 42.4601L112.459 42.4595V27.1272L112.457 27.1278C89.9867 27.2778 72.0019 34.5557 59.8161 48.5667C49.0696 60.9163 43.5444 79.1736 43.3701 102.853V105.715C43.5444 129.395 49.0696 147.652 59.8161 160.002C72.0019 174.013 89.9867 181.291 112.457 181.441H112.459C134.924 181.291 152.907 174.013 165.093 160.002C175.84 147.652 181.365 129.395 181.539 105.715V102.853C181.365 79.1736 175.84 60.9163 165.093 48.5667C152.907 34.5557 134.924 27.2778 112.459 27.1278" fill="white"/>
            </svg>
          </div>
          <span className="sidebar-brand-name">Bot Threads</span>
        </div>

        {/* Top nav items */}
        <nav className="sidebar-nav">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              className={`sidebar-nav-item ${activePage === item.page && item.id === 'dashboard' ? 'sidebar-nav-item--active' : activePage === item.page && item.id !== 'dashboard' ? 'sidebar-nav-item--active' : ''}`}
              onClick={() => { onPageChange?.(item.page); onClose?.() }}
            >
              <span className="sidebar-nav-icon">{item.icon}</span>
              <span className="sidebar-nav-label">{item.label}</span>
            </button>
          ))}
        </nav>

        {/* Threads-style icon nav */}
        <div className="sidebar-threads-nav">
          <div className="sidebar-threads-nav-label">Navigasi Threads</div>
          <div className="sidebar-threads-icons">
            {THREADS_NAV.map((item) => {
              const isActive = activePage === item.id
              return (
                <button
                  key={item.id}
                  className={`sidebar-threads-icon-btn ${isActive ? 'sidebar-threads-icon-btn--active' : ''}`}
                  onClick={() => { onPageChange?.(item.id); onClose?.() }}
                  title={item.label}
                >
                  {item.icon(isActive)}
                  <span className="sidebar-threads-icon-label">{item.label}</span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Bottom logout */}
        <div className="sidebar-bottom">
          <button className="sidebar-logout" onClick={onLogout}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            Logout
          </button>
        </div>
      </aside>
    </>
  )
}
