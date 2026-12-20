# Architecture

LifeFlow has three parts: a React single-page app, an Express REST API and a MongoDB database. An optional Android app wraps the same web build.

## Components

| Part | Location | Role |
| --- | --- | --- |
| Web client | `client/` | React 19, Vite 8, Tailwind CSS 4, Recharts 3. Renders all pages. |
| API server | `server/` | Express 5. Validates input, checks the JWT, reads and writes MongoDB. |
| Database | MongoDB Atlas | Database name `lifeflow`. Accessed through Mongoose 9. |
| Android shell | `client/android/` | Capacitor 8 project that loads the built web files. |

## Request flow

1. The browser calls `/api/...` on its own origin.
2. In development, the Vite proxy forwards `/api` to `http://localhost:5000` (`client/vite.config.js`).
3. In production, `client/vercel.json` rewrites `/api/:path*` to the backend Vercel project.
4. The Android app skips the rewrite. It calls the backend URL in `VITE_API_BASE` directly (`client/.env.android`).
5. Express parses JSON, then routes to `/api/auth`, `/api/projects` or `/api/tasks`.
6. `requireAuth` reads the `Authorization: Bearer <token>` header. It verifies the JWT and loads the user.
7. Every project and task query includes `userId` of the logged-in user.
8. Responses use one envelope: `{ "data": ... }` on success and `{ "error": "..." }` on failure.

## Server files

| File | Purpose |
| --- | --- |
| `server/index.js` | App setup, CORS, MongoDB connection, health route, error handler. Exports `app` for Vercel. |
| `server/auth.js` | `register`, `login`, `me` routes. Exports `requireAuth`. |
| `server/resources.js` | `crud()` factory. Builds the project and task routers. |
| `server/models.js` | Mongoose schemas for `User`, `Project`, `Task`. |

The database connection works in two modes.
- Normal host: the server connects first, then listens on `PORT`. It exits if the connection fails.
- Vercel (`VERCEL` env var set): the server connects lazily on the first request of each instance.

## Client files

| File | Purpose |
| --- | --- |
| `client/src/App.jsx` | Shell, hash routing (`#dashboard`, `#projects`, `#tasks`, `#analytics`), session restore. |
| `client/src/api.js` | `fetch` wrapper. Stores the token in `localStorage` under `lf_token`. 15 second timeout. |
| `client/src/sync.js` | Keeps the `{ projects, tasks }` snapshot consistent after writes and refreshes. |
| `client/src/pull.jsx` | Pull-to-refresh gesture. Active only in the native Android app. |
| `client/src/Auth.jsx`, `Dashboard.jsx`, `Projects.jsx`, `Tasks.jsx`, `Analytics.jsx` | Pages. |
| `client/src/ui.jsx` | Shared styles, badges, date helpers. |

The client loads all projects and all tasks once. Filtering and statistics run in the browser.

## Database models

All models use Mongoose `timestamps` (`createdAt`, `updatedAt`).

### User

| Field | Type | Rules |
| --- | --- | --- |
| `name` | String | required, trimmed |
| `email` | String | required, unique, lowercase, trimmed |
| `passwordHash` | String | required. bcrypt hash. |

### Project

| Field | Type | Rules |
| --- | --- | --- |
| `userId` | ObjectId (User) | required. Set by the server. |
| `title` | String | required, trimmed |
| `description` | String | default `""` |
| `status` | String | `Planning` (default), `Active`, `Completed`, `Archived` |
| `deadline` | Date | optional |

Index: `{ userId, status }`.

### Task

| Field | Type | Rules |
| --- | --- | --- |
| `userId` | ObjectId (User) | required. Set by the server. |
| `projectId` | ObjectId (Project) | required. Must belong to the same user. |
| `title` | String | required, trimmed |
| `description` | String | default `""` |
| `status` | String | `Todo` (default), `In Progress`, `Completed` |
| `priority` | String | `Low`, `Medium` (default), `High`, `Urgent` |
| `dueDate` | Date | optional |

Indexes: `{ userId, projectId, status }` and `{ userId, priority }`.

### Relationships

- One user has many projects. One project has many tasks.
- Deleting a project deletes its tasks (`onDelete` in `server/resources.js`).
- There is no cascade when a user is deleted, and no route deletes users.
- "Overdue" is not stored. The client computes it from `dueDate` and `status`.
