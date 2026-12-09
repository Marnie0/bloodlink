# User Manual

**BloodLink | رابط الحياة** · https://bloodlink-ih18.vercel.app

BloodLink connects people who need blood with compatible donors nearby. It only connects people: the donor and the patient's family meet **at the hospital**, the hospital makes every medical decision, and **no money** is ever involved.

## Contents

1. [Getting started](#1-getting-started)
2. [For donors](#2-for-donors)
3. [For requesters (patient's family)](#3-for-requesters-patients-family)
4. [For hospital staff](#4-for-hospital-staff)
5. [For admins](#5-for-admins)
6. [Settings and accessibility](#6-settings-and-accessibility)
7. [Questions and problems](#7-questions-and-problems)
8. [Demo accounts](#8-demo-accounts)

---

## 1. Getting started

The website is in Arabic and works on phones and computers. On a phone, the menu is the bar at the bottom of the screen; on a computer it is the navy bar under the header.

![Home](img/ui/home.jpg)

**Without an account you can:**
- See urgent requests and the platform numbers on the Home page.
- Check a request with its code (for example `BL-2026-000001`) in the "الاستعلام عن حالة طلب" box.
- See the partner hospitals.
- Apply as a partner hospital.

### Create an account

1. Click **تسجيل الدخول** (top left), then choose to create an account, or open the Home tile **تسجيل متبرع**.
2. Choose what you want to be: **donor**, **requester**, or both.
3. Fill in your name, Egyptian mobile number (`01…`), email and a password of at least 8 characters.
4. Donors choose their blood type.
5. Choose your governorate and area. You can also share your location so we can show requests near you (optional).
6. You can add a profile photo (JPG or PNG, up to 2 MB).
7. Accept the terms and create the account. You are logged in automatically.

![Signup](img/ui/signup.jpg)

### Log in and out

Log in with your **email and password**. Your session stays for 7 days on that browser. To log out, open your name at the top and choose log out.

![Login](img/ui/login.jpg)

### Notifications

The bell at the top shows new events: your paper was confirmed, a donor accepted your request, the hospital recorded your donation. It checks for new notifications every 30 seconds. Click one to open the related page, or mark all as read.

![Notifications](img/ui/notifications.jpg)

---

## 2. For donors

### 2.1 Upload your blood-type certificate

1. Open **شهادة فصيلة الدم** from the donor menu.
2. Choose the hospital that issued it and the date on the paper.
3. Agree to the review, then upload a photo or PDF (up to 5 MB).
4. If the hospital is a **partner**, the hospital confirms it and you become **موثّق** (Verified). Otherwise our team reviews it. You can ask for a manual review from the result screen.

Your certificate is stored privately. Only the BloodLink team can open the file; a partner hospital confirms it from its own records using the reference number and your name.

![Certificate](img/ui/certificate.jpg)

### 2.2 Find requests near you

Open **الطلبات القريبة**. You see only requests that:
- your blood type can help (the page tells you which types),
- are approved and not yet full or expired,
- are within 15 km of you (or in your governorate if you did not share a location).

Use the filters: **الكل** (all), **عاجل** (urgent), **موثّق فقط** (verified only), **أقل من ٥ كم** (under 5 km), **ينتهي اليوم** (ends today).

Use the **availability switch** to pause requests when you cannot donate.

![Nearby requests](img/ui/donor-requests.jpg)

### 2.3 Accept a request

1. Click **عرض الطلب** on a request.
2. Read the hospital, units needed, deadline and the trust badge:
   - **موثّق**: the hospital confirmed the paper.
   - **ورقة تبدو سليمة**: our team reviewed the paper.
3. Accept and confirm. You can now see the requester's phone number and the hospital address.
4. **At a partner hospital** you get an appointment code (`AP-…`). Show it at the blood bank; the staff enter it to record your donation.
5. **At another hospital** there is no code. After you donate, press "I donated"; the requester confirms it too.

You can cancel while the appointment is still open, so another donor can take the unit. The hospital always decides if you can donate today.

![Request details](img/ui/request-details.jpg)

### 2.4 Your donations

Open **تبرعاتي** to see your past donations, who confirmed each one (the hospital or yourself), the date you can donate again (56 days after the last donation, as general guidance), and download the list as a CSV file.

![Donation history](img/ui/donation-history.jpg)

---

## 3. For requesters (patient's family)

### 3.1 Create a request

1. Click the red **تقديم طلب الدم** button.
2. **Step 1, details:** patient's name, blood type, number of units (1–6), urgency (normal, urgent, critical) and when the blood is needed.
3. **Step 2, paper:** choose the hospital and upload the official hospital paper (photo or PDF, up to 4 MB). A request without a paper cannot be sent.
4. **Step 3:** review everything.
5. **Step 4:** confirm the declaration and send. You get a code such as `BL-2026-000001`. Keep it.

![New request](img/ui/new-request.jpg)

### 3.2 What happens next

| Hospital | Who checks the paper | Badge when approved |
|---|---|---|
| Partner hospital | The hospital's blood bank | **موثّق** (Verified) |
| Other hospital | The BloodLink team | **ورقة تبدو سليمة** (Paper looks valid) |

Until it is approved, your request is not shown to donors. If the paper is rejected you see the reason and can send a new request with a clearer paper. Donors never see the patient's name.

### 3.3 Follow your requests

**طلباتي** lists all your requests with their status. Open one to see the units pledged, the donors who accepted (with their phone numbers), a timeline, and a card to share the request on WhatsApp. The page refreshes every 30 seconds.

![My requests](img/ui/my-requests.jpg)
![Request progress](img/ui/request-progress.jpg)

### 3.4 Confirm a donation (non-partner hospitals)

When a donor says they donated, you confirm for each donor: **donated**, **did not come**, or **deferred by the hospital**. At partner hospitals the hospital records this, so you do not need to.

---

## 4. For hospital staff

### 4.1 Become a partner hospital

1. Click **طلب شراكة** on the login page (or open `/hospital/join`). The form is titled **انضم كشريك طبي**.
2. Fill in the hospital name, license number, contact person, email, phone, governorate and address, and choose a password.
3. Upload the official letter (JPG, PNG, WEBP or PDF, up to 4 MB) and send.
4. You get an application number (`HP-…`). You can log in after the BloodLink team approves it.

![Hospital application](img/ui/hospital-join.jpg)

### 4.2 Today: check in donors

Open **بوابة المستشفى**. The page shows today's numbers (waiting, donated, deferred, did not come) and today's appointments.

1. Type the donor's appointment code (`AP-…`) or scan it with a barcode scanner into the field.
2. Check the donor's name and blood type.
3. Record the result: **donated**, **deferred** or **did not come**, and confirm. Donated makes the donor verified; deferred or did not come frees the unit for another donor.

![Hospital dashboard](img/ui/hospital-dashboard.jpg)

### 4.3 Confirm papers

Open **أوراق بانتظار التأكيد**. For each request paper or donor certificate issued by your hospital, **confirm** it or **reject** it with a reason. Confirming a request paper publishes the request with the **موثّق** badge and notifies the family.

![Hospital papers](img/ui/hospital-papers.jpg)

---

## 5. For admins

The admin area (`/admin`) has its own layout.

| Page | What you do |
|---|---|
| **Dashboard** | Numbers, items waiting, latest papers and recent actions |
| **Papers** | Search and filter papers; open one, then approve or reject with a note (at least 5 characters). Approving a request paper gives **ورقة تبدو سليمة**. |
| **Reports & bans** | Review reports: dismiss, warn or ban (with a note). The bans tab lists banned accounts and lets you unban with a reason. Admins cannot be banned. |
| **Hospitals** | Approve or reject hospital applications. Approval activates the hospital's account and makes it a partner. |

Every decision is recorded with who made it and when.

![Admin dashboard](img/ui/admin-dashboard.jpg)
![Admin papers](img/ui/admin-papers.jpg)
![Admin reports](img/ui/admin-reports.jpg)
![Admin hospitals](img/ui/admin-hospitals.jpg)

---

## 6. Settings and accessibility

| Setting | Where | What it does |
|---|---|---|
| **الوضع الداكن** (dark mode) | Top bar | Dark colours; remembered on this browser |
| **تباين عالٍ** (high contrast) | Top bar | Black on white with strong colours, for low vision |
| Keyboard | Everywhere | Tab moves between controls with a clear yellow outline; Esc closes menus and dialogs |
| Reduced motion | Your device setting | Animations are turned off |

![Dark mode](img/ui/home-dark.jpg)

---

## 7. Questions and problems

| Problem | What to do |
|---|---|
| "هذا الحساب موقوف حالياً" when logging in | A hospital account waiting for approval by the BloodLink team, or an account banned after a report. Contact the team |
| I cannot see a request | It may be waiting for the paper check, full, expired, or not compatible with your blood type |
| My file is refused | Use JPG, PNG or PDF (WEBP also for hospital letters) under the size limit (2–5 MB depending on the form) |
| Too many attempts | Login and signup allow 10 tries per 15 minutes; wait and try again |
| I forgot my password | Not available yet; contact the team |
| Page not found | Use the links on the 404 page to go back |

![404](img/ui/not-found.jpg)

---

## 8. Demo accounts

For the presentation, the live website has demo data. Password for all: **`BloodLink2026`**.

| Account | Email |
|---|---|
| Presenter (donor + requester + admin) | `presenter@demo.bloodlink.eg` |
| Donor (O+, verified) | `donor1@demo.bloodlink.eg` |
| Requester | `requester1@demo.bloodlink.eg` |
| Requester with a donation to confirm | `requester2@demo.bloodlink.eg` |
| Hospital staff (مستشفى النور التخصصي) | `hospital1@demo.bloodlink.eg` |
| Admin | `admin@demo.bloodlink.eg` |
