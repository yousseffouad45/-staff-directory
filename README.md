# Front End Design for all Functions (HTML, Bootstrap)

**Egyptian Universities Federated Faculty & Staff Directory**
Multi-University Hub · 5 Universities (ECU, BUE, AUC, GUC, CU) · Consolidated Search & Academic Networks

This is the front-end design of the *Online Faculty Staff Directory for Multi-University* (SRS v1.1).
It uses HTML and Bootstrap 5.3, plus one small CSS file and one small JavaScript file for animations.
The website pages run without installing anything. An optional Node.js and SQLite backend is in `server/`.

---

### Demo log in
Open `index.html`, click **Log in** (or open `pages/login.html`) and use one of these accounts:

| Role | E-mail | Password | What it can do |
|---|---|---|---|
| Staff | `ahmed.hassan@cu.edu.eg` | `Staff@12345` | Edit own profile, privacy settings, send update requests |
| Department admin | `dadmin@cu.edu.eg` | `Admin@12345` | Computer Engineering, Cairo University only |
| University admin | `uadmin@cu.edu.eg` | `Admin@12345` | All of Cairo University: staff, requests, accounts, structure |
| Super admin | `super@platform.org` | `Admin@12345` | Everything: universities, positions, all accounts |

Admins can also sign in from `pages/admin-login.html`. **Sign up** needs a university e-mail (for example `name@cu.edu.eg`).
Passwords: at least 10 characters with letters and digits, and not one of your last three. Five wrong passwords lock an account for 15 minutes. Sessions end after 30 minutes of inactivity.
To reset all demo data, run `DB.reset()` in the browser console.

### New features (SRS coverage)
| Feature | Where | SRS |
|---|---|---|
| Password reset by single-use link (30 min) | `pages/reset-request.html`, `reset-form.html` | FR-09, UC-07 |
| Activation links (72 h), create/deactivate accounts and roles | `pages/accounts.html`, `activate.html` | FR-12, 29, UC-16 |
| Archiving staff deactivates their login; restoring reactivates it | Staff records | FR-34 |
| Update requests: cancel, duplicate check, routing to higher admin | Edit my profile, Requests | FR-14, 31 |
| Contact visibility (Public / Logged-in / Hidden) applied to profile and vCard | `pages/privacy.html`, `profile-N.html` | FR-15, UC-09, NFR-05 |
| Bulk import from CSV (preview, error report, all-or-nothing save) | `pages/import.html` | FR-21, UC-12, NFR-14 |
| Colleges and departments | `pages/structure.html` | FR-22, UC-13 |
| Universities, suspend and reactivate (blocks logins and hides staff) | `pages/universities.html` | FR-23, 36, UC-15 |
| Positions and research-interest merge | `pages/positions.html` | FR-33, UC-17 |
| Anonymous search log, reports with CSV and PDF export, audit log | `pages/reports.html` | FR-24, 25, 32, UC-14 |
| Demo mailbox (this demo cannot send real e-mail) | `pages/outbox.html` | FR-17, 30 |
| Backup and restore of all data | Reports page | NFR-07 (demo) |
| SQL schema for the real database | `docs/schema.sql` | Section 6 |

**Not possible in a browser-only site** (needs a server): real e-mail delivery, HTTPS, bcrypt/Argon2 (the demo uses salted PBKDF2), scheduled backups, 100,000 records / 1,000 concurrent users, and a shared database. Use `docs/schema.sql` when you build that backend.

---

### How to open
1. Unzip the folder and keep all folders together.
2. Double-click `index.html` (Chrome, Edge or Firefox). Nothing has to be installed.

The language flags on the top bar open `index.html` (English) and `index-ar.html` (Arabic, right-to-left).

### What each screen shows
| Screen | File | Bootstrap parts used |
|---|---|---|
| Home (logo band, search, universities, slider) | `index.html` | grid, forms, datalist, carousel (fade) |
| Home in Arabic | `index-ar.html` | same, Arabic uses `bootstrap.rtl.min.css` |
| Search and filter, card or table view | `pages/search.html` | collapse, pills (fade tabs), table, pagination |
| Browse universities | `pages/browse.html` | cards, breadcrumb |
| Home page of each university (own colours and logo) | `pages/uni-ecu.html`, `uni-bue`, `uni-auc`, `uni-guc`, `uni-cu` | accordion, carousel, list group |
| Staff profile (75 profiles, vCard export) | `pages/profile-1.html` ... `profile-75.html` | card, badges, breadcrumb |
| Log in, reset password | `login.html`, `reset-request.html`, `reset-form.html` | forms, validation attributes |
| My account | `profile-edit.html`, `privacy.html` | forms, modal |
| Admin | `admin-dashboard.html`, `staff-list.html`, `staff-form.html`, `import.html`, `import-preview.html`, `requests.html`, `structure.html`, `universities.html`, `reports.html` | tables, modals, dropdowns |

### Universities and faculties
Each university has its own page, colours, logo (top bar and footer) and faculties:
ECU 5, BUE 6, AUC 5, GUC 6, CU 8. Open a faculty in the accordion to see its departments and staff;
click a name to open the profile. Faculty names and the 75 staff are demo data.

### Colours
Each page has a small `<style>` block in its `<head>` that only changes Bootstrap's own variables
(`--bs-primary`, `--bs-warning`, `--bs-btn-bg` ...). Shared animation and dashboard styles are in `assets/css/motion.css`.
Home and admin pages use the federated navy and sand colours of the home logo.

### Project structure
```
index.html, index-ar.html
pages/                  all other screens (uni-*.html, profile-*.html, admin pages)
assets/img/home-logo.png   the home logo (federated header)
assets/img/emblem.png      emblem cropped from the home logo
assets/img/uni/            logos of ECU, BUE, AUC, GUC, CU
assets/img/ecu-icons/      icons used on cards
assets/img/flags/          language flags
assets/css/motion.css       animations and dashboard styles
assets/js/motion.js         scroll reveals, counters, progress bar
assets/vendor/             Bootstrap 5.3.3 and Bootstrap Icons (local copies, work offline)
```

### Editing
Open any `.html` file in a text editor and change the text. To change a university colour, edit the values in
the `<style>` block of its pages (`--bs-primary` is the main colour, `--bs-warning` is the accent colour).

### Known limits (front-end design only)
- The search form, filters, sorting and pagination are **design only**: they do not filter. The search page lists all 75 staff.
- Log in, sign up, approvals and staff records now work inside the browser (see "Accounts and data" below). Data lives in the browser's localStorage, not on a server.
- All admin screens now save their changes (in the browser).
- Only the home page is translated to Arabic.
- The phone number shown on a profile follows the privacy rule of the demo record (public, logged-in users only, or hidden).

### Staff directories
`pages/staff-<university>.html` lists 360 more demo records by faculty, with a name filter. Total profiles: 435. All are made-up.

### Admin area
Open `pages/admin-login.html` and enter the passcode. This is a front-end lock for demonstration only, not real security.


### Search, language and sign-in (added)
- `assets/js/staff-data.js` holds all 435 staff; `assets/js/search.js` makes the search work (results page, filters, live suggestions under the search boxes).
- `assets/js/i18n.js` switches English/Arabic on every page (university names, faculties, positions, menus; right-to-left). Staff names stay as written.
- **Sign in** button on every page and on university home pages. Admin accounts on `pages/login.html` go to `pages/admin-login.html` (passcode), then the dashboard. The **Admin** link in the top bar opens the same passcode page.

### Accounts and data (added)
`assets/js/store.js` is the data layer (accounts with salted PBKDF2 password hashes, staff records, update requests, activity log).
- Demo logins: `ahmed.hassan@cu.edu.eg` / `Staff@12345` (staff), `dadmin@cu.edu.eg` / `Admin@12345` (Computer Engineering, CU), `uadmin@cu.edu.eg` / `Admin@12345` (all of CU), `super@platform.org` / `Admin@12345` (everything).
- Sign up needs the university e-mail domain and a password that follows the policy above. Five wrong passwords lock the account for 15 minutes.
- Official fields (name, title, position, department, e-mail) go to `requests.html` for approval; other fields save at once. You cannot approve your own request.
- Dashboard numbers are counted from the stored records, so they always match the staff list. Archived staff disappear from search.
- To reset the demo data, run `DB.reset()` in the browser console.

### Real backend (new)
The folder `server/` contains a real backend: Node 22 + SQLite database with the SRS tables, bcrypt passwords, sessions, CSRF protection, rate limiting, HTTPS, daily backups, 19 automated tests and a 100,000-record load test. See `server/README.md`. Diagrams: `docs/erd.md` and `docs/class-diagram.md`.
The website pages themselves still use browser storage until they are switched to the server API.
