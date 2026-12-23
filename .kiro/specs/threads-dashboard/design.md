# Design

## Architecture
- `frontend/`: React single-page application built with Vite.
- `backend/`: FastAPI application exposing JSON endpoints.
- `database/`: MySQL schema and notes.
- Browser talks only to the FastAPI backend for application data.
- Backend communicates with Meta Threads API after OAuth is implemented.

## Backend modules
- `app/api/`: HTTP routes.
- `app/core/`: settings and shared configuration.
- `app/db/`: database engine and session.
- `app/models/`: SQLAlchemy models.
- `app/schemas/`: request/response validation.
- `app/services/`: business logic and Meta API integration.

## Security
- OAuth state must be generated and validated server-side.
- Keep app secret and access tokens out of React.
- Use environment variables for secrets.
- Use HTTPS in deployed environments.
- Add CSRF/session protections appropriate to the chosen auth design.
- Do not log access tokens or secrets.
