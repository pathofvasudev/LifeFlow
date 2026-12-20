# API Reference

Base path: `/api`. Format: JSON. Source: `server/index.js`, `server/auth.js`, `server/resources.js`.

## Conventions

- Success: `{ "data": <result> }`.
- Failure: `{ "error": "<message>" }`.
- Protected routes need the header `Authorization: Bearer <token>`.
- Ids must be 24-character hex ObjectIds. Otherwise the API returns `400 Invalid id`.
- Items that belong to another user return `404`, never `403`.
- List routes return items newest first (`createdAt` descending). They have no pagination.

## Status codes

| Code | Meaning |
| --- | --- |
| 200, 201 | Success, created |
| 400 | Invalid input, invalid id, invalid JSON |
| 401 | Missing, invalid or expired token. Wrong login. |
| 404 | Unknown route, or item not found for this user |
| 409 | Email already registered |
| 500 | Unexpected error. The body is `Internal server error`. |

## Public routes

### `GET /api/health`
Returns `{ "status": "ok", "db": "connected" }`. The `db` value is `disconnected`, `connected`, `connecting` or `disconnecting`.

### `POST /api/auth/register`
Body: `{ "name", "email", "password" }`. All must be non-empty strings. Email must match `^\S+@\S+\.\S+$`. Password needs 8 or more characters.
Returns `201` with `{ "data": { "token", "user": { "id", "name", "email", "createdAt" } } }`.
Errors: `400`, `409`.

### `POST /api/auth/login`
Body: `{ "email", "password" }`. Returns `200` with the same shape as register.
Errors: `400`, `401 Invalid email or password`.

## Protected routes

### `GET /api/auth/me`
Returns the current user: `{ "data": { "id", "name", "email", "createdAt" } }`.

### Projects: `/api/projects`

| Method and path | Action |
| --- | --- |
| `GET /api/projects` | List your projects. Optional query: `status`. |
| `POST /api/projects` | Create. `201`. |
| `GET /api/projects/:id` | Read one. |
| `PUT /api/projects/:id` | Update. |
| `DELETE /api/projects/:id` | Delete the project and all its tasks. Returns `{ "data": { "id" } }`. |

Writable fields: `title`, `description`, `status`, `deadline`. Other fields are ignored. `userId` cannot be set by the client.

### Tasks: `/api/tasks`

| Method and path | Action |
| --- | --- |
| `GET /api/tasks` | List your tasks. Optional queries: `projectId`, `status`, `priority`. |
| `POST /api/tasks` | Create. `projectId` is required and must be your project. `201`. |
| `GET /api/tasks/:id` | Read one. |
| `PUT /api/tasks/:id` | Update. If `projectId` is sent, it must be your project. |
| `DELETE /api/tasks/:id` | Delete. Returns `{ "data": { "id" } }`. |

Writable fields: `projectId`, `title`, `description`, `status`, `priority`, `dueDate`.

## Example

```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"you@example.com","password":"your-password"}'

curl http://localhost:5000/api/projects -H "Authorization: Bearer <token>"
```

## Not implemented

Password reset, token refresh, logout endpoint, user update or delete, pagination, server-side search.
