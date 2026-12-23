import { useState, useEffect, useCallback } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import Sidebar from '../components/Sidebar'
import Navbar from '../components/Navbar'
import BottomNav from '../components/BottomNav'
import ProfileCard from '../components/ProfileCard'
import HomeFeed from '../components/HomeFeed'
import PublicFeed from '../components/PublicFeed'
import ToastContainer from '../components/Toast'
import FeedConfirmModal from '../components/FeedConfirmModal'
import { useToast } from '../hooks/useToast'
import ThreadsSearch from './ThreadsSearch'
import ThreadsCreate from './ThreadsCreate'
import ThreadsActivity from './ThreadsActivity'
import ThreadsProfile from './ThreadsProfile'
import ThreadsSettings from './ThreadsSettings'
import ThreadsCalendar from './ThreadsCalendar'
import './Dashboard.css'
import ThreadsAnalytics from './ThreadsAnalytics'

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8001/api'

const PAGE_TITLES = {
  home: 'Dashboard',
  search: 'Cari',
  create: 'Buat Postingan',
  activity: 'Aktivitas',
  profile: 'Profil',
  settings: 'Pengaturan',
  calendar: 'Kalender',
  analytics: 'Analitik',
}

export default function Dashboard() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [toasts, addToast, dismissToast] = useToast()

  const [profile, setProfile] = useState(null)
  const [loadingProfile, setLoadingProfile] = useState(true)
  const [posts, setPosts] = useState([])
  const [loadingPosts, setLoadingPosts] = useState(true)
  const [errorPosts, setErrorPosts] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [activePage, setActivePage] = useState('home')
  // Controls whether the Feed Confirm popup is visible
  const [showFeedModal, setShowFeedModal] = useState(false)
  // Tracks whether the user has already confirmed the feed at least once
  // so navigating back to home doesn't re-show the popup
  const [feedConfirmed, setFeedConfirmed] = useState(false)

  const threadsUserId = searchParams.get('threads_user_id')
    || localStorage.getItem('threads_user_id')

  // ── Initial data fetch ──────────────────────────────────────────────────
  useEffect(() => {
    if (!threadsUserId) { navigate('/'); return }

    localStorage.setItem('threads_user_id', threadsUserId)
    window.history.replaceState({}, '', '/dashboard')

    // Profile
    fetch(`${API_BASE}/auth/threads/me?threads_user_id=${threadsUserId}`)
      .then((res) => { if (!res.ok) throw new Error(); return res.json() })
      .then((data) => setProfile(data))
      .catch(() => { localStorage.removeItem('threads_user_id'); navigate('/') })
      .finally(() => setLoadingProfile(false))

    // Posts
    fetchPosts()
  }, [threadsUserId]) // eslint-disable-line react-hooks/exhaustive-deps

  function fetchPosts() {
    setLoadingPosts(true)
    setErrorPosts(false)
    fetch(`${API_BASE}/auth/threads/posts?threads_user_id=${threadsUserId}&limit=20`)
      .then((res) => { if (!res.ok) throw new Error(); return res.json() })
      .then((data) => { setPosts(data.posts || []) })
      .catch(() => {
        setPosts([])
        setErrorPosts(true)
      })
      .finally(() => setLoadingPosts(false))
  }

  const refreshPosts = useCallback(() => {
    fetchPosts()
  }, [threadsUserId]) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Page navigation — intercept 'home' to show confirm modal first ──────
  function handlePageChange(page) {
    if (page === 'home' && !feedConfirmed) {
      setShowFeedModal(true)
      return
    }
    setActivePage(page)
  }

  function handleFeedConfirm() {
    setShowFeedModal(false)
    setFeedConfirmed(true)
    setActivePage('home')
  }

  function handleFeedCancel() {
    setShowFeedModal(false)
  }

  // ── Logout ──────────────────────────────────────────────────────────────
  async function handleLogout() {
    if (threadsUserId) {
      try {
        await fetch(`${API_BASE}/auth/threads/logout?threads_user_id=${threadsUserId}`, { method: 'POST' })
      } catch (_) { }
      localStorage.removeItem('threads_user_id')
    }
    navigate('/')
  }

  // ── Page content ────────────────────────────────────────────────────────
  function renderContent() {
    switch (activePage) {
      case 'analytics':
        return <ThreadsAnalytics />
      case 'search':
        return <ThreadsSearch profile={profile} addToast={addToast} />
      case 'create':
        return (
          <ThreadsCreate
            profile={profile}
            addToast={addToast}
            onPostCreated={() => { refreshPosts(); setActivePage('home') }}
          />
        )
      case 'activity':
        return <ThreadsActivity addToast={addToast} />
      case 'profile':
        return <ThreadsProfile profile={profile} posts={posts} />
      case 'settings':
        return <ThreadsSettings />
      case 'calendar':
        return <ThreadsCalendar />
      default:
        // Show placeholder until user confirms via popup
        if (!feedConfirmed) {
          return (
            <div className="dashboard-home-placeholder">
              <div className="dhp-inner">
                <div className="dhp-icon">
                  <svg width="32" height="32" viewBox="0 0 192 192" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M141.537 88.9883C140.71 88.5919 139.87 88.2104 139.019 87.8451C137.537 60.5382 122.616 44.905 97.5542 44.7489C97.4524 44.7483 97.3505 44.7483 97.2493 44.7483C82.5916 44.7483 70.3178 51.1495 62.9452 62.7301L75.1079 70.8356C80.5917 62.3487 89.5618 60.0847 97.2496 60.0847C107.405 60.1472 114.8 63.0969 119.489 68.8325C122.943 73.1197 125.253 78.9652 126.408 86.252C120.019 85.1511 113.111 84.8193 105.74 85.2592C82.1066 86.6177 68.0552 100.153 68.973 118.447C69.4396 127.747 74.1861 135.68 82.3498 141.102C89.3137 145.715 98.3104 147.955 107.645 147.482C120.157 146.846 129.964 142.094 136.741 133.332C141.934 126.541 145.084 117.728 146.288 106.636C151.498 109.726 155.293 113.994 157.388 119.309C160.953 128.398 161.138 143.231 150.129 154.21C140.549 163.769 128.985 167.993 112.457 168.108C94.0713 167.979 79.9516 162.168 70.5255 150.837C61.6898 140.169 57.1459 124.818 57.0325 105.284C57.1459 85.7501 61.6898 70.3993 70.5255 59.7311C79.9516 48.4004 94.0713 42.5892 112.457 42.4601V27.1278C89.9867 27.2778 72.0019 34.5557 59.8161 48.5667C49.0696 60.9163 43.5444 79.1736 43.3701 102.853V105.715C43.5444 129.395 49.0696 147.652 59.8161 160.002C72.0019 174.013 89.9867 181.291 112.457 181.441H112.459C134.924 181.291 152.907 174.013 165.093 160.002C175.84 147.652 181.365 129.395 181.539 105.715V102.853C181.365 79.1736 175.84 60.9163 165.093 48.5667C152.907 34.5557 134.924 27.2778 112.459 27.1278" fill="#101010" opacity="0.15" />
                  </svg>
                </div>
                <h2 className="dhp-title">Bot Threads</h2>
                <p className="dhp-desc">Klik <strong>Home</strong> di navigasi untuk membuka Feed Publik Threads.</p>
              </div>
            </div>
          )
        }

        return (
          <div className="dashboard-content">
            <aside className="dashboard-col-left">
              <ProfileCard profile={profile} loading={loadingProfile} postsCount={posts.length} />
              <div className="dashboard-info-card">
                <div className="dashboard-info-row">
                  <span className="dashboard-info-dot dashboard-info-dot--green" />
                  <span className="dashboard-info-text">Akun aktif</span>
                </div>
                <div className="dashboard-info-row">
                  <span className="dashboard-info-dot" />
                  <span className="dashboard-info-text">Bot belum dikonfigurasi</span>
                </div>
              </div>
            </aside>

            {/* PublicFeed — mockup placeholder untuk Feed Publik */}
            <div className="dashboard-col-right">
              <PublicFeed />
            </div>
          </div>
        )
    }
  }

  return (
    <div className="dashboard-layout">
      <Sidebar
        onLogout={handleLogout}
        mobileOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        activePage={activePage}
        onPageChange={handlePageChange}
      />

      <div className="dashboard-main">
        <Navbar
          onMenuToggle={() => setMobileMenuOpen((v) => !v)}
          title={PAGE_TITLES[activePage] || 'Dashboard'}
          profile={profile}
        />
        <div className={activePage !== 'home' ? 'dashboard-page-content' : ''}>
          {renderContent()}
        </div>
      </div>

      <BottomNav activePage={activePage} onPageChange={handlePageChange} />

      {/* Feed confirm modal */}
      {showFeedModal && (
        <FeedConfirmModal
          onConfirm={handleFeedConfirm}
          onCancel={handleFeedCancel}
        />
      )}

      {/* Global toast notifications */}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  )
}
