# Technical Documentation

**Project:** BloodLink | رابط الحياة · **Version:** December 2026\
For developers who run, change or deploy the system. Details live in the linked documents.

| Topic | Where |
|---|---|
| Architecture, diagrams, database design | [04-system-analysis-design.md](04-system-analysis-design.md) |
| Every API endpoint | [05-api-documentation.md](05-api-documentation.md) |
| Code structure, standards, version control | [06-implementation.md](06-implementation.md) |
| Tests and known issues | [07-testing-qa.md](07-testing-qa.md) |
| Installation and running | [README](../README.md#run-it-locally) |

---

## 1. System overview

```mermaid
flowchart LR
  U[Browser] -->|HTTPS| FE[React SPA on Vercel]
  FE -->|/api rewrite, cookie| BE[Express API on Vercel]
  BE --> DB[(MongoDB Atlas)]
  BE --> CL[(Cloudinary)]
```

- **Frontend:** React 19 single-page app built by Vite. Routes in `client/src/App.jsx`; the session lives in `AuthProvider` (memory only, restored with `GET /api/auth/me`).
- **Backend:** Express 5 REST API. `app.js` builds the app (exported for Vercel); `server.js` listens locally.
- **Same origin:** the website calls `/api/...`; `client/vercel.json` rewrites it to the backend, and Vite's dev server proxies it locally. Because the browser sees one origin, the httpOnly cookie works without CORS.

## 2. Configuration

Secrets are never committed. Copy the example files and fill in the values.

**Backend (`bloodlink-server/.env`)**

| Name | Purpose |
|---|---|
| `PORT` | Local port (example uses 4000; defaults to 3000) |
| `MONGO_URL` | MongoDB connection string. Must be a **replica set** (Atlas is) because requests and reviews use transactions. |
| `JWT_SECRET` | Secret used to sign session tokens |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | File storage |
| `NODE_ENV` | `production` on Vercel: makes the cookie `Secure` |

**Frontend (`client/.env.local`, optional)**

| Name | Purpose |
|---|---|
| `VITE_API_PROXY_TARGET` | Where the dev server sends `/api` (default `http://localhost:4000`) |
| `VITE_SESSION_API_BASE_URL` | API base used by `lib/api.js` (default `/api`; keep relative on Vercel) |

## 3. Data model summary

Nine MongoDB collections: `users`, `hospitals`, `requests`, `papers`, `donations`, `notifications`, `reports`, `moderationactions`, `counters`. Diagrams and every field are in [Phase 4 §5](04-system-analysis-design.md#5-database-design--data-modeling).

Key rules enforced in the database layer:
- Unique: email, phone, member code, hospital license, reference codes, and one donation per `(request, donor)`.
- Readable codes come from `counters` with an atomic increment: `MB-`, `BL-`, `PP-`, `BC-`, `AP-` (`-YYYY-NNNNNN`) and `HP-NNNN`.
- `Hospital.partner` is recomputed on every save (has an owner and is approved).
- `Donation.settle()` (self-confirm) and `Donation.recordByHospital()` (check-in) hold the outcome rules.

## 4. Security model

| Layer | Mechanism |
|---|---|
| Identity | Email + bcrypt password; JWT (HS256, 7 days) in the httpOnly cookie `token` |
| Account state | Every protected call reloads the user; only `active` accounts pass |
| Roles | `authorize("donor" \| "admin" …)`; hospital portal also needs an approved partner hospital owned by the user |
| Ownership | Controllers check that the caller owns the request or donation |
| Input | Field validation in controllers and middleware, Mongoose validators, `strict: "throw"` on the Request, Donation, Hospital and Counter models, file type by magic bytes, size limits |
| Abuse | Per-IP rate limits on login, signup, status lookup, certificate upload, hospital application |
| Data exposure | Password never serialised; patient name never sent to donors; phones only after accepting; certificates private with 10-minute signed links |
| Errors | Central handler; unknown errors return a generic 500 |

## 5. Operations

| Task | Command (in `bloodlink-server`) | Notes |
|---|---|---|
| Run locally | `npm run dev` | nodemon, port from `.env` |
| Run tests | `npm test` | 46 API test cases on an in-memory MongoDB; needs no `.env` and no internet after the first MongoDB binary download |
| Load demo data | `npm run seed:demo` | Adds 39 demo accounts (`@demo.bloodlink.eg`, password `BloodLink2026`), 9 hospitals, 26 requests, donations, notifications and reports. Running it again replaces the demo data; deadlines are relative to the run time. Uploads 3 sample images to Cloudinary when it is configured. |
| Remove demo data | `npm run seed:demo:clean` | Deletes only demo accounts, demo hospitals and what belongs to them |
| Deploy | Push / merge to `main` | Vercel builds and deploys both projects; every branch gets a preview URL |
| Database indexes | Created by Mongoose on start | If a model's index changes, drop the old index or run `Model.syncIndexes()` once |

**Client** (in `client`): `npm run dev` (Vite, port 5173), `npm run build` (output in `dist/`), `npm run lint`, `npm run format`.

## 6. Limits worth knowing

| Limit | Value | Why |
|---|---|---|
| Request paper | 4 MB | Vercel rejects request bodies above 4.5 MB |
| Hospital letter | 4 MB | Same |
| Certificate | 5 MB | Separate upload path |
| Profile photo | 2 MB, JPG/PNG, cropped 256×256 | Header avatar only |
| Units per request | 1–6 | Product rule (model allows 20) |
| Notifications list | Latest 20 | Bell dropdown |
| Admin page size | Default 10, max 100 | Pagination |
| Donor search radius | 15 km (5 km filter) | Matching rule; governorate when no location |
| Polling | 30 s (bell, request progress) | Until live updates exist |

## 7. Extending the system

- **New endpoint:** add a controller in `controllers/<area>/`, wire it in `routes/<area>/…routes.js` with `authenticate` / `authorize`, answer with `{status, message, data}`, add a test in `tests/api.test.js`.
- **New page:** add the component under `client/src/pages/<area>/`, register the route in `App.jsx` (wrap with `ProtectedRoute role="…"` if needed), call the API through `lib/api.js`.
- **Planned features** and where they plug in are listed in [Phase 4 §13](04-system-analysis-design.md#13-future-features).
