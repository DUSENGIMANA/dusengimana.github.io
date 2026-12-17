"use strict";
/* ==========================================================================
   PiCivic Legacy — payment & identity backend (Pi Mainnet only)

   Hosts (all of them are allowed by CORS and may also serve this app):
     Pi Developer Portal app : https://apppiciviclegacy0989.pinet.com
     Pi App Studio app       : https://apppiciviclegacy0618.pinet.com
     GitHub Pages frontend   : https://dusengimana.github.io
     Render backend + host   : https://dusengimana-github-io.onrender.com

   Endpoints
     GET  /                         serves index.html (or a JSON status when index.html is not deployed here)
     GET  /api/health               {status:"online"} — also used by the app to wake Render up
     POST /api/verify               Bearer <Pi access token>  -> {verified, uid, username}
     POST /api/payments/approve     Bearer token + {paymentId, projectId}
     POST /api/payments/complete    Bearer token + {paymentId, txid, projectId}
     POST /api/payments/incomplete  {paymentId}  (recovers a payment left unfinished)

   Environment variables (Render -> Environment)
     PI_API_KEY               REQUIRED for approve/complete: the Server API Key of THIS app in the Pi Developer Portal
     PI_API_BASE              optional, default https://api.minepi.com/v2
     PROJECT_CATALOG_JSON     optional JSON array that replaces the built-in project catalog
     EXTRA_ALLOWED_ORIGINS    optional, comma separated additional CORS origins
     PORT                     provided by Render

   Nothing here fails closed because DATABASE_URL or PROJECT_CATALOG_JSON is missing: the built-in
   catalog below is used and confirmations are kept in memory (they reset when the server restarts).
   ========================================================================== */

const path = require("path");
const fs = require("fs");

const PORT = Number(process.env.PORT) || 3000;
const PI_API_BASE = String(process.env.PI_API_BASE || "https://api.minepi.com/v2").replace(/\/+$/, "");
const PI_API_KEY = process.env.PI_API_KEY || process.env.PI_SERVER_API_KEY || process.env.PI_APP_API_KEY || "";
const MAX_CAP_SHARE = 0.25;                    // a per-citizen cap can never exceed 25% of a project's target
const RESERVATION_TTL_MS = 30 * 60 * 1000;     // an approved but unfinished payment holds its slice for 30 minutes

const ALLOWED_ORIGINS = [
  "https://apppiciviclegacy0989.pinet.com",
  "https://apppiciviclegacy0618.pinet.com",
  "https://dusengimana.github.io",
  "https://dusengimana-github-io.onrender.com"
].concat(String(process.env.EXTRA_ALLOWED_ORIGINS || "").split(",").map(s => s.trim()).filter(Boolean));

const STATIC_FILES = ["index.html", "documents.js", "privacy.html"];   // only these files are ever served

const r7 = n => Math.round(n * 1e7) / 1e7;
function httpError(status, message) {
  const e = new Error(message);
  e.status = status;
  e.publicMessage = message;
  return e;
}

/* ---------- built-in project catalog (mirrors the projects in index.html) ---------- */
const DEFAULT_CATALOG = [
  { id: "a1", title: "Nyamagabe Solar Mini-Grid Phase I", target: 500, minStake: 5, maxCap: 50, raised: 385.5 },
  { id: "a2", title: "Southern Province Clean Water Kiosks", target: 300, minStake: 4, maxCap: 40, raised: 210 },
  { id: "a3", title: "Kigali Innovation District Fiber Ring", target: 400, minStake: 3, maxCap: 30, raised: 400 },
  { id: "a4", title: "Regional Commuter Rail Feeder Hub", target: 85000, minStake: 10, maxCap: 850, raised: 1200 },
  { id: "a_b1", title: "Nyamagabe Mini-Hydro & Solar Grid", target: 45000, minStake: 5, maxCap: 500, raised: 0 },
  { id: "a_b2", title: "Morogoro Agro-Processing Hub", target: 60000, minStake: 5, maxCap: 600, raised: 0 }
];

function createCatalog(json) {
  let source = DEFAULT_CATALOG;
  if (json) {
    try {
      const parsed = JSON.parse(json);
      if (Array.isArray(parsed) && parsed.length) source = parsed;
      else console.warn("[CATALOG] PROJECT_CATALOG_JSON is empty; using the built-in catalog.");
    } catch (e) {
      console.warn("[CATALOG] PROJECT_CATALOG_JSON is not valid JSON; using the built-in catalog.");
    }
  }
  const map = new Map();
  source.forEach(p => {
    const t = {
      id: String(p && p.id), title: String((p && (p.title || p.id)) || ""),
      target: Number(p && p.target), minStake: Number(p && p.minStake), maxCap: Number(p && p.maxCap), raised: Number((p && p.raised) || 0)
    };
    const ok = /^[A-Za-z0-9_-]{1,64}$/.test(t.id) && t.target > 0 && t.minStake > 0 && t.maxCap >= t.minStake &&
      t.maxCap <= t.target * MAX_CAP_SHARE + 1e-9 && t.raised >= 0;
    if (!ok) { console.warn("[CATALOG] Skipping invalid project:", p && p.id); return; }
    map.set(t.id, t);
  });
  return map;
}

/* ---------- ledger: reservations, confirmed payments, per-citizen totals ---------- */
function createLedger(catalog) {
  const raised = new Map();
  const mine = new Map();
  const reservations = new Map();
  const confirmed = new Map();
  catalog.forEach(p => raised.set(p.id, p.raised));
  const key = (projectId, uid) => projectId + "|" + uid;

  function reserved(projectId, uid, exceptPaymentId) {
    const now = Date.now();
    let sum = 0;
    reservations.forEach((r, id) => {
      if (now - r.at > RESERVATION_TTL_MS) { reservations.delete(id); return; }
      if (id !== exceptPaymentId && r.projectId === projectId && (uid == null || r.uid === uid)) sum += r.amount;
    });
    return r7(sum);
  }

  // minStake <= amount <= min(maxCap - already invested by this Pioneer, remaining target)
  function evaluate(project, uid, amount, paymentId) {
    const remaining = r7(Math.max(0, project.target - (raised.get(project.id) || 0) - reserved(project.id, null, paymentId)));
    const capLeft = r7(Math.max(0, project.maxCap - (mine.get(key(project.id, uid)) || 0) - reserved(project.id, uid, paymentId)));
    const maxAllowed = r7(Math.min(capLeft, remaining));
    const minAllowed = r7(Math.min(project.minStake, maxAllowed));   // relaxes only for the last slice
    if (remaining <= 1e-9) return { ok: false, error: "Funding complete (100%) — contributions are locked." };
    if (capLeft <= 1e-9) return { ok: false, error: "The per-citizen equity cap for this project has been reached." };
    if (!Number.isFinite(amount) || amount <= 0) return { ok: false, error: "Invalid payment amount." };
    if (amount < minAllowed - 1e-9) return { ok: false, error: "Minimum investment is " + minAllowed + " Pi." };
    if (amount > maxAllowed + 1e-9) return { ok: false, error: "Maximum you can invest now is " + maxAllowed + " Pi." };
    return { ok: true, remaining, capLeft, minAllowed, maxAllowed };
  }

  return {
    evaluate,
    reserve: (paymentId, projectId, uid, amount) => reservations.set(paymentId, { projectId, uid, amount, at: Date.now() }),
    release: paymentId => reservations.delete(paymentId),
    get: paymentId => confirmed.get(paymentId) || null,
    raisedOf: projectId => raised.get(projectId) || 0,
    confirm(paymentId, rec) {
      const existing = confirmed.get(paymentId);
      if (existing) return existing;
      reservations.delete(paymentId);
      const record = { identifier: paymentId, uid: rec.uid, projectId: rec.projectId, amount: r7(rec.amount), txid: rec.txid, developerCompleted: true };
      confirmed.set(paymentId, record);
      raised.set(rec.projectId, r7((raised.get(rec.projectId) || 0) + record.amount));
      mine.set(key(rec.projectId, rec.uid), r7((mine.get(key(rec.projectId, rec.uid)) || 0) + record.amount));
      return record;
    }
  };
}

/* ---------- Pi Platform API client ---------- */
function createPiClient(axios, cfg) {
  const http = axios.create({ baseURL: cfg.piApiBase, timeout: 20000 });
  const keyHeaders = () => {
    if (!cfg.piApiKey) throw httpError(503, "The server is missing PI_API_KEY (Render -> Environment). Payments cannot be approved yet.");
    return { Authorization: "Key " + cfg.piApiKey };
  };
  const call = async (fn, authStatus, authMessage) => {
    try {
      return (await fn()).data;
    } catch (e) {
      if (e.status) throw e;                                   // already one of ours
      const st = e.response && e.response.status;
      console.warn("[PI API]", st || "no response", e.message);
      if (authStatus && (st === 401 || st === 403)) throw httpError(authStatus, authMessage);
      if (st === 404) throw httpError(404, "Pi Platform: not found.");
      throw httpError(502, "Pi Platform request failed" + (st ? " (HTTP " + st + ")" : ": " + e.message));
    }
  };
  const enc = encodeURIComponent;
  return {
    me: token => call(() => http.get("/me", { headers: { Authorization: "Bearer " + token } }), 401, "Pi did not accept this access token. Sign in again."),
    getPayment: id => call(() => http.get("/payments/" + enc(id), { headers: keyHeaders() })),
    approve: id => call(() => http.post("/payments/" + enc(id) + "/approve", {}, { headers: keyHeaders() })),
    complete: (id, txid) => call(() => http.post("/payments/" + enc(id) + "/complete", { txid }, { headers: keyHeaders() })),
    cancel: id => call(() => http.post("/payments/" + enc(id) + "/cancel", {}, { headers: keyHeaders() }))
  };
}

/* ---------- request handlers (plain functions: (req, res), easy to test) ---------- */
function createHandlers({ pi, ledger, catalog, config }) {
  const PAYMENT_ID = /^[A-Za-z0-9_.:-]{4,128}$/;
  const PROJECT_ID = /^[A-Za-z0-9_-]{1,64}$/;
  const TXID = /^[A-Za-z0-9]{8,128}$/;

  const wrap = fn => async (req, res) => {
    try {
      const net = req.body && req.body.network;
      if (net && String(net).toUpperCase() !== "MAINNET") throw httpError(400, "Only Pi Mainnet is supported.");
      await fn(req, res);
    } catch (e) {
      const status = e.status || 500;
      if (status >= 500) console.error("[ERROR]", req.path || "", e.message);
      res.status(status).json({ error: e.publicMessage || "Internal server error" });
    }
  };

  async function authenticate(req) {
    const m = /^Bearer\s+(\S+)$/i.exec(String((req.headers && (req.headers.authorization || req.headers.Authorization)) || ""));
    if (!m) throw httpError(401, "Missing Pi access token.");
    const me = await pi.me(m[1]);
    if (!me || !me.uid) throw httpError(401, "Pi did not confirm this access token.");
    return { uid: String(me.uid), username: String(me.username || "") };
  }

  const paymentIdOf = body => {
    const id = body && body.paymentId;
    if (typeof id !== "string" || !PAYMENT_ID.test(id)) throw httpError(400, "Invalid paymentId.");
    return id;
  };
  const projectIdOf = (payment, body) => {
    const fromPayment = payment && payment.metadata && payment.metadata.projectId ? String(payment.metadata.projectId) : "";
    const fromBody = body && body.projectId ? String(body.projectId) : "";
    if (fromPayment && fromBody && fromPayment !== fromBody) throw httpError(400, "The payment belongs to a different project.");
    const id = fromPayment || fromBody;
    if (!PROJECT_ID.test(id)) throw httpError(400, "Missing or invalid projectId.");
    return id;
  };
  const statusOf = payment => (payment && payment.status) || {};
  const txidOf = payment => (payment && payment.transaction && payment.transaction.txid) || "";
  const requireOwner = (payment, uid) => {
    if (!payment || String(payment.user_uid) !== uid) throw httpError(403, "This payment does not belong to the signed-in Pioneer.");
  };

  const health = (req, res) => res.json({
    status: "online", network: "MAINNET", service: "picivic-backend",
    piApiKeyConfigured: !!config.piApiKey, projects: catalog.size, time: new Date().toISOString()
  });

  const verify = wrap(async (req, res) => {
    const user = await authenticate(req);
    res.json({ verified: true, uid: user.uid, username: user.username, network: "MAINNET" });
  });

  const approve = wrap(async (req, res) => {
    const paymentId = paymentIdOf(req.body);
    const user = await authenticate(req);
    const payment = await pi.getPayment(paymentId);
    requireOwner(payment, user.uid);
    const st = statusOf(payment);
    if (st.cancelled || st.user_cancelled) throw httpError(409, "This payment was cancelled.");
    if (payment.direction && payment.direction !== "user_to_app") throw httpError(400, "Unsupported payment direction.");

    const projectId = projectIdOf(payment, req.body);
    const project = catalog.get(projectId);
    if (!project) throw httpError(404, "This project is not open for Pi contributions on the server.");

    const amount = Number(payment.amount);
    const verdict = ledger.evaluate(project, user.uid, amount, paymentId);
    if (!verdict.ok) throw httpError(400, verdict.error);

    ledger.reserve(paymentId, projectId, user.uid, amount);
    try {
      if (!st.developer_approved) await pi.approve(paymentId);
    } catch (e) {
      ledger.release(paymentId);
      throw e;
    }
    console.log("[APPROVED]", paymentId, projectId, amount);
    res.json({ approved: true, projectId, amount });
  });

  // Credits a payment that Pi reports as completed on the blockchain, exactly once.
  async function recordPayment(paymentId, payment, txid, projectId) {
    const done = ledger.get(paymentId);
    if (done) return done;
    return ledger.confirm(paymentId, { uid: String(payment.user_uid), projectId, amount: Number(payment.amount), txid });
  }

  const complete = wrap(async (req, res) => {
    const paymentId = paymentIdOf(req.body);
    const txid = req.body && req.body.txid;
    if (typeof txid !== "string" || !TXID.test(txid)) throw httpError(400, "Missing or invalid txid.");
    const user = await authenticate(req);

    const existing = ledger.get(paymentId);
    if (existing) {
      if (existing.uid !== user.uid) throw httpError(403, "This payment does not belong to the signed-in Pioneer.");
      return res.json({ completed: true, payment: existing });
    }

    const payment = await pi.getPayment(paymentId);
    requireOwner(payment, user.uid);
    const st = statusOf(payment);
    if (st.cancelled || st.user_cancelled) throw httpError(409, "This payment was cancelled.");
    if (!st.developer_approved) throw httpError(409, "This payment was not approved by the server.");
    const onChain = txidOf(payment);
    if (onChain && onChain !== txid) throw httpError(400, "The transaction id does not match the Pi Platform record.");
    const projectId = projectIdOf(payment, req.body);
    if (!catalog.has(projectId)) throw httpError(404, "This project is not open for Pi contributions on the server.");

    if (!st.developer_completed) await pi.complete(paymentId, txid);
    const record = await recordPayment(paymentId, payment, txid, projectId);
    console.log("[COMPLETED]", paymentId, projectId, record.amount);
    res.json({ completed: true, payment: record });
  });

  const incomplete = wrap(async (req, res) => {
    const paymentId = paymentIdOf(req.body);
    let signedIn = null;
    if (req.headers && (req.headers.authorization || req.headers.Authorization)) signedIn = await authenticate(req);
    const payment = await pi.getPayment(paymentId);
    if (signedIn) requireOwner(payment, signedIn.uid);
    const st = statusOf(payment);
    const txid = txidOf(payment);
    const projectId = payment && payment.metadata && payment.metadata.projectId ? String(payment.metadata.projectId) : "";

    if (st.cancelled || st.user_cancelled) return res.json({ completed: false, cancelled: true });

    if (txid && (st.developer_completed || st.developer_approved)) {
      if (!st.developer_completed) await pi.complete(paymentId, txid);
      if (!PROJECT_ID.test(projectId)) return res.json({ completed: false, pending: true, message: "The payment has no project reference." });
      const record = await recordPayment(paymentId, payment, txid, projectId);
      console.log("[RECOVERED]", paymentId, projectId, record.amount);
      return res.json({ completed: true, payment: record });
    }

    // Approved or created, but never signed on the blockchain: cancel it so the Pioneer can start a new payment.
    try { await pi.cancel(paymentId); ledger.release(paymentId); } catch (e) {
      return res.json({ completed: false, pending: true, message: "It will be checked again next time you sign in." });
    }
    res.json({ completed: false, cancelled: true });
  });

  return { health, verify, approve, complete, incomplete };
}

/* ---------- Express wiring ---------- */
function createApp(deps) {
  const express = require("express");
  const cors = require("cors");
  const h = createHandlers(deps);
  const app = express();
  app.disable("x-powered-by");
  app.use(cors({
    origin(origin, cb) {
      if (!origin || ALLOWED_ORIGINS.indexOf(origin) >= 0) return cb(null, true);
      console.warn("[CORS] blocked origin:", origin);
      return cb(Object.assign(new Error("Origin not allowed"), { status: 403 }));
    },
    methods: ["GET", "POST", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    maxAge: 600
  }));
  app.use(express.json({ limit: "20kb" }));

  app.get("/api/health", h.health);
  app.get("/healthz", h.health);
  app.post("/api/verify", h.verify);
  app.post("/api/payments/approve", h.approve);
  app.post("/api/payments/complete", h.complete);
  app.post("/api/payments/incomplete", h.incomplete);

  // Render also hosts the web app: serve only the three public files.
  STATIC_FILES.forEach(name => {
    const route = name === "index.html" ? ["/", "/index.html"] : ["/" + name];
    app.get(route, (req, res, next) => {
      const file = path.join(__dirname, name);
      if (!fs.existsSync(file)) return name === "index.html" ? h.health(req, res) : next();
      res.set("Cache-Control", "no-cache");
      res.sendFile(file);
    });
  });

  app.use((req, res) => res.status(404).json({ error: "Not found" }));
  app.use((err, req, res, next) => {          // eslint-disable-line no-unused-vars
    const status = err.status || (err.type === "entity.parse.failed" ? 400 : 500);
    res.status(status).json({ error: status >= 500 ? "Internal server error" : err.message });
  });
  return app;
}

function start() {
  const axios = require("axios");
  const config = { piApiBase: PI_API_BASE, piApiKey: PI_API_KEY };
  const catalog = createCatalog(process.env.PROJECT_CATALOG_JSON);
  const ledger = createLedger(catalog);
  const pi = createPiClient(axios, config);
  const app = createApp({ pi, ledger, catalog, config });
  process.on("unhandledRejection", e => console.error("[UNHANDLED]", e));
  app.listen(PORT, "0.0.0.0", () => {
    console.log("PiCivic backend online on port " + PORT + " • Pi API: " + PI_API_BASE + " • projects: " + catalog.size);
    if (!PI_API_KEY) console.warn("WARNING: PI_API_KEY is not set — sign-in verification works, but payments cannot be approved.");
  });
}

module.exports = { createCatalog, createLedger, createPiClient, createHandlers, createApp, ALLOWED_ORIGINS, DEFAULT_CATALOG };

if (require.main === module) start();
