/**
 * Ruiru House Hunt: M-Pesa Daraja STK push for listing and featured fees.
 * Deploy: firebase deploy --only functions   (needs the Blaze plan)
 * Secrets (never put these in the website code):
 *   firebase functions:secrets:set MPESA_CONSUMER_KEY
 *   firebase functions:secrets:set MPESA_CONSUMER_SECRET
 *   firebase functions:secrets:set MPESA_PASSKEY
 *   firebase functions:secrets:set MPESA_CALLBACK_TOKEN   (any long random string)
 */
const crypto = require("crypto");
const { onCall, onRequest, HttpsError } = require("firebase-functions/v2/https");
const { onDocumentCreated } = require("firebase-functions/v2/firestore");
const { defineSecret, defineString } = require("firebase-functions/params");
const { setGlobalOptions } = require("firebase-functions/v2");
const admin = require("firebase-admin");

admin.initializeApp();
const db = admin.firestore();
const FV = admin.firestore.FieldValue;
setGlobalOptions({ region: "us-central1", maxInstances: 10 }); // keep in sync with getFunctions(app, "us-central1") in app.js

const KEY = defineSecret("MPESA_CONSUMER_KEY");
const SECRET = defineSecret("MPESA_CONSUMER_SECRET");
const PASSKEY = defineSecret("MPESA_PASSKEY");
const CBTOKEN = defineSecret("MPESA_CALLBACK_TOKEN");
const SHORTCODE = defineString("MPESA_SHORTCODE");
const TILL = defineString("MPESA_TILL", { default: "" });
const ENV = defineString("MPESA_ENV", { default: "sandbox" });
const CBURL = defineString("MPESA_CALLBACK_URL");

const host = () => (ENV.value() === "production" ? "https://api.safaricom.co.ke" : "https://sandbox.safaricom.co.ke");
const stamp = () => new Date(Date.now() + 3 * 3600e3).toISOString().replace(/[-:T]/g, "").slice(0, 14); // East Africa time
const password = ts => Buffer.from(SHORTCODE.value() + PASSKEY.value() + ts).toString("base64");
const phone254 = p => { const d = String(p || "").replace(/\D/g, ""); const m = d.match(/^(?:254|0)([17]\d{8})$/); return m ? "254" + m[1] : null; };
const safeEq = (a, b) => { const x = Buffer.from(String(a || "")), y = Buffer.from(String(b || "")); return x.length === y.length && crypto.timingSafeEqual(x, y); };

async function token() {
  const r = await fetch(host() + "/oauth/v1/generate?grant_type=client_credentials", {
    headers: { Authorization: "Basic " + Buffer.from(KEY.value() + ":" + SECRET.value()).toString("base64") },
  });
  if (!r.ok) throw new HttpsError("unavailable", "M-Pesa is not reachable right now. Try again shortly.");
  return (await r.json()).access_token;
}

/** The price is always worked out here from Firestore, never taken from the browser. */
async function priceFor(uid, listingId, purpose) {
  const [st, bl, ls, us] = await Promise.all([
    db.doc("settings/billing").get(), db.doc("billing/" + uid).get(),
    db.doc("listings/" + listingId).get(), db.doc("users/" + uid).get(),
  ]);
  const s = st.data() || {}, b = bl.data() || {}, l = ls.data(), u = us.data() || {};
  if (!s.stk) throw new HttpsError("failed-precondition", "The M-Pesa prompt is not open yet. Pay with the till code instead.");
  if (!["landlord", "agent"].includes(u.role) || u.active === false) throw new HttpsError("permission-denied", "Not allowed.");
  if (!l || l.landlordId !== uid) throw new HttpsError("permission-denied", "That is not your listing.");
  if (l.status !== "approved") throw new HttpsError("failed-precondition", "You can pay after the listing is approved.");
  const amount = Math.round(purpose === "featured" ? +s.featuredFee : b.customFee != null ? +b.customFee : +s.listingFee);
  if (!(amount >= 1)) throw new HttpsError("failed-precondition", "There is nothing to pay for this.");
  return { amount, listing: l, user: u };
}

exports.stkPush = onCall({ secrets: [KEY, SECRET, PASSKEY, CBTOKEN] }, async req => {
  if (!req.auth) throw new HttpsError("unauthenticated", "Log in first.");
  if (!req.auth.token.email_verified) throw new HttpsError("failed-precondition", "Verify your email first.");
  const { listingId, purpose, phone } = req.data || {};
  if (typeof listingId !== "string" || !["listing", "featured"].includes(purpose)) throw new HttpsError("invalid-argument", "Bad request.");
  const msisdn = phone254(phone);
  if (!msisdn) throw new HttpsError("invalid-argument", "Enter a valid Safaricom number.");
  const uid = req.auth.uid;

  // One prompt at a time per listing (stops double charging)
  const recent = await db.collection("mpesa").where("uid", "==", uid).where("listingId", "==", listingId).where("status", "==", "pending").get();
  if (recent.docs.some(d => Date.now() - (d.data().createdAt?.toMillis?.() || 0) < 2 * 60e3))
    throw new HttpsError("already-exists", "A prompt was just sent. Check your phone, or wait 2 minutes to try again.");

  const { amount, listing, user } = await priceFor(uid, listingId, purpose);
  const ts = stamp(), till = TILL.value();
  const r = await fetch(host() + "/mpesa/stkpush/v1/processrequest", {
    method: "POST",
    headers: { Authorization: "Bearer " + (await token()), "Content-Type": "application/json" },
    body: JSON.stringify({
      BusinessShortCode: SHORTCODE.value(), Password: password(ts), Timestamp: ts,
      TransactionType: till ? "CustomerBuyGoodsOnline" : "CustomerPayBillOnline",
      Amount: amount, PartyA: msisdn, PartyB: till || SHORTCODE.value(), PhoneNumber: msisdn,
      CallBackURL: CBURL.value() + "?t=" + encodeURIComponent(CBTOKEN.value()),
      AccountReference: String(listing.ref || "RuiruHH").slice(0, 12), TransactionDesc: purpose === "featured" ? "Featured ad" : "Listing fee",
    }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || String(j.ResponseCode) !== "0" || !j.CheckoutRequestID)
    throw new HttpsError("unavailable", "M-Pesa did not accept the request. Try again or pay with the till code.");

  await db.doc("mpesa/" + j.CheckoutRequestID).set({
    uid, listingId, title: String(listing.title || "").slice(0, 80), landlordName: String(user.fullName || "").slice(0, 60),
    purpose, amount, phoneMasked: msisdn.slice(0, 5) + "****" + msisdn.slice(-3),
    status: "pending", createdAt: FV.serverTimestamp(),
  });
  return { checkoutId: j.CheckoutRequestID, message: "Check your phone and enter your M-Pesa PIN." };
});

/** Marks an attempt paid or failed. Safe to call twice: only a pending attempt changes. */
async function settle(checkoutId, ok, info) {
  const ref = db.doc("mpesa/" + checkoutId);
  await db.runTransaction(async tx => {
    const s = await tx.get(ref);
    if (!s.exists || s.data().status !== "pending") return;
    const d = s.data();
    if (!ok) { tx.update(ref, { status: "failed", desc: String(info.desc || "").slice(0, 120), settledAt: FV.serverTimestamp() }); return; }
    if (info.amount != null && info.amount < d.amount) { tx.update(ref, { status: "failed", desc: "Amount paid was less than the fee", settledAt: FV.serverTimestamp() }); return; }
    const lref = db.doc("listings/" + d.listingId);
    const [ls, bs] = await Promise.all([tx.get(lref), tx.get(db.doc("settings/billing"))]);
    const l = ls.data() || {}, b = bs.data() || {}, now = Date.now();
    if (d.purpose === "featured") {
      const days = +b.featuredDays || 7;
      tx.update(lref, { featured: true, featuredUntil: Math.max(now, l.featuredUntil || 0) + days * 864e5 });
    } else {
      const days = +b.listingDays || 30;
      tx.update(lref, { paidUntil: Math.max(now, l.paidUntil || 0) + days * 864e5 });
    }
    tx.update(ref, { status: "paid", receipt: info.receipt || "", settledAt: FV.serverTimestamp() });
    tx.set(db.collection("payments").doc(), {
      listingId: d.listingId, title: d.title, landlordId: d.uid, landlordName: d.landlordName, code: info.receipt || checkoutId,
      amount: d.amount, days: d.purpose === "featured" ? +b.featuredDays || 7 : +b.listingDays || 30, purpose: d.purpose, via: "stk", createdAt: FV.serverTimestamp(),
    });
  });
}

/** Safaricom calls this URL when the customer approves or cancels. The secret token proves the call is ours. */
exports.mpesaCallback = onRequest({ secrets: [CBTOKEN] }, async (req, res) => {
  if (req.method !== "POST" || !safeEq(req.query.t, CBTOKEN.value())) { res.status(403).send("Forbidden"); return; }
  const cb = req.body?.Body?.stkCallback;
  if (!cb?.CheckoutRequestID) { res.status(400).send("Bad request"); return; }
  const items = Object.fromEntries((cb.CallbackMetadata?.Item || []).map(i => [i.Name, i.Value]));
  try {
    await settle(cb.CheckoutRequestID, Number(cb.ResultCode) === 0, { desc: cb.ResultDesc, amount: items.Amount != null ? Number(items.Amount) : null, receipt: items.MpesaReceiptNumber });
  } catch (e) { console.error("callback", e); }
  res.json({ ResultCode: 0, ResultDesc: "Accepted" });
});

/** If the callback never arrived, the landlord can ask M-Pesa directly. */
exports.stkStatus = onCall({ secrets: [KEY, SECRET, PASSKEY] }, async req => {
  if (!req.auth) throw new HttpsError("unauthenticated", "Log in first.");
  const id = String(req.data?.checkoutId || "");
  const s = await db.doc("mpesa/" + id).get();
  if (!s.exists || s.data().uid !== req.auth.uid) throw new HttpsError("not-found", "Payment not found.");
  if (s.data().status !== "pending") return { status: s.data().status };
  const ts = stamp();
  const r = await fetch(host() + "/mpesa/stkpushquery/v1/query", {
    method: "POST", headers: { Authorization: "Bearer " + (await token()), "Content-Type": "application/json" },
    body: JSON.stringify({ BusinessShortCode: SHORTCODE.value(), Password: password(ts), Timestamp: ts, CheckoutRequestID: id }),
  });
  const j = await r.json().catch(() => ({}));
  if (j.ResultCode === undefined) return { status: "pending" };
  await settle(id, String(j.ResultCode) === "0", { desc: j.ResultDesc, amount: null, receipt: "" });
  return { status: (await db.doc("mpesa/" + id).get()).data().status };
});

/**
 * A tenant sends a viewing request: push a notification with the house photo and details.
 * The landlord gets the tenant's details; every admin also gets the landlord's details.
 * The trigger region must match your Firestore database location (see README). Set TRIGGER_REGION in functions/.env.
 */
exports.notifyInterest = onDocumentCreated({ document: "enquiries/{id}", region: process.env.TRIGGER_REGION || "us-central1" }, async ev => {
  const e = ev.data?.data();
  if (!e) return;
  const [ls, lp, lu, admins] = await Promise.all([
    db.doc("listings/" + e.propertyId).get(), db.doc("lprofile/" + e.landlordId).get(), db.doc("users/" + e.landlordId).get(),
    db.collection("users").where("role", "==", "admin").get(),
  ]);
  const l = ls.data() || {}, q = lp.data() || {}, u = lu.data() || {};
  const img = (l.images || []).find(x => /^https:\/\//.test(x));
  const house = [l.title || e.propertyTitle, l.area, l.rent ? "KSh " + Number(l.rent).toLocaleString("en-KE") : "", l.ref].filter(Boolean).join(" · ").slice(0, 160);
  const tenant = String(e.tenantName || "A tenant").slice(0, 40) + " (" + String(e.tenantPhone || "") + ")";
  const landlord = (q.fullName || u.fullName || "") + " " + (q.phone || u.phone || "") + (q.agency ? " (" + q.agency + ")" : "");
  const adminUids = admins.docs.map(d => d.id).filter(id => id !== e.landlordId);

  const send = async (uids, body) => {
    const snaps = await Promise.all(uids.map(x => db.doc("fcmTokens/" + x).get()));
    const pairs = snaps.map((s, i) => ({ uid: uids[i], token: s.data()?.token })).filter(p => p.token);
    if (!pairs.length) return;
    const r = await admin.messaging().sendEachForMulticast({
      tokens: pairs.map(p => p.token),
      notification: { title: "A tenant is interested", body: body.slice(0, 400), ...(img ? { imageUrl: img } : {}) },
      webpush: { fcmOptions: { link: "/" } },
    });
    await Promise.all(r.responses.map((x, i) => !x.success && /registration-token-not-registered|invalid-registration-token/.test(x.error?.code || "") ? db.doc("fcmTokens/" + pairs[i].uid).delete() : null));
  };
  await Promise.all([
    e.landlordId ? send([e.landlordId], tenant + " wants to view " + house) : null,
    adminUids.length ? send(adminUids, tenant + " wants to view " + house + ". Landlord: " + landlord.trim()) : null,
  ]);
});
