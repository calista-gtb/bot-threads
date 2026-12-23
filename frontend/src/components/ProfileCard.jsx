import './ProfileCard.css'

export default function ProfileCard({ profile, loading, postsCount }) {
  if (loading) {
    return (
      <div className="profile-card">
        <p style={{ textAlign: 'center', color: '#888', padding: '24px 0' }}>
          Memuat profil...
        </p>
      </div>
    )
  }

  const name = profile?.username || 'Pengguna Threads'
  const username = profile?.username ? `@${profile.username}` : ''
  const initials = name.slice(0, 2).toUpperCase()

  return (
    <div className="profile-card">
      <div className="profile-card-header">
        {/* Avatar */}
        <div className="profile-avatar">
          <span className="profile-avatar-initials">{initials}</span>
          <span className="profile-avatar-badge">
            <svg width="10" height="10" viewBox="0 0 192 192" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M141.537 88.9883C140.71 88.5919 139.87 88.2104 139.019 87.8451C137.537 60.5382 122.616 44.905 97.5542 44.7489C97.4524 44.7483 97.3505 44.7483 97.2493 44.7483C82.5916 44.7483 70.3178 51.1495 62.9452 62.7301L75.1079 70.8356C80.5917 62.3487 89.5618 60.0847 97.2496 60.0847C107.405 60.1472 114.8 63.0969 119.489 68.8325C122.943 73.1197 125.253 78.9652 126.408 86.252C120.019 85.1511 113.111 84.8193 105.74 85.2592C82.1066 86.6177 68.0552 100.153 68.973 118.447C69.4396 127.747 74.1861 135.68 82.3498 141.102C89.3137 145.715 98.3104 147.955 107.645 147.482C120.157 146.846 129.964 142.094 136.741 133.332C141.934 126.541 145.084 117.728 146.288 106.636C151.498 109.726 155.293 113.994 157.388 119.309C160.953 128.398 161.138 143.231 150.129 154.21C140.549 163.769 128.985 167.993 112.457 168.108C94.0713 167.979 79.9516 162.168 70.5255 150.837C61.6898 140.169 57.1459 124.818 57.0325 105.284C57.1459 85.7501 61.6898 70.3993 70.5255 59.7311C79.9516 48.4004 94.0713 42.5892 112.457 42.4601V27.1278C89.9867 27.2778 72.0019 34.5557 59.8161 48.5667C49.0696 60.9163 43.5444 79.1736 43.3701 102.853V105.715C43.5444 129.395 49.0696 147.652 59.8161 160.002C72.0019 174.013 89.9867 181.291 112.457 181.441H112.459C134.924 181.291 152.907 174.013 165.093 160.002C175.84 147.652 181.365 129.395 181.539 105.715V102.853C181.365 79.1736 175.84 60.9163 165.093 48.5667C152.907 34.5557 134.924 27.2778 112.459 27.1278" fill="white"/>
            </svg>
          </span>
        </div>

        <div className="profile-info">
          <h2 className="profile-name">{name}</h2>
          {username && <p className="profile-username">{username}</p>}
        </div>
      </div>

      {/* Stats — will show real data once Threads API returns them */}
      <div className="profile-stats">
        <div className="profile-stat">
          <span className="profile-stat-value">—</span>
          <span className="profile-stat-label">Followers</span>
        </div>
        <div className="profile-stat-divider" />
        <div className="profile-stat">
          <span className="profile-stat-value">—</span>
          <span className="profile-stat-label">Following</span>
        </div>
        <div className="profile-stat-divider" />
        <div className="profile-stat">
          <span className="profile-stat-value">
            {postsCount ?? '—'}
          </span>
          <span className="profile-stat-label">Posts</span>
        </div>
      </div>
    </div>
  )
}
