import { useState, useEffect, useRef } from 'react'
import './ReplyModal.css'

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8001/api'

function formatTime(timestamp) {
  if (!timestamp) return ''
  const now  = new Date()
  const then = new Date(timestamp)
  const diffMins  = Math.floor((now - then) / 60000)
  const diffHours = Math.floor(diffMins / 60)
  const diffDays  = Math.floor(diffHours / 24)
  if (diffMins  < 1)  return 'Baru saja'
  if (diffMins  < 60) return `${diffMins}m`
  if (diffHours < 24) return `${diffHours}j`
  if (diffDays  < 7)  return `${diffDays}h`
  return then.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })
}

function ReplyItem({ reply, myUsername }) {
  const isOwn   = reply.is_reply_owned_by_me || reply.username === myUsername
  const initials = (reply.username || '?').slice(0, 2).toUpperCase()
  return (
    <div className={`rm-reply ${isOwn ? 'rm-reply--own' : ''}`}>
      <div className="rm-reply-avatar">{initials}</div>
      <div className="rm-reply-body">
        <div className="rm-reply-header">
          <span className="rm-reply-name">{reply.username || 'unknown'}</span>
          {isOwn && <span className="rm-reply-you">Kamu</span>}
          <span className="rm-reply-time">{formatTime(reply.timestamp)}</span>
        </div>
        <p className="rm-reply-text">{reply.text || '(no text)'}</p>
      </div>
    </div>
  )
}

export default function ReplyModal({ post, author, onClose, onReplySent }) {
  const [replies,  setReplies]  = useState([])
  const [loading,  setLoading]  = useState(true)
  const [text,     setText]     = useState('')
  const [sending,  setSending]  = useState(false)
  const [error,    setError]    = useState(null)
  const textareaRef = useRef(null)
  const threadsUserId = localStorage.getItem('threads_user_id')
  const myUsername    = author?.username || ''
  const authorInitials = myUsername.slice(0, 2).toUpperCase() || '?'

  // Fetch existing replies on open
  useEffect(() => {
    if (!post?.id || !threadsUserId) return
    setLoading(true)
    fetch(
      `${API_BASE}/auth/threads/posts/${post.id}/replies?threads_user_id=${threadsUserId}&limit=30`
    )
      .then((r) => r.ok ? r.json() : Promise.reject(r))
      .then((d) => setReplies(d.replies || []))
      .catch(() => setReplies([]))
      .finally(() => setLoading(false))
  }, [post?.id, threadsUserId])

  // Auto-focus textarea
  useEffect(() => {
    setTimeout(() => textareaRef.current?.focus(), 100)
  }, [])

  // Close on Escape
  useEffect(() => {
    function onKey(e) { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  async function handleSend() {
    if (!text.trim() || sending) return
    setSending(true)
    setError(null)
    try {
      const res = await fetch(
        `${API_BASE}/auth/threads/posts/${post.id}/replies?threads_user_id=${threadsUserId}`,
        {
          method:  'POST',
          headers: { 'Content-Type': 'application/json' },
          body:    JSON.stringify({ text: text.trim() }),
        }
      )
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.detail || 'Gagal mengirim komentar')
      }
      // Append optimistically — real data will match after re-fetch
      const newReply = {
        id:                   `temp-${Date.now()}`,
        username:             myUsername,
        text:                 text.trim(),
        timestamp:            new Date().toISOString(),
        is_reply_owned_by_me: true,
      }
      setReplies((prev) => [newReply, ...prev])
      setText('')
      onReplySent?.()           // notify parent to increment reply count
    } catch (err) {
      setError(err.message)
    } finally {
      setSending(false)
    }
  }

  const postInitials = (post.authorUsername || myUsername || '?').slice(0, 2).toUpperCase()

  return (
    <div className="rm-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="rm-modal" role="dialog" aria-modal="true">

        {/* Header */}
        <div className="rm-header">
          <h3 className="rm-title">Komentar</h3>
          <button className="rm-close" onClick={onClose} aria-label="Tutup">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>

        <div className="rm-body">
          {/* Original post */}
          <div className="rm-original">
            <div className="rm-orig-left">
              <div className="rm-orig-avatar">{postInitials}</div>
              <div className="rm-orig-line" />
            </div>
            <div className="rm-orig-right">
              <div className="rm-orig-header">
                <span className="rm-orig-name">{post.authorUsername || myUsername}</span>
                <span className="rm-orig-time">{post.time}</span>
              </div>
              <p className="rm-orig-text">{post.content}</p>
              <div className="rm-orig-stats">
                <span>❤ {post.likes ?? 0}</span>
                <span>💬 {replies.length}</span>
              </div>
            </div>
          </div>

          {/* Divider */}
          <div className="rm-divider">
            <span>Komentar</span>
          </div>

          {/* Reply list */}
          <div className="rm-replies">
            {loading ? (
              <div className="rm-loading">
                {[1, 2].map((i) => (
                  <div key={i} className="rm-reply-skel">
                    <div className="rm-skel-avatar" />
                    <div className="rm-skel-lines">
                      <div className="rm-skel-line rm-skel-line--name" />
                      <div className="rm-skel-line rm-skel-line--text" />
                    </div>
                  </div>
                ))}
              </div>
            ) : replies.length === 0 ? (
              <p className="rm-empty">Belum ada komentar. Jadilah yang pertama!</p>
            ) : (
              replies.map((r) => (
                <ReplyItem key={r.id} reply={r} myUsername={myUsername} />
              ))
            )}
          </div>
        </div>

        {/* Input area */}
        <div className="rm-input-area">
          <div className="rm-input-avatar">{authorInitials}</div>
          <div className="rm-input-wrap">
            <textarea
              ref={textareaRef}
              className="rm-textarea"
              placeholder={`Balas sebagai @${myUsername || 'kamu'}...`}
              value={text}
              onChange={(e) => { setText(e.target.value); setError(null) }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) handleSend()
              }}
              rows={2}
              maxLength={500}
            />
            {error && <p className="rm-input-error">{error}</p>}
          </div>
          <button
            className="rm-send-btn"
            onClick={handleSend}
            disabled={!text.trim() || sending}
          >
            {sending ? (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ animation: 'spin 1s linear infinite' }}>
                <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/>
              </svg>
            ) : (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
              </svg>
            )}
          </button>
        </div>
        <p className="rm-hint">Tekan Ctrl+Enter untuk kirim</p>

      </div>
    </div>
  )
}
