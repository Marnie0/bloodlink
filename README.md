# BloodLink | رابط الحياة

**A website connecting people who need blood with nearby compatible donors in Egypt.**
Every request carries an official hospital paper, donor and patient meet only at the hospital, and no money is ever involved.

> **DEPI 2026 capstone** · Track: Software Development - React Frontend Web Developer\
> **Live website:** https://bloodlink-ih18.vercel.app · **Backend:** [Marnie0/bloodlink-server](https://github.com/Marnie0/bloodlink-server)\
> **Status:** all 7 documentation phases done; website and API deployed and connected.

---

## The problem

When a patient needs blood, families post "blood type X needed urgently" on Facebook and WhatsApp and hope the right person sees it. The posts can be fake or out of date, they reach people with the wrong blood type or who live too far away, and they publish the family's phone number to everyone.

## Our solution

1. **Donors** sign up and upload their blood-type certificate.
2. **Patients' families** create a request with an official hospital paper. No paper, no request.
3. **The paper is checked before anyone sees the request:**
   - Partner hospital: the hospital's blood bank confirms it → badge **Verified** (موثّق).
   - Any other hospital: the BloodLink team reviews it → badge **Paper looks valid** (ورقة تبدو سليمة).
4. **Compatible donors nearby** (within 15 km, or the same governorate) see the request and accept it. Only then are phone numbers shared.
5. **They meet at the hospital,** which makes every medical decision. At partner hospitals, staff enter the donor's appointment code to record the donation; elsewhere donor and family both confirm it.

**What we are not:** a medical service. We don't examine anyone or decide who can donate. We only connect people.

## Users

| Role | What they do |
|---|---|
| Donor | Uploads a certificate, sees compatible requests nearby, accepts, gets an appointment code |
| Requester | Creates a request with the hospital paper, follows donors and progress, confirms donations |
| Partner hospital | Confirms papers, checks donors in with the appointment code, records the result |
| Admin | Reviews papers, approves hospitals, handles reports and bans |

## Documentation

📄 **[Project Documentation (PDF)](BloodLink_Project_Documentation.pdf)**: all phases in one file.

| # | Phase | Document | Status |
|---|---|---|---|
| 1 | Project Planning & Management | [01-project-planning.md](docs/01-project-planning.md) | ✅ |
| 2 | Literature Review | [02-literature-review.md](docs/02-literature-review.md) | ✅ |
| 3 | Requirements Gathering | [03-requirements.md](docs/03-requirements.md) | ✅ |
| 4 | System Analysis & Design | [04-system-analysis-design.md](docs/04-system-analysis-design.md) | ✅ |
| 4 | API Documentation | [05-api-documentation.md](docs/05-api-documentation.md) | ✅ |
| 5 | Implementation | [06-implementation.md](docs/06-implementation.md) | ✅ |
| 6 | Testing & Quality Assurance | [07-testing-qa.md](docs/07-testing-qa.md) | ✅ |
| 7 | User Manual | [08-user-manual.md](docs/08-user-manual.md) | ✅ |
| 7 | Technical Documentation | [09-technical-documentation.md](docs/09-technical-documentation.md) | ✅ |

**Phase 7 deliverables:** [Final presentation (PDF)](docs/presentation/BloodLink_Final_Presentation.pdf) · [Infographic](docs/presentation/BloodLink_Infographic.png)

Phases 1–3 were written before the code (October); Phase 4 §3 lists what was built, changed or moved to future features.

## Tech stack

| Layer | Tools |
|---|---|
| Frontend | React 19 (JavaScript), React Router 7, Vite 8, React Compiler, Tailwind CSS 4 + daisyUI 5, lucide-react; Arabic RTL |
| Backend | Node.js 24, Express 5 (JavaScript), Mongoose 9, JWT in an httpOnly cookie, bcryptjs, multer, express-rate-limit |
| Database | MongoDB Atlas |
| Files | Cloudinary |
| Hosting | Vercel (website and API) |
| Quality | ESLint, Prettier, 46 API test cases (`node:test` + mongodb-memory-server) |

## Run it locally

### Requirements

| Software | Version |
|---|---|
| Node.js | 24 (see `client/.nvmrc`) with npm |
| Git | any recent version |
| MongoDB | a **replica set**: a free MongoDB Atlas cluster works (transactions are used) |
| Cloudinary | free account (needed for file uploads) |
| Hardware | any laptop that runs Node; ~1 GB free disk for `node_modules` |

### 1. Backend

```bash
git clone https://github.com/Marnie0/bloodlink-server.git
cd bloodlink-server
npm install
cp .env.example .env        # then fill in the values below
npm run seed:demo           # optional: demo accounts and data
npm run dev                 # API on http://localhost:4000
```

`.env` needs: `PORT=4000`, `MONGO_URL`, `JWT_SECRET`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`.

Run the tests (no `.env` needed): `npm test`.

### 2. Frontend

```bash
git clone https://github.com/Marnie0/bloodlink.git
cd bloodlink/client
npm install
npm run dev                 # website on http://localhost:5173
```

The dev server sends `/api` to `http://localhost:4000`. To use another backend, set `VITE_API_PROXY_TARGET` in `client/.env.local`.

Other scripts: `npm run build` (production build in `dist/`), `npm run lint`, `npm run format`.

### 3. Try it

Open http://localhost:5173 (or the live website) and log in with a demo account, password **`BloodLink2026`**:

| Account | Email |
|---|---|
| Presenter: donor + requester + admin | `presenter@demo.bloodlink.eg` |
| Hospital staff | `hospital1@demo.bloodlink.eg` |
| Requester | `requester1@demo.bloodlink.eg` |
| Donor | `donor1@demo.bloodlink.eg` |
| Admin | `admin@demo.bloodlink.eg` |

## Deployment

Both repositories are connected to Vercel. Every push to `main` deploys; every branch gets a preview link. `client/vercel.json` forwards `/api/*` to the backend project, so the website and API share one origin and the login cookie works without CORS.

## API

Base URL: `https://bloodlink-ih18.vercel.app/api`. All endpoints, inputs, answers and errors: **[05-api-documentation.md](docs/05-api-documentation.md)**.

## Team

| Member | Role | Area |
|---|---|---|
| Ibrahim Hassan Anwar | **Team leader** · Visitors | Home, Signup, Login, project setup |
| Zeyad Mohammed Mohammed | Donor | Nearby requests, Certificate, Donation history |
| Hager Waleed Shaker | Donation | Request details, Confirm donation, Terms + 404 |
| Mohammed Eslam Mohammed | Requester | New request, Request progress |
| Marawan Hesham Tolba | Hospital | Hospital dashboard, Confirm papers, Hospital signup |
| Khaled Atef Salah | Admin | Admin dashboard, Review papers, Reports, Approve hospitals |

Each member also built the backend for their own area.

## Repository structure

```
bloodlink/
├── README.md
├── BloodLink_Project_Documentation.pdf   # all documents in one PDF
├── client/                     # React + Vite + Tailwind website
│   ├── vercel.json             # /api rewrite + SPA fallback
│   └── src/
│       ├── components/         # layout (header, nav, bell) and UI kit
│       ├── context/            # session (AuthProvider)
│       ├── lib/                # API wrapper and helpers
│       ├── pages/              # home, auth, static, donor, requester, hospital, admin
│       └── App.jsx             # all routes
└── docs/
    ├── 01 … 09                 # phase documents (see the table above)
    ├── admin-integration.md    # admin dashboard integration notes
    ├── admin-ui.md             # admin UI notes
    ├── presentation/           # final slides (PDF) and infographic
    └── img/ui/                 # screenshots
```

## Future features

AI check for papers from non-partner hospitals, notifying donors in waves with browser push, a QR image for the appointment code, sending reports from the website, live updates, English version and map view. Details: [Phase 4 §13](docs/04-system-analysis-design.md#13-future-features).
