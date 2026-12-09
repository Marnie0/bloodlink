# API Documentation

**Project:** BloodLink | رابط الحياة · **Backend repository:** [github.com/Marnie0/bloodlink-server](https://github.com/Marnie0/bloodlink-server)\
**Base URL (production):** `https://bloodlink-ih18.vercel.app/api` (same origin as the website; Vercel forwards it to `https://bloodlink-server-tan.vercel.app/api`)\
**Base URL (local):** `http://localhost:4000/api`

## Contents

1. [Conventions](#1-conventions)
2. [Authentication](#2-authentication)
3. [Endpoints](#3-endpoints)
4. [Rate limits](#rate-limits)
5. [Errors](#5-errors)
6. [Reference codes and enums](#6-reference-codes-and-enums)

---

## 1. Conventions

- **Format:** JSON in and out. File uploads use `multipart/form-data`.
- **Envelope:** every answer has the same shape:

```json
{ "status": 200, "message": "Request loaded", "data": { } }
```

On errors `data` is `null`. Admin list endpoints add a top-level `pagination` object `{ total, page, limit, totalPages }` (and `statistics` for hospitals).

- **Ids:** documents are returned with `id` (not `_id`), except papers and reports in the admin dashboard (`_id`). Requests can be addressed by their code (`BL-2026-000001`) or their id.
- **Times:** ISO 8601 in UTC, except calendar dates in the donor profile and history (`YYYY-MM-DD`, Cairo date). "Today" for hospitals and donors is computed in Cairo time.
- **Auth column** below: **Public** = no login; **User** = any logged-in, active account; otherwise the role that is required.

## 2. Authentication

- `POST /api/auth/login` sets an **httpOnly cookie** named `token` (JWT, HS256, valid **7 days**, `SameSite=Lax`, `Secure` in production). The browser sends it automatically; there is no `Authorization` header.
- Every protected route loads the user again and refuses accounts that are not `active` (**403** "Your account is pending/banned").
- Roles: `donor`, `requester`, `hospital`, `admin`. One account can have several. Signup gives only `donor` and/or `requester`; hospital accounts come from the hospital application; admins are created by the team.
- Hospital portal routes also require the user to **own an approved partner hospital**.

## 3. Endpoints

### 3.1 Auth: `/api/auth`

| Method | Path | Auth | Body | Success |
|---|---|---|---|---|
| POST | `/auth/register` | Public | `name, email, phone, password (≥ 8), roles[] (donor/requester), governorate, area, terms: true`; `bloodType` if donor; optional `location {lat, lng}`. With a photo: multipart, fields `data` (the JSON above as text) and `avatar` (JPG/PNG ≤ 2 MB) | **201** `{user}` |
| POST | `/auth/login` | Public | `email, password` | **200** `{user}` + cookie |
| POST | `/auth/logout` | Public | – | **200**, cookie cleared |
| GET | `/auth/me` | User | – | **200** `{user}` |

Errors: 400 missing or invalid fields · 401 wrong email or password · 403 account not active · 409 email or phone already used · 413/415 bad photo · 502 photo upload failed.

### 3.2 Public data

| Method | Path | Auth | Query / params | Success `data` |
|---|---|---|---|---|
| GET | `/requests` | Public | `limit` (1–10, default 3), `urgent=1` | Array of open requests `{id (BL-code), bloodType, hospital, area, unitsNeeded, unitsPledged, urgency, neededBy, trust}`, soonest first. Cached 60 s. |
| GET | `/requests/:ref/status` | Public | `ref` = `BL-YYYY-NNNNNN` | `{referenceCode, status, bloodType, units, pledgedUnits, hospital{name}}`. 400 bad code, 404 unknown. |
| GET | `/hospitals` | Public | `scope=approved` (all approved) or default (partners only) | `{hospitals: [{id, name, governorate, area, partner}]}`. Cached 300 s. |
| POST | `/hospitals/applications` | Public | multipart: `hospitalName, licenseNumber, contactName, email, phone, governorate, address, password (≥ 8), terms: "true"`, optional `area`, file `document` (JPG/PNG/WEBP/PDF ≤ 4 MB) | **201** `{id (HP-code), status: "pending"}` |
| GET | `/stats/public` | Public | – | `{donors, verifiedDonors, activeRequests, partnerHospitals, activeByType{A+…O-}}`. Cached 60 s. |

### 3.3 Requests: `/api/requests`

| Method | Path | Auth | Input | Success `data` |
|---|---|---|---|---|
| POST | `/requests` | User | multipart: `hospitalId` (approved hospital), `patientName` (≤ 120), `bloodType`, `units` (1–6), `neededBy` (future date), optional `urgency` (`normal`/`urgent`/`critical`), file `paper` (JPG/PNG/PDF ≤ 4 MB, file bytes checked) | **201** `{request{id, referenceCode, status: "pending", trust: "pending"}, paper{id, status}, hospital{name, area, partner}}` |
| GET | `/requests/mine` | User | – | `{requests: [{id, referenceCode, bloodType, units, pledgedUnits, urgency, neededBy, status, trust, createdAt, hospital{name, area}, awaitingConfirmation}]}` |
| GET | `/requests/:id` | User | `id` = BL-code or id | Request details for the page: status, trust, blood type, `compatibleWithMe`, units, urgency, deadline, reason, department, `hospital{…, partner, bloodBank, hours, location, arrivalSteps}`, `requester{name, relation, phone}`, `myDonation`. Before accepting, the requester's name is shortened and `phone` is `null`. The patient's name is never sent. Pending or rejected requests are visible only to the owner and admins. |
| GET | `/requests/:id/donations` | Owner only | – | `{status, units, pledgedUnits, neededBy, donations: [{id, code, status, createdAt, donor{name, bloodType, phone}, donorConfirmed, requesterConfirmed}]}` (cancelled ones hidden). 403 for anyone else. |

### 3.4 Donations: `/api/donations`

| Method | Path | Auth | Input | Success / rules |
|---|---|---|---|---|
| POST | `/donations` | Donor | `{requestId}` | **201** donation `{id, code (AP-code), status: "pledged", validUntil, …}`; the requester is notified. 400 incompatible blood type · 403 own request · 409 already accepted, closed for you, not open, expired or full. |
| DELETE | `/donations/:id` | The donor | – | **200**, status `cancelled`, unit freed. 409 if no longer pledged. |
| PATCH | `/donations/:id` | The donor or the requester | `{outcome}`: `donated`, `no_show`, `deferred` (donor: only `donated`) | **200** donation. Self-confirm for **non-partner** hospitals only (403 at partners). Both say donated → `donated`; requester says no_show/deferred (and the donor has not said donated) → that outcome; if they disagree it stays pledged. 409 if already closed. |

### 3.5 Donor: `/api/donor` (role donor)

| Method | Path | Input | Success `data` |
|---|---|---|---|
| GET | `/donor/profile` | – | `{id (MB-code), name, bloodType, trust, certificateHospital, certificate{id, status, manualReviewRequested}, donations, lastDonation, eligibleFrom (+56 days), available, area{name, lat, lng}}` |
| PATCH | `/donor/availability` | `{available: true \| false}` (real boolean) | `{available}` |
| GET | `/donor/requests` | `filter`: `all` (default), `urgent`, `verified`, `lt5km`, `today` | `{requests: [{id, requestId, bloodType, hospital{name, area, partner}, distanceKm, locationMatch, unitsNeeded, unitsPledged, trust, urgency, expiresAt}]}`. Approved, not expired, not full, compatible, not your own; within 15 km, or the same governorate when a location is missing; nearest first. |
| GET | `/donor/hospitals` | – | `{hospitals}` (approved, partners first) |
| POST | `/donor/certificate` | multipart: `hospitalId`, `date` (YYYY-MM-DD, not in the future), `aiConsent` (`"true"` required for non-partner hospitals), file `file` (JPG/PNG/PDF ≤ 5 MB) | **201** `{paperId, referenceNumber (BC-code), status: "pending_hospital" \| "needs_review", extracted: null, problems}`. Stored privately; an older pending certificate is replaced. |
| POST | `/donor/certificate/manual-review` | `{paperId}` | `{paperId, manualReviewRequested: true, manualReviewRequestedAt}`; admins are notified |
| GET | `/donor/history` | – | `{donations: [{date, hospital{name, area, partner}, requestId, confirmedBy, outcome}]}` |

### 3.6 Hospital portal: `/api/hospital` (staff of an approved partner hospital)

| Method | Path | Input | Success `data` |
|---|---|---|---|
| GET | `/hospital/today` | – | `{hospital, staff, kpis{waiting, donated, deferred, noShow}, appointments[], pendingPapers}` |
| POST | `/hospital/checkins/scan` | `{code}` (`AP-YYYY-NNNNNN`) | Appointment `{code, status, donor{name, bloodType}, request{referenceCode, bloodType}, validUntil, confirmedAt}`. Read only. 404 not at this hospital · 409 already recorded · 410 expired. |
| POST | `/hospital/checkins/:code/outcome` | `{outcome}`: `donated`, `deferred`, `no_show` | Appointment. Completes the request when enough units are donated; frees the unit for deferred / no-show; notifies the donor for donated and deferred. |
| GET | `/hospital/papers` | – | `{papers: [{id, referenceNumber, kind (request/certificate), nameOnPaper, bloodType, department, units, urgency, requestCode, submittedAt}]}` (oldest first) |
| PATCH | `/hospital/papers/:id/confirm` | optional `{reason}` (≤ 500) | `{id, status, remainingCount}`. A request paper makes the request **approved** with trust **verified**; the owner is notified. |
| PATCH | `/hospital/papers/:id/reject` | optional `{reason}` (≤ 500) | Same; the request becomes **rejected** with the reason. 409 if already reviewed. |

### 3.7 Notifications: `/api/notifications` (User)

| Method | Path | Success `data` |
|---|---|---|
| GET | `/notifications` | `{notifications (latest 20), unread}` |
| PATCH | `/notifications/:id/read` | `{notification}` |
| PATCH | `/notifications/read-all` | `null` |

### 3.8 Admin dashboard: `/api/dashboard` (role admin)

List endpoints accept `search`, `status` (not bans), `page` (default 1) and `limit` (default 10, max 100) and return `pagination`.

| Method | Path | Input | Notes |
|---|---|---|---|
| GET | `/dashboard/overview` | – | Statistics, items needing attention, latest pending papers, recent actions. Two numbers are demo values listed in `demoFields`. |
| GET | `/dashboard/papers` | `search, status, type (blood_request/blood_certificate), page, limit` | Certificates come with a signed link valid 10 minutes |
| GET | `/dashboard/papers/:id` | – | One paper |
| PATCH | `/dashboard/papers/:id` | `{status: approved \| rejected, reviewNote (5–2000)}` | Approving a request paper makes the request **approved** with trust **looks_valid** |
| GET | `/dashboard/reports` | `search, status (open/dismissed/warned/banned), page, limit` | |
| GET | `/dashboard/reports/:id` | – | |
| PATCH | `/dashboard/reports/:id` | `{status: dismissed \| warned \| banned, note (5–2000)}` | Ban sets the user to `banned`; warn and ban are logged as moderation actions. 403 for admin targets. |
| GET | `/dashboard/bans` | `search, page, limit` | Banned accounts |
| PATCH | `/dashboard/users/:id/unban` | `{note (5–2000)}` | Restores the status before the ban |
| GET | `/dashboard/hospitals` | `search, status, page, limit` | Adds `statistics{total, pending, approved}` |
| GET | `/dashboard/hospitals/:id` | – | |
| PATCH | `/dashboard/hospitals/:id` | `{status: approved \| rejected, note (5–2000)}` | Approval activates the owner account and makes the hospital a partner |

### 3.9 Other

| Method | Path | Answer |
|---|---|---|
| GET | `/` | 200 "API RUN SUCCESSFULLY" (health check) |
| any | unknown path | 404 "ROUTE NOT FOUND !" |

## Rate limits

Per IP address. Over the limit the API answers **429** `{status: 429, message, data: null}`.

| Endpoint | Limit |
|---|---|
| `POST /auth/login` | 10 per 15 minutes |
| `POST /auth/register` | 10 per 15 minutes |
| `GET /requests/:ref/status` | 30 per 15 minutes |
| `POST /donor/certificate` | 20 per hour |
| `POST /hospitals/applications` | 20 per hour |

## 5. Errors

| Status | When |
|---|---|
| 400 | Missing or invalid field, invalid JSON, invalid id, wrong file type (papers, letters) |
| 401 | Not logged in, or the session expired |
| 403 | Account not active, wrong role, not the owner, not allowed by a rule |
| 404 | Not found (also used when a record exists but is not yours) |
| 409 | Duplicate (email, phone, license), already reviewed or recorded, request full or closed, record changed meanwhile |
| 410 | Appointment code expired |
| 413 | File too large |
| 415 | Wrong file type (profile photo, certificate) |
| 429 | Rate limit |
| 502 | File storage failed (signup photo, certificate) |
| 503 | Database unavailable |
| 500 | Unexpected error ("INTERNAL SERVER ERROR", no details leaked) |

## 6. Reference codes and enums

| Code | Format | Example |
|---|---|---|
| Member | `MB-YYYY-NNNNNN` | MB-2026-000023 |
| Request | `BL-YYYY-NNNNNN` | BL-2026-000001 |
| Request paper | `PP-YYYY-NNNNNN` | PP-2026-000001 |
| Certificate | `BC-YYYY-NNNNNN` | BC-2026-000001 |
| Appointment | `AP-YYYY-NNNNNN` | AP-2026-000001 |
| Hospital | `HP-NNNN` | HP-0001 |

| Enum | Values |
|---|---|
| Blood types | `A+ A- B+ B- AB+ AB- O+ O-` |
| Urgency | `normal`, `urgent`, `critical` |
| Request status | `pending`, `approved`, `rejected`, `completed` (`cancelled`, `expired` reserved: the API never sets them; the demo seed uses `expired` for one old request) |
| Trust | `pending`, `verified`, `looks_valid`, `needs_review` (donor profile) |
| Donation status | `pledged`, `cancelled`, `donated`, `no_show`, `deferred` |

**Blood compatibility used for matching** (the hospital always decides medically):

| Donor | Can give to |
|---|---|
| O- | everyone |
| O+ | O+, A+, B+, AB+ |
| A- | A-, A+, AB-, AB+ |
| A+ | A+, AB+ |
| B- | B-, B+, AB-, AB+ |
| B+ | B+, AB+ |
| AB- | AB-, AB+ |
| AB+ | AB+ |
