# Phase 6: Testing & Quality Assurance

**Project:** BloodLink | رابط الحياة\
**Program:** DEPI (Digital Egypt Pioneers Initiative), 2026\
**Track:** Software Development - React Frontend Web Developer\
**Team:** Ibrahim Hassan Anwar, Khaled Atef Salah, Mohammed Eslam Mohammed, Hager Waleed Shaker, Zeyad Mohammed Mohammed, Marawan Hesham Tolba

## Contents

1. [Test Plan](#1-test-plan)
2. [Automated Tests](#2-automated-tests)
3. [Test Cases](#3-test-cases)
4. [User Acceptance Testing](#4-user-acceptance-testing)
5. [Performance and Availability Checks](#5-performance-and-availability-checks)
6. [Bug Reports](#6-bug-reports)
7. [Known Issues](#7-known-issues)

---

## 1. Test Plan

| Item | Plan |
|---|---|
| **Goal** | Prove the core rules hold: only real, approved requests reach donors; only compatible donors can accept; privacy rules; correct state changes; role protection |
| **Scope** | Backend API (automated), website pages (manual UAT), live performance |
| **Out of scope** | Future features (AI check, push, QR image, sending reports), load testing |
| **Levels** | 1. API integration tests (real Express app + real MongoDB in memory). 2. Manual UAT on the deployed website with demo accounts. 3. Measurements on the live site. |
| **Environment** | Node 24, MongoDB 7 (in-memory replica set), Chrome, live site on Vercel with demo data from `npm run seed:demo` |
| **Entry criteria** | Feature merged into `main`, `npm run lint` and `npm run build` pass on the client |
| **Exit criteria** | All automated tests pass; every UAT case passes or has a known-issue entry |
| **Bug process** | Found → reproduced → fixed on a `fix/…` branch → pull request → retested (see §6) |
| **Roles** | Each member tested their own area; Ibrahim wrote the automated suite and ran the final UAT |

## 2. Automated Tests

**File:** `bloodlink-server/tests/api.test.js` · **Run:** `npm test` (in `bloodlink-server`) · **Tools:** Node's built-in test runner (`node:test`), `mongodb-memory-server` (a real MongoDB replica set in memory, so transactions work), a fake Cloudinary (no files leave the machine).

The suite starts the real Express app on a random port and calls it over HTTP like the website does. The tests follow one story in order: signup → request → hospital confirmation → donor accepts → check-in → completion.

**Result (9 Dec 2026):**

```
ℹ tests 47
ℹ pass 47
ℹ fail 0
ℹ duration_ms 3182
```

47 = 46 test cases + 1 setup step. To make sure the tests really catch mistakes, we broke the blood compatibility table on purpose (B+ allowed to give to A+): **9 tests failed**, then passed again after undoing the change.

## 3. Test Cases

All cases below are automated (TC = test case id in `api.test.js`). Status: ✅ = passed on 9 Dec 2026.

| ID | Area | Scenario | Expected | Status |
|---|---|---|---|---|
| TC-01 | Basics | `GET /` | 200, "API RUN SUCCESSFULLY" | ✅ |
| TC-02 | Basics | Unknown route | 404 with `{status, message, data}` | ✅ |
| TC-03 | Signup | Password shorter than 8 | 400 | ✅ |
| TC-04 | Signup | Donor without blood type | 400 | ✅ |
| TC-05 | Signup | Role `admin` in signup | 400 | ✅ |
| TC-06 | Signup | Valid signup | 201, `MB-` member code, no password in the answer | ✅ |
| TC-07 | Signup | Email already used | 409 | ✅ |
| TC-08 | Login | Wrong password | 401 | ✅ |
| TC-09 | Login | Correct login | 200, httpOnly `token` cookie accepted by `/me` | ✅ |
| TC-10 | Session | `/me` without cookie | 401 | ✅ |
| TC-11 | Session | Banned account | 403 | ✅ |
| TC-12 | Session | Logout | Cookie cleared | ✅ |
| TC-13 | Roles | Requester opens admin API | 403 | ✅ |
| TC-14 | Roles | Requester opens hospital portal | 403 | ✅ |
| TC-15 | Roles | Requester opens donor API | 403 | ✅ |
| TC-16 | Request | No hospital paper | 400 | ✅ |
| TC-17 | Request | 7 units | 400 | ✅ |
| TC-18 | Request | Text file renamed to `.pdf` | 400 (file bytes checked) | ✅ |
| TC-19 | Request | Valid request | 201, `BL-` code, status pending | ✅ |
| TC-20 | Lookup | Bad / unknown / known code | 400 / 404 / 200 | ✅ |
| TC-21 | Privacy | Pending request | Not public, not shown to donors | ✅ |
| TC-22 | Hospital | Partner confirms the paper | Request approved, trust **verified** | ✅ |
| TC-23 | Hospital | Confirm the same paper again | 409 | ✅ |
| TC-24 | Notifications | After confirmation | Requester has an unread notification | ✅ |
| TC-25 | Public | Approved request | Listed publicly and counted in stats | ✅ |
| TC-26 | Matching | O+ donor vs B+ donor for an A+ request | O+ sees it, B+ does not | ✅ |
| TC-27 | Accept | Incompatible donor accepts | 400 | ✅ |
| TC-28 | Accept | Compatible donor accepts | 201, `AP-` appointment code, pledged | ✅ |
| TC-29 | Accept | Accept twice | 409 | ✅ |
| TC-30 | Accept | Request already full | 409 | ✅ |
| TC-31 | Accept | Cancel, then another donor accepts | Unit freed, new donor 201 | ✅ |
| TC-32 | Privacy | Donor list with phones | Owner 200 with phone, others 403 | ✅ |
| TC-33 | Privacy | Donor views a request before accepting | No requester phone, no patient name | ✅ |
| TC-34 | Rules | Self-confirm at a partner hospital | 403 | ✅ |
| TC-35 | Check-in | Bad code / right code | 400 / 200 | ✅ |
| TC-36 | Check-in | Record "donated" | Request completed, donor **verified**, history has 1 entry | ✅ |
| TC-37 | Check-in | Record twice | 409 | ✅ |
| TC-38 | Admin | Approve a non-partner paper (note too short, then valid) | 400, then approved with trust **looks_valid** | ✅ |
| TC-39 | Rules | Accept your own request | 403 | ✅ |
| TC-40 | Self-confirm | Donor says donated, requester confirms | Stays pledged until both agree → donated (`self_confirmed`); donor cannot send no_show (400) | ✅ |
| TC-41 | Hospitals | Apply → login → admin approves | 201 `HP-` code, pending login 403, approved → partner + active | ✅ |
| TC-42 | Donor | Availability with a non-boolean | 400, then `false` 200 | ✅ |
| TC-43 | Certificate | Partner upload / non-partner without consent | 201 `BC-` pending_hospital / 400 | ✅ |
| TC-44 | Certificate | Date in the future | 400 | ✅ |
| TC-45 | Notifications | Mark all as read | Unread = 0 | ✅ |
| TC-46 | Admin | Pagination and invalid filter | `limit` respected / 400 | ✅ |

## 4. User Acceptance Testing

Run on the live website (https://bloodlink-ih18.vercel.app) with the demo accounts (password `BloodLink2026`). The screenshots in `docs/img/ui/` were taken during this run.

| ID | Role | Steps | Expected | Result |
|---|---|---|---|---|
| UAT-01 | Visitor | Open Home | Live numbers, 3 real urgent requests, partner hospitals | ✅ Pass |
| UAT-02 | Visitor | Type a request code in the lookup | Status of that request | ✅ Pass |
| UAT-03 | Visitor | Home tile SRV-02 | "تسجيل متبرع" → signup | ✅ Pass |
| UAT-04 | Donor (`presenter@demo.bloodlink.eg`) | Home tile SRV-02 | "الطلبات القريبة" → nearby requests | ✅ Pass |
| UAT-05 | Requester (`requester1@…`) | Home tile SRV-02 | "طلباتي" → my requests | ✅ Pass |
| UAT-06 | Hospital (`hospital1@…`) | Home tile SRV-02 | "بوابة المستشفى" → portal | ✅ Pass |
| UAT-07 | Donor | Open nearby requests | Only compatible requests, nearest first, distance shown | ✅ Pass |
| UAT-08 | Donor | Open a request | Hospital, units, trust badge; phone hidden before accepting | ✅ Pass |
| UAT-09 | Donor | Certificate and history pages | Verified certificate, past donation listed | ✅ Pass |
| UAT-10 | Requester | My requests | Open, pending, completed and rejected requests with badges | ✅ Pass |
| UAT-11 | Requester | Request progress | Pledges, timeline, share card | ✅ Pass |
| UAT-12 | Any user | Bell | Notifications list, unread count | ✅ Pass |
| UAT-13 | Hospital | Portal: today and papers | KPIs, appointments, papers waiting | ✅ Pass |
| UAT-14 | Admin | Dashboard, papers, reports, hospitals | Queues load with filters | ✅ Pass |
| UAT-15 | Visitor | Dark mode and high contrast | Colours switch, choice kept after reload | ✅ Pass |
| UAT-16 | Visitor | Phone width (390 px) | Bottom tab bar, one-column cards | ✅ Pass |
| UAT-17 | Requester | Logged-out user opens `/requests` | Sent to login, back after login | ✅ Pass |
| UAT-18 | Requester | Non-admin opens `/admin` | Sent to Home | ✅ Pass |

Accept, check-in and confirm flows that change data are covered by TC-28 to TC-40, so the live demo data stays clean before the presentation.

## 5. Performance and Availability Checks

Measured on 9 Dec 2026 from Cairo against the live website (Vercel region `iad1`, Washington).

| Check | Target (Phase 3) | Measured | Result |
|---|---|---|---|
| Public API (`/stats/public`, `/hospitals`, `/requests?urgent=1`), 15 calls each | < 500 ms | median **79–111 ms**, p95 ≤ 159 ms | ✅ |
| Logged-in API (`/auth/me`, `/donor/requests`, `/requests/mine`), 15 calls each | < 500 ms for 95 % | median **322–590 ms**, p95 491–923 ms | 🟡 Partly (see KI-09) |
| Home page on a phone viewport, empty cache, 5 runs | < 3 s | page loaded in **1.5 s**, **238 KB** transferred | ✅ |
| Automated test suite | All pass | 47/47 (46 cases + setup) | ✅ |
| Uptime during demo week | ≥ 99 % | Not monitored (no uptime monitor set up) | ⏳ Future |

Timings exclude the connection set-up (TLS), which took 0.6–0.8 s from this network for any site, including a static icon.

## 6. Bug Reports

Bugs found during development and fixed. Each was fixed in its own pull request and checked again after the merge.

| # | Repo | Fixed on | Bug | Severity | Fix (pull request) | Status |
|---|---|---|---|---|---|---|
| B-01 | server | 9 Dec | Merge-conflict markers committed in two controllers; the API could not start | High | Markers removed (#28) | ✅ Fixed |
| B-02 | server | 7 Dec | `Counter.nextSeq` does not exist: every new request failed; `GET /requests/:id` had no login check | High | `Counter.next` + authentication added (#16) | ✅ Fixed |
| B-03 | server | 8 Dec | Typos `request.model,js` and `compat,js` in require paths: donations routes crashed | High | Paths corrected (#23) | ✅ Fixed |
| B-04 | client | 8 Dec | Anyone could open `/admin` and `/hospital` pages | High | `ProtectedRoute` with a `role` prop (#64) | ✅ Fixed |
| B-05 | server | 2 Dec | DB config read a misspelled env name and did not await the connection on serverless | Medium | `MONGO_URL`, connect per request (#2) | ✅ Fixed |
| B-06 | server | 3 Dec | A failed DB connection was swallowed (only logged) | Medium | Error reaches the 503 handler (#5) | ✅ Fixed |
| B-07 | server | 8 Dec | Request page looked for the paper with a wrong field; verified requests never found it | Medium | Query by `request` (#24) | ✅ Fixed |
| B-08 | server | 9 Dec | Donor "urgent" filter ignored `critical` requests | Medium | Filter on urgent + critical (#30) | ✅ Fixed |
| B-09 | server | 9 Dec | Links use the BL-code but controllers searched by id (404); an unauthenticated stub route; no requester notification | Medium | Code or id accepted, stub removed, notify added (#31, #32) | ✅ Fixed |
| B-10 | server | 9 Dec | Admin could not open private certificates; approval did not set the trust level | Medium | Signed 10-minute link, `looks_valid` (#36) | ✅ Fixed |
| B-11 | server + client | 9 Dec | Location shared at signup was never saved | Medium | Saved as GeoJSON (#34 server, #72 client) | ✅ Fixed |
| B-12 | client | 28 Nov, 6 Dec | 5 MB paper limit above Vercel's 4.5 MB request limit | Medium | 4 MB (#49), restored again after a regression (#58) | ✅ Fixed |
| B-13 | client | 30 Nov | Bottom tab bar hidden under page cards on phones | Medium | `z-40` (#51) | ✅ Fixed |
| B-14 | client | 2 Nov | "Request blood" buttons linked to a page that does not exist | Medium | `/requests/new` (#16) | ✅ Fixed |
| B-15 | client | 2 Nov | Admin CSS prefix `ad-` was hidden by ad blockers | Medium | Renamed to `bl-admin-` (#18) | ✅ Fixed |
| B-16 | client | 5 Dec | Hospital join form posted to a non-existent endpoint | Medium | Real API (#53) | ✅ Fixed |
| B-17 | client | 8 Dec | Hospital pages used a mock API that did not match the server | Medium | Rewritten for the real endpoints (#67) | ✅ Fixed |
| B-18 | client | 9 Dec | Staff-portal link shown to everyone | Low | Links filtered by role (#71) | ✅ Fixed |
| B-19 | client | 9 Dec | Home tile "تسجيل متبرع" shown after login | Low | Tile follows the account (#79) | ✅ Fixed |
| B-20 | client | 7 Dec | User menu showed the database id | Low | Member code instead (#59) | ✅ Fixed |
| B-21 | client | 6 Dec | `ari a-hidden` typo; `aria-controls` pointing to hidden menus; tab bar linked to `/hospital` | Low | Fixed with the My requests page (#57) | ✅ Fixed |
| B-22 | client | 3 Nov | Footer ignored high-contrast mode | Low | `:global(.hc)` rules (#23) | ✅ Fixed |
| B-23 | client | 4 Nov | Buttons showed the arrow cursor (Tailwind v4 default) | Low | Pointer cursor (#29) | ✅ Fixed |
| B-24 | client | 8 Nov | Donor pages rendered without their layout | Low | Routes wrapped in `DonorLayout` (#33) | ✅ Fixed |
| B-25 | client | 4 Nov | 404 page too short, nested `<main>` | Low | `<section>`, full height (#26, #27) | ✅ Fixed |
| B-26 | server | 7 Dec | Deprecated `{ new: true }` option in the counter | Low | `returnDocument: "after"` (#17) | ✅ Fixed |
| B-27 | client | 27 Oct | Wrong Arabic plurals and time zone in dates | Low | Fixed in `format.js` (#1) | ✅ Fixed |

## 7. Known Issues

Found during the final review and not fixed before the deadline. None blocks the main flows.

| # | Issue | Severity | Plan |
|---|---|---|---|
| KI-01 | The report sheet on the request page posts to `/api/reports`, which the server does not have yet (404) | Medium | Future feature "send reports" (admin side is built) |
| KI-02 | Some screens still say non-partner papers get an "automated check" (`HowItWorks`, signup steps, paper result) | Low | Change the text to "reviewed by our team" |
| KI-03 | Request page sends a fixed distance (2.4 km) and travel time (12 min) | Low | Compute from the donor's location |
| KI-04 | Admin overview shows two demo numbers (average first response, verified donors); the API marks them in `demoFields` | Low | Compute them from the data |
| KI-05 | Admin paper review does not notify the requester (the hospital review does) | Low | Call `notify()` there too |
| KI-06 | Request papers and hospital letters are public Cloudinary URLs (only the admin gets the link; certificates are private) | Low | Store them as private files like certificates |
| KI-07 | `POST /api/requests` has no rate limit | Low | Add a limiter like the other uploads |
| KI-08 | The donor list does not check the availability switch or the 56-day rest period on the server (the page hides the list when paused) | Low | Filter on the server |
| KI-09 | Logged-in endpoints answer in 0.3–0.6 s from Egypt (function runs in Washington) | Low | Move the function region closer to the database and users |
| KI-10 | Unused env names in `client/.env.example` (`VITE_MOCK_MODE`, `VITE_API_BASE_URL`, `VITE_API_URL`) | Low | Remove |
