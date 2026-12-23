import { useState, useRef, useEffect } from 'react'
import PostDetail from './PostDetail'
import './PostCard.css'

export default function PostCard({ post, author, isOwner = false, isLiked = false, isLiking = false, onLike, addToast }) {
  const [localLiked,  setLocalLiked]  = useState(false)
  const [localLiking, setLocalLiking] = useState(false)
  const liked   = onLike ? isLiked  : localLiked
  const liking  = onLike ? isLiking : localLiking
  const [likeCount,  setLikeCount]  = useState(Number(post.likes) || 0)
  const [replyCount, setReplyCount] = useState(Number(post.replies) || 0)
  const [menuOpen,   setMenuOpen]   = useState(false)
  const [replyOpen,  setReplyOpen]  = useState(false)
  const menuRef = useRef(null)

  const name     = author?.username || post.author || 'Pengguna'
  const username = author?.username || name
  const initials = name.slice(0, 2).toUpperCase()

  // Close menu on outside click
  useEffect(() => {
    if (!menuOpen) return
    function handler(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [menuOpen])

  function handleLike() {
    if (liking) return // prevent double click
    if (onLike) {
      onLike(liked)
      setLikeCount((c) => liked ? c - 1 : c + 1)
    } else {
      // Standalone fallback
      setLocalLiking(true)
      setLocalLiked((v) => !v)
      setLikeCount((c) => localLiked ? c - 1 : c + 1)
      setTimeout(() => setLocalLiking(false), 600)
    }
  }

  function handleShare() {
    if (navigator.share) {
      navigator.share({ text: post.content }).catch(() => {})
    } else {
      navigator.clipboard?.writeText(post.content)
    }
  }

  return (
    <>
    <article className={`pc ${isOwner ? 'pc--own' : ''}`}>
      {/* Left: avatar + thread line */}
      <div className="pc-left">
        <div className="pc-avatar">
          {initials}
          {isOwner && <span className="pc-avatar-dot" title="Postingan kamu" />}
        </div>
        <div className="pc-thread-line" />
      </div>

      {/* Right: content */}
      <div className="pc-right">
        {/* Header */}
        <div className="pc-header">
          <div className="pc-header-left">
            <span className="pc-name">{name}</span>
            {isOwner && <span className="pc-owner-badge">Kamu</span>}
            <span className="pc-username">@{username}</span>
          </div>
          <div className="pc-header-right">
            <span className="pc-time">{post.time}</span>

            {/* "..." menu — all posts */}
            <div className="pc-menu-wrap" ref={menuRef}>
              <button
                className="pc-menu-btn"
                onClick={() => setMenuOpen((v) => !v)}
                aria-label="Opsi"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                  <circle cx="5"  cy="12" r="1.5"/>
                  <circle cx="12" cy="12" r="1.5"/>
                  <circle cx="19" cy="12" r="1.5"/>
                </svg>
              </button>
              {menuOpen && (
                <div className="pc-menu-dropdown">
                  {isOwner && (
                    <>
                      <button className="pc-menu-item" onClick={() => setMenuOpen(false)}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                        Edit postingan
                      </button>
                      <button className="pc-menu-item pc-menu-item--danger" onClick={() => setMenuOpen(false)}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/></svg>
                        Hapus
                      </button>
                    </>
                  )}
                  <button className="pc-menu-item" onClick={() => { handleShare(); setMenuOpen(false) }}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
                    Salin teks
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Post text — clickable to open detail */}
        {post.content && (
          <p className="pc-text pc-text--clickable" onClick={() => setReplyOpen(true)}>
            {post.content}
          </p>
        )}

        {/* Media */}
        {post.media_url && (
          <div className="pc-media">
            <img src={post.media_url} alt="media" className="pc-media-img" />
          </div>
        )}

        {/* Tags */}
        {post.tags && post.tags.length > 0 && (
          <div className="pc-tags">
            {post.tags.map((tag) => (
              <span key={tag} className="pc-tag">#{tag}</span>
            ))}
          </div>
        )}

        {/* Actions */}
        <div className="pc-actions">
          <button
            className={`pc-action-btn ${liked ? 'pc-action-btn--liked' : ''} ${liking ? 'pc-action-btn--loading' : ''}`}
            onClick={handleLike}
            disabled={liking}
            aria-label={liked ? 'Hapus like' : 'Like'}
            aria-pressed={liked}
          >
            <svg width="18" height="18" viewBox="0 0 24 24"
              fill={liked ? 'currentColor' : 'none'}
              stroke="currentColor" strokeWidth="2"
              strokeLinecap="round" strokeLinejoin="round"
              style={liking ? { opacity: 0.5 } : undefined}
            >
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
            </svg>
            {likeCount > 0 && <span>{likeCount}</span>}
          </button>

          <button className="pc-action-btn" onClick={() => setReplyOpen(true)} aria-label="Komentar">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
            </svg>
            {replyCount > 0 && <span>{replyCount}</span>}
          </button>

          <button className="pc-action-btn" aria-label="Repost">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="17 1 21 5 17 9"/>
              <path d="M3 11V9a4 4 0 0 1 4-4h14"/>
              <polyline points="7 23 3 19 7 15"/>
              <path d="M21 13v2a4 4 0 0 1-4 4H3"/>
            </svg>
            {post.reposts > 0 && <span>{post.reposts}</span>}
          </button>

          <button className="pc-action-btn" onClick={handleShare} aria-label="Bagikan">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="22" y1="2" x2="11" y2="13"/>
              <polygon points="22 2 15 22 11 13 2 9 22 2"/>
            </svg>
          </button>
        </div>
      </div>
    </article>

      {replyOpen && (
        <PostDetail
          post={{ ...post, authorUsername: author?.username, timestamp: post.rawTimestamp }}
          author={author}
          isLiked={liked}
          onLike={() => { onLike?.(liked); setLiked(v => !v); setLikeCount(c => liked ? c - 1 : c + 1) }}
          onClose={() => setReplyOpen(false)}
        />
      )}
    </>
  )
}
