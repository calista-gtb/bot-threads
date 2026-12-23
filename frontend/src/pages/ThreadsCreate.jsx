import { useState, useRef } from 'react'
import './ThreadsCreate.css'

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8001/api'
const MAX_TEXT = 500

export default function ThreadsCreate({ profile, onPostCreated }) {
  const [text,       setText]       = useState('')
  const [mediaType,  setMediaType]  = useState('TEXT')   // TEXT | IMAGE | VIDEO
  const [mediaUrl,   setMediaUrl]   = useState('')
  const [status,     setStatus]     = useState(null)     // null | loading | success | error
  const [errorMsg,   setErrorMsg]   = useState('')
  const [preview,    setPreview]    = useState(null)     // image preview URL
  const textareaRef = useRef(null)

  const username  = profile?.username || 'Kamu'
  const initials  = username.slice(0, 2).toUpperCase()
  const userId    = localStorage.getItem('threads_user_id')

  const remaining = MAX_TEXT - text.length
  const canPost   = (mediaType === 'TEXT' ? text.trim().length > 0 : mediaUrl.trim().length > 0)
                    && status !== 'loading'

  function handleMediaTypeChange(type) {
    setMediaType(type)
    setMediaUrl('')
    setPreview(null)
    setErrorMsg('')
    setStatus(null)
  }

  function handleMediaUrlChange(e) {
    const url = e.target.value
    setMediaUrl(url)
    setPreview(null)
    // Show image preview if it looks like an image URL
    if (mediaType === 'IMAGE' && url.trim()) {
      setPreview(url.trim())
    }
  }

  async function handlePost() {
    if (!canPost) return
    setStatus('loading')
    setErrorMsg('')

    const body = {
      text:       text.trim(),
      media_type: mediaType,
      image_url:  mediaType === 'IMAGE' ? mediaUrl.trim() : '',
      video_url:  mediaType === 'VIDEO' ? mediaUrl.trim() : '',
    }

    try {
      const res = await fetch(
        `${API_BASE}/auth/threads/create-post?threads_user_id=${userId}`,
        { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }
      )
      const data = await res.json()
      if (!res.ok) throw new Error(data.detail || 'Gagal membuat postingan')

      setStatus('success')
      setText('')
      setMediaUrl('')
      setPreview(null)
      setMediaType('TEXT')

      // Notify parent to refresh feed
      setTimeout(() => {
        onPostCreated?.()
        setStatus(null)
      }, 2500)
    } catch (err) {
      setStatus('error')
      setErrorMsg(err.message)
    }
  }

  return (
    <div className="tc-wrap">

      {/* Success toast */}
      {status === 'success' && (
        <div className="tc-toast tc-toast--success">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="20 6 9 17 4 12"/>
          </svg>
          Postingan berhasil dikirim ke Threads!
        </div>
      )}

      <div className="tc-card">
        {/* User row */}
        <div className="tc-user-row">
          <div className="tc-avatar">{initials}</div>
          <span className="tc-username">@{username}</span>
        </div>

        {/* Textarea */}
        <textarea
          ref={textareaRef}
          className="tc-textarea"
          placeholder="Apa yang sedang terjadi?"
          value={text}
          maxLength={MAX_TEXT}
          rows={4}
          onChange={e => { setText(e.target.value); setStatus(null); setErrorMsg('') }}
          onKeyDown={e => { if (e.key === 'Enter' && e.ctrlKey) handlePost() }}
          disabled={status === 'loading'}
        />

        {/* Character count */}
        <div className="tc-char-row">
          <span className={`tc-char ${remaining < 50 ? (remaining < 20 ? 'tc-char--danger' : 'tc-char--warn') : ''}`}>
            {remaining}
          </span>
          <div className="tc-char-bar">
            <div
              className="tc-char-fill"
              style={{ width: `${(text.length / MAX_TEXT) * 100}%`,
                       background: remaining < 20 ? '#e11d48' : remaining < 50 ? '#f59e0b' : '#101010' }}
            />
          </div>
        </div>

        {/* Media type selector */}
        <div className="tc-media-row">
          <span className="tc-media-label">Tambah media:</span>
          <div className="tc-media-btns">
            {[
              { type: 'TEXT',  label: 'Teks saja',
                icon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 10H3M21 6H3M21 14H3M17 18H3"/></svg> },
              { type: 'IMAGE', label: 'Gambar (URL)',
                icon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg> },
              { type: 'VIDEO', label: 'Video (URL)',
                icon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2"/></svg> },
            ].map(({ type, label, icon }) => (
              <button
                key={type}
                className={`tc-media-btn ${mediaType === type ? 'tc-media-btn--active' : ''}`}
                onClick={() => handleMediaTypeChange(type)}
                type="button"
              >
                {icon} {label}
              </button>
            ))}
          </div>
        </div>

        {/* Media URL input */}
        {mediaType !== 'TEXT' && (
          <div className="tc-media-input-wrap">
            <input
              type="url"
              className="tc-media-input"
              placeholder={
                mediaType === 'IMAGE'
                  ? 'https://contoh.com/gambar.jpg'
                  : 'https://contoh.com/video.mp4'
              }
              value={mediaUrl}
              onChange={handleMediaUrlChange}
              disabled={status === 'loading'}
            />
            <p className="tc-media-note">
              {mediaType === 'IMAGE'
                ? '⚠ Gambar harus berupa URL publik (JPEG/PNG, maks 8MB).'
                : '⚠ Video harus berupa URL publik (MOV/MP4, maks 1GB, maks 5 menit).'}
            </p>
            {/* Image preview */}
            {preview && mediaType === 'IMAGE' && (
              <div className="tc-preview">
                <img
                  src={preview}
                  alt="preview"
                  onError={() => setPreview(null)}
                />
                <button className="tc-preview-remove" onClick={() => { setPreview(null); setMediaUrl('') }}>✕</button>
              </div>
            )}
          </div>
        )}

        {/* Error */}
        {status === 'error' && (
          <div className="tc-error">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
            {errorMsg}
          </div>
        )}

        {/* Footer */}
        <div className="tc-footer">
          <span className="tc-hint">Ctrl+Enter untuk kirim</span>
          <button
            className={`tc-post-btn ${status === 'loading' ? 'tc-post-btn--loading' : ''}`}
            onClick={handlePost}
            disabled={!canPost}
          >
            {status === 'loading' ? (
              <>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ animation: 'spin 1s linear infinite' }}>
                  <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/>
                </svg>
                Mengirim...
              </>
            ) : 'Post'}
          </button>
        </div>
      </div>

      {/* API info */}
      <div className="tc-info">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
        </svg>
        <span>
          Postingan dikirim langsung ke Threads via API resmi Meta.
          Media harus berupa URL yang dapat diakses publik — Threads akan mengunduhnya.
        </span>
      </div>
    </div>
  )
}
