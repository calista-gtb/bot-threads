import { useState } from 'react'
import './Login.css'

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8001/api'

export default function Login() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  async function handleLogin() {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`${API_BASE}/auth/threads/login`)
      if (!res.ok) throw new Error('Gagal menghubungi server')
      const data = await res.json()
      // Redirect browser ke halaman OAuth Threads
      window.location.href = data.auth_url
    } catch (err) {
      setError('Tidak dapat terhubung ke server. Pastikan backend sudah jalan.')
      setLoading(false)
    }
  }

  return (
    <div className="login-page">
      {/* Background decorative elements */}
      <div className="bg-orb bg-orb--1" />
      <div className="bg-orb bg-orb--2" />

      <div className="login-container">
        {/* Logo area */}
        <div className="login-logo">
          <div className="logo-icon">
            <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" width="36" height="36">
              <path
                d="M50 10C28 10 10 28 10 50C10 72 28 90 50 90C72 90 90 72 90 50C90 28 72 10 50 10ZM50 30C58 30 65 36 65 44C65 50 61 55 55 57V65C55 68 52 70 50 70C48 70 45 68 45 65V56C39 54 35 49 35 44C35 36 42 30 50 30Z"
                fill="white"
              />
              <circle cx="50" cy="44" r="8" fill="white" opacity="0.6" />
            </svg>
          </div>
          <span className="logo-name">Bot Threads</span>
        </div>

        {/* Main card */}
        <div className="login-card">
          {/* Threads icon */}
          <div className="threads-icon-wrap">
            <ThreadsIcon />
          </div>

          <h1 className="login-title">Connect your Threads account</h1>

          <p className="login-desc">
            Hubungkan akun Threads kamu untuk mengelola dan melihat aktivitas akun melalui satu dashboard.
          </p>

          {/* Divider with dots */}
          <div className="dot-row">
            <span className="dot" />
            <span className="dot dot--mid" />
            <span className="dot" />
          </div>

          <button className="btn-login" onClick={handleLogin} disabled={loading}>
            <ThreadsIconSmall />
            {loading ? 'Menghubungkan...' : 'Login with Threads'}
          </button>

          {error && <p className="login-error">{error}</p>}

          <p className="login-footnote">
            Login menggunakan autentikasi resmi Threads.
          </p>
        </div>

        {/* Footer */}
        <footer className="login-footer">
          Bot Threads &copy; 2026 &mdash; Kelola akun Threads dalam satu tempat
        </footer>
      </div>
    </div>
  )
}

function ThreadsIcon() {
  return (
    <svg width="52" height="52" viewBox="0 0 192 192" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path
        d="M141.537 88.9883C140.71 88.5919 139.87 88.2104 139.019 87.8451C137.537 60.5382 122.616 44.905 97.5542 44.7489C97.4524 44.7483 97.3505 44.7483 97.2493 44.7483C82.5916 44.7483 70.3178 51.1495 62.9452 62.7301L75.1079 70.8356C80.5917 62.3487 89.5618 60.0847 97.2496 60.0847C97.3338 60.0847 97.4181 60.0847 97.5027 60.0858C107.405 60.1472 114.8 63.0969 119.489 68.8325C122.943 73.1197 125.253 78.9652 126.408 86.252C120.019 85.1511 113.111 84.8193 105.74 85.2592C82.1066 86.6177 68.0552 100.153 68.973 118.447C69.4396 127.747 74.1861 135.68 82.3498 141.102C89.3137 145.715 98.3104 147.955 107.645 147.482C120.157 146.846 129.964 142.094 136.741 133.332C141.934 126.541 145.084 117.728 146.288 106.636C151.498 109.726 155.293 113.994 157.388 119.309C160.953 128.398 161.138 143.231 150.129 154.21C140.549 163.769 128.985 167.993 112.457 168.108C94.0713 167.979 79.9516 162.168 70.5255 150.837C61.6898 140.169 57.1459 124.818 57.0325 105.284C57.1459 85.7501 61.6898 70.3993 70.5255 59.7311C79.9516 48.4004 94.0713 42.5892 112.457 42.4601L112.459 42.4595V27.1272L112.457 27.1278C89.9867 27.2778 72.0019 34.5557 59.8161 48.5667C49.0696 60.9163 43.5444 79.1736 43.3701 102.853V105.715C43.5444 129.395 49.0696 147.652 59.8161 160.002C72.0019 174.013 89.9867 181.291 112.457 181.441H112.459C134.924 181.291 152.907 174.013 165.093 160.002C175.84 147.652 181.365 129.395 181.539 105.715V102.853C181.365 79.1736 175.84 60.9163 165.093 48.5667C152.907 34.5557 134.924 27.2778 112.459 27.1278"
        fill="#101010"
      />
      <path
        d="M107.95 132.167C99.7914 132.591 91.3133 130.137 85.9509 126.573C82.1593 124.052 80.0695 120.705 79.8961 117.055C79.6197 111.449 84.1476 106.717 92.0742 105.169C100.878 103.448 111.661 105.397 120.019 110.317C118.638 123.308 113.919 131.874 107.95 132.167Z"
        fill="#101010"
      />
    </svg>
  )
}

function ThreadsIconSmall() {
  return (
    <svg width="20" height="20" viewBox="0 0 192 192" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path
        d="M141.537 88.9883C140.71 88.5919 139.87 88.2104 139.019 87.8451C137.537 60.5382 122.616 44.905 97.5542 44.7489C97.4524 44.7483 97.3505 44.7483 97.2493 44.7483C82.5916 44.7483 70.3178 51.1495 62.9452 62.7301L75.1079 70.8356C80.5917 62.3487 89.5618 60.0847 97.2496 60.0847C97.3338 60.0847 97.4181 60.0847 97.5027 60.0858C107.405 60.1472 114.8 63.0969 119.489 68.8325C122.943 73.1197 125.253 78.9652 126.408 86.252C120.019 85.1511 113.111 84.8193 105.74 85.2592C82.1066 86.6177 68.0552 100.153 68.973 118.447C69.4396 127.747 74.1861 135.68 82.3498 141.102C89.3137 145.715 98.3104 147.955 107.645 147.482C120.157 146.846 129.964 142.094 136.741 133.332C141.934 126.541 145.084 117.728 146.288 106.636C151.498 109.726 155.293 113.994 157.388 119.309C160.953 128.398 161.138 143.231 150.129 154.21C140.549 163.769 128.985 167.993 112.457 168.108C94.0713 167.979 79.9516 162.168 70.5255 150.837C61.6898 140.169 57.1459 124.818 57.0325 105.284C57.1459 85.7501 61.6898 70.3993 70.5255 59.7311C79.9516 48.4004 94.0713 42.5892 112.457 42.4601L112.459 42.4595V27.1272L112.457 27.1278C89.9867 27.2778 72.0019 34.5557 59.8161 48.5667C49.0696 60.9163 43.5444 79.1736 43.3701 102.853V105.715C43.5444 129.395 49.0696 147.652 59.8161 160.002C72.0019 174.013 89.9867 181.291 112.457 181.441H112.459C134.924 181.291 152.907 174.013 165.093 160.002C175.84 147.652 181.365 129.395 181.539 105.715V102.853C181.365 79.1736 175.84 60.9163 165.093 48.5667C152.907 34.5557 134.924 27.2778 112.459 27.1278"
        fill="white"
      />
    </svg>
  )
}
