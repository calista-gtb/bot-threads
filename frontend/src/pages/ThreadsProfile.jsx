import './ThreadsProfile.css'

export default function ThreadsProfile({ profile, posts }) {
  const username = profile?.username || 'Pengguna'
  const initials = username.slice(0, 2).toUpperCase()

  return (
    <div className="threads-profile">
      {/* Profile header */}
      <div className="threads-profile-header">
        <div className="threads-profile-avatar">{initials}</div>
        <div className="threads-profile-info">
          <h2 className="threads-profile-name">{username}</h2>
          <p className="threads-profile-username">@{username}</p>
        </div>
      </div>

      {/* Stats */}
      <div className="threads-profile-stats">
        <div className="threads-profile-stat">
          <span className="threads-profile-stat-value">{posts?.length ?? 0}</span>
          <span className="threads-profile-stat-label">Posts</span>
        </div>
        <div className="threads-profile-stat-divider" />
        <div className="threads-profile-stat">
          <span className="threads-profile-stat-value">—</span>
          <span className="threads-profile-stat-label">Followers</span>
        </div>
        <div className="threads-profile-stat-divider" />
        <div className="threads-profile-stat">
          <span className="threads-profile-stat-value">—</span>
          <span className="threads-profile-stat-label">Following</span>
        </div>
      </div>

      {/* Posts */}
      <div className="threads-profile-posts-header">
        <span>Threads</span>
      </div>
      {!posts || posts.length === 0 ? (
        <p className="threads-profile-empty">Belum ada postingan.</p>
      ) : (
        <div className="threads-profile-list">
          {posts.map((post) => (
            <div key={post.id} className="threads-profile-post">
              <p className="threads-profile-post-text">{post.text || '(no text)'}</p>
              <div className="threads-profile-post-meta">
                <span>❤ {post.like_count ?? 0}</span>
                <span>💬 {post.replies_count ?? 0}</span>
                <span className="threads-profile-post-time">
                  {post.timestamp ? new Date(post.timestamp).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }) : ''}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
