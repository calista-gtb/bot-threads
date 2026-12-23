import { useState, useRef, useCallback } from 'react'
import PostCard from '../components/PostCard'
import './ThreadsSearch.css'

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8001/api'

function formatTime(ts) {
  if (!ts) return ''
  const now = new Date(), then = new Date(ts)
  const m = Math.floor((now - then) / 60000)
  const h = Math.floor(m / 60), d = Math.floor(h / 24)
  if (m < 1)  return 'Baru saja'
  if (m < 60) return `${m}m`
  if (h < 24) return `${h}j`
  if (d < 7)  return `${d}h`
  return then.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })
}

// ── Skeleton ──────────────────────────────────────────────────────────────
function Skeleton({ count = 3, type = 'post' }) {
  return (
    <div className="ts-skel-list">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="ts-skel-item">
          <div className={`ts-skel-av ${type === 'user' ? 'ts-skel-av--lg' : ''}`} />
          <div className="ts-skel-lines">
            <div className="ts-skel-line ts-skel-line--name" />
            <div className="ts-skel-line ts-skel-line--text" />
            {type === 'post' && <div className="ts-skel-line ts-skel-line--short" />}
          </div>
        </div>
      ))}
    </div>
  )
}

// ── User card ─────────────────────────────────────────────────────────────
function UserCard({ profile, isSelf }) {
  const initials = (profile.username || profile.name || '?').slice(0, 2).toUpperCase()
  return (
    <div className="ts-user-card">
      <div className="ts-user-av">{initials}</div>
      <div className="ts-user-info">
        <div className="ts-user-name-row">
          <span className="ts-user-name">{profile.name || profile.username}</span>
          {profile.is_verified && (
            <svg className="ts-user-verified" width="14" height="14" viewBox="0 0 24 24" fill="#3b82f6">
              <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
            </svg>
          )}
          {isSelf && <span className="ts-user-you">Kamu</span>}
        </div>
        <span className="ts-user-username">@{profile.username}</span>
        {profile.biography && <p className="ts-user-bio">{profile.biography}</p>}
        {profile.follower_count != null && (
          <span className="ts-user-followers">
            {profile.follower_count.toLocaleString('id-ID')} pengikut
          </span>
        )}
      </div>
    </div>
  )
}

// ── Main component ────────────────────────────────────────────────────────
export default function ThreadsSearch({ profile }) {
  const [query,      setQuery]      = useState('')
  const [tab,        setTab]        = useState('posts')   // 'posts' | 'users'
  const [postResult, setPostResult] = useState(null)
  const [userResult, setUserResult] = useState(null)
  const [loading,    setLoading]    = useState(false)
  const [error,      setError]      = useState(null)
  const inputRef = useRef(null)
  const threadsUserId = localStorage.getItem('threads_user_id')

  const reset = useCallback(() => {
    setQuery(''); setPostResult(null); setUserResult(null)
    setError(null); setLoading(false)
    inputRef.current?.focus()
  }, [])

  async function handleSearch(e) {
    e?.preventDefault()
    const q = query.trim()
    if (!q) return
    setLoading(true); setError(null)
    setPostResult(null); setUserResult(null)

    try {
      if (tab === 'posts') {
        const res = await fetch(
          `${API_BASE}/auth/threads/search?threads_user_id=${threadsUserId}&q=${encodeURIComponent(q)}&limit=30`
        )
        const data = await res.json()
        if (!res.ok) throw new Error(data.detail || 'Pencarian gagal')
        setPostResult(data)
      } else {
        const res = await fetch(
          `${API_BASE}/auth/threads/user-lookup?threads_user_id=${threadsUserId}&username=${encodeURIComponent(q)}`
        )
        const data = await res.json()
        if (!res.ok) throw new Error(data.detail || 'Pencarian gagal')
        setUserResult(data)
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const hasResult = postResult !== null || userResult !== null

  return (
    <div className="ts-wrap">

      {/* ── Search bar ── */}
      <form className="ts-bar" onSubmit={handleSearch}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
        </svg>
        <input
          ref={inputRef}
          type="text"
          placeholder={tab === 'posts' ? 'Cari postingan...' : 'Cari username (exact match)...'}
          value={query}
          onChange={e => setQuery(e.target.value)}
          autoFocus
        />
        {query && (
          <button type="button" className="ts-clear" onClick={reset} aria-label="Hapus">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        )}
        <button type="submit" className="ts-btn" disabled={!query.trim() || loading}>
          {loading ? 'Mencari...' : 'Cari'}
        </button>
      </form>

      {/* ── Tabs ── */}
      <div className="ts-tabs">
        <button
          className={`ts-tab ${tab === 'posts' ? 'ts-tab--active' : ''}`}
          onClick={() => { setTab('posts'); setPostResult(null); setUserResult(null); setError(null) }}
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
          </svg>
          Postingan
        </button>
        <button
          className={`ts-tab ${tab === 'users' ? 'ts-tab--active' : ''}`}
          onClick={() => { setTab('users'); setPostResult(null); setUserResult(null); setError(null) }}
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
          </svg>
          Pengguna
        </button>
      </div>

      {/* ── API limitation notice ── */}
      <div className="ts-notice">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
        </svg>
        {tab === 'posts'
          ? <span>Tanpa App Review Meta, pencarian postingan hanya menampilkan postingan <strong>milik akun kamu sendiri</strong>.</span>
          : <span>Pencarian user hanya berfungsi untuk username <strong>tepat</strong>, profil publik dengan 100+ pengikut, atau akun resmi Meta (<code>@meta</code>, <code>@threads</code>).</span>
        }
      </div>

      {/* ── Error ── */}
      {error && <p className="ts-error">❌ {error}</p>}

      {/* ── Loading ── */}
      {loading && <Skeleton count={3} type={tab === 'users' ? 'user' : 'post'} />}

      {/* ── Posts results ── */}
      {!loading && postResult !== null && (
        postResult.posts?.length === 0 ? (
          <div className="ts-empty">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#d1d5db" strokeWidth="1.5">
              <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
            </svg>
            <p>Tidak ada postingan untuk <strong>"{query}"</strong></p>
          </div>
        ) : (
          <div className="ts-results">
            <p className="ts-results-count">{postResult.posts?.length ?? 0} postingan ditemukan</p>
            <div className="ts-results-feed">
              {(postResult.posts || []).map(post => {
                const postAuthor = post.username ? { username: post.username } : profile
                const isOwn = !post.username || post.username === profile?.username
                return (
                  <PostCard
                    key={post.id}
                    author={postAuthor}
                    isOwner={isOwn}
                    post={{
                      id:           post.id,
                      content:      post.text || '',
                      media_url:    post.media_url || null,
                      rawTimestamp: post.timestamp || null,
                      tags:         [],
                      likes:        post.like_count    ?? 0,
                      replies:      post.replies_count ?? 0,
                      reposts:      0,
                      time:         formatTime(post.timestamp),
                    }}
                  />
                )
              })}
            </div>
          </div>
        )
      )}

      {/* ── User results ── */}
      {!loading && userResult !== null && (
        !userResult.found ? (
          <div className="ts-empty">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#d1d5db" strokeWidth="1.5">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
            </svg>
            <p>Pengguna <strong>"{query}"</strong> tidak ditemukan</p>
            {userResult.note && <span className="ts-user-note">{userResult.note}</span>}
          </div>
        ) : (
          <div className="ts-results">
            <p className="ts-results-count">1 pengguna ditemukan</p>
            <UserCard profile={userResult.profile} isSelf={userResult.is_self} />
          </div>
        )
      )}

      {/* ── Initial hint ── */}
      {!loading && !hasResult && !error && (
        <div className="ts-hint">
          {tab === 'posts'
            ? <p>Ketik kata kunci untuk mencari di postinganmu sendiri.</p>
            : <p>Ketik username Threads secara tepat, lalu tekan <strong>Cari</strong>.</p>
          }
        </div>
      )}

    </div>
  )
}
