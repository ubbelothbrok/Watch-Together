# WatchTogether – Security Architecture & Threat Model

## 1. Authentication & Session Security
- **Argon2id Hashing**: High memory cost configuration resistant to GPU-accelerated brute force attacks.
- **Server-Side Session Store**: Sessions reside in PostgreSQL; compromised clients cannot forge signatures.
- **HTTP-Only & Secure Cookies**: Session cookie `wt_session` is marked `HttpOnly` (mitigating XSS extraction), `SameSite=Lax` (mitigating CSRF), and `Secure` in production.
- **Session Revocation**: Real-time revocation capability when user logs out or terminates session.

## 2. Authorization & Room RBAC
- **Strict Server-Side Validation**: Never rely on client role claims. Membership and role (`OWNER`, `ADMIN`, `MEMBER`) are queried from database/cache per request.
- **Privilege Separation**:
  - `OWNER`: Room deletion, ownership transfer, lock/unlock, member removal, playback control.
  - `ADMIN`: Lock/unlock, member removal, playback control.
  - `MEMBER`: Playback control, chat, video queueing.

## 3. External Media & SSRF Defense
Because users submit external video links:
1. **Scheme Restriction**: Only `https://` (and `http://` in local development) permitted.
2. **Private IP & Loopback Filter**: Reject URLs resolving to `127.0.0.0/8`, `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`, `169.254.0.0/16`, `::1`.
3. **Provider Whitelisting**: Parse YouTube URLs strictly via regex to extract canonical 11-character video IDs. Do not proxy arbitrary arbitrary media content through backend.

## 4. Rate Limiting & Denial of Service Defenses
- REST endpoints protected with `express-rate-limit` (100 req / 15 min per IP for general API; 10 req / min for auth endpoints).
- Socket message throttling enforced per user in Redis to prevent chat flooding and state spamming.
