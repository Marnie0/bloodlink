# Phase 5: Implementation (Source Code & Execution)

**Project:** BloodLink | رابط الحياة\
**Program:** DEPI (Digital Egypt Pioneers Initiative), 2026\
**Track:** Software Development - React Frontend Web Developer\
**Team:** Ibrahim Hassan Anwar, Khaled Atef Salah, Mohammed Eslam Mohammed, Hager Waleed Shaker, Zeyad Mohammed Mohammed, Marawan Hesham Tolba

## Contents

1. [Source Code](#1-source-code)
2. [Version Control & Collaboration](#2-version-control--collaboration)
3. [Deployment & Execution](#3-deployment--execution)

---

## 1. Source Code

The project lives in two GitHub repositories:

| Repository | Contents | Language |
|---|---|---|
| [Marnie0/bloodlink](https://github.com/Marnie0/bloodlink) | React website (`client/`), documentation (`docs/`), combined PDF | JavaScript (JSX) |
| [Marnie0/bloodlink-server](https://github.com/Marnie0/bloodlink-server) | Express REST API, models, tests, demo seed | JavaScript (Node.js, CommonJS) |

The backend started inside the first repository (28 Nov) and moved to its own repository on 30 Nov with its history kept, so each side can be deployed on its own.

### 1.1 Structure

```
client/src/
├── main.jsx               # entry: BrowserRouter > AuthProvider > App
├── App.jsx                # all routes and the page shell
├── index.css              # design tokens (colours, fonts, radius), dark and high-contrast themes
├── components/
│   ├── layout/            # Header, MainNav, BottomTabBar, Footer, UserMenu, NotificationsMenu, ProtectedRoute
│   └── ui/                # Button, Field, Notice, Toast, BottomSheet, EmptyState, TrustBadge, Pager, ...
├── context/               # AuthContext + AuthProvider (session)
├── lib/                   # api.js (fetch wrapper), requestsApi, donationsApi, bloodTypes, useDismiss
└── pages/
    ├── home/  auth/  static/          # public pages
    ├── donor/  requester/             # donor and requester areas
    └── hospital/  admin/              # hospital portal and admin dashboard
```

```
bloodlink-server/
├── app.js  server.js      # Express app (exported for Vercel) and local listener
├── config/                # MongoDB connection (cached), Cloudinary
├── routes/                # one router per area: auth, requests, donations, donor, hospital_portal, hospitals, notifications, stats, dashboard
├── middleware/            # authentication, authorization, partner hospital, uploads, validation, error handler
├── controllers/           # one file per endpoint
├── services/              # notifications, outcome → request completion, uploads, certificates, distance
├── models/                # 9 Mongoose models
├── constants/compat.js    # blood compatibility table
├── tests/api.test.js      # 46 API test cases
└── scripts/seed_demo.js   # demo data for presentations
```

### 1.2 Coding standards & naming conventions

| Area | Rule | Enforced by |
|---|---|---|
| Formatting (client) | Single quotes, 110-character lines, Tailwind classes sorted | Prettier + `prettier-plugin-tailwindcss` (`npm run format`) |
| Linting (client) | ESLint recommended + React Hooks rules + React Refresh | `npm run lint` |
| Formatting (server) | Prettier defaults | `npx prettier --write` |
| Components | PascalCase files and names (`RequestDetailsPage.jsx`, `TrustBadge.jsx`) | Review |
| Hooks | `useXxx` (`useUrgentRequests`, `useRequestProgress`) | React rules |
| Server files | `name.type.js`: `create_request.controller.js`, `request.model.js`, `auth.routes.js` | Convention |
| Constants | UPPER_SNAKE_CASE (`MAX_FILE_MB`, `REST_PERIOD_DAYS`, `CAN_DONATE_TO`) | Convention |
| API | Plural nouns, HTTP verbs, one envelope `{status, message, data}` | Controllers |
| Language | Code and identifiers in English; user-facing text in Arabic; comments explain *why* | Review |

### 1.3 Modular code & reusability

- **Frontend:** a `request()` wrapper in `lib/api.js` adds the base URL, the cookie (`credentials: 'include'`) and JSON handling for the session, donor, requester and admin calls; a few small public and hospital modules (notifications, home widgets, hospital pages) call `fetch('/api/…')` directly. A shared UI kit (`components/ui`) is reused by all pages. Each area has its own provider (`DonorProvider`, `HospitalProvider`, `AdminProvider`) so pages share loaded data without prop drilling. `ProtectedRoute` guards pages by login and role.
- **Backend:** routers only wire middleware to controllers. Shared rules live in one place: the blood compatibility table in `constants/compat.js` is used by accepting and the request page (through `canDonateTo()`) and by the donor list; `applyOutcomeToRequest()` is used by both the hospital check-in and the self-confirm path; `notify()` is the only way the API creates a notification. `Donation.settle()` and `Donation.recordByHospital()` keep the donation state rules inside the model.

### 1.4 Security & error handling

| Concern | Implementation |
|---|---|
| Passwords | bcrypt (cost 10); never returned by the API (`select: false` + removed in `toJSON`) |
| Session | JWT (HS256, 7 days) in an **httpOnly** cookie, `SameSite=Lax`, `Secure` in production; the user and status are re-checked on every request |
| Authorization | `authorize(role)` middleware; partner check for the hospital portal; ownership checks in controllers (only the owner sees donors' phones) |
| Input validation | Required fields, formats (email, Egyptian phone, codes), ranges (units 1–6, future dates), enums; Mongoose `strict: "throw"` refuses unknown fields on the Request, Donation, Hospital and Counter models |
| Files | Size limits (2–5 MB), allowed types, and a check of the file's first bytes (magic bytes) so a renamed file is refused; uploads stay in memory, never on disk |
| Privacy | Patient name never sent to donors; phones only after accepting; certificates stored as **private** Cloudinary files, opened with a 10-minute signed link |
| Abuse | Rate limits on login, signup, status lookup, uploads and hospital applications |
| Race conditions | Atomic conditional update for pledges; unique index (one donation per donor per request); transactions for multi-document changes; optimistic concurrency |
| Errors | One error middleware maps validation (400), duplicates (409), version conflicts (409), file errors (413/415) and unknown errors (500 without details). Express 5 forwards errors from async controllers automatically. |
| Secrets | Only in `.env` (git-ignored); `.env.example` lists the names |

---

## 2. Version Control & Collaboration

### 2.1 Repositories in numbers (9 Dec 2026)

| | bloodlink (client + docs) | bloodlink-server |
|---|---|---|
| Commits on `main` | 80 | 38 |
| Period | 15 Oct – 9 Dec 2026 | 28 Nov – 9 Dec 2026 |
| Merged pull requests | 76 | 37 |
| Merge method | Squash only, branch deleted after merge | Squash only, branch deleted after merge |

**Commits on `main` per member:**

| Member | Client | Server |
|---|---|---|
| Ibrahim Hassan Anwar | 52 | 15 |
| Hager Waleed Shaker | 9 | 11 |
| Marawan Hesham Tolba | 6 | 1 |
| Khaled Atef Salah | 5 | 4 |
| Zeyad Mohammed Mohammed | 5 | 3 |
| Mohammed Eslam Mohammed | 3 | 4 |

Squash merging turns each pull request into one commit, so these numbers count merged pull requests, not the work inside them.

### 2.2 Branching strategy

**Feature branching** on top of a protected-by-convention `main`:

1. Update `main`, create a branch: `feat/…` (feature), `fix/…` (bug), `docs/…`, `chore/…`, `style/…`, or a personal branch per member for their area.
2. Commit small steps, push, open a pull request into `main`.
3. The author checks the result (`npm run lint`, `npm run build`, manual test) and **squash-merges**; GitHub deletes the branch.

```mermaid
gitGraph
  commit id: "docs phases 1-3"
  branch feat/frontend-setup
  commit id: "vite + tailwind + rtl"
  checkout main
  merge feat/frontend-setup id: "#1"
  branch fix/role-guards
  commit id: "role prop"
  checkout main
  merge fix/role-guards id: "#64"
  branch feat/home-urgent-live
  commit id: "urgent card"
  checkout main
  merge feat/home-urgent-live id: "#78"
```

The team agreed on equal ownership: everyone merges their own pull requests and there are no required reviews, so work never waits for one person. GitHub settings enforce squash-only merges and branch clean-up.

### 2.3 Commit history & documentation

Commit titles describe the change in the imperative, often with a type prefix. Real examples:

- `chore: add daisyUI with the BloodLink theme (#6)`
- `fix: footer turns black in high contrast (#23)`
- `feat(hospital): add dashboard and context, fix join submit (#53)`
- `Only admins can open /admin, only hospital accounts can open /hospital (#64)`
- `Let DB connection errors reach the 503 handler (#5)` (server)

Pull requests with larger changes have a description of what changed and how it was tested (for example #4–#11, #37, #50, #51). Many small pull requests carry only the title.

### 2.4 CI/CD

| Part | Status |
|---|---|
| Continuous deployment | ✅ Vercel builds and deploys both projects automatically on every push to `main` |
| Preview builds | ✅ Vercel builds every pushed branch |
| Continuous integration (automatic lint and tests on pull requests) | ⏳ Future feature. Today the author runs `npm run lint` / `npm run build` (client) and `npm test` (server) before merging. |

### 2.5 Timeline

| Month | Main work merged |
|---|---|
| October | Documentation phases 1–3, UI/UX and database design, frontend setup (Vite, React, Tailwind, RTL, design tokens, daisyUI) |
| November | Layout (header, navigation, tab bar, dark and high-contrast modes), all pages with sample data: home, login, signup, donor, requester, donation, hospital, admin. Backend skeleton (28 Nov), moved to its own repository (30 Nov) |
| December | Backend: auth with cookies, requests, donations, donor, hospital portal, notifications, admin dashboard, public stats and lookups. Frontend connected to the real API page by page; demo seed; tests and final documentation |

---

## 3. Deployment & Execution

Installation, requirements, configuration and the run guide are in the [README](../README.md#run-it-locally). The API is documented in [05-api-documentation.md](05-api-documentation.md).

| Item | Link |
|---|---|
| Live website | https://bloodlink-ih18.vercel.app |
| Live API (health check) | https://bloodlink-server-tan.vercel.app/ |
| Client repository | https://github.com/Marnie0/bloodlink |
| Server repository | https://github.com/Marnie0/bloodlink-server |

**Executable / package:** BloodLink is a web application, so there is no `.exe` or `.apk`. The deliverable is the deployed website; `npm run build` produces the static package in `client/dist/`.
