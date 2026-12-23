import { useState, useEffect } from 'react'
import './ThreadsSettings.css'

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8001/api'

const DAY_LABELS = ['Sen','Sel','Rab','Kam','Jum','Sab','Min']

function Toggle({ enabled, onToggle, id, disabled }) {
  return (
    <button id={id} role="switch" aria-checked={enabled}
      onClick={onToggle} disabled={disabled}
      className={`ts-toggle ${enabled ? 'ts-toggle--on' : ''}`}>
      <span className="ts-toggle-thumb" />
    </button>
  )
}

// ── Preset Editor Modal ───────────────────────────────────────────────────────
function PresetModal({ preset, onSave, onClose }) {
  const [name,       setName]       = useState(preset?.name || '')
  const [times,      setTimes]      = useState(preset?.times?.join(', ') || '08:00')
  const [activeDays, setActiveDays] = useState(new Set(preset?.active_days ?? [0,1,2,3,4,5,6]))
  const [isDefault,  setIsDefault]  = useState(preset?.is_default ?? false)
  const [err,        setErr]        = useState('')

  function toggleDay(d) {
    setActiveDays(prev => { const s = new Set(prev); s.has(d) ? s.delete(d) : s.add(d); return s })
  }

  function handleSave() {
    const parsedTimes = times.split(',').map(t => t.trim()).filter(t => /^\d{2}:\d{2}$/.test(t))
    if (!name.trim()) { setErr('Nama preset wajib diisi.'); return }
    if (!parsedTimes.length) { setErr('Format waktu: HH:MM, pisahkan dengan koma.'); return }
    if (!activeDays.size) { setErr('Pilih minimal satu hari aktif.'); return }
    onSave({ name: name.trim(), times: parsedTimes, active_days: [...activeDays], timezone:'Asia/Jakarta', is_default: isDefault })
  }

  return (
    <div className="preset-modal-backdrop" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="preset-modal-box">
        <div className="preset-modal-header">
          <span>{preset ? 'Edit Preset' : 'Preset Baru'}</span>
          <button onClick={onClose} className="preset-modal-close">✕</button>
        </div>
        <div className="preset-modal-body">
          <div className="ts-pm-field">
            <label>Nama Preset</label>
            <input className="ts-pm-input" value={name} placeholder="misal: 3 Kali Sehari"
              onChange={e => { setName(e.target.value); setErr('') }} />
          </div>
          <div className="ts-pm-field">
            <label>Waktu Posting (WIB, pisahkan dengan koma)</label>
            <input className="ts-pm-input" value={times} placeholder="08:00, 12:00, 19:00"
              onChange={e => { setTimes(e.target.value); setErr('') }} />
            <p className="ts-pm-hint">Format: HH:MM — contoh: 08:00, 12:00, 19:00</p>
          </div>
          <div className="ts-pm-field">
            <label>Hari Aktif</label>
            <div className="ts-pm-days">
              {DAY_LABELS.map((l,i) => (
                <button key={i} type="button"
                  className={`ts-pm-day ${activeDays.has(i) ? 'ts-pm-day--on' : ''}`}
                  onClick={() => toggleDay(i)}>{l}</button>
              ))}
            </div>
          </div>
          <label className="ts-pm-check">
            <input type="checkbox" checked={isDefault} onChange={e => setIsDefault(e.target.checked)} />
            Jadikan preset default
          </label>
          {err && <p className="ts-pm-err">{err}</p>}
          <div className="ts-pm-actions">
            <button className="ts-pm-cancel" onClick={onClose}>Batal</button>
            <button className="ts-pm-save" onClick={handleSave}>Simpan</button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function ThreadsSettings() {
  const threadsUserId = localStorage.getItem('threads_user_id')
  const [autoLike,  setAutoLike]  = useState(false)
  const [loading,   setLoading]   = useState(true)
  const [saving,    setSaving]    = useState(false)
  const [error,     setError]     = useState(null)
  const [presets,   setPresets]   = useState([])
  const [editPreset,setEditPreset]= useState(null)   // null | 'new' | preset object
  const [presetErr, setPresetErr] = useState(null)

  useEffect(() => {
    if (!threadsUserId) return
    setLoading(true)
    fetch(`${API_BASE}/auto-like/settings?threads_user_id=${threadsUserId}`)
      .then(r => r.ok ? r.json() : Promise.reject())
      .then(data => setAutoLike(data.auto_like === true))
      .catch(() => {
        try { const s = JSON.parse(localStorage.getItem('bot_threads_settings')||'{}'); setAutoLike(s.autoLike===true) } catch {}
      })
      .finally(() => setLoading(false))

    fetch(`${API_BASE}/scheduler/presets?threads_user_id=${threadsUserId}`)
      .then(r => r.ok ? r.json() : Promise.reject())
      .then(d => setPresets(d.presets || []))
      .catch(() => {})
  }, [threadsUserId])

  async function handleAutoLike() {
    const next = !autoLike; setSaving(true); setError(null)
    try {
      const res = await fetch(`${API_BASE}/auto-like/settings?threads_user_id=${threadsUserId}`,
        { method:'PUT', headers:{'Content-Type':'application/json'}, body:JSON.stringify({auto_like:next}) })
      if (!res.ok) throw new Error('Gagal menyimpan')
      const data = await res.json(); setAutoLike(data.auto_like)
      try { const s=JSON.parse(localStorage.getItem('bot_threads_settings')||'{}'); localStorage.setItem('bot_threads_settings',JSON.stringify({...s,autoLike:data.auto_like})) } catch {}
    } catch { setError('Gagal menyimpan pengaturan. Periksa koneksi ke backend.') }
    finally { setSaving(false) }
  }

  async function handleSavePreset(data) {
    const isEdit = editPreset && editPreset !== 'new'
    const url = isEdit
      ? `${API_BASE}/scheduler/presets/${editPreset.id}?threads_user_id=${threadsUserId}`
      : `${API_BASE}/scheduler/presets?threads_user_id=${threadsUserId}`
    const method = isEdit ? 'PUT' : 'POST'
    try {
      const res = await fetch(url, { method, headers:{'Content-Type':'application/json'}, body:JSON.stringify(data) })
      if (!res.ok) throw new Error('Gagal')
      const refreshed = await fetch(`${API_BASE}/scheduler/presets?threads_user_id=${threadsUserId}`)
      const d = await refreshed.json(); setPresets(d.presets||[])
      setEditPreset(null)
    } catch { setPresetErr('Gagal menyimpan preset.') }
  }

  async function handleDeletePreset(id) {
    if (!confirm('Hapus preset ini?')) return
    await fetch(`${API_BASE}/scheduler/presets/${id}?threads_user_id=${threadsUserId}`, { method:'DELETE' })
    setPresets(prev => prev.filter(p => p.id !== id))
  }

  async function handleSetDefault(id) {
    await fetch(`${API_BASE}/scheduler/presets/${id}/default?threads_user_id=${threadsUserId}`, { method:'PATCH' })
    setPresets(prev => prev.map(p => ({ ...p, is_default: p.id === id })))
  }

  return (
    <div className="ts-settings">
      <h2 className="ts-settings-title">Pengaturan</h2>

      {/* ── Bot section ── */}
      <div className="ts-settings-section">
        <h3 className="ts-settings-section-title">Bot</h3>
        <div className="ts-setting-row">
          <div className="ts-setting-info">
            <label className="ts-setting-label" htmlFor="toggle-auto-like">
              Auto Like
              {loading && <span className="ts-setting-badge">Memuat...</span>}
              {saving && <span className="ts-setting-badge">Menyimpan...</span>}
            </label>
            <p className="ts-setting-desc">Bot otomatis menyukai postingan baru dari akun lain.</p>
          </div>
          <Toggle id="toggle-auto-like" enabled={autoLike} onToggle={handleAutoLike} disabled={loading||saving} />
        </div>
      </div>

      {error && (
        <div className="ts-settings-notice ts-settings-notice--error">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
          <span>{error}</span>
        </div>
      )}
      {!loading && autoLike && (
        <div className="ts-settings-notice ts-settings-notice--warn">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
          <span>Auto Like aktif — berjalan dalam mode <strong>dry-run</strong>. Threads API belum mendukung like postingan orang lain.</span>
        </div>
      )}
      <div className="ts-settings-notice ts-settings-notice--info">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>
        <span><strong>Catatan API:</strong> Threads API resmi tidak menyediakan endpoint like. Fitur ini berjalan dalam mode simulasi.</span>
      </div>

      {/* ── Preset Jadwal Posting ── */}
      <div className="ts-settings-section">
        <h3 className="ts-settings-section-title">Preset Jadwal Posting</h3>

        {presets.length === 0 ? (
          <p className="ts-preset-empty">Belum ada preset. Klik "+ Preset Baru" untuk membuat.</p>
        ) : (
          presets.map(p => (
            <div key={p.id} className="ts-preset-row">
              <div className="ts-preset-info">
                <div className="ts-preset-name-row">
                  <span className="ts-preset-name">{p.name}</span>
                  {p.is_default && <span className="ts-preset-default-badge">Default</span>}
                </div>
                <div className="ts-preset-times">{p.times?.join(' · ')} WIB</div>
                <div className="ts-preset-days">
                  {DAY_LABELS.map((l,i) => (
                    <span key={i} className={`ts-preset-day ${p.active_days?.includes(i) ? 'ts-preset-day--on' : ''}`}>{l}</span>
                  ))}
                </div>
              </div>
              <div className="ts-preset-actions">
                {!p.is_default && (
                  <button className="ts-preset-btn ts-preset-btn--default" onClick={() => handleSetDefault(p.id)}>Default</button>
                )}
                <button className="ts-preset-btn" onClick={() => setEditPreset(p)}>Edit</button>
                <button className="ts-preset-btn ts-preset-btn--del" onClick={() => handleDeletePreset(p.id)}>Hapus</button>
              </div>
            </div>
          ))
        )}

        {presetErr && <p className="ts-pm-err" style={{padding:'8px 16px'}}>{presetErr}</p>}

        <div className="ts-preset-add-row">
          <button className="ts-preset-add-btn" onClick={() => setEditPreset('new')}>+ Preset Baru</button>
        </div>
      </div>

      {/* Preset modal */}
      {editPreset && (
        <PresetModal
          preset={editPreset === 'new' ? null : editPreset}
          onSave={handleSavePreset}
          onClose={() => setEditPreset(null)}
        />
      )}
    </div>
  )
}


