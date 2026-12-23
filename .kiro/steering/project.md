# Project guidance

- Product: a web dashboard that connects a user's own Threads account through Meta's official Threads OAuth/API.
- Frontend: React + Vite.
- Backend: Python + FastAPI.
- Database: MySQL.
- Keep frontend and backend separated.
- Never collect or store a user's Threads password.
- Keep OAuth client secrets and access tokens on the backend; use environment variables.
- Validate OAuth state and redirect URIs. Do not invent API scopes or endpoints; verify them against current Meta documentation.
- Do not implement mass-following, spam, unsolicited messaging, or other abusive automation.
- Prefer small, testable modules and clear README instructions.
