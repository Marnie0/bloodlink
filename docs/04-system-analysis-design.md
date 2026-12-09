# Phase 4: System Analysis & Design

**Project:** BloodLink | رابط الحياة\
**Program:** DEPI (Digital Egypt Pioneers Initiative), 2026\
**Track:** Software Development - React Frontend Web Developer\
**Team:** Ibrahim Hassan Anwar, Khaled Atef Salah, Mohammed Eslam Mohammed, Hager Waleed Shaker, Zeyad Mohammed Mohammed, Marawan Hesham Tolba\
**Deadline:** 6 Nov 2026 (this version describes the system as built, December 2026)

## Contents

1. [Problem Statement & Objectives](#1-problem-statement--objectives)
2. [Use Case Diagram & Descriptions](#2-use-case-diagram--descriptions)
3. [Functional & Non-functional Requirements (as built)](#3-functional--non-functional-requirements-as-built)
4. [Software Architecture](#4-software-architecture)
5. [Database Design & Data Modeling](#5-database-design--data-modeling)
6. [Data Flow Diagrams](#6-data-flow-diagrams)
7. [Sequence Diagrams](#7-sequence-diagrams)
8. [Activity Diagram](#8-activity-diagram)
9. [State Diagrams](#9-state-diagrams)
10. [Class Diagram](#10-class-diagram)
11. [UI/UX Design & Prototyping](#11-uiux-design--prototyping)
12. [System Deployment & Integration](#12-system-deployment--integration)
13. [Future Features](#13-future-features)

---

## 1. Problem Statement & Objectives

**Problem.** When a patient in Egypt needs blood, the family posts "blood type X needed" on Facebook and WhatsApp. The posts can be fake or out of date, they reach people with the wrong blood type or who live far away, and they publish the family's phone number to everyone.

**Solution.** BloodLink is an Arabic, mobile-first website. Every request carries an official hospital paper. Donors see only requests their blood type can help, close to them. Phone numbers are shared only after a donor accepts, and donor and requester meet only at the hospital, which makes every medical decision. No money is involved.

| # | Objective | How the built system meets it |
|---|---|---|
| O1 | Only real requests reach donors | A request cannot be created without a paper; it stays hidden until the hospital (partner) or an admin (other hospitals) approves it |
| O2 | Only useful donors see a request | Blood compatibility table + distance (≤ 15 km) or same governorate |
| O3 | Protect privacy | Patient name never sent to donors; phones shown only after accepting; certificates stored privately |
| O4 | Show how much to trust a request | Trust badge on every request: **Verified**, **Paper looks valid**, **Pending** |
| O5 | Record what really happened | Partner hospitals record the outcome with the appointment code; elsewhere donor and requester both confirm |
| O6 | Keep the platform clean | Admin dashboard: papers, hospital applications, reports, bans, with an audit log |

---

## 2. Use Case Diagram & Descriptions

### 2.1 Actors

| Actor | Who | How they get an account |
|---|---|---|
| Visitor | Anyone, not logged in | – |
| Donor | Volunteer who gives blood | Signup (role donor) |
| Requester | Patient's family or friend | Signup (role requester); one account can be donor and requester |
| Hospital staff | Blood bank of a **partner** hospital | Hospital application, approved by an admin |
| Admin | BloodLink moderation team | Created by the team (not through signup) |

### 2.2 Use case diagram

```mermaid
flowchart LR
  V([Visitor]):::actor
  D([Donor]):::actor
  R([Requester]):::actor
  H([Hospital staff]):::actor
  A([Admin]):::actor

  subgraph BloodLink
    UC1(Sign up / log in)
    UC2(Look up a request by its code)
    UC3(Apply as a partner hospital)
    UC4(Upload blood-type certificate)
    UC5(Browse nearby compatible requests)
    UC6(Accept / cancel a request)
    UC7(Create a request with a hospital paper)
    UC8(Follow request progress)
    UC9(Confirm a donation - non-partner)
    UC10(Confirm or reject papers)
    UC11(Check in a donor with the appointment code)
    UC12(Review papers)
    UC13(Approve hospitals)
    UC14(Handle reports and bans)
    UC15(Read notifications)
  end

  V --- UC1 & UC2 & UC3
  D --- UC4 & UC5 & UC6 & UC9 & UC15
  R --- UC7 & UC8 & UC9 & UC15
  H --- UC10 & UC11
  A --- UC12 & UC13 & UC14
  classDef actor fill:#0e2a47,color:#fff,stroke:#0e2a47
```

### 2.3 Use case descriptions (as built)

| ID | Use case | Actor | Main flow | Alternatives / rules |
|---|---|---|---|---|
| UC-01 | Create a blood request | Requester | 4-step form: details → hospital + paper → review → declaration and send. The request is saved as **pending** with a `BL-YYYY-NNNNNN` code and the paper as `PP-YYYY-NNNNNN`. | No paper → refused. Units 1–6. Deadline must be in the future. Hospital must be approved. |
| UC-02 | Approve the paper | Partner hospital / Admin | Partner request: the hospital confirms → **approved**, trust **Verified**, requester notified. Other hospital: an admin approves → **approved**, trust **Paper looks valid**. | Rejected → request **rejected** with the reason. A paper can be reviewed only once (409). |
| UC-03 | Accept a request | Donor | The donor sees approved, compatible requests within 15 km (or in the same governorate), opens one and accepts. A donation is created with an appointment code `AP-YYYY-NNNNNN`; the requester is notified and the donor now sees the requester's phone. | Incompatible → 400. Own request → 403. Full, expired or not open → 409. Cancelling frees the unit. |
| UC-04 | Record a donation (partner) | Hospital staff | Staff type or scan the appointment code, see the donor, record **Donated**, **Deferred** or **No-show**. Donated by the hospital makes the donor **Verified**. | Wrong hospital → 404. Expired → 410. Already recorded → 409. No-show / deferred frees the unit. |
| UC-05 | Confirm a donation (non-partner) | Donor + Requester | The donor says "I donated"; the requester confirms donated, no-show or deferred. Both "donated" → **donated** (`self_confirmed`); no-show/deferred applies only if the donor did not say donated, otherwise it stays pledged. | Not allowed at partner hospitals (403). A donor can only say "donated". |
| UC-06 | Complete a request | System | When donated donations equal the needed units, the request becomes **completed**. | – |
| UC-07 | Apply as a partner hospital | Visitor | Form + official letter → a pending account and hospital (`HP-NNNN`). The admin approves → the account becomes active and the hospital a partner. | Pending accounts cannot log in. Rejected stays pending. |
| UC-08 | Handle a report | Admin | Open report → dismiss, warn or ban (note of 5+ characters). Warn and ban are logged as moderation actions. | Admins cannot be banned. Unban restores the previous status. |

---

## 3. Functional & Non-functional Requirements (as built)

The full list is in [Phase 3](03-requirements.md). This table records what was delivered. **Future** items were moved to [Future Features](#13-future-features) because of the deadline.

### 3.1 Functional

| ID | Requirement (short) | Status | Notes |
|---|---|---|---|
| FR-01 | Register and log in | ✅ Built | Log in with **email** + password |
| FR-02 | Four roles, donor + requester together | ✅ Built | Hospital via application, admin by the team |
| FR-03 | Accept terms at signup | ✅ Built | `termsAcceptedAt` stored |
| FR-04 | Hospital accounts wait for admin approval | ✅ Built | |
| FR-05 | Donor uploads a blood-type certificate | ✅ Built | Private file, 5 MB |
| FR-06 | Paper required before a request is published | ✅ Built | 4 MB (Vercel body limit) |
| FR-07 | Partner hospital confirms → Verified | ✅ Built | |
| FR-08 | Other hospitals → Paper looks valid | 🔄 Changed | An **admin** reviews the paper (AI check is a future feature) |
| FR-09 | AI checks the paper | ⏳ Future | |
| FR-10 | Fixed badge text | ✅ Built | |
| FR-11 | Papers never shown to other users | ✅ Built | Only the admin sees papers; certificates are private files |
| FR-12 | Matching by compatibility and distance | 🟡 Partly | Compatibility + distance/governorate; availability and rest period not used in the list |
| FR-13 | Notifications in waves (5 km, 15 km) | ⏳ Future | Function written, not connected |
| FR-14 | Push notifications + list | 🟡 Partly | List + in-app bell (polls every 30 s); browser push is future |
| FR-15 | Requests expire after the deadline | ✅ Built | Computed from `neededBy` (hidden, cannot be accepted) |
| FR-16 | Accept or decline | 🟡 Partly | Accept and cancel are saved; decline only hides it on screen |
| FR-17 | Phones only after accepting | ✅ Built | |
| FR-18 | Live pledge count | 🟡 Partly | Refreshes every 30 s |
| FR-19 | QR at partner hospitals | 🟡 Partly | Appointment code typed or scanned by a USB scanner; QR image is future |
| FR-20 | Self-confirm at non-partner hospitals | ✅ Built | |
| FR-21 | Pause after a donation | 🟡 Partly | "Eligible from" date shown (56 days); not enforced |
| FR-22 | Report button | 🟡 Partly | Admin side built; sending a report is future |
| FR-23 | Admin: papers, reports, bans | ✅ Built | Plus hospital approval and unban |
| FR-24 | Admin key numbers | 🟡 Partly | Two numbers are demo values (marked in the API) |
| FR-25 | English version | ⏳ Future | |
| FR-26 | Map view | ⏳ Future | Google Maps directions link only |
| FR-27 | WhatsApp share card | ✅ Built | |
| FR-28 | Donation history and charts | 🟡 Partly | History + CSV download; charts future |
| FR-29 | SMS, blood stock | ⏳ Future | |

### 3.2 Non-functional

| ID | Requirement (short) | Status | Evidence |
|---|---|---|---|
| NFR-04 | bcrypt passwords, JWT in httpOnly cookie | ✅ | bcryptjs cost 10; HS256, 7 days, `sameSite=lax`, `secure` in production |
| NFR-05 | Server-side validation, rate limits | ✅ | Manual validators + Mongoose + file magic bytes; 5 rate limiters ([API](05-api-documentation.md#rate-limits)) |
| NFR-06 | No secrets in the repo | ✅ | `.env` ignored, `.env.example` committed |
| NFR-07 | Privacy rules, consent | ✅ | Consent checkboxes before upload |
| NFR-09 | Arabic, RTL, phones from 360 px | ✅ | `lang="ar" dir="rtl"`, bottom tab bar on phones |
| NFR-11 | Accessibility | ✅ | Focus ring, high-contrast mode, reduced motion, ARIA ([§11](#113-uiux-guidelines)) |
| NFR-14 | Maintainability | 🔄 | Backend in **JavaScript** (not TypeScript); ESLint + Prettier on the client |
| NFR-15 | Automated tests | 🟡 | 46 API test cases cover the core flows ([Phase 6](07-testing-qa.md)); coverage not measured |
| NFR-16 | Docker | ⏳ Future | Runs with `npm` locally; deployed on Vercel |
| NFR-17 | $0 cost | ✅ | Vercel, MongoDB Atlas, Cloudinary free tiers |
| NFR-01/02/10/12 | Speed, uptime, usability timing | Measured in [Phase 6](07-testing-qa.md#5-performance-and-availability-checks) | |
| NFR-08/13 | AI rules | N/A | No AI yet |

---

## 4. Software Architecture

**Style:** a client–server web application. The frontend is a single-page app (React). The backend is a **REST API** (Express) organised in layers, close to MVC without views: **routes → middleware → controllers → services → models**.

```mermaid
flowchart LR
  subgraph Browser["Browser (phone or desktop)"]
    SPA["React 19 SPA<br/>Arabic RTL, Tailwind v4 + daisyUI"]
  end
  subgraph VercelFE["Vercel: bloodlink-ih18.vercel.app"]
    Static["Static files (Vite build)"]
    Rewrite["Rewrite /api/* → backend"]
  end
  subgraph VercelBE["Vercel: bloodlink-server-tan.vercel.app"]
    API["Express 5 REST API<br/>routes → middleware → controllers → services → models"]
  end
  DB[("MongoDB Atlas<br/>replica set")]
  CDN[("Cloudinary<br/>papers, certificates, photos")]

  SPA -- "HTML/JS/CSS" --> Static
  SPA -- "fetch /api/... (same origin, cookie)" --> Rewrite --> API
  API -- "Mongoose" --> DB
  API -- "upload / signed links" --> CDN
  SPA -- "images" --> CDN
```

| Layer | Folder | Responsibility |
|---|---|---|
| Routes | `routes/` | URL + HTTP method → middleware chain → controller |
| Middleware | `middleware/` | Authentication (JWT cookie), role checks, partner check, file uploads (multer), input validation, central error handler |
| Controllers | `controllers/` | One file per endpoint: read input, apply the rules, answer `{status, message, data}` |
| Services | `services/` | Shared logic: notifications, request completion, Cloudinary uploads, certificate links, distance |
| Models | `models/` | Mongoose schemas, validation, code generators, state helpers |

**Why the API is on the same origin:** the frontend calls `/api/...` and Vercel rewrites it to the backend. The browser sees one site, so the httpOnly cookie works without CORS.

---

## 5. Database Design & Data Modeling

MongoDB (document database) through Mongoose. Nine collections.

### 5.1 ER diagram

```mermaid
erDiagram
  USER ||--o{ REQUEST : "creates"
  USER ||--o{ DONATION : "donates in"
  USER ||--o{ PAPER : "uploads"
  USER ||--o{ NOTIFICATION : "receives"
  USER |o--o| HOSPITAL : "owns (staff)"
  USER ||--o{ REPORT : "is reported / reports"
  USER ||--o{ MODERATION_ACTION : "is target of"
  HOSPITAL ||--o{ REQUEST : "receives"
  HOSPITAL ||--o{ PAPER : "issued"
  HOSPITAL ||--o{ DONATION : "hosts"
  REQUEST ||--o{ DONATION : "gets"
  REQUEST ||--|| PAPER : "proved by"
  REQUEST |o--o{ REPORT : "about"
  REPORT |o--o{ MODERATION_ACTION : "leads to"

  USER {
    ObjectId _id PK
    string memberCode UK "MB-YYYY-NNNNNN"
    string email UK
    string phone UK
    string password "bcrypt, hidden"
    string[] roles "donor requester hospital admin"
    string bloodType "required for donors"
    string governorate
    string area
    Point location "2dsphere"
    boolean available
    string status "active pending banned"
  }
  HOSPITAL {
    ObjectId _id PK
    string referenceCode UK "HP-NNNN"
    ObjectId ownerId FK,UK "staff user who applied"
    string name
    string governorate
    string area
    string license UK
    string status "pending approved rejected"
    boolean partner "owner and approved"
    Point location "2dsphere"
  }
  REQUEST {
    ObjectId _id PK
    string referenceCode UK "BL-YYYY-NNNNNN"
    ObjectId requesterId FK
    ObjectId hospitalId FK
    string patientName
    string bloodType
    int units "1-20, API 1-6"
    int pledgedUnits
    string urgency "normal urgent critical"
    date neededBy
    string status
    string trust "pending verified looks_valid needs_review"
  }
  PAPER {
    ObjectId _id PK
    string referenceNumber UK "PP- or BC-"
    ObjectId owner FK
    ObjectId hospital FK
    ObjectId request FK "request papers only"
    string documentType "blood_request blood_certificate"
    string documentUrl
    string status "pending approved rejected"
  }
  DONATION {
    ObjectId _id PK
    string code UK "AP-YYYY-NNNNNN"
    ObjectId requestId FK
    ObjectId donorId FK
    ObjectId hospitalId FK
    string status "pledged cancelled donated no_show deferred"
    string confirmedBy "hospital self_confirmed"
    date validUntil
  }
  NOTIFICATION {
    ObjectId _id PK
    ObjectId userId FK
    string text
    string link
    boolean read
  }
  REPORT {
    ObjectId _id PK
    string referenceCode UK
    ObjectId userId FK "reported user"
    ObjectId reporterId FK
    ObjectId requestId FK
    string category "money misinformation abuse other"
    string status "open dismissed warned banned"
  }
  MODERATION_ACTION {
    ObjectId _id PK
    ObjectId userId FK
    ObjectId reportId FK
    string action "warn ban unban"
    string previousStatus
    string newStatus
  }
  COUNTER {
    string _id PK "e.g. request-2026"
    int seq
  }
```

### 5.2 Logical schema

All collections have `createdAt` and `updatedAt` (Mongoose timestamps). PK = `_id` (ObjectId) unless stated.

**users**

| Field | Type | Rules |
|---|---|---|
| name | String | required |
| memberCode | String | unique, generated `MB-YYYY-NNNNNN` |
| email | String | required, unique, lower-case, email format |
| phone | String | required, unique, Egyptian mobile `01[0125]` + 8 digits |
| password | String | required, bcrypt hash, never returned |
| roles | [String] | at least one of `donor`, `requester`, `hospital`, `admin` |
| bloodType | String | one of 8 types; required if donor |
| governorate, area | String | required |
| location | GeoJSON Point | optional, `[lng, lat]` |
| termsAcceptedAt | Date | required |
| avatarUrl | String | optional (Cloudinary) |
| available | Boolean | default true (donor pause switch) |
| status | String | `active` (default), `pending`, `banned` |
| moderationNote, moderatedBy, moderatedAt | String, FK users, Date | set by admin actions |

**hospitals**

| Field | Type | Rules |
|---|---|---|
| referenceCode | String | unique, generated `HP-NNNN` |
| ownerId | FK users | unique; the staff account that applied (partner = has an owner and is approved) |
| name, governorate, area, address | String | required |
| contact, email, phone, license, documentUrl | String | required when `ownerId` is set; license unique |
| status | String | `pending`, `approved`, `rejected` |
| partner | Boolean | computed: has owner **and** approved |
| bloodBank, hours {open, close}, arrivalSteps[≤6] | | shown to donors at partner hospitals |
| location | GeoJSON Point | |
| reviewedBy, reviewedAt, note | | admin review |

**requests**

| Field | Type | Rules |
|---|---|---|
| referenceCode | String | unique, generated `BL-YYYY-NNNNNN` |
| requesterId | FK users | required |
| hospitalId | FK hospitals | required, hospital must be approved |
| patientName | String | required, ≤ 120, never sent to donors |
| bloodType | String | required |
| units | Integer | 1–6 (API), default 1 |
| pledgedUnits | Integer | changed atomically (`$inc`) |
| urgency | String | `normal`, `urgent`, `critical` |
| neededBy | Date | required, in the future |
| governorate, area | String | copied from the hospital |
| status | String | `pending`, `approved`, `rejected`, `completed` (+ `cancelled`, `expired` reserved) |
| trust | String | `pending`, `verified`, `looks_valid`, `needs_review` (reserved) |
| reason, department, relation | String | shown on the request page |

**papers**

| Field | Type | Rules |
|---|---|---|
| referenceNumber | String | unique: `PP-YYYY-NNNNNN` (request) or `BC-YYYY-NNNNNN` (certificate) |
| owner | FK users | required |
| hospital | FK hospitals | required |
| request | FK requests | request papers only |
| documentType | String | `blood_request`, `blood_certificate` |
| documentUrl, documentPublicId, documentFormat | String | Cloudinary file |
| bloodType | String | required |
| status | String | `pending`, `approved`, `rejected` |
| reviewReason / reviewNote, reviewedBy, reviewedAt | | hospital / admin review |
| certificateDate, aiConsent, manualReviewRequested | | certificates |

**donations**

| Field | Type | Rules |
|---|---|---|
| code | String | unique, generated `AP-YYYY-NNNNNN` (appointment code) |
| requestId, donorId, hospitalId | FK | required, cannot change; `(requestId, donorId)` unique |
| validUntil | Date | the request deadline |
| status | String | `pledged`, `cancelled`, `donated`, `no_show`, `deferred` |
| donorConfirmed, requesterConfirmed | String | self-confirm answers |
| confirmedBy, confirmedAt | String, Date | `hospital` or `self_confirmed` |

**notifications** (`userId`, `text` ≤ 300, `link`, `read`) · **reports** (`userId`, `reporterId`, `requestId`, `subject`, `category`, `priority`, `details`, `status`, review fields) · **moderationactions** (`userId`, `reportId`, `action`, `note`, `reviewedBy`, `previousStatus`, `newStatus`) · **counters** (`_id` = key, `seq`).

### 5.3 Physical schema

| Collection | Indexes |
|---|---|
| users | `email` unique · `phone` unique · `memberCode` unique sparse · `location` 2dsphere |
| hospitals | `referenceCode`, `ownerId`, `license` unique sparse · `{status, createdAt}` · `location` 2dsphere |
| requests | `referenceCode` unique sparse · `{status, createdAt}` |
| papers | `referenceNumber` unique |
| donations | `code` unique sparse · **`{requestId, donorId}` unique** (one donation per donor per request) |
| notifications | `{userId, createdAt}` |
| reports | `referenceCode` unique sparse |

- **Readable codes** come from one `counters` collection (`member-2026`, `request-2026`, `paper-2026`, `certificate-2026`, `donation-2026`, `hospital`) with an atomic `$inc`, so two users never get the same number.
- **Transactions:** creating a request (request + paper) and every review (paper + request, hospital + owner, report + user + log) run in a MongoDB transaction, so they are saved together or not at all. This needs a replica set (MongoDB Atlas).
- **Concurrency:** `pledgedUnits` is increased with one conditional update (`pledgedUnits < units`), so two donors cannot take the last unit. Requests, donations and hospitals use optimistic concurrency (version check).
- **Files** are not stored in MongoDB: Cloudinary keeps them, the database keeps the URL (certificates are private and opened with a 10-minute signed link).

### 5.4 Normalization considerations

- Data is mostly **normalized by reference**: requests, papers and donations point to users and hospitals by id, so names and phones live in one place.
- **Deliberate copies** for speed and history: `Request.governorate/area` (copied from the hospital for filtering) and `Donation.hospitalId` (copied from the request so the hospital portal finds its appointments with one query).
- `Donation` is the **associative entity** between donors and requests (many-to-many), with its own data (status, code, confirmations).
- `partner` is a **derived** field kept in sync by a model hook (owner + approved), so it can be indexed and filtered.

---

## 6. Data Flow Diagrams

### 6.1 Context level (level 0)

```mermaid
flowchart LR
  R[Requester] -- "request details, hospital paper, confirmations" --> S((BloodLink))
  S -- "request status, donors' phones, notifications" --> R
  D[Donor] -- "signup, certificate, accept/cancel, 'I donated'" --> S
  S -- "nearby compatible requests, requester phone, appointment code" --> D
  H[Partner hospital] -- "paper decisions, check-in outcomes" --> S
  S -- "papers to confirm, today's appointments" --> H
  A[Admin] -- "paper, hospital and report decisions" --> S
  S -- "queues, statistics" --> A
  S <-- "files, signed links" --> C[(Cloudinary)]
```

### 6.2 Level 1

```mermaid
flowchart TB
  R[Requester]; D[Donor]; H[Hospital staff]; A[Admin]
  P1((1. Accounts<br/>& sessions)); P2((2. Requests<br/>& papers)); P3((3. Matching<br/>& donations))
  P4((4. Hospital<br/>portal)); P5((5. Moderation)); P6((6. Notifications))
  DS1[(users)]; DS2[(requests)]; DS3[(papers)]; DS4[(donations)]; DS5[(hospitals)]; DS6[(notifications)]; DS7[(reports + log)]

  R & D --> P1 <--> DS1
  R -- "details + paper" --> P2 --> DS2 & DS3
  P2 --> DS5
  D -- "accept / cancel" --> P3 <--> DS4
  P3 <--> DS2
  H -- "confirm paper, outcome" --> P4 --> DS3 & DS2 & DS4
  A -- "decisions" --> P5 --> DS3 & DS5 & DS1 & DS7
  P2 & P3 & P4 --> P6 --> DS6
  DS6 -- "bell (every 30 s)" --> R & D
```

---

## 7. Sequence Diagrams

### 7.1 Log in and restore the session

```mermaid
sequenceDiagram
  actor U as User
  participant FE as React app
  participant API as Express API
  participant DB as MongoDB
  U->>FE: email + password
  FE->>API: POST /api/auth/login
  API->>DB: find user (with password hash)
  API->>API: bcrypt.compare, status must be active
  API-->>FE: 200 {user} + Set-Cookie token (httpOnly, 7 days)
  Note over FE: Later, on page reload
  FE->>API: GET /api/auth/me (cookie sent automatically)
  API->>API: verify JWT, load user, check status
  API-->>FE: 200 {user} → AuthProvider keeps it in memory
```

### 7.2 Create a request and confirm its paper (partner hospital)

```mermaid
sequenceDiagram
  actor R as Requester
  participant FE as React app
  participant API as Express API
  participant CL as Cloudinary
  participant DB as MongoDB
  actor H as Hospital staff
  R->>FE: 4-step form + paper file
  FE->>API: POST /api/requests (multipart)
  API->>API: validate fields, check file bytes (JPG/PNG/PDF)
  API->>CL: upload paper
  API->>DB: transaction: create Request (pending) + Paper (pending)
  API-->>FE: 201 {BL-code}
  H->>API: GET /api/hospital/papers
  H->>API: PATCH /api/hospital/papers/:id/confirm
  API->>DB: transaction: paper approved, request approved + trust verified
  API->>DB: notification for the requester
  API-->>H: 200
```

### 7.3 Accept a request and record the donation

```mermaid
sequenceDiagram
  actor D as Donor
  participant API as Express API
  participant DB as MongoDB
  actor H as Hospital staff
  D->>API: GET /api/donor/requests
  API->>DB: approved, not expired, not full, compatible, ≤15 km
  API-->>D: list sorted by distance
  D->>API: POST /api/donations {requestId}
  API->>DB: atomic pledgedUnits +1 if still < units
  API->>DB: Donation (pledged, AP-code) + notify requester
  API-->>D: 201 {AP-code}, requester phone now visible
  Note over D,H: Donor goes to the hospital with the code
  H->>API: POST /api/hospital/checkins/scan {code}
  API-->>H: appointment (donor name, blood type)
  H->>API: POST /api/hospital/checkins/:code/outcome {donated}
  API->>DB: donation donated (confirmedBy hospital)
  API->>DB: if donated count = units → request completed
  API->>DB: notify donor
  API-->>H: 200
```

### 7.4 Self-confirm at a non-partner hospital

```mermaid
sequenceDiagram
  actor D as Donor
  actor R as Requester
  participant API as Express API
  D->>API: PATCH /api/donations/:id {donated}
  API-->>D: still pledged (waiting for the requester)
  R->>API: PATCH /api/donations/:id {donated | no_show | deferred}
  API->>API: settle(): both donated → donated, requester no_show/deferred (donor did not say donated) → that outcome
  API-->>R: 200 (confirmedBy self_confirmed)
```

---

## 8. Activity Diagram

The life of a blood request, from the form to the end.

```mermaid
flowchart TD
  S([Requester opens 'New request']) --> F[Fill details, choose hospital, upload paper]
  F --> V{Valid?}
  V -- No --> F
  V -- Yes --> P[Request saved as PENDING]
  P --> HP{Partner hospital?}
  HP -- Yes --> HR{Hospital confirms?}
  HP -- No --> AR{Admin approves?}
  HR -- Yes --> AV[APPROVED · Verified]
  AR -- Yes --> AL[APPROVED · Paper looks valid]
  HR -- No --> RJ([REJECTED, requester sees the reason])
  AR -- No --> RJ
  AV & AL --> L[Shown to compatible donors nearby]
  L --> AC{Donor accepts?}
  AC -- No, deadline passes --> EX([Hidden as expired])
  AC -- Yes --> M[Donor and requester meet at the hospital]
  M --> O{Who records it?}
  O -- Partner --> HO[Staff enter code → donated / deferred / no-show]
  O -- Non-partner --> SC[Donor and requester confirm]
  HO & SC --> U{Donated units = needed units?}
  U -- No --> L
  U -- Yes --> C([COMPLETED])
```

---

## 9. State Diagrams

### 9.1 Request

```mermaid
stateDiagram-v2
  [*] --> pending: requester sends form + paper
  pending --> approved: hospital confirms (Verified) / admin approves (Paper looks valid)
  pending --> rejected: paper rejected
  approved --> completed: donated units = units
  approved --> expired: reserved, never set by the API
  rejected --> [*]
  completed --> [*]
  expired --> [*]
```

### 9.2 Donation (appointment)

```mermaid
stateDiagram-v2
  [*] --> pledged: donor accepts (AP-code)
  pledged --> cancelled: donor cancels (unit freed)
  cancelled --> pledged: donor accepts again
  pledged --> donated: hospital records / both confirm
  pledged --> deferred: hospital or requester (unit freed)
  pledged --> no_show: hospital or requester (unit freed)
  donated --> [*]
  deferred --> [*]
  no_show --> [*]
```

### 9.3 Paper

```mermaid
stateDiagram-v2
  [*] --> pending: uploaded
  pending --> approved: partner hospital or admin
  pending --> rejected: partner hospital or admin, with a reason
  pending --> [*]: donor uploads a newer certificate (old one deleted)
  approved --> [*]
  rejected --> [*]
```

### 9.4 Hospital application and account

```mermaid
stateDiagram-v2
  state "Hospital" as Hs {
    [*] --> h_pending: application sent
    h_pending --> h_approved: admin approves (becomes partner)
    h_pending --> h_rejected: admin rejects
  }
  state "User account" as Us {
    [*] --> active: signup
    [*] --> pending: hospital application
    pending --> active: hospital approved
    active --> banned: admin bans after a report
    pending --> banned
    banned --> active: admin unbans (previous status)
    banned --> pending: unban, hospital not approved
  }
```

---

## 10. Class Diagram

The Mongoose models as classes (fields shortened; see §5.2 for all fields).

```mermaid
classDiagram
  class User {
    +String memberCode
    +String name
    +String email
    +String phone
    -String password
    +String[] roles
    +String bloodType
    +Point location
    +Boolean available
    +String status
    +preValidate() memberCode
  }
  class Hospital {
    +String referenceCode
    +ObjectId ownerId
    +String name
    +String status
    +Boolean partner
    +ArrivalStep[] arrivalSteps
    +preValidate() code, partner
  }
  class Request {
    +String referenceCode
    +String patientName
    +String bloodType
    +Number units
    +Number pledgedUnits
    +String urgency
    +Date neededBy
    +String status
    +String trust
    +preValidate() code, area
  }
  class Paper {
    +String referenceNumber
    +String documentType
    +String documentUrl
    +String status
  }
  class Donation {
    +String code
    +String status
    +String donorConfirmed
    +String requesterConfirmed
    +String confirmedBy
    +STATUSES$
    +OUTCOMES$
    +HOLDS_UNIT$
    +settle() Boolean
    +recordByHospital(outcome) Boolean
  }
  class Notification {
    +String text
    +String link
    +Boolean read
  }
  class Report {
    +String subject
    +String category
    +String status
  }
  class ModerationAction {
    +String action
    +String previousStatus
    +String newStatus
  }
  class Counter {
    +String _id
    +Number seq
    +next(key)$ Number
  }
  User "1" --> "*" Request : creates
  User "0..1" --> "0..1" Hospital : owns
  Hospital "1" --> "*" Request : receives
  Request "1" --> "*" Donation : gets
  User "1" --> "*" Donation : donor
  Request "1" --> "1" Paper : proved by
  User "1" --> "*" Paper : uploads
  User "1" --> "*" Notification
  Report "*" --> "1" User : about
  ModerationAction "*" --> "1" User : target
  Request ..> Counter : uses
  Donation ..> Counter : uses
```

---

## 11. UI/UX Design & Prototyping

### 11.1 Wireframes and mockups

The design went through seven HTML prototypes in October (kept outside the repo). The seventh, the "DevKit" design, became the real interface. Below are screens of the **built** website with demo data. All pictures are in `docs/img/ui/`.

| Screen | Picture |
|---|---|
| Home (visitor) | ![Home](img/ui/home.jpg) |
| Home on a phone | ![Mobile home](img/ui/mobile-home.jpg) |
| Nearby requests (donor) | ![Nearby requests](img/ui/donor-requests.jpg) |
| Request details (donor) | ![Request details](img/ui/request-details.jpg) |
| New request, step 1 | ![New request](img/ui/new-request.jpg) |
| Request progress (requester) | ![Request progress](img/ui/request-progress.jpg) |
| Hospital portal: today | ![Hospital dashboard](img/ui/hospital-dashboard.jpg) |
| Admin dashboard | ![Admin dashboard](img/ui/admin-dashboard.jpg) |

More screens (login, signup, certificate, history, my requests, papers, reports, hospitals, terms, 404, notifications) are in the [User Manual](08-user-manual.md).

### 11.2 Information architecture

| Area | Pages | Who |
|---|---|---|
| Public | Home, Login, Signup, Hospital application, Terms, 404 | Everyone |
| Donor | Nearby requests, Request details, Certificate, Donation history | Logged in (donor role for actions) |
| Requester | New request (4 steps), My requests, Request progress, Confirm donation | Logged in |
| Hospital portal | Today (check-in), Papers to confirm | Hospital staff of a partner |
| Admin | Dashboard, Papers, Reports & bans, Hospitals | Admin |

### 11.3 UI/UX guidelines

**Look:** a calm "government service" style (service codes like `SRV-01`, a navy bar, a rules strip), because people trust official-looking services with medical matters.

**Colours** (Tailwind v4 tokens in `client/src/index.css`, daisyUI theme `bloodlink`):

| Token | Light | Dark | Use |
|---|---|---|---|
| navy | `#0e2a47` | `#173b60` | Header band, headings |
| crimson | `#b3163e` | `#ff5a77` | Main action (request blood), urgent |
| teal | `#0b5e68` | `#127a86` | Gradients, accents |
| gold | `#a9842f` | – | Decoration only (nav border) |
| ok / warn / info | `#1d6b3a` / `#865600` / `#174e86` | lighter | Status badges |
| canvas / surface | `#f2f5f8` / `#ffffff` | `#0a131d` / `#111e2b` | Backgrounds |
| focus | `#f2b705` | same | Keyboard focus ring |

**Typography:** headings in **Cairo** (600–800), body in **Readex Pro** (400–700), base size 16 px, line height 1.75. Numbers, codes and blood types are wrapped left-to-right with tabular digits so they read correctly inside Arabic text.

**Layout:** right-to-left (`dir="rtl"`) with logical CSS (start/end). Cards in a "bento" grid: 1 column on phones, 2 on tablets, 4 on desktop. Below 1024 px a bottom tab bar replaces the top navigation.

**Accessibility:**
- Visible focus ring (3 px yellow outline + navy halo) on every control.
- **High-contrast mode** (black on white, solid colours) and **dark mode**, both saved in the browser and applied before the first paint.
- `prefers-reduced-motion` turns animations off.
- ARIA: `aria-pressed` toggles, `aria-live` regions for results and errors, labelled navigation, native `<dialog>` modals with Esc to close.
- Touch targets at least 44 px on small screens.

**Trust language:** the badge text is fixed and never claims a paper is "genuine": **موثّق** (Verified, the hospital confirmed), **ورقة تبدو سليمة** (Paper looks valid, reviewed by our team), **بحاجة لمراجعة** (Needs review) and **بانتظار تأكيد المستشفى** (Waiting for the hospital).

![Dark mode](img/ui/home-dark.jpg)
![High contrast](img/ui/home-high-contrast.jpg)

---

## 12. System Deployment & Integration

### 12.1 Technology stack

| Layer | Technology |
|---|---|
| Frontend | React 19, React Router 7, Vite 8, React Compiler, Tailwind CSS 4 + daisyUI 5, lucide-react icons |
| Backend | Node.js 24, Express 5 (JavaScript, CommonJS), Mongoose 9, jsonwebtoken, bcryptjs, multer, express-rate-limit, cookie-parser |
| Database | MongoDB Atlas (replica set, geo indexes) |
| Files | Cloudinary (public papers, private certificates, profile photos) |
| Hosting | Vercel (frontend and backend as two projects) |
| Tools | Git + GitHub, ESLint, Prettier, `node --test` + mongodb-memory-server |

### 12.2 Deployment diagram

```mermaid
flowchart TB
  subgraph Client["User device"]
    BR["Web browser<br/>(Chrome, Safari, phone or desktop)"]
  end
  subgraph Vercel["Vercel (serverless, HTTPS)"]
    FE["Project 'bloodlink'<br/>static React build + rewrites"]
    BE["Project 'bloodlink-server'<br/>Express app as a serverless function"]
  end
  subgraph Atlas["MongoDB Atlas"]
    RS[("Replica set<br/>database 'bloodlink'")]
  end
  subgraph Cld["Cloudinary"]
    F1["bloodlink/papers (public)"]
    F2["bloodlink/donor-certificates (private)"]
    F3["bloodlink/avatars, hospital-letters"]
  end
  BR -- "HTTPS" --> FE
  FE -- "rewrite /api/*" --> BE
  BE -- "TLS, pool of 5" --> RS
  BE -- "HTTPS API" --> Cld
  BR -- "HTTPS images" --> Cld
```

### 12.3 Component diagram

```mermaid
flowchart LR
  subgraph FE["Frontend (client/src)"]
    APP[App.jsx routes] --> LAYOUT[components/layout<br/>Header, Nav, Bell, UserMenu]
    APP --> PAGES[pages/<br/>home, auth, donor, requester,<br/>hospital, admin, static]
    PAGES --> UI[components/ui]
    PAGES & LAYOUT --> AUTH[context/AuthProvider]
    PAGES & AUTH --> LIB[lib/api.js<br/>fetch wrapper]
  end
  subgraph BE["Backend (bloodlink-server)"]
    ROUTES[routes/] --> MW[middleware/<br/>auth, roles, uploads, validation]
    MW --> CTRL[controllers/]
    CTRL --> SRV[services/<br/>notify, outcome, uploads, matching]
    CTRL & SRV --> MODELS[models/]
    ERR[error middleware]
  end
  LIB -- "REST /api" --> ROUTES
  MODELS --> DB[(MongoDB)]
  SRV --> CLD[(Cloudinary)]
```

### 12.4 Integration points

| From → To | How |
|---|---|
| Browser → API | `fetch('/api/...', {credentials: 'include'})`; JSON or `multipart/form-data` for files |
| API → MongoDB | Mongoose, one cached connection reused between serverless calls |
| API → Cloudinary | Upload streams from memory (no temporary files); signed 10-minute links for private certificates |
| Frontend → Google Maps | A "directions" link to the hospital |
| Frontend → WhatsApp | Share link `wa.me` (or the phone's share sheet) |

---

## 13. Future Features

Planned in Phase 3 but moved after the course because of the deadline:

| Feature | Why it matters | What already exists |
|---|---|---|
| AI paper check for non-partner hospitals | Faster than manual review | Consent field and "needs review" flow; admin reviews today |
| Notifying donors in waves (5 km, then 15 km) + browser push | Donors don't have to open the site | `findDonorsForWave()` is written but not connected |
| Real QR code on the appointment | Faster check-in | Appointment code works today (typed or USB scanner) |
| Sending reports from the website | Users can flag abuse | Admin review, bans and audit log are built |
| Live updates (WebSocket) | Instant pledge count | Pages refresh every 30 seconds |
| Enforcing the rest period and availability in the list | Safer matching | "Eligible from" date is shown |
| Requester can cancel a request; automatic `expired` status | Cleaner data | Expired requests are already hidden |
| English version, map view, charts, SMS, blood stock | Reach and insight | – |
| Docker setup and CI pipeline | Easier onboarding, automatic checks | `npm test` runs 46 API test cases locally |
