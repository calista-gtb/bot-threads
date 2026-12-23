# Bot Threads

Starter project: React (frontend) + Python FastAPI (backend) + MySQL.

## Prerequisites
- Node.js 20+
- Python 3.10+
- MySQL 8+

## 1. Backend
```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.venv\Scripts\Activate.ps1
# macOS/Linux:
# source .venv/bin/activate
pip install -r requirements.txt
copy .env.example .env
uvicorn app.main:app --reload
```
API docs: http://127.0.0.1:8000/docs

## 2. Frontend
Open a second terminal:
```bash
cd frontend
npm install
copy .env.example .env
npm run dev
```
Open the URL printed by Vite (usually http://localhost:5173).

## 3. MySQL
Create a database, for example:
```sql
CREATE DATABASE bot_threads CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```
Then edit `backend/.env` and set `DATABASE_URL`.

## Important
- Threads login must use Meta's official Threads OAuth/API flow.
- Never ask users to enter their Threads password into this app.
- Do not commit `.env`, access tokens, app secrets, or other credentials.
- OAuth endpoints and scopes must be verified against current Meta documentation before implementation.
- This scaffold does not yet perform real Threads authentication or automated actions.
