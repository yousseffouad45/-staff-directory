# Directory server (Node 22 + SQLite)

Real backend for the SRS: REST API, relational database (`schema.sql`), bcrypt passwords, sessions, role-based access, audit log, backups, HTTPS support.

```
cd server
npm install
npm run seed            # 2,000 staff (435 real rows + synthetic). For the scale test: node seed.js --fresh --count 100000
npm start               # http://localhost:3000  (serves the website and the API)
npm run cert && npm start   # HTTPS on https://localhost:3000 (self-signed; use a real certificate in production)
npm test                # 19 tests + coverage
npm run bench           # load test (start the server with RATE_OFF=1 first)
npm run backup          # on demand; the server also writes one every 24 h
node restore.js backups/<file>.db   # stop the server first
```
Demo logins are the same as the website (`dadmin@cu.edu.eg` / `Admin@12345`, etc.).

## How each requirement is met
| Requirement | Implementation |
|---|---|
| FR-14, FR-31 routing and Cancelled | `RequestService`: official fields create requests; department changes go to the University Admin; a requester can never decide their own request, an admin's own request goes one level up; `Cancelled` status; duplicate pending requests are refused. |
| Sections 6 and 7 | `schema.sql` (tables, keys, indexes, triggers), `core.js` (class hierarchy), `../docs/erd.md`, `../docs/class-diagram.md` |
| NFR-03 hashing | bcrypt (cost 10) for passwords; SHA-256 for reset/activation/session tokens; CSRF token, HttpOnly + SameSite=Strict cookies, parameterised SQL, CSP and other security headers, per-IP rate limits on login and search |
| NFR-04 TLS | HTTPS with TLS 1.2 minimum, HSTS, optional http-to-https redirect (`HTTP_REDIRECT_PORT`), `Secure` cookies |
| NFR-07 backups | daily `VACUUM INTO` copy, last 14 kept (RPO 24 h); `restore.js` (RTO well under 4 h) |
| NFR-01 / NFR-02 | indexes, FTS5 full-text search with prefix matching, short result cache, worker processes (`WORKERS`), see measurements below |
| NFR-12 | 19 automated tests, about 97% line coverage (the SRS asks for 70%) |
| NFR-14, NFR-15 | import runs in one transaction; `audit_log` has triggers that block UPDATE and DELETE |

## Measured on the build machine (1 CPU core, 100,000 staff records)
- One user: search p95 about 46 ms uncached, under 1 ms when cached.
- 1,000 simultaneous users for 12 s: 34,760 requests, 0 errors, about 2,570 requests/s, p95 1.67 s, p99 2.6 s.
- That test ran on a single core, so it is a lower bound. With more cores the server starts up to 4 worker processes automatically.
- Real production capacity (1,000+ users, 50 universities) must be re-tested on your own server, behind a real certificate.

## Known limits
- E-mail goes to the `mail_outbox` table; connect an SMTP sender by setting `NotificationService.transport`.
- Search results are cached for 5 seconds (any profile change clears the cache in that process).
- Argon2 was not used: bcrypt is used because it needs no native build.
- The website pages in the parent folder still keep their data in the browser. Switching each page to call this API is the next step.
