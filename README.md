# Ruiru House Hunt

Rental marketplace for Ruiru, Mwihoko, Mumbi, Githurai 45, Kahawa Sukari and Ruai.
Static site (HTML/CSS/JS, no build step) + Firebase Auth, Firestore and Storage.

## Roles
- **Tenant** – browse, save houses, request viewings, WhatsApp landlords, track enquiries.
- **Landlord / Agent** – add listings with photos, mark occupied, see enquiries. Listings stay *pending* until approved.
- **Admin** – approve/reject/feature listings, verify or suspend users, see all enquiries.

## 1. Firebase setup (free Spark plan)
1. console.firebase.google.com → Add project.
2. Build → **Authentication** → Sign-in method → enable **Email/Password**.
3. Build → **Firestore Database** → Create database (production mode, region `eur3` or nearest).
4. Build → **Storage** → Get started. (If Google asks for a billing plan, you can still run the site; photo upload will simply be skipped until Storage is enabled.)
5. Project settings → Your apps → **Web** (`</>`) → copy the config into `firebase-config.js`.

## 2. Deploy rules and hosting
```bash
npm i -g firebase-tools
firebase login
firebase use --add        # choose your project
firebase deploy           # deploys hosting + firestore.rules + storage.rules
```

## 3. Create your admin account
1. Open the site → Sign up with your own email (any role).
2. Firebase Console → Firestore → `users` → your document → change field `role` to `admin`.
3. Log out and in again. The **Admin panel** appears. Nobody can make themselves admin: the rules block it.

## 4. GitHub
```bash
git init && git add . && git commit -m "Ruiru House Hunt"
git branch -M main
git remote add origin https://github.com/YOUR_USER/ruiru-house-hunt.git
git push -u origin main
```
Optional: Settings → Pages → deploy from `main` / root. If you use GitHub Pages or your own domain,
add that domain in Firebase → Authentication → Settings → **Authorized domains**.

## 5. Domain
Firebase Hosting → Add custom domain (e.g. ruiruhousehunt.co.ke) and add the DNS records it shows.

## Before you go live
- Add Terms of Service and a Privacy Policy (Kenya Data Protection Act); register with the ODPC if required.
- Verify each landlord by phone before approving a listing. Never collect deposits through the platform.
- Payments (M-Pesa Daraja), featured-ad billing and email alerts need Cloud Functions (Blaze plan) – a later phase.

## Docker (run or deploy anywhere)
```bash
docker compose up --build -d      # site at http://localhost:8080
docker compose down               # stop
```
Or without Compose:
```bash
docker build -t ruiru-house-hunt .
docker run -d -p 8080:80 --name ruiru-house-hunt ruiru-house-hunt
```
The image is a small nginx container serving the static site; Firebase still provides login, database and photos.
Add your server domain (and `localhost`) under Firebase > Authentication > Settings > **Authorized domains**.
Deploy the Firestore/Storage rules separately with `firebase deploy --only firestore,storage`.

## Protect your API key
In Google Cloud Console > APIs & Services > Credentials, restrict the browser key to your domains
(`ruiru-house.web.app`, `ruiru-house.firebaseapp.com`, your .co.ke domain, `localhost`).

## Anti-fraud and security (added Dec 2026)
- **Landlords must be verified to go live.** Landlords/agents upload an ID and proof of ownership or authority (menu > Get verified). Files sit in a private Storage folder. Admin phones the landlord, then approves (documents are deleted) or rejects. Admin cannot approve a listing from an unverified landlord.
- Listings show a **Verified landlord** badge. Admin cards flag rent 40%+ below the area average.
- Email verification is required to post, upload or report. One report per user per listing.
- Suspending a user suspends their live listings. Admin actions are written to the `audit` collection. Admin is signed out after 20 minutes idle.
- Rules validate field names, types, sizes and ownership. Edits to a live listing send it back to review.
- Photos are re-encoded in the browser (removes GPS metadata).
- Deploy: `firebase deploy` (hosting with CSP headers, Firestore and Storage rules).
- Existing listings and landlords: open Admin > Users and press Verify to set the badge on their listings.
- Docker image now runs as non-root nginx on port 8080 with a read-only filesystem.
- Do next: enable Firebase **App Check**, set an Auth **password policy** and **email enumeration protection**, restrict the API key by referrer, register with the ODPC, have a lawyer review Terms and Privacy.

## Landlord profiles, pinned locations and sync (added Dec 2026)
- **Landlord profile gate.** Landlords and agents must complete a profile before the panel opens: photo, full name as on ID, ID type and number, phone, WhatsApp, area, location, landlord type, agency, properties managed, two declarations. Stored in `lprofile/{uid}` (owner and admin read only). Name and ID are locked afterwards; the rest is editable under **My profile**.
- **One ID, one account.** `idindex/{sha256(idType:idNumber)}` is created in the same batch as the profile, so a second account cannot reuse an ID. Admins see the ID number, photo and details next to the documents in Admin > Verification.
- **Tenants see:** the landlord's name, photo, type and Verified badge on every listing. The ID number is never public.
- **Pinned location.** Landlords pin a listing with "Use my current location" (needs HTTPS and the Permissions-Policy `geolocation=(self)` already set in `firebase.json` and `nginx.conf`) or by pasting a Google Maps link or coordinates. Coordinates must fall inside Kenya. Listings with a pin show a **Pinned** badge and the Map button opens that exact point.
- **Sync and speed.** Firestore offline cache with multi-tab sync, live profile and verification status across devices, offline banner, skeleton loading, debounced search, "Show more" paging, async images, no-cache for html/js/css and 30-day cache for images.
- **Deploy the rules or saving will fail:** `firebase deploy` (or `firebase deploy --only firestore,hosting`).
- Existing landlords will be asked to complete the profile the next time they open their panel. Their existing listings keep working.

## Landlord profiles, case log and complaints board (added Dec 2026)
- **Admin > Landlords.** Every landlord and agent with photo, full name, ID type and number, phones, area, agency, listings, open reports, open complaints and cases. Search by name, ID number, phone or area. The profile page has Call, WhatsApp, Verify and Suspend buttons.
- **Risk score (automatic).** Calculated live from open reports, open complaints, not-genuine reviews, open cases, rent far below the area average and live listings from an unverified landlord. Landlords are sorted highest risk first, and the dashboard warns when a high-risk landlord has no case.
- **Admin > Cases.** Press **Log case** on a landlord profile, a complaint or a report; the form is pre-filled. Each case has a reference (CS-XXXXX), status (Open, Investigating, Reported to police, Closed), police station, OB number, officer, date and a timeline. Cases are admin-only and cannot be deleted.
- **Case file for police.** A printable page (Print or save as PDF) with the landlord's ID details and photo, the complainant, listings, complaint messages, other reports and the timeline. Printing is written to the activity log. The app cannot report to the police for you: take the file to the station, then record the station and OB number on the case.
- **Complaints board.** Tenants can complain about a landlord (only for a listing they enquired about) or message the company. Landlords and admins reply in a thread; the tenant marks it resolved. Status changes automatically as people reply.
- **Automation without servers.** Complaints with no landlord reply after 72 hours (48 hours for the company) are flagged Overdue; admins get a Nudge button (WhatsApp message), reply templates and one-click Escalate to a case. Bell counts and dashboard alerts update live.
- **Deploy the rules or the new tabs will fail:** `firebase deploy --only firestore,hosting`.
- **Still needs Cloud Functions (Blaze plan):** automatic SMS or email alerts, scheduled auto-escalation while no admin is signed in, and automatic M-Pesa payments.
- Have a lawyer review the updated Terms and Privacy text about sharing information with the police.

## Landlord contacts are login-only (added Dec 2026)
- A landlord's **name, photo and phone number** are no longer stored in the public listing. They live in `contacts/{listingId}`, which only signed-in users can read (Firestore rules enforce it, not just the page). Visitors see a "Log in to see the landlord and contact details" line, and the WhatsApp button asks them to log in. Landlord emails were never shown to tenants and stay admin-only.
- Still public: landlord type and the Verified badge, because they build trust without identifying anyone.
- **Existing listings:** after deploying, sign in as admin and press **Hide landlord contacts now** (Dashboard or Health & security). It moves the old details into the protected store and removes them from the public listing.
- Deploy: `firebase deploy --only firestore,hosting`.

## Tenant profiles, satisfaction and security (added Dec 2026)
- **Admin > Tenants.** Each tenant's name, phone, email, join date and activity: enquiries, complaints, reports filed and reviews given. Search and filter by Unhappy, Security watch, open complaints or suspended. The profile page has Call, WhatsApp and Suspend, and is also linked from complaint threads, cases and the Users tab.
- **Satisfaction.** Tenants now rate how a complaint was handled (1 to 5) when they mark it resolved. The tab shows the average landlord rating, % of reviews saying the house was genuine, complaint resolution rate and resolution rating. A tenant is Happy (average 4+), Neutral, or Unhappy (average under 3 or a complaint overdue). Landlord profiles show the tenant rating they received.
- **Security flags (automatic).** 10+ enquiries in 24 hours, 5+ reports filed, 3+ open complaints, or a suspended account. One flag shows Watch; two or more show Review.
- Only admins can see this. The Privacy notice now says activity is used to measure satisfaction and keep the platform safe.
- Deploy: `firebase deploy --only firestore,hosting`.
