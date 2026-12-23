import './Navbar.css'

export default function Navbar({ onMenuToggle, title = 'Dashboard', profile }) {
  const initials = profile?.username
    ? profile.username.slice(0, 2).toUpperCase()
    : 'AT'

  return (
    <header className="navbar">
      <button className="navbar-menu-btn" onClick={onMenuToggle} aria-label="Toggle menu">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <line x1="3" y1="6" x2="21" y2="6" />
          <line x1="3" y1="12" x2="21" y2="12" />
          <line x1="3" y1="18" x2="21" y2="18" />
        </svg>
      </button>

      <div className="navbar-title">{title}</div>

      <div className="navbar-right">
        <div className="navbar-status">
          <span className="navbar-status-dot" />
          Terhubung
        </div>
        <div className="navbar-avatar">{initials}</div>
      </div>
    </header>
  )
}
