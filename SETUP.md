# Panduan Menjalankan Bot Threads

Panduan lengkap menjalankan **Backend (FastAPI)** dan **Frontend (React + Vite)** di komputer lokal.

---

## Prasyarat

Pastikan semua software berikut sudah terinstal sebelum memulai.

| Software | Versi Minimum | Cek Versi |
|----------|--------------|-----------|
| Python | 3.10+ | `python --version` |
| Node.js | 18+ | `node --version` |
| npm | 9+ | `npm --version` |
| MySQL | 8+ | `mysql --version` |

> **Windows:** Jika perintah `python` tidak ditemukan, coba `py` sebagai gantinya.

---

## Langkah 1 — Siapkan Database MySQL

Jalankan MySQL dan buat database untuk aplikasi ini.

```sql
CREATE DATABASE bot_threads CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

Pastikan MySQL berjalan di port **3306** dan kamu tahu username serta password-nya.

---

## Langkah 2 — Setup Backend

Buka terminal, masuk ke folder backend:

```powershell
cd bot-threads-starter\bot-threads\backend
```

### 2a. Aktifkan Virtual Environment

Virtual environment sudah ada di folder `venv/`. Aktifkan dengan:

```powershell
.\venv\Scripts\Activate.ps1
```

Kalau muncul error *"execution of scripts is disabled on this system"*:

```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

Lalu ulangi perintah activate. Tanda berhasil: nama `(venv)` muncul di awal baris terminal.

> **Jika venv belum ada** (pertama kali setup):
> ```powershell
> python -m venv venv
> .\venv\Scripts\Activate.ps1
> pip install -r requirements.txt
> ```

### 2b. Periksa File `.env`

File `.env` sudah ada. Pastikan isinya sesuai, terutama `DATABASE_URL`:

```env
APP_NAME=Bot Threads API
APP_ENV=development
FRONTEND_ORIGIN=http://localhost:5173
BACKEND_BASE_URL=http://localhost:8000
DATABASE_URL=mysql+pymysql://root:PASSWORD_KAMU@127.0.0.1:3306/bot_threads
```

Ganti `PASSWORD_KAMU` dengan password MySQL milikmu. Jika MySQL tidak pakai password, kosongkan:

```env
DATABASE_URL=mysql+pymysql://root:@127.0.0.1:3306/bot_threads
```

### 2c. Jalankan Backend

```powershell
uvicorn app.main:app --reload --port 8000
```

Output normal yang diharapkan:

```
INFO:     Uvicorn running on http://127.0.0.1:8000 (Press CTRL+C to quit)
INFO:     Started reloader process
INFO:     Database tables verified/created.
INFO:     Post scheduler started (every 60s).
```

**Verifikasi backend berjalan** — buka di browser:

- `http://localhost:8000/health` → harus balas `{"status": "ok"}`
- `http://localhost:8000/docs` → Swagger UI interaktif

---

## Langkah 3 — Setup Frontend

Buka terminal **baru** (jangan tutup terminal backend), masuk ke folder frontend:

```powershell
cd bot-threads-starter\bot-threads\frontend
```

### 3a. Install Dependencies

Jika `node_modules` belum ada:

```powershell
npm install
```

### 3b. Jalankan Frontend

```powershell
npm run dev
```

Output normal yang diharapkan:

```
  VITE v5.x.x  ready in 300ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: http://192.168.x.x:5173/
```

Buka **http://localhost:5173** di browser.

---

## Ringkasan Port

| Service | URL | Keterangan |
|---------|-----|-----------|
| Frontend | http://localhost:5173 | Halaman React (Login, Dashboard) |
| Backend | http://localhost:8000 | FastAPI REST API |
| API Docs | http://localhost:8000/docs | Swagger UI |
| Health Check | http://localhost:8000/health | Cek status backend |

---

## Urutan Menjalankan yang Benar

```
1. Jalankan MySQL
      ↓
2. Jalankan Backend (Terminal 1)
      ↓
3. Jalankan Frontend (Terminal 2)
      ↓
4. Buka http://localhost:5173 di browser
```

Keduanya harus berjalan **bersamaan** di dua terminal terpisah.

---

## Troubleshooting

### ❌ Backend error: `Can't connect to MySQL server`

MySQL belum berjalan atau `DATABASE_URL` di `.env` salah.

- Pastikan MySQL service aktif
- Cek username, password, dan nama database di `DATABASE_URL`
- Pastikan database `bot_threads` sudah dibuat

### ❌ Backend error: `ModuleNotFoundError`

Package belum terinstal di venv.

```powershell
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

### ❌ Frontend error: `EADDRINUSE` (port 5173 sudah dipakai)

Jalankan di port lain:

```powershell
npm run dev -- --port 3000
```

### ❌ Backend error saat import modul `app.api.auth` atau `app.services`

Ada modul yang belum lengkap di dalam project. Pastikan kamu berada di folder `backend/` saat menjalankan uvicorn, bukan di folder lain.

### ❌ PowerShell: `cannot be loaded because running scripts is disabled`

```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

### ❌ Frontend tidak bisa konek ke backend (CORS error)

Pastikan `FRONTEND_ORIGIN` di `backend/.env` sesuai dengan URL frontend:

```env
FRONTEND_ORIGIN=http://localhost:5173
```

---

## Menghentikan Server

- Tekan `Ctrl + C` di masing-masing terminal untuk menghentikan backend dan frontend.
