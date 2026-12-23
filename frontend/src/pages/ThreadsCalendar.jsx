import { useState, useEffect, useMemo, useCallback } from 'react'
import './ThreadsCalendar.css'

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8001/api'

// ── Helpers ──────────────────────────────────────────────────────────────────

const DAYS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab']
const MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']
const CATEGORIES = ['Pendidikan', 'Teknologi', 'Bisnis', 'Lifestyle', 'Hiburan', 'Motivasi', 'Kesehatan', 'Kuliner', 'Olahraga', 'Lainnya']
const TONES = [{ v: 'formal', l: 'Formal' }, { v: 'lucu', l: 'Lucu' }, { v: 'edukasi', l: 'Edukasi' }]
const COUNTS = [5, 10, 15]

function today() {
  const d = new Date()
  return { y: d.getFullYear(), m: d.getMonth(), d: d.getDate() }
}

function toKey(y, m, d) {
  return `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
}

function dateKey(dt) {
  const d = new Date(dt)
  return toKey(d.getFullYear(), d.getMonth(), d.getDate())
}

function calendarDays(year, month) {
  const first = new Date(year, month, 1).getDay()
  const daysIn = new Date(year, month + 1, 0).getDate()
  const cells = []
  for (let i = 0; i < first; i++) cells.push(null)
  for (let d = 1; d <= daysIn; d++) cells.push(d)
  return cells
}

function getMonthRange() {
  const t = today()
  const result = []
  for (let i = 0; i < 12; i++) {
    const totalM = t.m + i
    result.push({ y: t.y + Math.floor(totalM / 12), m: totalM % 12 })
  }
  return result
}

function formatDateTime(isoStr) {
  if (!isoStr) return ''
  const d = new Date(isoStr)
  return d.toLocaleString('id-ID', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}

// Allocate posts to preset time slots starting from startDate
function allocateToPreset(posts, preset, startDateStr) {
  const DAY_NAMES = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab']
  const activeDays = preset.active_days  // 0=Mon…6=Sun in DB, but JS getDay() 0=Sun
  // Convert DB days (0=Mon) to JS getDay (0=Sun): DB+1 % 7
  const jsActiveDays = new Set(activeDays.map(d => (d + 1) % 7))
  const slots = []
  const start = new Date(startDateStr + 'T00:00:00')
  let current = new Date(start)

  while (slots.length < posts.length) {
    const jsDay = current.getDay()
    if (jsActiveDays.has(jsDay)) {
      for (const time of preset.times) {
        const [hh, mm] = time.split(':')
        const slot = new Date(current)
        slot.setHours(parseInt(hh), parseInt(mm), 0, 0)
        slots.push(slot.toISOString())
        if (slots.length >= posts.length) break
      }
    }
    current.setDate(current.getDate() + 1)
    if (current - start > 365 * 24 * 60 * 60 * 1000) break // safety
  }
  return posts.map((text, i) => ({ text, scheduledAt: slots[i] || null }))
}

// ── Status badge ──────────────────────────────────────────────────────────────

const STATUS_MAP = {
  scheduled: { label: 'Terjadwal', cls: 'badge--scheduled' },
  processing: { label: 'Diproses', cls: 'badge--scheduled' },
  done: { label: 'Berhasil', cls: 'badge--done' },
  failed: { label: 'Gagal', cls: 'badge--failed' },
  cancelled: { label: 'Dibatalkan', cls: 'badge--cancelled' },
}

function StatusBadge({ status }) {
  const { label, cls } = STATUS_MAP[status] || STATUS_MAP.scheduled
  return <span className={`sched-badge ${cls}`}>{label}</span>
}

// ── AI Generator Panel ────────────────────────────────────────────────────────

function AIGeneratorPanel({ onSelectPosts, onClose }) {
  const [category, setCategory] = useState('Teknologi')
  const [prompt, setPrompt] = useState('')
  const [tone, setTone] = useState('formal')
  const [count, setCount] = useState(5)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [results, setResults] = useState([])      // array of strings
  const [edited, setEdited] = useState({})       // {index: editedText}
  const [selected, setSelected] = useState(new Set())
  const threadsUserId = localStorage.getItem('threads_user_id')

  async function handleGenerate() {
    if (!prompt.trim()) { setError('Masukkan prompt terlebih dahulu.'); return }
    setLoading(true); setError(null); setResults([]); setSelected(new Set()); setEdited({})
    try {
      const res = await fetch(
        `${API_BASE}/scheduler/ai/generate?threads_user_id=${threadsUserId}`,
        {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ category, prompt: prompt.trim(), tone, count })
        }
      )
      const data = await res.json()
      if (!res.ok) {
        const msg = data.detail?.message || data.detail || 'Gagal generate'
        const hint = data.detail?.instructions || ''
        setError(msg + (hint ? '\n\n' + hint : ''))
        return
      }
      setResults(data.posts || [])
      setSelected(new Set(data.posts.map((_, i) => i)))
    } catch (e) {
      setError('Koneksi ke backend gagal.')
    } finally {
      setLoading(false)
    }
  }

  function toggleSelect(i) {
    setSelected(prev => { const s = new Set(prev); s.has(i) ? s.delete(i) : s.add(i); return s })
  }

  function getText(i) { return edited[i] !== undefined ? edited[i] : results[i] }

  function handleUse() {
    const chosen = [...selected].sort().map(i => getText(i)).filter(Boolean)
    if (!chosen.length) { setError('Pilih minimal satu postingan.'); return }
    onSelectPosts(chosen)
  }

  return (
    <div className="ai-panel">
      <div className="ai-panel-header">
        <span className="ai-panel-title">✨ AI Content Generator</span>
        <button className="ai-panel-close" onClick={onClose}>✕</button>
      </div>

      <div className="ai-panel-body">
        {/* Config row */}
        <div className="ai-config-grid">
          <div className="ai-field">
            <label className="ai-label">Kategori</label>
            <select className="ai-select" value={category} onChange={e => setCategory(e.target.value)}>
              {CATEGORIES.map(c => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div className="ai-field">
            <label className="ai-label">Gaya Bahasa</label>
            <select className="ai-select" value={tone} onChange={e => setTone(e.target.value)}>
              {TONES.map(t => <option key={t.v} value={t.v}>{t.l}</option>)}
            </select>
          </div>
          <div className="ai-field">
            <label className="ai-label">Jumlah</label>
            <select className="ai-select" value={count} onChange={e => setCount(Number(e.target.value))}>
              {COUNTS.map(n => <option key={n} value={n}>{n} postingan</option>)}
            </select>
          </div>
        </div>

        <div className="ai-field">
          <label className="ai-label">Prompt AI</label>
          <textarea
            className="ai-textarea"
            placeholder='Contoh: "Buatkan tips produktivitas untuk anak muda"'
            value={prompt}
            rows={3}
            onChange={e => { setPrompt(e.target.value); setError(null) }}
          />
        </div>

        <div className="ai-actions-row">
          <button className="ai-btn-generate" onClick={handleGenerate} disabled={loading}>
            {loading ? (
              <><span className="ai-spinner" /> Generating...</>
            ) : '✨ Generate AI'}
          </button>
          {results.length > 0 && (
            <button className="ai-btn-regen" onClick={handleGenerate} disabled={loading}>
              🔄 Generate Ulang
            </button>
          )}
        </div>

        {error && <pre className="ai-error">{error}</pre>}

        {/* Results */}
        {results.length > 0 && (
          <div className="ai-results">
            <div className="ai-results-header">
              <span>{results.length} postingan dihasilkan — pilih yang ingin dijadwalkan</span>
              <label className="ai-select-all">
                <input type="checkbox"
                  checked={selected.size === results.length}
                  onChange={() => setSelected(selected.size === results.length ? new Set() : new Set(results.map((_, i) => i)))}
                />
                Pilih semua
              </label>
            </div>
            {results.map((_, i) => (
              <div key={i} className={`ai-card ${selected.has(i) ? 'ai-card--selected' : ''}`}>
                <input type="checkbox" checked={selected.has(i)} onChange={() => toggleSelect(i)} />
                <textarea
                  className="ai-card-text"
                  value={getText(i)}
                  rows={3}
                  maxLength={500}
                  onChange={e => setEdited(prev => ({ ...prev, [i]: e.target.value }))}
                />
                <span className="ai-card-len">{getText(i).length}/500</span>
              </div>
            ))}
            <button className="ai-btn-use" onClick={handleUse} disabled={selected.size === 0}>
              Gunakan {selected.size} Postingan Terpilih →
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

// ── AI Result Card — satu card per hasil generate ────────────────────────────

function AIResultCard({ index, text, selected, onToggle, onChange }) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(text)

  useEffect(() => { setDraft(text); setEditing(false) }, [text])

  function handleSaveEdit() { onChange(draft); setEditing(false) }
  function handleCancelEdit() { setDraft(text); setEditing(false) }

  return (
    <div className={`sf-ai-card ${selected ? 'sf-ai-card--selected' : ''}`}>
      <div className="sf-ai-card-left">
        <input type="checkbox" className="sf-ai-card-check" checked={selected} onChange={onToggle} />
        <span className="sf-ai-card-num">{index + 1}</span>
      </div>
      <div className="sf-ai-card-body">
        {editing ? (
          <>
            <textarea className="sf-ai-card-text sf-ai-card-text--editing"
              value={draft} rows={4} maxLength={500} autoFocus
              onChange={e => setDraft(e.target.value)} />
            <div className="sf-ai-card-footer">
              <span className="sf-ai-card-len">{draft.length}/500</span>
              <button type="button" className="sf-ai-card-btn sf-ai-card-btn--save" onClick={handleSaveEdit}>Simpan</button>
              <button type="button" className="sf-ai-card-btn sf-ai-card-btn--cancel" onClick={handleCancelEdit}>Batal</button>
            </div>
          </>
        ) : (
          <>
            <p className="sf-ai-card-preview">{text}</p>
            <div className="sf-ai-card-footer">
              <span className="sf-ai-card-len">{text.length}/500</span>
              <button type="button" className="sf-ai-card-btn" onClick={() => { setDraft(text); setEditing(true) }}>
                ✏️ Edit
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

function ScheduleForm({ onSave, onCancel, initialDate, presets }) {
  const pad = n => String(n).padStart(2, '0')
  const now = new Date()
  const defDate = initialDate || `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
  const defTime = `${pad(Math.min(now.getHours() + 1, 23))}:00`

  const [date, setDate] = useState(defDate)
  const [time, setTime] = useState(defTime)
  const [text, setText] = useState('')
  const [err, setErr] = useState('')
  const [aiPosts, setAIPosts] = useState([])      // posts from AI
  const [pubMode, setPubMode] = useState('manual') // manual | preset | now
  const [selPreset, setSelPreset] = useState(presets[0]?.id || null)
  const [startDate, setStartDate] = useState(defDate)
  const [preview, setPreview] = useState([])
  const [saving, setSaving] = useState(false)
  const threadsUserId = localStorage.getItem('threads_user_id')

  // AI generator state (inline, always visible)
  const [category, setCategory] = useState('Teknologi')
  const [prompt, setPrompt] = useState('')
  const [tone, setTone] = useState('formal')
  const [count, setCount] = useState(5)
  const [aiLoading, setAILoading] = useState(false)
  const [aiError, setAIError] = useState(null)
  const [results, setResults] = useState([])
  const [edited, setEdited] = useState({})
  const [selected, setSelected] = useState(new Set())

  async function handleGenerate() {
    if (!prompt.trim()) { setAIError('Masukkan prompt terlebih dahulu.'); return }
    setAILoading(true); setAIError(null); setResults([]); setSelected(new Set()); setEdited({})
    try {
      const res = await fetch(
        `${API_BASE}/scheduler/ai/generate?threads_user_id=${threadsUserId}`,
        {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ category, prompt: prompt.trim(), tone, count })
        }
      )
      const data = await res.json()
      if (!res.ok) {
        const msg = data.detail?.message || data.detail || 'Gagal generate'
        const hint = data.detail?.instructions || ''
        setAIError(msg + (hint ? '\n\n' + hint : ''))
        return
      }
      setResults(data.posts || [])
      setSelected(new Set((data.posts || []).map((_, i) => i)))
    } catch { setAIError('Koneksi ke backend gagal.') }
    finally { setAILoading(false) }
  }

  function toggleSelect(i) {
    setSelected(prev => { const s = new Set(prev); s.has(i) ? s.delete(i) : s.add(i); return s })
  }
  function getText(i) { return edited[i] !== undefined ? edited[i] : results[i] }

  function handleUseAI() {
    const chosen = [...selected].sort().map(i => getText(i)).filter(Boolean)
    if (!chosen.length) { setAIError('Pilih minimal satu postingan.'); return }
    setAIPosts(chosen)
    setAIError(null)
    setErr('')
  }

  function buildPreview() {
    const preset = presets.find(p => p.id === Number(selPreset))
    if (!preset || !aiPosts.length) return
    setPreview(allocateToPreset(aiPosts, preset, startDate))
  }

  useEffect(() => {
    if (pubMode === 'preset' && aiPosts.length) buildPreview()
  }, [pubMode, selPreset, startDate, aiPosts])

  async function handleSave() {
    setSaving(true); setErr('')
    let posts = []

    if (pubMode === 'now') {
      const toPublish = aiPosts.length ? aiPosts : [text.trim()]
      if (toPublish.some(p => !p)) { setErr('Teks tidak boleh kosong.'); setSaving(false); return }
      try {
        for (const t of toPublish) {
          await fetch(`${API_BASE}/auth/threads/create-post?threads_user_id=${threadsUserId}`,
            { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: t, media_type: 'TEXT' }) })
        }
        onSave({ type: 'now', count: toPublish.length })
      } catch { setErr('Gagal posting sekarang.') }
      setSaving(false); return
    }

    if (pubMode === 'preset') {
      if (!preview.length) { setErr('Belum ada preview jadwal.'); setSaving(false); return }
      posts = preview.filter(p => p.scheduledAt).map(p => ({ text: p.text, scheduled_at: p.scheduledAt, media_type: 'TEXT' }))
    } else {
      const textsToSchedule = aiPosts.length ? aiPosts : [text.trim()]
      if (textsToSchedule.some(t => !t)) { setErr('Teks postingan tidak boleh kosong.'); setSaving(false); return }
      if (!date || !time) { setErr('Tanggal dan jam wajib diisi.'); setSaving(false); return }
      const scheduledAt = new Date(`${date}T${time}:00`)
      if (isNaN(scheduledAt) || scheduledAt <= new Date()) { setErr('Waktu tidak valid atau sudah lewat.'); setSaving(false); return }
      posts = textsToSchedule.map(t => ({ text: t, scheduled_at: scheduledAt.toISOString(), media_type: 'TEXT' }))
    }

    try {
      const res = await fetch(`${API_BASE}/scheduler/posts?threads_user_id=${threadsUserId}`,
        { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ posts }) })
      if (!res.ok) { const d = await res.json(); throw new Error(d.detail || 'Gagal') }
      const data = await res.json()
      onSave({ type: 'schedule', posts: data.created })
    } catch (e) { setErr(e.message) }
    finally { setSaving(false) }
  }

  return (
    <div className="sf-backdrop" onClick={e => e.target === e.currentTarget && onCancel()}>
      <div className="sf-box" role="dialog" aria-modal="true">
        {/* Header */}
        <div className="sf-header">
          <h3 className="sf-title">Buat Jadwal Postingan</h3>
          <button className="sf-close" onClick={onCancel} aria-label="Tutup">✕</button>
        </div>

        <div className="sf-scroll">

          {/* ── 1. Tanggal & Jam ── */}
          <div className="sf-section">
            <div className="sf-two-col">
              <div className="sf-field">
                <label className="sf-label">Tanggal</label>
                <input type="date" className="sf-input" value={date}
                  min={new Date().toISOString().slice(0, 10)}
                  onChange={e => { setDate(e.target.value); setErr('') }} />
              </div>
              <div className="sf-field">
                <label className="sf-label">Jam</label>
                <input type="time" className="sf-input" value={time}
                  onChange={e => { setTime(e.target.value); setErr('') }} />
              </div>
            </div>
          </div>

          <div className="sf-divider" />

          {/* ── 2. AI Content Generator ── */}
          <div className="sf-section">
            <div className="sf-section-title">
              ✨ AI Content Generator
              <span className="sf-section-hint">Gunakan AI untuk membuat isi postingan</span>
            </div>

            <div className="sf-three-col">
              <div className="sf-field">
                <label className="sf-label">Kategori</label>
                <select className="sf-input" value={category} onChange={e => setCategory(e.target.value)}>
                  {CATEGORIES.map(c => <option key={c}>{c}</option>)}
                </select>
              </div>
              <div className="sf-field">
                <label className="sf-label">Gaya Bahasa</label>
                <select className="sf-input" value={tone} onChange={e => setTone(e.target.value)}>
                  {TONES.map(t => <option key={t.v} value={t.v}>{t.l}</option>)}
                </select>
              </div>
              <div className="sf-field">
                <label className="sf-label">Jumlah</label>
                <select className="sf-input" value={count} onChange={e => setCount(Number(e.target.value))}>
                  {COUNTS.map(n => <option key={n} value={n}>{n} postingan</option>)}
                </select>
              </div>
            </div>

            <div className="sf-field">
              <label className="sf-label">
                Prompt AI
              </label>
              <textarea className="sf-textarea" rows={3}
                placeholder='Contoh: "Buatkan tips produktivitas untuk anak muda"'
                value={prompt}
                onChange={e => { setPrompt(e.target.value); setAIError(null) }} />
            </div>

            <div className="sf-ai-btn-row">
              <button type="button" className="sf-btn-generate" onClick={handleGenerate} disabled={aiLoading}>
                {aiLoading
                  ? <><span className="sf-spinner" /> Generating...</>
                  : '✨ Generate AI'}
              </button>
              {results.length > 0 && (
                <button type="button" className="sf-btn-regen" onClick={handleGenerate} disabled={aiLoading}>
                  🔄 Generate Ulang
                </button>
              )}
            </div>

            {aiError && (
              <div className="sf-ai-error-box">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" />
                </svg>
                <div>
                  <p className="sf-ai-error-title">{aiError.split('\n\n')[0]}</p>
                  {aiError.includes('\n\n') && (
                    <pre className="sf-ai-error-hint">{aiError.split('\n\n').slice(1).join('\n\n')}</pre>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* ── 3. Hasil Generate AI ── */}
          {results.length > 0 && (
            <>
              <div className="sf-divider" />
              <div className="sf-section">
                <div className="sf-section-title">
                  Hasil Generate AI
                  <span className="sf-section-hint">{results.length} postingan — pilih &amp; edit sebelum dijadwalkan</span>
                </div>

                <div className="sf-results-toolbar">
                  <label className="sf-select-all">
                    <input type="checkbox"
                      checked={selected.size === results.length}
                      onChange={() => setSelected(selected.size === results.length ? new Set() : new Set(results.map((_, i) => i)))}
                    />
                    Pilih semua ({selected.size}/{results.length})
                  </label>
                  <button type="button" className="sf-btn-regen" onClick={handleGenerate} disabled={aiLoading}>
                    🔄 Generate Ulang
                  </button>
                </div>

                <div className="sf-ai-results">
                  {results.map((_, i) => (
                    <AIResultCard
                      key={i}
                      index={i}
                      text={getText(i)}
                      selected={selected.has(i)}
                      onToggle={() => toggleSelect(i)}
                      onChange={val => setEdited(prev => ({ ...prev, [i]: val }))}
                    />
                  ))}
                </div>

                {aiPosts.length > 0 && (
                  <div className="sf-ai-used-banner">
                    ✅ {aiPosts.length} postingan dari AI siap dijadwalkan
                  </div>
                )}

                <button type="button" className="sf-btn-use-ai"
                  onClick={handleUseAI} disabled={selected.size === 0}>
                  Gunakan {selected.size} Postingan Terpilih →
                </button>
              </div>
            </>
          )}

          {/* ── 4. Teks manual (jika tidak pakai AI) ── */}
          {results.length === 0 && (
            <>
              <div className="sf-divider" />
              <div className="sf-section">
                <div className="sf-field">
                  <label className="sf-label">
                    Teks Postingan
                    <span className="sf-char">{text.length}/500</span>
                  </label>
                  <textarea className="sf-textarea" rows={4} maxLength={500}
                    placeholder="Tulis isi postingan Threads kamu..."
                    value={text}
                    onChange={e => { setText(e.target.value); setErr('') }} />
                </div>
              </div>
            </>
          )}

          {/* ── 5. Pilihan Publikasi ── */}
          {(aiPosts.length > 0 || text.trim()) && (
            <>
              <div className="sf-divider" />
              <div className="sf-section">
                <div className="sf-section-title">Pilihan Publikasi</div>
                <div className="sf-pub-modes">
                  {[
                    { v: 'now', l: '📤 Posting Sekarang' },
                    { v: 'manual', l: '📅 Jadwal Manual' },
                    { v: 'preset', l: '⚡ Gunakan Preset' },
                  ].map(m => (
                    <button key={m.v} type="button"
                      className={`sf-pub-btn ${pubMode === m.v ? 'sf-pub-btn--active' : ''}`}
                      onClick={() => setPubMode(m.v)}>
                      {m.l}
                    </button>
                  ))}
                </div>

                {pubMode === 'preset' && (
                  <div className="sf-preset-config">
                    <div className="sf-two-col">
                      <div className="sf-field">
                        <label className="sf-label">Preset</label>
                        <select className="sf-input" value={selPreset}
                          onChange={e => setSelPreset(e.target.value)}>
                          {presets.map(p => (
                            <option key={p.id} value={p.id}>
                              {p.name} {p.is_default ? '(default)' : ''}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="sf-field">
                        <label className="sf-label">Tanggal Mulai</label>
                        <input type="date" className="sf-input" value={startDate}
                          min={new Date().toISOString().slice(0, 10)}
                          onChange={e => setStartDate(e.target.value)} />
                      </div>
                    </div>
                    {preview.length > 0 && (
                      <div className="sf-preview">
                        <p className="sf-preview-title">Ringkasan Jadwal ({preview.length} postingan):</p>
                        {preview.slice(0, 4).map((p, i) => (
                          <div key={i} className="sf-preview-item">
                            <span className="sf-preview-time">{formatDateTime(p.scheduledAt)}</span>
                            <span className="sf-preview-text">{p.text.slice(0, 55)}{p.text.length > 55 ? '…' : ''}</span>
                          </div>
                        ))}
                        {preview.length > 4 && <p className="sf-preview-more">+{preview.length - 4} lainnya</p>}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </>
          )}

          {err && <p className="sf-err">{err}</p>}

          <div className="sf-actions">
            <button type="button" className="sf-btn-cancel" onClick={onCancel}>Batal</button>
            <button type="button" className="sf-btn-save" onClick={handleSave} disabled={saving}>
              {saving ? 'Menyimpan...' : pubMode === 'now' ? 'Posting Sekarang' : 'Jadwalkan'}
            </button>
          </div>

        </div>{/* sf-scroll */}
      </div>{/* sf-box */}
    </div>
  )
}

// ── Month Schedule List ───────────────────────────────────────────────────────

const FILTERS = [
  { key: 'all', label: 'Semua' },
  { key: 'scheduled', label: 'Terjadwal' },
  { key: 'done', label: 'Berhasil' },
  { key: 'failed', label: 'Gagal' },
  { key: 'cancelled', label: 'Dibatalkan' },
]

function MonthScheduleList({ year, month, schedules, selectedDate, onCancel, onDelete }) {
  const [activeFilter, setActiveFilter] = useState('all')

  let list = schedules.filter(s => {
    const d = new Date(s.scheduled_at || s.scheduledAt)
    return d.getFullYear() === year && d.getMonth() === month
  })
  if (selectedDate) list = list.filter(s => dateKey(s.scheduled_at || s.scheduledAt) === selectedDate)
  if (activeFilter !== 'all') list = list.filter(s => s.status === activeFilter)
  const sorted = [...list].sort((a, b) => new Date(a.scheduled_at || a.scheduledAt) - new Date(b.scheduled_at || b.scheduledAt))

  return (
    <div className="msl-card">
      <div className="msl-header">
        <span className="msl-title">Daftar Postingan Terjadwal</span>
        <div className="msl-filters">
          {FILTERS.map(f => (
            <button key={f.key}
              className={`msl-filter ${activeFilter === f.key ? 'msl-filter--active' : ''}`}
              onClick={() => setActiveFilter(f.key)}>{f.label}</button>
          ))}
        </div>
      </div>

      {sorted.length === 0 ? (
        <div className="msl-empty">
          <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2">
            <rect x="3" y="4" width="18" height="18" rx="2" />
            <line x1="16" y1="2" x2="16" y2="6" />
            <line x1="8" y1="2" x2="8" y2="6" />
            <line x1="3" y1="10" x2="21" y2="10" />
          </svg>
          <p className="msl-empty-title">Belum ada jadwal</p>
          <p className="msl-empty-desc">
            {activeFilter === 'all'
              ? 'Klik "Buat Jadwal" untuk menjadwalkan postingan.'
              : `Tidak ada postingan dengan status "${FILTERS.find(f => f.key === activeFilter)?.label}".`}
          </p>
        </div>
      ) : (
        <div className="msl-list">
          {sorted.map(s => {
            const dt = new Date(s.scheduled_at || s.scheduledAt)
            return (
              <div key={s.id} className="msl-item">
                <div className="msl-time-col">
                  <span className="msl-hour">{dt.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}</span>
                  <span className="msl-date">{dt.toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short' })}</span>
                </div>
                <div className="msl-content">
                  <p className="msl-text">{s.text}</p>
                  <StatusBadge status={s.status} />
                  {s.error_message && <p className="msl-err">{s.error_message}</p>}
                </div>
                <div className="msl-actions">
                  {s.status === 'scheduled' && (
                    <button className="msl-cancel" onClick={() => onCancel(s.id)} title="Batalkan">
                      ✕
                    </button>
                  )}
                  <button className="msl-delete" onClick={() => onDelete(s.id)} title="Hapus">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <polyline points="3 6 5 6 21 6" />
                      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                    </svg>
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

// ── Month Block ───────────────────────────────────────────────────────────────

function MonthBlock({ year, month, schedules, selectedDate, onSelectDate, onCancel, onDelete }) {
  const cells = useMemo(() => calendarDays(year, month), [year, month])
  const t = today()
  const scheduledKeys = new Set(
    schedules
      .filter(s => s.status !== 'cancelled' && s.status !== 'failed')
      .map(s => dateKey(s.scheduled_at || s.scheduledAt))
  )

  return (
    <div className="mb-wrap">
      <div className="mb-cal-card">
        <h3 className="mb-cal-title">{MONTHS[month]} {year}</h3>
        <div className="mb-day-headers">
          {DAYS.map(d => <div key={d} className="mb-day-label">{d}</div>)}
        </div>
        <div className="mb-cells">
          {cells.map((day, i) => {
            if (!day) return <div key={`e-${i}`} className="mb-cell mb-cell--empty" />
            const key = toKey(year, month, day)
            const isToday = t.y === year && t.m === month && t.d === day
            const hasSched = scheduledKeys.has(key)
            const isSel = selectedDate === key
            return (
              <button key={key}
                className={['mb-cell', isToday ? 'mb-cell--today' : '', isSel ? 'mb-cell--selected' : '', hasSched ? 'mb-cell--dot' : ''].filter(Boolean).join(' ')}
                onClick={() => onSelectDate(isSel ? null : key)}
                aria-label={`${day} ${MONTHS[month]} ${year}`}>
                <span className="mb-cell-num">{day}</span>
                {hasSched && <span className="mb-cell-dot" />}
              </button>
            )
          })}
        </div>
      </div>
      <MonthScheduleList
        year={year} month={month}
        schedules={schedules}
        selectedDate={selectedDate}
        onCancel={onCancel}
        onDelete={onDelete}
      />
    </div>
  )
}

// ── Main ──────────────────────────────────────────────────────────────────────

export default function ThreadsCalendar() {
  const t = today()
  const [selectedDate, setSelectedDate] = useState(null)
  const [schedules, setSchedules] = useState([])
  const [presets, setPresets] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [loadingPosts, setLoadingPosts] = useState(true)
  // Dropdown state — default to current month/year
  const [viewMonth, setViewMonth] = useState(t.m)
  const [viewYear, setViewYear] = useState(t.y)

  const threadsUserId = localStorage.getItem('threads_user_id')

  // Year options: current year ± 2
  const yearOptions = useMemo(() => {
    const years = []
    for (let y = t.y - 1; y <= t.y + 3; y++) years.push(y)
    return years
  }, [t.y])

  // Load schedules + presets from backend
  const loadSchedules = useCallback(() => {
    if (!threadsUserId) return
    fetch(`${API_BASE}/scheduler/posts?threads_user_id=${threadsUserId}`)
      .then(r => r.ok ? r.json() : Promise.reject())
      .then(d => setSchedules(d.posts || []))
      .catch(() => { })
      .finally(() => setLoadingPosts(false))
  }, [threadsUserId])

  useEffect(() => {
    loadSchedules()
    if (threadsUserId) {
      fetch(`${API_BASE}/scheduler/presets?threads_user_id=${threadsUserId}`)
        .then(r => r.ok ? r.json() : Promise.reject())
        .then(d => setPresets(d.presets || []))
        .catch(() => { })
    }
  }, [threadsUserId, loadSchedules])

  // Poll every 60s to pick up status changes from scheduler
  useEffect(() => {
    const t = setInterval(loadSchedules, 60000)
    return () => clearInterval(t)
  }, [loadSchedules])

  function handleSave(result) {
    setShowForm(false)
    loadSchedules()
  }

  async function handleCancel(id) {
    await fetch(`${API_BASE}/scheduler/posts/${id}/cancel?threads_user_id=${threadsUserId}`, { method: 'PATCH' })
    loadSchedules()
  }

  async function handleDelete(id) {
    await fetch(`${API_BASE}/scheduler/posts/${id}?threads_user_id=${threadsUserId}`, { method: 'DELETE' })
    loadSchedules()
  }

  return (
    <div className="tcal-wrap">
      <div className="tcal-header">
        <div>
          <h2 className="tcal-title">Kalender</h2>
          <p className="tcal-subtitle">Jadwalkan dan kelola postingan Threads kamu.</p>
        </div>
        <button className="tcal-btn-new" onClick={() => setShowForm(true)}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          Buat Jadwal
        </button>
      </div>

      {/* ── Month/Year dropdown controls ── */}
      <div className="tcal-nav-row">
        <select
          className="tcal-select"
          value={viewMonth}
          onChange={e => { setViewMonth(Number(e.target.value)); setSelectedDate(null) }}
          aria-label="Pilih bulan"
        >
          {MONTHS.map((name, i) => (
            <option key={i} value={i}>{name}</option>
          ))}
        </select>

        <select
          className="tcal-select"
          value={viewYear}
          onChange={e => { setViewYear(Number(e.target.value)); setSelectedDate(null) }}
          aria-label="Pilih tahun"
        >
          {yearOptions.map(y => (
            <option key={y} value={y}>{y}</option>
          ))}
        </select>
      </div>

      {/* ── Single month block matching selected month/year ── */}
      <MonthBlock
        key={`${viewYear}-${viewMonth}`}
        year={viewYear}
        month={viewMonth}
        schedules={schedules}
        selectedDate={selectedDate}
        onSelectDate={setSelectedDate}
        onCancel={handleCancel}
        onDelete={handleDelete}
      />

      {showForm && (
        <ScheduleForm
          initialDate={selectedDate}
          presets={presets}
          onSave={handleSave}
          onCancel={() => setShowForm(false)}
        />
      )}
    </div>
  )
}
