import { useState, useEffect } from 'react'
import './ThreadsActivity.css'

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

function Skeleton() {
  return (
    <div className="ta-skel-list">
      {[1, 2, 3, 4].map(i => (
        <div key={i} className="ta-skel-item">
          <div className="ta-skel-icon" />
          <div className="ta-skel-lines">
            <div className="ta-skel-line ta-skel-line--name" />
            <div className="ta-skel-line ta-skel-line--text" />
          </div>
        </div>
      ))}
    </div>
  )
}

// Icon components
const IconReply = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
  </svg>
)
const IconMention = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="4"/><path d="M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-3.92 7.94"/>
  </svg>
)
const IconHeart = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" stroke="none">
    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
  </svg>
)
const IconRepost = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="17 1 21 5 17 9"/>
    <path d="M3 11V9a4 4 0 0 1 4-4h14"/>
    <polyline points="7 23 3 19 7 15"/>
    <path d="M21 13v2a4 4 0 0 1-4 4H3"/>
  </svg>
)
const IconQuote = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 21c3 0 7-1 7-8V5c0-1.25-.756-2.017-2-2H4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2 1 0 1 0 1 1v1c0 1-1 2-2 2s-1 .008-1 1.031V20c0 1 0 1 1 1z"/>
    <path d="M15 21c3 0 7-1 7-8V5c0-1.25-.757-2.017-2-2h-4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2h.75c0 2.25.25 4-2.75 4v3c0 1 0 1 1 1z"/>
  </svg>
)

export default function ThreadsActivity() {
  const [data,    setData]    = useState(null)
  const [loading, setLoading] = useState(true)
  const [tab,     setTab]     = useState('replies')
  const threadsUserId = localStorage.getItem('threads_user_id')

  useEffect(() => {
    if (!threadsUserId) return
    setLoading(true)
    fetch(`${API_BASE}/auth/threads/activity?threads_user_id=${threadsUserId}`)
      .then(r => r.ok ? r.json() : Promise.reject())
      .then(d => setData(d))
      .catch(() => setData({ replies: [], mentions: [], post_insights: [], errors: [] }))
      .finally(() => setLoading(false))
  }, [threadsUserId])

  const replies  = data?.replies  || []
  const mentions = data?.mentions || []
  const insights = data?.post_insights || []
  const errors   = data?.errors || []

  const tabs = [
    { id: 'replies',  label: 'Balasan',  count: replies.length,  icon: <IconReply /> },
    { id: 'mentions', label: 'Mention',  count: mentions.length, icon: <IconMention /> },
    { id: 'insights', label: 'Insights', count: insights.length, icon: <IconHeart /> },
  ]

  return (
    <div className="ta-wrap">
      <h2 className="ta-title">Aktivitas</h2>

      {/* Tabs */}
      <div className="ta-tabs">
        {tabs.map(t => (
          <button
            key={t.id}
            className={`ta-tab ${tab === t.id ? 'ta-tab--active' : ''}`}
            onClick={() => setTab(t.id)}
          >
            {t.icon}
            {t.label}
            {!loading && t.count > 0 && (
              <span className="ta-tab-badge">{t.count}</span>
            )}
          </button>
        ))}
      </div>

      {/* API scope notice */}
      {!loading && errors.length > 0 && (
        <div className="ta-notice">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
          </svg>
          <span>
            Beberapa data tidak tersedia karena memerlukan permission tambahan dari Meta
            ({errors.map(e => e.source).join(', ')}).
          </span>
        </div>
      )}

      {/* Content */}
      {loading ? (
        <Skeleton />
      ) : (
        <>
          {/* ── Balasan tab ── */}
          {tab === 'replies' && (
            replies.length === 0 ? (
              <EmptyState
                icon={<IconReply />}
                title="Belum ada balasan"
                desc="Balasan yang masuk ke postinganmu akan muncul di sini."
              />
            ) : (
              <div className="ta-list">
                {replies.map(r => (
                  <div key={r.id} className="ta-item">
                    <div className="ta-item-icon ta-item-icon--reply">
                      <IconReply />
                    </div>
                    <div className="ta-item-body">
                      <div className="ta-item-header">
                        <span className="ta-item-actor">@{r.username || 'seseorang'}</span>
                        <span className="ta-item-action">membalas postinganmu</span>
                        <span className="ta-item-time">{formatTime(r.timestamp)}</span>
                      </div>
                      {r.text && <p className="ta-item-text">"{r.text}"</p>}
                    </div>
                  </div>
                ))}
              </div>
            )
          )}

          {/* ── Mention tab ── */}
          {tab === 'mentions' && (
            mentions.length === 0 ? (
              <EmptyState
                icon={<IconMention />}
                title="Belum ada mention"
                desc={
                  errors.some(e => e.source === 'mentions')
                    ? "Butuh permission threads_manage_mentions yang belum disetujui Meta."
                    : "Postingan yang menyebut @kamu akan muncul di sini."
                }
              />
            ) : (
              <div className="ta-list">
                {mentions.map(m => (
                  <div key={m.id} className="ta-item">
                    <div className="ta-item-icon ta-item-icon--mention">
                      <IconMention />
                    </div>
                    <div className="ta-item-body">
                      <div className="ta-item-header">
                        <span className="ta-item-actor">@{m.username || 'seseorang'}</span>
                        <span className="ta-item-action">menyebut kamu</span>
                        <span className="ta-item-time">{formatTime(m.timestamp)}</span>
                      </div>
                      {m.text && <p className="ta-item-text">"{m.text}"</p>}
                    </div>
                  </div>
                ))}
              </div>
            )
          )}

          {/* ── Insights tab ── */}
          {tab === 'insights' && (
            insights.length === 0 ? (
              <EmptyState
                icon={<IconHeart />}
                title="Belum ada insights"
                desc={
                  errors.some(e => e.source === 'post_insights')
                    ? "Butuh permission threads_manage_insights yang belum disetujui Meta."
                    : "Statistik postingan akan muncul di sini."
                }
              />
            ) : (
              <div className="ta-list">
                {insights.map(ins => (
                  <div key={ins.post_id} className="ta-insight-card">
                    {ins.text && (
                      <p className="ta-insight-text">
                        {ins.text.length > 100 ? ins.text.slice(0, 100) + '…' : ins.text}
                      </p>
                    )}
                    <p className="ta-insight-time">{formatTime(ins.timestamp)}</p>
                    <div className="ta-insight-stats">
                      <div className="ta-stat">
                        <span className="ta-stat-icon ta-stat-icon--like"><IconHeart /></span>
                        <span className="ta-stat-val">{ins.likes}</span>
                        <span className="ta-stat-label">Suka</span>
                      </div>
                      <div className="ta-stat">
                        <span className="ta-stat-icon ta-stat-icon--reply"><IconReply /></span>
                        <span className="ta-stat-val">{ins.replies}</span>
                        <span className="ta-stat-label">Balasan</span>
                      </div>
                      <div className="ta-stat">
                        <span className="ta-stat-icon ta-stat-icon--repost"><IconRepost /></span>
                        <span className="ta-stat-val">{ins.reposts}</span>
                        <span className="ta-stat-label">Repost</span>
                      </div>
                      <div className="ta-stat">
                        <span className="ta-stat-icon ta-stat-icon--quote"><IconQuote /></span>
                        <span className="ta-stat-val">{ins.quotes}</span>
                        <span className="ta-stat-label">Kutip</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )
          )}
        </>
      )}
    </div>
  )
}

function EmptyState({ icon, title, desc }) {
  return (
    <div className="ta-empty">
      <div className="ta-empty-icon">{icon}</div>
      <p className="ta-empty-title">{title}</p>
      <p className="ta-empty-desc">{desc}</p>
    </div>
  )
}
