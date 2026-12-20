# Deployment

LifeFlow runs as two Vercel projects. The frontend and backend deploy separately from their own folders.

## Layout

| Project | Folder | URL (recorded by the developer) |
| --- | --- | --- |
| `lifeflow-app` (frontend) | `client/` | https://lifeflow-app-nine.vercel.app |
| `lifeflow-api` (backend) | `server/` | https://lifeflow-api.vercel.app |

These URLs were not re-checked during documentation. The deployment history was done from local folders with the Vercel CLI.

## How the pieces connect

- `client/vercel.json` rewrites `/api/:path*` to `https://lifeflow-api.vercel.app/api/:path*`. The browser sees one origin.
- `server/index.js` exports the Express `app`. Vercel runs it as a serverless function.
- On Vercel the server connects to MongoDB on demand. It reconnects when an idle instance lost its connection.

## Backend environment variables (Vercel)

| Variable | Notes |
| --- | --- |
| `MONGODB_URI` | Atlas connection string. Marked sensitive. |
| `JWT_SECRET` | Marked sensitive. Changing it logs every user out. |
| `CLIENT_URL` | Frontend origin for CORS. |

The frontend needs no environment variables for the website build.

## Redeploy

Run in `client/` or `server/`. Use `npx.cmd` in Windows PowerShell, because PowerShell blocks `npx.ps1`.

```powershell
npx.cmd --yes vercel@latest deploy --prod --yes
```

Upload filters: `server/.vercelignore` and `client/.vercelignore` exclude `.env*`, `node_modules`, logs, and (client) `android/` and `dist/`.

## MongoDB Atlas

Vercel has no fixed outbound IP addresses. The project owner chose to allow all IP addresses (`0.0.0.0/0`) in Atlas Network Access. This is an accepted risk. See [SECURITY.md](SECURITY.md).

## Android

The Android app is not deployed. No release build, signing or store listing exists in this repository.

## Checklist after a deploy

1. Open `/api/health` on the backend. Expect `"db":"connected"`.
2. Open the frontend and log in.
3. Confirm that projects and tasks load.
