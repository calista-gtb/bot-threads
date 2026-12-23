# Requirements

## Goal
Build a web application that lets a user connect their own Threads account using Meta's official OAuth flow and view account data available through the official Threads API.

## Initial requirements
1. The user can start an OAuth connection flow from the dashboard.
2. The backend handles OAuth callback validation and token exchange.
3. The application never asks for or stores the user's Threads password.
4. The dashboard displays available profile information after successful connection.
5. The dashboard displays the user's available Threads posts.
6. The user can disconnect/log out.
7. Secrets and tokens are handled server-side and are not exposed in frontend bundles.
8. The UI shows clear loading, empty, and error states.

## Constraints
- React frontend, Python FastAPI backend, MySQL database.
- Confirm current Meta Threads API products, permissions, scopes, and endpoint requirements before implementing OAuth.
- Follow Meta platform policies and rate limits.
