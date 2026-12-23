import { useEffect, useState, useRef } from 'react'
import PostCard from './PostCard'
import './HomeFeed.css'

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8001/api'

export default function HomeFeed({ posts, loading, error, profile, addToast, onRetry }) {
  const [likedIds,     setLikedIds]     = useState(new Set())
  const [likingIds,    setLikingIds]    = useState(new Set()) // IDs currently being processed
  const threadsUserId = localStorage.getItem('threads_user_id')
  // Prevent duplicate requests per post
  const inflightRef = useRef(new Set())

  // ── Fetch liked state on mount / posts change ──
  useEffect(() => {
    if (!posts?.length || !threadsUserId) return
    const ids = posts.map((p) => p.id).join(',')
    fetch(`${API_BASE}/auth/threads/likes?threads_user_id=${threadsUserId}&post_ids=${ids}`)
      .then((r) => r.ok ? r.json() : Promise.reject())
      .then((data) => setLikedIds(new Set(data.liked_post_ids || [])))
      .catch(() => {/* keep empty set */})
  }, [posts, threadsUserId])

  // ── Like handler — prevents double-click & shows toast on failure ──
  async function handleLike(postId, currentlyLiked) {
    // Block if this post already has an in-flight request
    if (inflightRef.current.has(postId)) return

    inflightRef.current.add(postId)
    setLikingIds((prev) => { const s = new Set(prev); s.add(postId); return s })

    // Optimistic update
    setLikedIds((prev) => {
      const next = new Set(prev)
      currentlyLiked ? next.delete(postId) : next.add(postId)
      return next
    })

    try {
      const method = currentlyLiked ? 'DELETE' : 'POST'
      const res = await fetch(
        `${API_BASE}/auth/threads/likes/${postId}?threads_user_id=${threadsUserId}`,
        { method }
      )
      if (!res.ok) throw new Error('Gagal')
      addToast?.({
        message: currentlyLiked ? 'Like dihapus' : 'Postingan disukai',
        type: 'success',
        duration: 2000,
      })
    } catch {
      // Revert optimistic update
      setLikedIds((prev) => {
        const next = new Set(prev)
        currentlyLiked ? next.add(postId) : next.delete(postId)
        return next
      })
      addToast?.({ message: 'Gagal memproses like. Coba lagi.', type: 'error' })
    } finally {
      inflightRef.current.delete(postId)
      setLikingIds((prev) => { const s = new Set(prev); s.delete(postId); return s })
    }
  }

  // ── Loading skeleton ──
  if (loading) {
    return (
      <div className="home-feed">
        <div className="home-feed-skeleton">
          {[1, 2, 3].map((i) => (
            <div key={i} className="home-feed-skeleton-item">
              <div className="hfs-avatar" />
              <div className="hfs-lines">
                <div className="hfs-line hfs-line--name" />
                <div className="hfs-line hfs-line--text" />
                <div className="hfs-line hfs-line--text hfs-line--short" />
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  // ── Error state ──
  if (error) {
    return (
      <div className="home-feed">
        <div className="home-feed-error">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10"/>
            <line x1="12" y1="8" x2="12" y2="12"/>
            <line x1="12" y1="16" x2="12.01" y2="16"/>
          </svg>
          <p>Gagal memuat postingan</p>
          <span>Periksa koneksi atau coba lagi.</span>
          {onRetry && (
            <button className="home-feed-retry" onClick={onRetry}>
              Coba lagi
            </button>
          )}
        </div>
      </div>
    )
  }

  // ── Empty state ──
  if (!posts?.length) {
    return (
      <div className="home-feed">
        <div className="home-feed-empty">
          <svg width="38" height="38" viewBox="0 0 192 192" fill="none" xmlns="http://www.w3.org/2000/svg" opacity="0.18">
            <path d="M141.537 88.9883C140.71 88.5919 139.87 88.2104 139.019 87.8451C137.537 60.5382 122.616 44.905 97.5542 44.7489C97.4524 44.7483 97.3505 44.7483 97.2493 44.7483C82.5916 44.7483 70.3178 51.1495 62.9452 62.7301L75.1079 70.8356C80.5917 62.3487 89.5618 60.0847 97.2496 60.0847C107.405 60.1472 114.8 63.0969 119.489 68.8325C122.943 73.1197 125.253 78.9652 126.408 86.252C120.019 85.1511 113.111 84.8193 105.74 85.2592C82.1066 86.6177 68.0552 100.153 68.973 118.447C69.4396 127.747 74.1861 135.68 82.3498 141.102C89.3137 145.715 98.3104 147.955 107.645 147.482C120.157 146.846 129.964 142.094 136.741 133.332C141.934 126.541 145.084 117.728 146.288 106.636C151.498 109.726 155.293 113.994 157.388 119.309C160.953 128.398 161.138 143.231 150.129 154.21C140.549 163.769 128.985 167.993 112.457 168.108C94.0713 167.979 79.9516 162.168 70.5255 150.837C61.6898 140.169 57.1459 124.818 57.0325 105.284C57.1459 85.7501 61.6898 70.3993 70.5255 59.7311C79.9516 48.4004 94.0713 42.5892 112.457 42.4601V27.1278C89.9867 27.2778 72.0019 34.5557 59.8161 48.5667C49.0696 60.9163 43.5444 79.1736 43.3701 102.853V105.715C43.5444 129.395 49.0696 147.652 59.8161 160.002C72.0019 174.013 89.9867 181.291 112.457 181.441H112.459C134.924 181.291 152.907 174.013 165.093 160.002C175.84 147.652 181.365 129.395 181.539 105.715V102.853C181.365 79.1736 175.84 60.9163 165.093 48.5667C152.907 34.5557 134.924 27.2778 112.459 27.1278" fill="#101010"/>
          </svg>
          <p>Belum ada postingan</p>
          <span>Buat postingan pertamamu dari menu Buat.</span>
        </div>
      </div>
    )
  }

  // ── Feed ──
  return (
    <div className="home-feed">
      <div className="home-feed-header">
        <h3 className="home-feed-title">Beranda</h3>
        <span className="home-feed-count">{posts.length} posts</span>
      </div>
      <div className="home-feed-card">
        {posts.map((post) => {
          // Use username returned directly from the API if available,
          // otherwise fall back to the connected profile's username.
          const postAuthor = post.username
            ? { username: post.username }
            : profile
          const isOwn =
            !post.username || post.username === profile?.username

          return (
            <PostCard
              key={post.id}
              author={postAuthor}
              isOwner={isOwn}
              isLiked={likedIds.has(post.id)}
              isLiking={likingIds.has(post.id)}
              onLike={(currentlyLiked) => handleLike(post.id, currentlyLiked)}
              addToast={addToast}
              post={{
                id:           post.id,
                content:      post.text || '',
                media_url:    post.media_url || null,
                rawTimestamp: post.timestamp || null,
                tags:         [],
                likes:        post.like_count    ?? 0,
                replies:      post.replies_count ?? 0,
                reposts:      0,
                time:         post.timestamp ? formatTime(post.timestamp) : '',
              }}
            />
          )
        })}
      </div>
    </div>
  )
}

function formatTime(ts) {
  const now  = new Date(), then = new Date(ts)
  const m = Math.floor((now - then) / 60000)
  const h = Math.floor(m / 60), d = Math.floor(h / 24)
  if (m < 1)  return 'Baru saja'
  if (m < 60) return `${m}m`
  if (h < 24) return `${h}j`
  if (d < 7)  return `${d}h`
  return then.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })
}
