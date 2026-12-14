# Egyptian Universities Federated Faculty & Staff Directory

**One place to find faculty and staff across multiple universities.**

![HTML5](https://img.shields.io/badge/HTML5-E34F26?logo=html5&logoColor=white)
![Bootstrap](https://img.shields.io/badge/Bootstrap_5.3-7952B3?logo=bootstrap&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js_22-5FA04E?logo=nodedotjs&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-003B57?logo=sqlite&logoColor=white)

![Home page](docs/home.png)

## Contents

- [Overview](#overview)
- [Features](#features)
- [Technology](#technology)
- [Getting started](#getting-started)
- [User roles](#user-roles)
- [Architecture](#architecture)
- [Main API routes](#main-api-routes)
- [Security](#security)
- [Testing](#testing)
- [Current limitations](#current-limitations)
- [Demo accounts](#demo-accounts)
- [Project structure](#project-structure)
- [Documentation](#documentation)
- [Team](#team)

## Overview

This project is an online faculty and staff directory based on the Software Requirements Specification (SRS) v1.1, developed for a Software Engineering course.

Universities: Egyptian Chinese University (ECU), The British University in Egypt (BUE), The American University in Cairo (AUC), German University in Cairo (GUC) and Cairo University (CU). Nile University (NU) is an optional sixth that a Super Admin can add.

All staff records are fictional sample data.

## Features

- Search and filter staff, with live suggestions
- Browse by university, faculty and department
- Staff profiles with privacy settings and vCard export
- Login, password reset and account activation
- Profile update requests with admin approval
- Staff records, CSV bulk import, reports and audit log
- English and Arabic (right-to-left)

## Technology

| Layer | Tools |
|---|---|
| Front end | HTML5, JavaScript, Bootstrap 5.3 |
| Back end | Node.js, REST API, MVC pattern |
| Database | SQLite with FTS5 full-text search |
| Testing | Node.js test runner |

## Getting started

### Website

Open `index.html` in Chrome, Edge or Firefox. Nothing needs to be installed. Data is saved in the browser; run `DB.reset()` in the browser console to restore the demo data.

### Backend

Requires Node.js 22.13 or newer.

```
cd server
npm install
npm run seed
npm start
```

Then open http://localhost:3000. Run the tests with `npm test` (19 tests). See [server/README.md](server/README.md).

The website pages still use browser storage and are not yet connected to the server API.

## User roles

| Role | Can do |
|---|---|
| Visitor | Search, browse, view profiles and export contacts |
| Staff member | Edit own profile and contact visibility, send update requests |
| Department admin | Manage staff and requests in their department |
| University admin | Manage their university's staff, accounts, structure and reports |
| Super admin | Manage all universities, positions and accounts |

## Architecture

The backend is a three-tier application that follows the MVC pattern.

```mermaid
flowchart TD
  V["View: HTML, Bootstrap, JavaScript"] -->|REST API| C["Controller: server/app.js"]
  C --> M["Model: server/core.js"]
  M --> D[("SQLite database")]
```

## Main API routes

| Method | Route | Purpose |
|---|---|---|
| GET | `/api/search` | Search and filter staff |
| GET | `/api/staff/:id` | View a profile |
| GET | `/api/staff/:id/vcard` | Export a contact |
| POST | `/api/login` | Log in |
| POST | `/api/password/forgot` | Request a password reset |
| PUT | `/api/me/profile` | Update own profile |
| POST | `/api/requests/:id/approve` | Approve an update request |
| POST | `/api/import` | Bulk import staff |
| GET | `/api/reports/:type` | Generate a report |

## Security

These protections apply to the backend:

- Passwords hashed with bcrypt
- Role-based access control
- Session cookies with CSRF protection
- Rate limiting and security headers
- Parameterised SQL queries
- Audit log that cannot be edited or deleted

## Testing

19 automated tests cover search, privacy, authentication, approvals, bulk import, security and backups.

```
cd server
npm test
```

## Current limitations

- The website pages are not yet connected to the server API.
- The website demo does not send real e-mail.
- All staff records are sample data.

## Demo accounts

| Role | E-mail | Password |
|---|---|---|
| Staff | `ahmed.hassan@cu.edu.eg` | `Staff@12345` |
| Department admin | `dadmin@cu.edu.eg` | `Admin@12345` |
| University admin | `uadmin@cu.edu.eg` | `Admin@12345` |
| Super admin | `super@platform.org` | `Admin@12345` |

These are for demonstration only. The admin passcode screen is a front-end lock, not real security.

## Project structure

```
index.html, index-ar.html   home page (English, Arabic)
pages/                      all other screens
assets/                     CSS, JavaScript, images, Bootstrap 5.3
server/                     Node.js + SQLite backend and tests
docs/                       ERD, class diagram, database schema
```

## Documentation

- [Entity relationship diagram](docs/erd.md)
- [Class diagram](docs/class-diagram.md)
- [Database schema](docs/schema.sql)
- [Backend guide](server/README.md)

## Team

| Name | ID |
|---|---|
| Youssef Fouad | 692400042 |
| Moman Alaa | 692400033 |
| Moataz Morgan | 692400004 |
| Abdulrahman Essam | 692400039 |
| Alamir Fahd Mohamed | 692400111 |
| Ahmed Hesham | 692400054 |
