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

## Multiple photos per listing (added Dec 2026)
- Landlords add up to **10 photos** per listing (bedroom, kitchen, bathroom, compound, outside). A preview grid shows every photo with **Make cover** and **remove** buttons; the first photo is the cover. Editing a listing shows its current photos the same way.
- Tenants see a **"N photos"** badge on the card. Tapping the photo opens a full-screen gallery with arrows, thumbnails and keyboard keys.
- At least one photo is required. If Firebase Storage is off, only 4 new photos fit (they are stored inside the listing); with Storage on, the limit is 10.
- Deploy the rules (the image limit moved from 4 to 10): `firebase deploy --only firestore,hosting`.

## Billing, charges and M-Pesa (added Dec 2026)
**Admin > Billing & charges** controls everything. Nothing is charged until you switch it on.
- **Master switch.** While OFF, nobody is charged and no listing is hidden for payment.
- **Default charges.** Listing fee and how many days it keeps a listing live, featured fee and days, free trial for new landlords, free listings per landlord, and your Till number.
- **New landlord detection.** Every landlord or agent with no billing record shows under *New landlords to set up* (also in the bell count and dashboard). Press **Start billing** (free trial, then charging), **Free / exempt**, or **Start billing for all** to enrol everyone at once.
- **Per landlord:** **Activate charging**, **Deactivate charging**, **Edit charge** (custom fee, trial days, note), **Remove exemption**, **Record payment** (for cash or till payments you verified yourself).
- **How a listing is gated.** When you approve a listing of a charged landlord it gets `paidUntil`: the trial end date, or 0 (hidden until paid). Tenants only see a listing while `paidUntil` is in the future. Paying extends `paidUntil` by the days you set. Deactivating charging removes `paidUntil`, so the landlord's listings go live free again. Landlords cannot change `paidUntil` (rules block it).
- **Landlord > Billing.** Shows their fee, trial end, each listing's paid-until date, **Pay** and **Feature** buttons, and recent payments.

### Two ways to pay
1. **M-Pesa prompt (STK push, Daraja).** The landlord enters their Safaricom number and gets a PIN prompt. The price is worked out on the server, a secret token protects the callback, and each attempt is stored once, so a repeated callback cannot extend a listing twice. Needs Cloud Functions (Blaze plan).
2. **Till code (works today, free plan).** The landlord pays to your Till, types the M-Pesa code, and you press **Approve** under *Manual payment codes* after checking it in your till statement. A code can only be submitted once (the code is the document id).

STK push needs a Till or Paybill as the receiver. It cannot send a prompt to a personal phone number. If you only have a personal number, use the till-code method (or Send Money) and record the payment with **Record payment**.

### Set up Daraja (when you have your keys)
1. developer.safaricom.co.ke > My Apps > create an app with **Lipa na M-Pesa Sandbox** (Production after Go Live).
2. In `firebase.json` add: `"functions": [{ "source": "functions", "codebase": "default" }]`
3. `cd functions && npm install`, then copy `.env.example` to `.env` and fill the shortcode, your Till and the callback URL.
4. Store the secrets (never in app.js): `firebase functions:secrets:set MPESA_CONSUMER_KEY`, `MPESA_CONSUMER_SECRET`, `MPESA_PASSKEY`, `MPESA_CALLBACK_TOKEN` (any long random text).
5. `firebase deploy --only functions,firestore`. Copy the `mpesaCallback` URL into `MPESA_CALLBACK_URL` and deploy again.
6. In `firebase.json` and `nginx.conf`, add `https://us-central1-YOUR_PROJECT.cloudfunctions.net` to the CSP `connect-src`, or the browser will block the call.
7. Test in sandbox, then change `MPESA_ENV=production` and use your live keys. Finally tick **M-Pesa prompt is live** in Admin > Billing.
- For a Till (Buy Goods), `MPESA_SHORTCODE` is the store/head-office number Safaricom gave you and `MPESA_TILL` is the till number. For a Paybill, leave `MPESA_TILL` empty.
- Add billing, rent and the 16% VAT/excise treatment to your accountant's list, and add the charges to your Terms before you switch charging on.
- Deploy the rules or the new tabs will fail: `firebase deploy --only firestore,hosting`.

## Tenant tracking
Already built: **Admin > Tenants** (activity, satisfaction ratings, security flags). See "Tenant profiles, satisfaction and security" above.

## Agent details and menu change (added Dec 2026)
- **Agent / caretaker / company profile.** Choosing one of these types in the landlord profile shows extra fields: licence or registration number (optional), how many landlords they act for, office address (optional), and a required declaration that they hold the owners' written authority. The declaration is locked after saving. Admin sees all of it in Admin > Landlords > profile.
- **Tenants (logged in) see the agency name** next to the agent's name on each listing. The licence number, office and owner count stay admin-only.
- **Menu.** "Log in / Sign up" was removed from the side menu. Visitors now get **Log in** and **Create account** buttons on the home page. Logged-in users keep Log out in the menu.
- Deploy the rules: `firebase deploy --only firestore,hosting`.

## Interest alerts (added Dec 2026)
When a tenant sends a viewing request, the landlord and every admin are alerted.
- **Works now, free plan:** a pop-up message, a browser notification and the bell's **Recent alerts** list, while the site is open in a tab. Landlords and admins press **Turn on alerts** once on their dashboard.
- **Push when the site is closed (Blaze plan):** a Cloud Function `notifyInterest` sends the push to the landlord and all admins.
  1. Firebase console > Project settings > Cloud Messaging > Web Push certificates > Generate key pair. Paste the key into Admin > Site settings > Web push key.
  2. Put `firebase-messaging-sw.js` in the site root (next to `index.html`) and paste your `firebaseConfig` values into it. If you use Docker or nginx, make sure the file is copied into the image.
  3. Set `TRIGGER_REGION` in `functions/.env` to your Firestore database location, then `firebase deploy --only functions,firestore,hosting`.
  4. Add `https://fcmregistrations.googleapis.com https://fcm.googleapis.com https://firebaseinstallations.googleapis.com` to the CSP `connect-src` in `firebase.json` and `nginx.conf`.
- Landlords and admins must each tap **Turn on alerts** on their own device to receive push.

## Alert details and house status (added Dec 2026)
- **Alerts now carry the house.** The in-app alert list shows the house photo, area, type, rent, reference and landmark, the tenant's name, phone and message, and Call / WhatsApp buttons. Admins also see the landlord's name, phone and agency. Push notifications (browser and Cloud Function) include the photo and the same details.
- **Enquiry cards** (landlord, agent and admin) show a thumbnail and house details. Admin cards also show the landlord's contact.
- **Status after booking.** Landlords, agents and admins can press **Change status** on a house: *Available*, *Booked* or *Occupied*. Booked and Occupied houses are hidden from search counts and show a tag. On each viewing request, **Update status** sets New, Contacted, Viewing arranged, Booked, Rented or Not proceeding. Choosing Booked marks the house Booked, and Rented marks it Occupied. The tenant sees the new status under My enquiries.
- Deploy: `firebase deploy --only firestore,hosting` (and `functions` for push).
