import { useState, useEffect, useRef } from 'react'
import './PostDetail.css'

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8001/api'

function formatTime(ts) {
  if (!ts) return ''
  const now  = new Date()
  const then = new Date(ts)
  const m = Math.floor((now - then) / 60000)
  const h = Math.floor(m / 60)
  const d = Math.floor(h / 24)
  if (m  < 1)  return 'Baru saja'
  if (m  < 60) return `${m}m`
  if (h  < 24) return `${h}j`
  if (d  < 7)  return `${d}h`
  return then.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
}

function ReplyRow({ reply, myUsername }) {
  const isOwn    = reply.is_reply_owned_by_me || reply.username === myUsername
  const initials = (reply.username || '?').slice(0, 2).toUpperCase()
  return (
    <div className={`pd-reply ${isOwn ? 'pd-reply--own' : ''}`}>
      <div className="pd-reply-left">
        <div className="pd-reply-avatar">{initials}</div>
        <div className="pd-reply-line" />
      </div>
      <div className="pd-reply-right">
        <div className="pd-reply-header">
          <span className="pd-reply-name">{reply.username || 'unknown'}</span>
          {isOwn && <span className="pd-reply-you">Kamu</span>}
          <span className="pd-reply-time">{formatTime(reply.timestamp)}</span>
        </div>
        <p className="pd-reply-text">{reply.text || '(no text)'}</p>
      </div>
    </div>
  )
}

export default function PostDetail({
  post,
  author,
  isLiked   = false,
  onLike,
  onClose,
}) {
  const [replies,     setReplies]     = useState([])
  const [loadingR,    setLoadingR]    = useState(true)
  const [replyText,   setReplyText]   = useState('')
  const [sending,     setSending]     = useState(false)
  const [sendError,   setSendError]   = useState(null)
  const [liked,       setLiked]       = useState(isLiked)
  const [likeCount,   setLikeCount]   = useState(Number(post.likes) || 0)
  const [replyCount,  setReplyCount]  = useState(Number(post.replies) || 0)

  const textareaRef   = useRef(null)
  const threadsUserId = localStorage.getItem('threads_user_id')
  const myUsername    = author?.username || ''
  const authorInitials = myUsername.slice(0, 2).toUpperCase() || '?'
  const postInitials  = (post.authorUsername || myUsername || '?').slice(0, 2).toUpperCase()

  // Keep liked in sync with parent prop
  useEffect(() => { setLiked(isLiked) }, [isLiked])

  // Fetch replies
  useEffect(() => {
    if (!post?.id || !threadsUserId) return
    setLoadingR(true)
    fetch(`${API_BASE}/auth/threads/posts/${post.id}/replies?threads_user_id=${threadsUserId}&limit=50`)
      .then(r => r.ok ? r.json() : Promise.reject())
      .then(d => setReplies(d.replies || []))
      .catch(() => setReplies([]))
      .finally(() => setLoadingR(false))
  }, [post?.id, threadsUserId])

  // Close on Escape
  useEffect(() => {
    function onKey(e) { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  // Auto-focus textarea after mount
  useEffect(() => {
    setTimeout(() => textareaRef.current?.focus(), 150)
  }, [])

  function handleLike() {
    const next = !liked
    setLiked(next)
    setLikeCount(c => next ? c + 1 : c - 1)
    onLike?.(liked)   // tell parent (which calls backend)
  }

  function handleShare() {
    if (navigator.share) navigator.share({ text: post.content }).catch(() => {})
    else navigator.clipboard?.writeText(post.content)
  }

  async function handleSend() {
    if (!replyText.trim() || sending) return
    setSending(true)
    setSendError(null)
    try {
      const res = await fetch(
        `${API_BASE}/auth/threads/posts/${post.id}/replies?threads_user_id=${threadsUserId}`,
        { method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: replyText.trim() }) }
      )
      if (!res.ok) {
        const d = await res.json()
        throw new Error(d.detail || 'Gagal mengirim')
      }
      setReplies(prev => [
        { id: `tmp-${Date.now()}`, username: myUsername,
          text: replyText.trim(), timestamp: new Date().toISOString(),
          is_reply_owned_by_me: true },
        ...prev,
      ])
      setReplyCount(c => c + 1)
      setReplyText('')
    } catch (err) {
      setSendError(err.message)
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="pd-backdrop" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="pd-panel" role="dialog" aria-modal="true">

        {/* ── Top bar ── */}
        <div className="pd-topbar">
          <button className="pd-back" onClick={onClose} aria-label="Kembali">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="15 18 9 12 15 6"/>
            </svg>
          </button>
          <span className="pd-topbar-title">Thread</span>
          <button className="pd-share-top" onClick={handleShare} aria-label="Bagikan">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
            </svg>
          </button>
        </div>

        <div className="pd-body">

          {/* ── Post utama ── */}
          <div className="pd-post">
            {/* User info */}
            <div className="pd-post-header">
              <div className="pd-post-avatar">{postInitials}</div>
              <div className="pd-post-meta">
                <span className="pd-post-name">{post.authorUsername || myUsername}</span>
                <span className="pd-post-username">@{post.authorUsername || myUsername}</span>
              </div>
            </div>

            {/* Content */}
            {post.content && <p className="pd-post-text">{post.content}</p>}

            {/* Media */}
            {post.media_url && (
              <div className="pd-post-media">
                <img src={post.media_url} alt="media" />
              </div>
            )}

            {/* Timestamp full */}
            {post.timestamp && (
              <p className="pd-post-ts">
                {new Date(post.timestamp).toLocaleString('id-ID', {
                  weekday: 'long', day: 'numeric', month: 'long',
                  year: 'numeric', hour: '2-digit', minute: '2-digit',
                })}
              </p>
            )}

            {/* Stats row */}
            <div className="pd-stats">
              <span><strong>{likeCount}</strong> Suka</span>
              <span><strong>{replyCount}</strong> Balasan</span>
              {post.reposts > 0 && <span><strong>{post.reposts}</strong> Repost</span>}
            </div>

            {/* Action buttons */}
            <div className="pd-actions">
              <button
                className={`pd-action ${liked ? 'pd-action--liked' : ''}`}
                onClick={handleLike}
                aria-label="Like"
              >
                <svg width="22" height="22" viewBox="0 0 24 24"
                  fill={liked ? 'currentColor' : 'none'}
                  stroke="currentColor" strokeWidth="2"
                  strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
                </svg>
                <span>Suka</span>
              </button>

              <button className="pd-action" onClick={() => textareaRef.current?.focus()} aria-label="Balas">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
                </svg>
                <span>Balas</span>
              </button>

              <button className="pd-action" aria-label="Repost">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="17 1 21 5 17 9"/>
                  <path d="M3 11V9a4 4 0 0 1 4-4h14"/>
                  <polyline points="7 23 3 19 7 15"/>
                  <path d="M21 13v2a4 4 0 0 1-4 4H3"/>
                </svg>
                <span>Repost</span>
              </button>

              <button className="pd-action" onClick={handleShare} aria-label="Bagikan">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
                </svg>
                <span>Bagikan</span>
              </button>
            </div>
          </div>

          {/* ── Replies section ── */}
          <div className="pd-replies-section">
            <div className="pd-replies-heading">
              <span>Balasan</span>
              {!loadingR && <span className="pd-replies-count">{replyCount}</span>}
            </div>

            {loadingR ? (
              <div className="pd-replies-loading">
                {[1, 2, 3].map(i => (
                  <div key={i} className="pd-skel">
                    <div className="pd-skel-av" />
                    <div className="pd-skel-lines">
                      <div className="pd-skel-line pd-skel-line--name" />
                      <div className="pd-skel-line pd-skel-line--text" />
                    </div>
                  </div>
                ))}
              </div>
            ) : replies.length === 0 ? (
              <p className="pd-replies-empty">Belum ada balasan. Jadilah yang pertama!</p>
            ) : (
              <div className="pd-replies-list">
                {replies.map(r => (
                  <ReplyRow key={r.id} reply={r} myUsername={myUsername} />
                ))}
              </div>
            )}
          </div>
        </div>

        {/* ── Reply input ── */}
        <div className="pd-reply-input">
          <div className="pd-reply-input-avatar">{authorInitials}</div>
          <div className="pd-reply-input-wrap">
            <textarea
              ref={textareaRef}
              className="pd-reply-textarea"
              placeholder={`Balas sebagai @${myUsername || 'kamu'}...`}
              value={replyText}
              rows={2}
              maxLength={500}
              onChange={e => { setReplyText(e.target.value); setSendError(null) }}
              onKeyDown={e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) handleSend() }}
            />
            {sendError && <p className="pd-reply-error">{sendError}</p>}
          </div>
          <button
            className="pd-reply-send"
            onClick={handleSend}
            disabled={!replyText.trim() || sending}
            aria-label="Kirim"
          >
            {sending
              ? <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{animation:'spin 1s linear infinite'}}><path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/></svg>
              : <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
            }
          </button>
        </div>
        <p className="pd-reply-hint">Ctrl+Enter untuk kirim</p>

      </div>
    </div>
  )
}
