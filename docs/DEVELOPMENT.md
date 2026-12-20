# Development Guide

## Requirements

- Node.js 20.19 or newer. Vite 8 and Mongoose 9 require it.
- npm.
- A MongoDB connection string. A free MongoDB Atlas cluster works.
- Android build only: Node.js 22 or newer (Capacitor CLI 8), Android Studio and a JDK.

## Install

```bash
cd server && npm install
cd ../client && npm install
```

## Environment variables

Server file: `server/.env`. Copy it from `server/.env.example`. Never commit it.

| Variable | Required | Purpose |
| --- | --- | --- |
| `MONGODB_URI` | yes | MongoDB connection string. The app uses database `lifeflow`. |
| `JWT_SECRET` | yes | Secret that signs tokens. The server exits at start-up if it or `MONGODB_URI` is missing. |
| `PORT` | no | API port. Default `5000`. |
| `CLIENT_URL` | no | Origin allowed by CORS. Default `http://localhost:5173`. `https://localhost` is always allowed (Android WebView). |
| `VERCEL` | no | Set by Vercel. Switches to lazy database connection. |

Client file: `client/.env.android`. It holds `VITE_API_BASE`, the public backend URL for the Android build. It must never hold secrets, because Vite embeds every `VITE_` value in the app.

Generate a secret:

```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

## Run locally

Terminal 1:
```bash
cd server
npm run dev
```
Terminal 2:
```bash
cd client
npm run dev
```
Open `http://localhost:5173`. Check the API at `http://localhost:5000/api/health`.

If you use Atlas, allow your IP address under Network Access. Otherwise the server cannot connect and exits.

## Commands

| Where | Command | Purpose |
| --- | --- | --- |
| `server/` | `npm run dev` | Start with `node --watch` |
| `server/` | `npm start` | Start once |
| `client/` | `npm run dev` | Vite dev server on port 5173 |
| `client/` | `npm run build` | Production build into `client/dist/` |
| `client/` | `npm run build:android` | Build with `--mode android` (reads `.env.android`) |

`npm test` is a placeholder in both packages. It prints an error and exits with code 1.

## Android (Capacitor)

Status: `client/android/` builds. `gradlew assembleDebug` succeeded (December 2026). The app was not installed or run on a device or emulator.

```bash
cd client
npm run build:android
npx cap sync android
npx cap open android
```

Build and sign the app in Android Studio. Keystores and `local.properties` are ignored by Git.

## Testing

Implemented: none. The repository has no automated test suite.

Checks run during project closure (December 2026):

| Check | Result |
| --- | --- |
| `client`: `npm run build` | Passed. 403 modules. A warning says the main JS chunk is 661 kB (above 500 kB). |
| `server`: start with real `.env` | Connected. `/api/health` returned `{"status":"ok","db":"connected"}`. |
| Unauthenticated `GET /api/projects` on the running server | `401` |
| Unknown route `GET /api/nope` | `404` |
| `client`: `npm run build:android`, `npx cap sync android`, `gradlew assembleDebug` | Passed |
| `npm audit` | `server/`: 0. `client/`: 1 high (`tar`, via `@capacitor/cli`). See [SECURITY.md](SECURITY.md). |
| Router checks without a database (11 cases) | All passed. Missing, wrong-secret and expired tokens gave `401`. Invalid or non-string registration and login input gave `400`. |

Not run:
- Register, login and CRUD against a database. These write data, and only the production database was available.
- Cross-user isolation with two real accounts. Verified by code reading only.
- Android device or emulator tests.
- Browser UI tests.

## Known issues

- Main JS bundle is above 500 kB. There is no code splitting.
- `npm audit` reports 1 high finding in `client/` (`tar`, build tool only). See [SECURITY.md](SECURITY.md).
- Web screenshots in `docs/screenshots/` were taken before the header Refresh button was added. They are otherwise representative.
