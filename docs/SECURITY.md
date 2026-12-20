# Security

This document lists implemented controls, audit results and open risks. It is based on a code review and `npm audit` run in December 2026. It is not a penetration test. It does not prove that the application is secure.

Labels: **Verified** = observed in code or tool output. **Possible risk** = plausible, not demonstrated. **Approval** = needs the owner's decision before any change.

## Implemented controls (Verified in code)

| Area | Control | Source |
| --- | --- | --- |
| Passwords | bcrypt hash, cost factor 10. Plain passwords are never stored. | `server/auth.js` |
| Login errors | One message for unknown email and wrong password. | `server/auth.js` |
| Tokens | JWT signed with `JWT_SECRET`, expires in 7 days. Payload holds only the user id. | `server/auth.js` |
| Authentication | `requireAuth` on every project and task route. It re-loads the user on each request. | `server/resources.js` |
| Data isolation | All queries filter by `userId`. `userId` is set by the server and never read from the body. | `server/resources.js` |
| Field whitelist | Only listed fields are accepted on create and update. | `server/resources.js` |
| Cross-user references | A task can only use a project that belongs to the same user. Other users' ids return `404`. | `server/resources.js` |
| Input checks | Types checked on register and login. Query filters must be strings. Ids must be valid ObjectIds. Enums enforced by Mongoose. | `server/auth.js`, `server/resources.js`, `server/models.js` |
| Error output | Unexpected errors return `Internal server error`. Details go to the server log only. | `server/index.js` |
| CORS | Allow-list: `CLIENT_URL` and `https://localhost`. No cookies are used. | `server/index.js` |
| Secrets in Git | `.env` and `.env.*` are ignored. Only `server/.env.example` (empty values) and `client/.env.android` (public URL) are tracked or trackable. | `.gitignore` |
| Output encoding | The client does not use `dangerouslySetInnerHTML` or `innerHTML`. React escapes text. | `client/src` |

## Findings

### 1. Dependency vulnerabilities
- **Verified, mostly resolved.** `npm audit fix` was run in `server/` and `client/` (December 2026). Lockfiles changed; no `package.json` ranges were edited by the fix beyond what npm resolved.
  - `server/`: 0 vulnerabilities. Before: 1 high (`mongoose`), 1 moderate (`mongodb`).
  - `client/`: 1 high remains. Before: 2 critical (`vite`, `cross-spawn`), 1 high, 1 low.
- **Remaining issue.** `tar` (high, many advisories) is pulled in by `@capacitor/cli`. No fixed version is available through npm. It is a build-time tool for the Android project. It extracts tar archives only when Capacitor tooling does so. It is not part of the deployed website or API.
- **Recommended action.** Re-run `npm audit` after the next `@capacitor/cli` release.
- **Re-checked after the fix:** client build, Android debug build, bcrypt load and the 11 no-database API checks all pass.

### 2. No rate limiting on login and register
- **Verified issue.** No rate limiter exists in `server/`. The README already lists this.
- **Possible risk.** Password guessing and account creation spam.
- **Recommended action.** Add rate limiting on `/api/auth/*`.
- **Requires approval.** Yes. It changes application behaviour.

### 3. Token stored in `localStorage`
- **Verified issue.** `client/src/api.js` stores the JWT in `localStorage` (`lf_token`).
- **Possible risk.** Any future XSS bug would expose the token. No XSS sink was found.
- **Recommended action.** Accept for a student project, or move to an httpOnly cookie with CSRF protection.
- **Requires approval.** Yes.

### 4. No token revocation, no refresh, 7-day lifetime
- **Verified issue.** Logout only deletes the token on the client. A stolen token works until it expires.
- **Recommended action.** Shorter lifetime with refresh tokens.
- **Requires approval.** Yes.

### 5. No HTTP security headers
- **Verified issue.** `helmet` or equivalent is not used. API responses carry no extra security headers.
- **Possible risk.** Low for a JSON API. The frontend headers come from Vercel defaults and were not checked.
- **Recommended action.** Add `helmet` to the API.
- **Requires approval.** Yes.

### 6. Email enumeration on register
- **Verified issue.** Register returns `409 Email already registered`.
- **Possible risk.** An attacker can test whether an email has an account. Common trade-off.
- **Requires approval.** Yes.

### 7. Weak input limits
- **Verified issue.** No maximum length on `name`, `title`, `description` or `password`. The JSON body limit is Express's default of 100 kB. bcrypt only uses the first 72 bytes of a password.
- **Possible risk.** Large stored values. Minor.
- **Requires approval.** Yes.

### 8. `JWT_SECRET` strength is not enforced
- **Verified issue.** The server only checks that the variable is set.
- **Recommended action.** Use at least 64 random bytes. See [DEVELOPMENT.md](DEVELOPMENT.md).

### 9. MongoDB Atlas allows all IP addresses
- **Verified issue.** Reported by the project owner. Atlas Network Access allows `0.0.0.0/0`. It was not re-checked here (no Atlas settings were opened).
- **Context.** The owner approved this because Vercel has no fixed outbound IPs.
- **Possible risk.** The database is protected only by its credentials.
- **Recommended action.** Use a strong, unique database password. Consider Atlas private networking or a Vercel static-IP option later.
- **Requires approval.** Owner decision. Not changed.

### 10. Database password may have been exposed earlier
- **Possible risk.** The developer's notes record that the Atlas password appeared once in an early working session. This was not verifiable from the repository.
- **Recommended action.** Rotate the Atlas database user password. Update `server/.env` and the `MONGODB_URI` variable in the `lifeflow-api` Vercel project.
- **Requires approval.** Owner action. Not done. No credentials were changed.

### 11. Public health route
- **Verified issue.** `GET /api/health` is unauthenticated. It reveals that the API is up and the database state.
- **Possible risk.** Very low.

### 12. Git tracking
- **Verified.** The Git history (2 commits, all branches) contains no MongoDB connection string with credentials. `server/.env`, `server/.env.local`, `client/.env.local` and `.vercel/` folders are ignored and not tracked.
- **Possible risk.** `server/.env.local` and `client/.env.local` are local Vercel files that may contain tokens. They are ignored. Do not share the folder as a ZIP.

### 13. Unverified
- Two-account data isolation was not tested against a live database. It is verified by code reading only.
- Frontend response headers on Vercel were not inspected.
- The Android app was not security-tested. It adds `https://localhost` to the CORS allow-list.
