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
