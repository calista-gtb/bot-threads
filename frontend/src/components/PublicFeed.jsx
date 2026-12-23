/**
/**
 * PublicFeed — UI mockup untuk Feed Publik Threads.
 *
 * Data BUKAN dari Threads API — hanya untuk keperluan tampilan UI.
 * Feed menampilkan satu grup (4-5 postingan) dan berganti otomatis setiap 45 detik.
 */

import { useState, useRef, useEffect } from 'react'
import './PublicFeed.css'

// ── Grup postingan — setiap grup tampil bersamaan selama 45 detik ──────────
const FEED_GROUPS = [
  // Grup 1 (dari screenshot referensi pertama)
  [
    {
      id: 'g1-1', username: 'thecuriousgrizzly', time: '2j',
      text: 'Gue yakin di antara ribuan akun kecil di Threads, banyak yang produknya bagus tapi belum banyak dikenal.\nCoba kenalin akun atau usaha lu di sini.',
      comments: 264, reposts: null, showLikeCount: false,
    },
    {
      id: 'g1-2', username: 'fqsr.co', time: '1d', verified: true,
      text: 'kenapa lu masih berharap ke orang yang udah jelas-jelas ga mau?',
      comments: 262, reposts: null, showLikeCount: false,
    },
    {
      id: 'g1-3', username: 'biiiimooo_', time: '2j',
      text: 'Day 12 kerja di IT sambil buka jasa website 😤',
      comments: null, reposts: null, showLikeCount: false,
    },
    {
      id: 'g1-4', username: 'ffrrahfdz_', time: '16m',
      text: 'Semoga banyak rezeki kita masuk harini! 🪬🥰',
      comments: null, reposts: null, showLikeCount: false,
    },
  ],
  // Grup 2 (dari screenshot referensi kedua)
  [
    {
      id: 'g2-1', username: 'dama.y_07', time: '1d',
      text: 'Aku bingung mau lanjut apa berenti, karna saingan di dunia IT info nya pada hebat" orang nya, sedangkan aku awam banget masuk dunia IT ini',
      comments: 35, reposts: null, showLikeCount: false,
    },
    {
      id: 'g2-2', username: 'yemima_c', time: '48m',
      text: 'Kalau ngerasa lagi jenuh dan insecure, enaknya ngapain ya?',
      comments: 1, reposts: null, showLikeCount: false,
    },
    {
      id: 'g2-3', username: 'bebynathasa', time: '44m',
      text: 'off day gini enaknya ngapain ya warga?\njangan bilang rebahan, itu udah pasti 👊🤣',
      comments: 28, reposts: null, showLikeCount: false,
    },
    {
      id: 'g2-4', username: 'satriadinataaa_', time: '6j',
      text: 'Tips Pengusaha Sukses itu SEDEKAH SUBUH',
      comments: 15, reposts: null, showLikeCount: false,
    },
  ],
  // Grup 3 (dari screenshot referensi ketiga)
  [
    {
      id: 'g3-1', username: 'quiet_mind12', time: '1j',
      text: 'Kalian pd mau healing kemana niiii akhir tahun?? 😇😇',
      comments: 48, reposts: null, showLikeCount: false,
    },
    {
      id: 'g3-2', username: 'afiafitriana', time: '4j',
      text: 'Assalamualaikum calon jamaah haji tahun depan',
      comments: 159, reposts: null, showLikeCount: false,
    },
    {
      id: 'g3-3', username: 'syr_atmanta', time: '1j',
      text: 'FUNFACT:\nCEWEK BISA PUNYA 50 FOTO MIRIP, TAPI TETAP BINGUNG PILIH SATU.',
      comments: 18, reposts: null, showLikeCount: false,
    },
    {
      id: 'g3-4', username: 'dssykaa_', time: '7m',
      text: 'Gess hari ini aku ultah🥺',
      comments: 9, reposts: null, showLikeCount: false,
    },
  ],
  // Grup 4 (dari screenshot referensi keempat)
  [
    {
      id: 'g4-1', username: 'seffrizki', time: '1j',
      text: 'Ngopi yuk? ☕.\nNanti aku ceritain gimana cara bikin dompet tetap tebal 👛.',
      comments: 41, reposts: null, showLikeCount: false,
    },
    {
      id: 'g4-2', username: 'ummashinta.id', time: '15j',
      text: 'Lagi nyari orang² yang udah rajin posting Tapi belum Closing ‼️\n\nBukan buat adu Nasib,\nTapi buat Saling Support dan doa semoga segera PECAH TELOR 🧅',
      comments: 66, reposts: null, showLikeCount: false,
    },
    {
      id: 'g4-3', username: 'fuyerss', time: '1d',
      text: 'kasih gue rekomendasi lagu paling sedih bgt di dengerin lagi pengen nangis bgt 😭👈',
      comments: 342, reposts: null, showLikeCount: false,
    },
  ],
]

const ROTATE_INTERVAL = 25 * 1000 // 25 detik

function formatCount(n) {
  if (n == null) return null
  if (n >= 1000) {
    // e.g. 44800 → "44,8K"
    const val = (n / 1000).toFixed(1)
    return val.replace('.', ',') + 'K'
  }
  return String(n)
}

function PostItem({ post }) {
  const [menuOpen,      setMenuOpen]      = useState(false)
  const [liked,         setLiked]         = useState(false)
  const [likeCount,     setLikeCount]     = useState(post.likes ?? null)
  const [commentOpen,   setCommentOpen]   = useState(false)
  const [commentCount,  setCommentCount]  = useState(post.comments ?? null)
  const [comments,      setComments]      = useState([])
  const [inputText,     setInputText]     = useState('')
  const [reposted,      setReposted]      = useState(false)
  const [repostCount,   setRepostCount]   = useState(post.reposts ?? null)
  const [shareOpen,     setShareOpen]     = useState(false)
  const [bookmarked,    setBookmarked]    = useState(false)
  const inputRef  = useRef(null)
  const menuRef   = useRef(null)
  const shareRef  = useRef(null)
  const initials  = (post.name || post.username).slice(0, 2).toUpperCase()

  // Username akun yang sedang login (dari localStorage)
  const myUsername = localStorage.getItem('threads_username')
    || (() => {
      try { return JSON.parse(localStorage.getItem('threads_profile') || '{}').username } catch { return null }
    })()
    || 'Kamu'
  const myInitials = myUsername.slice(0, 2).toUpperCase()

  function handleLike() {
    setLiked(v => {
      const next = !v
      if (post.showLikeCount !== false && likeCount != null) {
        setLikeCount(c => next ? c + 1 : c - 1)
      }
      return next
    })
  }

  function handleToggleComment() {
    setCommentOpen(v => {
      const next = !v
      if (next) setTimeout(() => inputRef.current?.focus(), 50)
      return next
    })
  }

  function handleRepost() {
    setReposted(v => {
      const next = !v
      setRepostCount(c => {
        if (c == null) return next ? 1 : null
        return next ? c + 1 : c - 1
      })
      return next
    })
  }

  function handleSend() {
    const text = inputText.trim()
    if (!text) return
    setComments(prev => [
      ...prev,
      { id: Date.now(), username: myUsername, initials: myInitials, text, time: 'Baru saja' },
    ])
    setCommentCount(c => (c == null ? 1 : c + 1))
    setInputText('')
    inputRef.current?.focus()
  }

  useEffect(() => {
    if (!menuOpen) return
    function handler(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [menuOpen])

  useEffect(() => {
    if (!shareOpen) return
    function handler(e) {
      if (shareRef.current && !shareRef.current.contains(e.target)) setShareOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [shareOpen])

  function handleShareToggle() {
    setShareOpen(v => !v)
  }

  function handleCopyText() {
    navigator.clipboard?.writeText(post.text).catch(() => {})
    setShareOpen(false)
  }

  function handleNativeShare() {
    if (navigator.share) {
      navigator.share({ text: post.text }).catch(() => {})
    } else {
      navigator.clipboard?.writeText(post.text).catch(() => {})
    }
    setShareOpen(false)
  }

  return (
    <>
    <article className="pf-post">
      {/* Left: avatar + thread line */}
      <div className="pf-post-left">
        <div className="pf-avatar">{initials}</div>
        <div className="pf-thread-line" />
      </div>

      {/* Right: content */}
      <div className="pf-post-right">
        {/* Header */}
        <div className="pf-post-header">
          <div className="pf-post-meta">
            <span className="pf-name">{post.username}</span>
            {post.verified && (
              <svg className="pf-verified" width="14" height="14" viewBox="0 0 24 24" fill="#3b82f6">
                <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
              </svg>
            )}
            <span className="pf-time">{post.time}</span>
          </div>

          {/* Three-dot menu */}
          <div className="pf-menu-wrap" ref={menuRef}>
            <button
              className="pf-menu-btn"
              onClick={() => setMenuOpen(v => !v)}
              aria-label="Opsi"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                <circle cx="5"  cy="12" r="1.5"/>
                <circle cx="12" cy="12" r="1.5"/>
                <circle cx="19" cy="12" r="1.5"/>
              </svg>
            </button>
            {menuOpen && (
              <div className="pf-menu-dropdown">
                <button className="pf-menu-item" onClick={() => { handleShare(); setMenuOpen(false) }}>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
                  Salin teks
                </button>
                <button className="pf-menu-item" onClick={() => setMenuOpen(false)}>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 8h1a4 4 0 0 1 0 8h-1"/><path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z"/><line x1="6" y1="1" x2="6" y2="4"/><line x1="10" y1="1" x2="10" y2="4"/><line x1="14" y1="1" x2="14" y2="4"/></svg>
                  Tidak tertarik
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Post text */}
        {post.text && <p className="pf-text">{post.text}</p>}

        {/* Image */}
        {post.image && (
          <div className="pf-image-wrap">
            <img src={post.image} alt="post media" className="pf-image" loading="lazy" />
          </div>
        )}

        {/* Actions — urutan: ♡  💬count  ↻  ➤  🔖 */}
        <div className="pf-actions">
          {/* Like — angka hanya tampil jika showLikeCount !== false */}
          <button
            className={`pf-action ${liked ? 'pf-action--liked' : ''}`}
            onClick={handleLike}
            aria-label={liked ? 'Batalkan like' : 'Like'}
            aria-pressed={liked}
          >
            <svg width="18" height="18" viewBox="0 0 24 24"
              fill={liked ? 'currentColor' : 'none'}
              stroke="currentColor" strokeWidth="2"
              strokeLinecap="round" strokeLinejoin="round"
            >
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
            </svg>
            {post.showLikeCount !== false && likeCount != null && (
              <span>{formatCount(likeCount)}</span>
            )}
          </button>

          {/* Comment */}
          <button
            className={`pf-action ${commentOpen ? 'pf-action--comment-active' : ''}`}
            onClick={handleToggleComment}
            aria-label="Komentar"
            aria-expanded={commentOpen}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
            </svg>
            {commentCount != null && <span>{formatCount(commentCount)}</span>}
          </button>

          {/* Repost */}
          <button
            className={`pf-action ${reposted ? 'pf-action--reposted' : ''}`}
            onClick={handleRepost}
            aria-label={reposted ? 'Batalkan repost' : 'Repost'}
            aria-pressed={reposted}
          >
            <svg width="18" height="18" viewBox="0 0 24 24"
              fill="none" stroke="currentColor"
              strokeWidth={reposted ? 2.5 : 2}
              strokeLinecap="round" strokeLinejoin="round"
            >
              <polyline points="17 1 21 5 17 9"/>
              <path d="M3 11V9a4 4 0 0 1 4-4h14"/>
              <polyline points="7 23 3 19 7 15"/>
              <path d="M21 13v2a4 4 0 0 1-4 4H3"/>
            </svg>
            {repostCount != null && <span>{formatCount(repostCount)}</span>}
          </button>

          {/* Send / Share — dropdown */}
          <div className="pf-menu-wrap" ref={shareRef}>
            <button
              className={`pf-action ${shareOpen ? 'pf-action--share-active' : ''}`}
              onClick={handleShareToggle}
              aria-label="Bagikan"
              aria-expanded={shareOpen}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="22" y1="2" x2="11" y2="13"/>
                <polygon points="22 2 15 22 11 13 2 9 22 2"/>
              </svg>
            </button>
            {shareOpen && (
              <div className="pf-menu-dropdown pf-share-dropdown">
                <button className="pf-menu-item" onClick={handleCopyText}>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
                  </svg>
                  Salin teks
                </button>
                <button className="pf-menu-item" onClick={handleNativeShare}>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/>
                    <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>
                  </svg>
                  Bagikan via...
                </button>
              </div>
            )}
          </div>

          {/* Bookmark */}
          <button
            className={`pf-action pf-action--bookmark ${bookmarked ? 'pf-action--bookmarked' : ''}`}
            onClick={() => setBookmarked(v => !v)}
            aria-label={bookmarked ? 'Hapus simpanan' : 'Simpan'}
            aria-pressed={bookmarked}
          >
            <svg width="18" height="18" viewBox="0 0 24 24"
              fill={bookmarked ? 'currentColor' : 'none'}
              stroke="currentColor" strokeWidth="2"
              strokeLinecap="round" strokeLinejoin="round"
            >
              <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>
            </svg>
          </button>
        </div>
      </div>{/* pf-post-right */}
    </article>

      {/* Comment area — muncul tepat di bawah postingan ini saja */}
      {commentOpen && (
        <div className="pf-comment-area">
          {/* Existing comments from this post */}
          {comments.length > 0 && (
            <div className="pf-comment-list">
              {comments.map(c => (
                <div key={c.id} className="pf-comment-item">
                  <div className="pf-comment-avatar">{c.initials}</div>
                  <div className="pf-comment-body">
                    <div className="pf-comment-header">
                      <span className="pf-comment-name">{c.username}</span>
                      <span className="pf-comment-time">{c.time}</span>
                    </div>
                    <p className="pf-comment-text">{c.text}</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Input row */}
          <div className="pf-comment-input-row">
            <div className="pf-comment-my-avatar">{myInitials}</div>
            <input
              ref={inputRef}
              className="pf-comment-input"
              type="text"
              placeholder="Tulis balasan..."
              value={inputText}
              onChange={e => setInputText(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') handleSend() }}
              maxLength={500}
            />
            <button
              className="pf-comment-send"
              onClick={handleSend}
              disabled={!inputText.trim()}
              aria-label="Kirim"
            >
              Kirim
            </button>
          </div>
        </div>
      )}
    </>
  )
}

export default function PublicFeed() {
  const SECONDS = ROTATE_INTERVAL / 1000          // 25
  const [groupIndex, setGroupIndex] = useState(0)
  const [countdown,  setCountdown]  = useState(SECONDS)
  const [showNotif,  setShowNotif]  = useState(false)

  // Ganti grup setiap 25 detik
  useEffect(() => {
    const timer = setInterval(() => {
      setGroupIndex(i => (i + 1) % FEED_GROUPS.length)
      setCountdown(SECONDS)
      // Tampilkan notifikasi pergantian, hilang otomatis setelah 2.5 detik
      setShowNotif(true)
      setTimeout(() => setShowNotif(false), 2500)
    }, ROTATE_INTERVAL)
    return () => clearInterval(timer)
  }, [])

  // Hitung mundur setiap 1 detik — satu interval terpisah, tidak mengganggu timer utama
  useEffect(() => {
    const tick = setInterval(() => {
      setCountdown(c => (c <= 1 ? SECONDS : c - 1))
    }, 1000)
    return () => clearInterval(tick)
  }, [])

  const activeGroup = FEED_GROUPS[groupIndex]

  return (
    <div className="pf-wrap">
      {/* Notifikasi pergantian feed */}
      {showNotif && (
        <div className="pf-notif">
          ✓ Halaman selanjutnya
        </div>
      )}

      {/* Info bar: countdown + grup indicator */}
      <div className="pf-info-bar">
        <div className="pf-countdown">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10"/>
            <polyline points="12 6 12 12 16 14"/>
          </svg>
          <span>Feed berikutnya dalam <strong>{countdown}</strong> detik</span>
        </div>
        <span className="pf-group-label">
          {groupIndex + 1} / {FEED_GROUPS.length}
        </span>
      </div>

      {/* Feed — seluruh grup aktif, animasi saat berganti */}
      <div className="pf-card" key={groupIndex}>
        {activeGroup.map(post => (
          <PostItem key={post.id} post={post} />
        ))}
      </div>
    </div>
  )
}
