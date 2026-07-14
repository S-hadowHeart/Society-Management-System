# Society Management System — Backend API

A secure, scalable REST API for managing a residential society (an "ERP for
apartments"), built with **Express.js** and **Prisma** on **PostgreSQL**.

Covers authentication, RBAC (Admin / Committee / Resident), resident &
committee management, announcements, complaint tracking with image uploads,
service requests, maintenance billing, payments, dashboards, reports, and
audit logs.

<img width="1520" height="949" alt="image" src="https://github.com/user-attachments/assets/abbe5d70-5d80-48f7-994f-ac290c5e9c5f" />


---

## Tech Stack

| Layer          | Choice                                   |
|----------------|-------------------------------------------|
| Runtime        | Node.js 18+                               |
| Framework      | Express.js                                |
| ORM            | Prisma                                    |
| Database       | PostgreSQL (Neon)                         |
| Auth           | JWT (access + refresh tokens), bcrypt     |
| Validation     | Zod                                       |
| File uploads   | Multer                                    |
| Docs           | Swagger / OpenAPI 3.0 (`/api-docs`)       |
| Security       | Helmet, CORS, rate limiting, input validation |

---

## Getting Started

### 1. Install dependencies

```bash
cd backend
npm install
```

### 2. Configure environment

A `.env` file is already included with the credentials from your spec.
Copy `.env.example` if you'd rather start clean:

```bash
cp .env.example .env
```

Key variables:

```
DATABASE_URL=postgresql://user:password@host:5432/db?sslmode=require
JWT_ACCESS_SECRET=...
JWT_REFRESH_SECRET=...
SMTP_HOST=smtp.gmail.com
SMTP_USER=...
SMTP_PASS=...
```

### 3. Set up the database

```bash
npx prisma generate
npx prisma migrate dev --name init
```

This creates all tables (`users`, `residents`, `committee_members`,
`announcements`, `complaints`, `complaint_images`, `service_requests`,
`maintenance_bills`, `payments`, `audit_logs`) as defined in
`prisma/schema.prisma`.

### 4. Seed an initial Admin account

```bash
npm run seed
```

Creates `admin@society.local` / `ChangeMe123!` by default (override with
`SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` env vars). **Log in and change
this password immediately.**

### 5. Run the server

```bash
npm run dev     # nodemon, auto-restart
# or
npm start        # production
```

The API is available at `http://localhost:4000/api/v1`, and interactive
docs at `http://localhost:4000/api-docs`.

---

## Project Structure

```
backend/
├── prisma/
│   ├── schema.prisma        # DB models (Users, Residents, Complaints, ...)
│   └── seed.js               # Creates the first Admin account
├── src/
│   ├── config/
│   │   ├── env.js            # Loads & validates environment variables
│   │   └── db.js             # Prisma client singleton
│   ├── middleware/
│   │   ├── auth.js           # JWT authentication
│   │   ├── rbac.js           # Role-based authorization
│   │   ├── validate.js       # Zod request validation
│   │   ├── upload.js         # Multer config for complaint images
│   │   ├── rateLimiter.js    # Global + auth-specific rate limits
│   │   └── errorHandler.js   # Centralized error formatting
│   ├── controllers/          # Business logic per module
│   ├── routes/                # Express routers per module + index
│   ├── validators/            # Zod schemas per module
│   ├── utils/                 # ApiError, ApiResponse, asyncHandler,
│   │                           # pagination, audit logging, JWT, mailer
│   ├── docs/
│   │   └── swagger.js         # Hand-written OpenAPI 3.0 spec
│   ├── app.js                 # Express app (middleware + route wiring)
│   └── server.js              # Entry point, graceful shutdown
├── uploads/complaints/         # Uploaded complaint images (git-ignored)
├── .env.example
├── .gitignore
└── package.json
```

---

## Roles & Permissions (RBAC)

| Action                          | Admin | Committee | Resident |
|----------------------------------|:-----:|:---------:|:--------:|
| Manage residents (CRUD)          | ✅    | 👁 view only | own profile only |
| Manage committee members         | ✅    | ❌        | ❌       |
| Create maintenance bills         | ✅    | ❌        | ❌       |
| Record payments                  | ✅    | ❌        | ❌       |
| Approve/reject service requests  | ✅    | complete only (once approved) | ❌ |
| Assign complaints                | ✅    | ❌        | ❌       |
| Update complaint status          | ✅    | if assigned to them | ❌ |
| Create complaints                | ❌    | ❌        | ✅       |
| Publish announcements            | ✅    | only if `canPublishAnnouncement` is true | ❌ |
| View dashboard / reports         | ✅    | limited dashboard | limited dashboard |
| View audit logs                  | ✅    | ❌        | ❌       |

Enforced in code via `authenticate` (JWT) + `authorize(...roles)` /
`authorizeAnnouncementCreation` middleware, and cross-checked in
controllers (e.g. a Resident can only fetch their own bills; a Committee
member can only update complaints assigned to them).

---

## Complaint Workflow

```
Resident creates complaint (PENDING)
        ↓
Admin assigns to a Committee member (ASSIGNED)
        ↓
Committee member updates status (IN_PROGRESS → RESOLVED)
        ↓
Admin/Committee closes it (CLOSED)
```

## Service Request Workflow

```
Resident creates request (PENDING)
        ↓
Admin approves / rejects (APPROVED / REJECTED)
        ↓
Committee marks completed (COMPLETED)
```

---

## API Overview

Base path: `/api/v1`

| Module | Base route |
|---|---|
| Auth | `/auth` — login, logout, refresh-token, forgot/reset/change-password, me |
| Residents | `/residents` |
| Committee | `/committee` |
| Announcements | `/announcements` |
| Complaints | `/complaints` (`POST` accepts `multipart/form-data` with up to 5 `images`) |
| Service Requests | `/services` |
| Bills | `/bills` |
| Payments | `/payments` |
| Dashboard | `/dashboard` (response shape varies by role) |
| Reports | `/reports/monthly-collection`, `/pending-bills`, `/resolved-complaints`, `/active-residents`, `/complaint-statistics` |
| Audit Logs | `/audit-logs` |

Full interactive documentation (request/response schemas, auth) is served
at **`/api-docs`** once the server is running, and the raw spec at
`/api-docs.json` — importable into Postman.

List endpoints support pagination (`?page=1&limit=20`), and most support
`search` and status/category filters (see `/api-docs` for exact params per
endpoint).

### Example: login

```bash
curl -X POST http://localhost:4000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@society.local","password":"ChangeMe123!"}'
```

Response includes an `accessToken` (send as `Authorization: Bearer <token>`
on subsequent requests) and sets an httpOnly `refreshToken` cookie.

---

## Security Measures Implemented

- **JWT auth** with short-lived access tokens (15m) + rotating refresh
  tokens (7d), refresh tokens stored bcrypt-hashed server-side and rotated
  on every use (detects reuse/theft).
- **Password hashing** with bcrypt (cost factor 12).
- **RBAC** enforced at the route and record level.
- **Input validation** on every mutating endpoint via Zod — rejects bad
  emails, malformed phone numbers, negative bill amounts, short passwords,
  etc.
- **Helmet** for secure HTTP headers, **CORS** locked to `FRONTEND_URL`.
- **Rate limiting** — global limiter on `/api/*`, stricter limiter on auth
  endpoints to slow brute-force attempts.
- **File upload safety** — image-only MIME allowlist, 5MB size cap,
  randomized filenames (no path traversal via original filename).
- **Centralized error handling** — no stack traces or internal details
  leak in production responses; Prisma errors are mapped to clean HTTP
  errors.
- **Audit logging** — every significant mutation (create/update/delete
  resident, assign complaint, record payment, etc.) is written to
  `audit_logs` with user, action, module, IP, and timestamp.
- **Least-privilege queries** — list/detail endpoints scope results to the
  caller's own data for Residents and assigned data for Committee members,
  not just at the route-permission level.

---

## Database Schema (summary)

See `prisma/schema.prisma` for the full source of truth. Core tables:

`users` · `residents` · `committee_members` · `announcements` ·
`complaints` · `complaint_images` · `service_requests` ·
`maintenance_bills` · `payments` · `audit_logs`

`users` is the single authentication table (email, hashed password, role);
`residents` and `committee_members` hold profile data and 1:1 to `users`.

---

## Useful Scripts

```bash
npm run dev              # start with nodemon
npm start                 # start (production)
npm run prisma:studio     # visual DB browser
npm run prisma:migrate    # create/apply a new migration
npm run seed               # seed the initial Admin
```

---

## Postman / API Client

Import `http://localhost:4000/api-docs.json` directly into Postman or
Insomnia as an OpenAPI 3.0 collection — it includes all endpoints, request
bodies, and the Bearer auth scheme.
