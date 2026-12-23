
import { useState } from 'react'
import './ThreadsAnalytics.css'

const PERIODS = ['Last 7 days', 'Last 30 days', 'Last 90 days']

const POSTS = [
  {
    id: 1,
    text: 'mau bikin bisnis tapi bingung bikin bisnis apaan, mahadsyat warga threads tolong rekomendasikan...',
    views: '1K',
    likes: 9,
    replies: 18,
    reposts: 1,
  },
  {
    id: 2,
    text: 'hai warga threads ada yang mau kerja sama ngga buat bikin aplikasi sama aku?',
    views: '3.3K',
    likes: 19,
    replies: 39,
    reposts: 0,
  },
]

const STATS = [
  { label: 'Views', value: '17.322', change: '0%' },
  { label: 'Viewers', value: '11.026', change: '0%' },
  { label: 'Net followers', value: '+27', change: '+540%', positive: true },
  { label: 'Interactions', value: '447', change: '0%' },
]

function ViewsChart() {
  return (
    <div className="analytics-chart">
      <svg
        viewBox="0 0 720 230"
        role="img"
        aria-label="Grafik performa views akun Threads"
        preserveAspectRatio="none"
      >
        <line x1="55" y1="25" x2="700" y2="25" />
        <line x1="55" y1="100" x2="700" y2="100" />
        <line x1="55" y1="175" x2="700" y2="175" />

        <text x="10" y="30">10K</text>
        <text x="15" y="105">5K</text>
        <text x="25" y="180">0</text>

        <path
          className="analytics-chart-line"
          d="M55 175
             L125 175
             L190 174
             L250 175
             L290 174
             L315 20
             L340 166
             L375 172
             L425 175
             L485 175
             L515 132
             L545 142
             L575 168
             L610 175
             L700 175"
        />
      </svg>
    </div>
  )
}

export default function ThreadsAnalytics() {
  const [period, setPeriod] = useState('Last 30 days')

  return (
    <div className="analytics-page">

      {/* LEFT: POST LIST */}
      <aside className="analytics-posts">
        <h2>Overview</h2>
        <p className="analytics-post-subtitle">
          Profile, viewer, and follower insights
        </p>

        <div className="analytics-post-filters">
          <button className="analytics-filter active">
            Threads
          </button>
          <button className="analytics-filter">
            Latest posts⌄
          </button>
        </div>

        <div className="analytics-post-list">
          {POSTS.map(post => (
            <article className="analytics-post" key={post.id}>
              <div className="analytics-post-icon">
                <svg viewBox="0 0 24 24" fill="none"
                  stroke="currentColor" strokeWidth="1.8">
                  <rect x="5" y="3" width="14" height="18" rx="2" />
                  <path d="M9 8h6M9 12h6M9 16h4" />
                </svg>
              </div>

              <div className="analytics-post-content">
                <p>{post.text}</p>

                <div className="analytics-post-engagement">
                  <span>♡ {post.likes}</span>
                  <span>◯ {post.replies}</span>
                  <span>↻ {post.reposts}</span>
                  <span>▷</span>
                </div>
              </div>

              <div className="analytics-post-views">
                <strong>{post.views}</strong>
                <span>Views</span>
              </div>
            </article>
          ))}
        </div>
      </aside>

      {/* RIGHT: INSIGHTS OVERVIEW */}
      <main className="analytics-overview">

        <header className="analytics-topbar">
          <div className="analytics-heading">
            <h1>Overview</h1>

            <select
              value={period}
              onChange={e => setPeriod(e.target.value)}
              aria-label="Pilih periode analitik"
            >
              {PERIODS.map(item => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>

          <button
            className="analytics-export"
            onClick={() => window.print()}
          >
            Export as PDF
          </button>
        </header>

        {/* SUMMARY */}
        <section className="analytics-summary">
          <div className="analytics-summary-heading">
            <h2>Summary</h2>
            <span>ⓘ</span>
          </div>

          <p>
            A huge month for you, with net followers up 540%
            on last month while views and interactions held
            steady. The top communities among your viewers
            were Business Threads and AI Threads.
          </p>

          <span className="analytics-ai-label">
            Your insights, summarized by Meta AI ›
          </span>

          {/* STATISTICS */}
          <div className="analytics-stats">
            {STATS.map(stat => (
              <div className="analytics-stat-card" key={stat.label}>
                <span className="analytics-stat-label">
                  {stat.label}
                </span>

                <strong>{stat.value}</strong>

                <span className={
                  stat.positive
                    ? 'analytics-stat-change positive'
                    : 'analytics-stat-change'
                }>
                  {stat.change}
                </span>
              </div>
            ))}
          </div>

          {/* GRAPH */}
          <ViewsChart />

        </section>
      </main>
    </div>
  )
}
