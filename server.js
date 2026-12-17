"use strict";

/**
 * PiCivic Legacy - Backend (Pi Mainnet only)
 *
 * - Testnet is permanently disabled.
 * - The backend is the final authority for project prices and funding caps.
 * - Financial operations FAIL CLOSED unless:
 *     (a) a valid server-side project catalog is configured (PROJECT_CATALOG_JSON), and
 *     (b) a persistent PostgreSQL ledger is reachable (DATABASE_URL).
 *
 * Dependencies: express, axios, cors (existing) + pg (required for the ledger).
 */

const crypto = require("crypto");
const express = require("express");
const axios = require("axios");
const cors = require("cors");

const app = express();
app.set("trust proxy", 1); // Render sits behind one proxy; needed for correct client IPs.
app.disable("x-powered-by");

// ======================================================
// 1. CONFIGURATION
// ======================================================

const PI_API_BASE = "https://api.minepi.com/v2";
const PI_API_KEY = process.env.PI_API_KEY || "";

// Official Pi Platform value of Payment.network for Mainnet.
// (Testnet payments report "Pi Testnet" and are always rejected.)
const PI_MAINNET_NETWORK_NAME = "Pi Network";

const allowedOrigins = [
  "https://dusengimana.github.io",
  "https://apppiciviclegacy0618.pinet.com"
];

const RESERVATION_TTL_MINUTES = clampInt(process.env.RESERVATION_TTL_MINUTES, 60, 5, 1440);
const REQUIRE_TX_VERIFIED = process.env.REQUIRE_TX_VERIFIED === "true";
const UNITS_PER_PI = 10000000n; // Pi uses 7 decimal places.

function clampInt(value, fallback, min, max) {
  const n = parseInt(value, 10);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

// ======================================================
// 2. ERRORS, AMOUNTS, SMALL HELPERS
// ======================================================

class HttpError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

function toUnits(value) {
  let s = null;
  if (typeof value === "number" && Number.isFinite(value)) s = value.toFixed(7);
  else if (typeof value === "string") s = value.trim();
  if (!s || !/^\d+(\.\d{1,7})?$/.test(s)) return null;
  const parts = s.split(".");
  const frac = (parts[1] || "").padEnd(7, "0");
  return BigInt(parts[0]) * UNITS_PER_PI + BigInt(frac);
}

function unitsToString(units) {
  const whole = units / UNITS_PER_PI;
  const frac = (units % UNITS_PER_PI).toString().padStart(7, "0").replace(/0+$/, "");
  return frac ? `${whole}.${frac}` : `${whole}`;
}

function isPlainObject(v) {
  return v !== null && typeof v === "object" && !Array.isArray(v);
}

function validateId(value, label, max) {
  if (typeof value !== "string") throw new HttpError(400, "invalid_" + label, `Invalid or missing ${label}.`);
  const v = value.trim();
  if (!v || v.length > (max || 256) || !/^[A-Za-z0-9._:\-]+$/.test(v)) {
    throw new HttpError(400, "invalid_" + label, `Invalid or missing ${label}.`);
  }
  return v;
}

function requireMainnet(value) {
  if (value === "MAINNET") return "MAINNET";
  if (typeof value === "string" && /test|sandbox/i.test(value)) {
    throw new HttpError(403, "testnet_disabled", "Testnet is permanently disabled. PiCivic Legacy supports Pi Mainnet only.");
  }
  throw new HttpError(400, "invalid_network", 'Invalid network. Only "MAINNET" is supported.');
}

function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

// ======================================================
// 3. PROJECT CATALOG (authoritative, server-side)
// ======================================================
//
// Supplied via PROJECT_CATALOG_JSON (no project data was available to this
// backend's source, so NOTHING is invented here). Format:
//
// [
//   {
//     "id": "<existing frontend project id>",
//     "name": "<display name>",
//     "fixedAmount": "<Pi per contribution, string>",
//     "targetAmount": "<total funding target in Pi, string>",
//     "maxPerPioneer": "<optional cap per Pioneer in Pi, string>",
//     "memo": "<exact memo the frontend sends for this project>"
//   }
// ]
//
// Entries missing a required value are rejected as configuration issues and
// are NEVER given a default price.

const catalog = new Map();
const catalogIssues = [];

function loadCatalog() {
  const raw = process.env.PROJECT_CATALOG_JSON;
  if (!raw) {
    catalogIssues.push("PROJECT_CATALOG_JSON is not set.");
    return;
  }
  let list;
  try {
    list = JSON.parse(raw);
  } catch (e) {
    catalogIssues.push("PROJECT_CATALOG_JSON is not valid JSON.");
    return;
  }
  if (!Array.isArray(list) || list.length === 0) {
    catalogIssues.push("PROJECT_CATALOG_JSON must be a non-empty array.");
    return;
  }
  for (const item of list) {
    const label = isPlainObject(item) && typeof item.id === "string" ? item.id : "(unknown)";
    try {
      if (!isPlainObject(item)) throw new Error("entry is not an object");
      const id = validateId(item.id, "projectId", 128);
      if (catalog.has(id)) throw new Error("duplicate project id");
      const fixedUnits = toUnits(item.fixedAmount);
      const targetUnits = toUnits(item.targetAmount);
      if (!fixedUnits || fixedUnits <= 0n) throw new Error("fixedAmount missing or invalid");
      if (!targetUnits || targetUnits < fixedUnits) throw new Error("targetAmount missing, invalid or below fixedAmount");
      let maxPerPioneerUnits = null;
      if (item.maxPerPioneer !== undefined && item.maxPerPioneer !== null) {
        maxPerPioneerUnits = toUnits(item.maxPerPioneer);
        if (!maxPerPioneerUnits || maxPerPioneerUnits < fixedUnits) throw new Error("maxPerPioneer invalid or below fixedAmount");
      }
      if (typeof item.memo !== "string" || item.memo.length === 0 || item.memo.length > 500) {
        throw new Error("memo missing or invalid");
      }
      catalog.set(id, Object.freeze({
        id,
        name: typeof item.name === "string" ? item.name.slice(0, 200) : id,
        fixedUnits,
        targetUnits,
        maxPerPioneerUnits,
        memo: item.memo
      }));
    } catch (e) {
      catalogIssues.push(`Project ${label}: ${e.message}`);
    }
  }
}
loadCatalog();
if (catalogIssues.length) {
  console.error("[CATALOG CONFIGURATION ISSUES]", catalogIssues);
}

// ======================================================
// 4. PERSISTENT LEDGER (PostgreSQL)
// ======================================================
//
// Without DATABASE_URL (and the `pg` package) no payment is approved or
// completed: funding caps and duplicate protection cannot be enforced safely.

let pool = null;
let ledgerReady = false;

async function initLedger() {
  if (!process.env.DATABASE_URL) {
    console.error("[LEDGER] DATABASE_URL is not set. Financial operations are DISABLED (fail closed).");
    return;
  }
  try {
    const { Pool } = require("pg");
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.DATABASE_SSL === "true" ? { rejectUnauthorized: false } : false,
      max: 5,
      connectionTimeoutMillis: 10000
    });
    await pool.query(`
      CREATE TABLE IF NOT EXISTS pi_payments (
        payment_id   TEXT PRIMARY KEY,
        network      TEXT NOT NULL,
        uid          TEXT NOT NULL,
        username     TEXT,
        project_id   TEXT NOT NULL,
        amount_units BIGINT NOT NULL CHECK (amount_units > 0),
        memo         TEXT,
        txid         TEXT,
        status       TEXT NOT NULL CHECK (status IN ('reserved','approved','completed','cancelled')),
        created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
        updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
      );
      CREATE INDEX IF NOT EXISTS pi_payments_project_idx ON pi_payments (project_id, status);
      CREATE INDEX IF NOT EXISTS pi_payments_project_uid_idx ON pi_payments (project_id, uid);
      CREATE UNIQUE INDEX IF NOT EXISTS pi_payments_txid_uq ON pi_payments (txid) WHERE txid IS NOT NULL;
    `);
    ledgerReady = true;
    console.log("[LEDGER] PostgreSQL ledger ready.");
  } catch (e) {
    ledgerReady = false;
    console.error("[LEDGER] Initialisation failed:", e.code || e.message);
  }
}

function requireFinancialInfrastructure() {
  if (catalog.size === 0) {
    throw new HttpError(503, "catalog_not_configured", "Project catalog is not configured. Financial operations are disabled.");
  }
  if (!PI_API_KEY) {
    throw new HttpError(503, "api_key_not_configured", "Pi API key is not configured.");
  }
  if (!ledgerReady) {
    throw new HttpError(503, "ledger_unavailable", "Persistent payment ledger is unavailable. Financial operations are disabled.");
  }
}

async function withTx(fn) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (e) {
    try { await client.query("ROLLBACK"); } catch (_) { /* ignore */ }
    throw e;
  } finally {
    client.release();
  }
}

const ACTIVE_FILTER = `
  (status = 'completed'
   OR (status IN ('reserved','approved') AND updated_at > now() - make_interval(mins => $4::int)))
`;

async function readTotals(client, projectId, uid, excludePaymentId) {
  const r = await client.query(
    `SELECT COALESCE(SUM(amount_units),0)::text AS total,
            COALESCE(SUM(CASE WHEN uid = $2 THEN amount_units ELSE 0 END),0)::text AS mine
       FROM pi_payments
      WHERE project_id = $1 AND payment_id <> $3 AND ${ACTIVE_FILTER}`,
    [projectId, uid, excludePaymentId, RESERVATION_TTL_MINUTES]
  );
  return { total: BigInt(r.rows[0].total), mine: BigInt(r.rows[0].mine) };
}

/**
 * Reserve (or refresh) a payment in the ledger under a per-project lock.
 * skipCapacity=true is used ONLY to record a payment that Pi already completed
 * (the money has moved; the ledger must reflect reality).
 */
async function reservePayment({ paymentId, uid, username, project, memo, status, skipCapacity }) {
  return withTx(async (client) => {
    await client.query("SELECT pg_advisory_xact_lock(hashtext($1))", ["project:" + project.id]);

    const existing = await client.query("SELECT * FROM pi_payments WHERE payment_id = $1 FOR UPDATE", [paymentId]);
    const row = existing.rows[0];

    if (row) {
      if (
        row.uid !== uid ||
        row.project_id !== project.id ||
        BigInt(row.amount_units) !== project.fixedUnits
      ) {
        throw new HttpError(409, "ledger_mismatch", "Payment conflicts with an existing ledger record.");
      }
      if (row.status === "completed") return { alreadyCompleted: true, txid: row.txid };
    }

    if (!skipCapacity) {
      const { total, mine } = await readTotals(client, project.id, uid, paymentId);
      if (total + project.fixedUnits > project.targetUnits) {
        throw new HttpError(409, "project_closed", "This project cannot accept further contributions; remaining funding is below the fixed contribution amount.");
      }
      if (project.maxPerPioneerUnits !== null && mine + project.fixedUnits > project.maxPerPioneerUnits) {
        throw new HttpError(409, "pioneer_cap_reached", "The maximum contribution per Pioneer for this project has been reached.");
      }
    }

    await client.query(
      `INSERT INTO pi_payments (payment_id, network, uid, username, project_id, amount_units, memo, status)
       VALUES ($1,'MAINNET',$2,$3,$4,$5,$6,$7)
       ON CONFLICT (payment_id) DO UPDATE
         SET status = CASE WHEN pi_payments.status = 'completed' THEN 'completed' ELSE EXCLUDED.status END,
             updated_at = now()`,
      [paymentId, uid, username || null, project.id, project.fixedUnits.toString(), memo, status]
    );
    return { alreadyCompleted: false };
  });
}

async function markLedger(paymentId, status, txid) {
  await pool.query(
    `UPDATE pi_payments
        SET status = $2, txid = COALESCE($3, txid), updated_at = now()
      WHERE payment_id = $1 AND status <> 'completed'`,
    [paymentId, status, txid || null]
  );
}

async function getFunding(project) {
  const client = await pool.connect();
  try {
    const { total } = await readTotals(client, project.id, "", "");
    const remaining = project.targetUnits > total ? project.targetUnits - total : 0n;
    return {
      projectId: project.id,
      fixedAmount: unitsToString(project.fixedUnits),
      targetAmount: unitsToString(project.targetUnits),
      committedAmount: unitsToString(total),
      remainingAmount: unitsToString(remaining),
      open: remaining >= project.fixedUnits
    };
  } finally {
    client.release();
  }
}

// ======================================================
// 5. PI PLATFORM API
// ======================================================

function piFailure(error, context) {
  const status = error.response && error.response.status;
  const detail = error.response && error.response.data && (error.response.data.error_message || error.response.data.error);
  console.error(`[PI API ERROR] ${context} | HTTP ${status || "n/a"} | ${typeof detail === "string" ? detail : error.code || error.message}`);
  if (status === 404) return new HttpError(404, "pi_payment_not_found", "Payment was not found on Pi Mainnet.");
  return new HttpError(502, "pi_api_error", "Pi Platform API request failed.");
}

async function piServerRequest(method, endpoint, body) {
  const config = {
    headers: { Authorization: `Key ${PI_API_KEY}`, "Content-Type": "application/json" },
    timeout: 20000
  };
  const url = `${PI_API_BASE}${endpoint}`;
  return method === "GET" ? axios.get(url, config) : axios.post(url, body || {}, config);
}

async function fetchPiPayment(paymentId) {
  try {
    const res = await piServerRequest("GET", `/payments/${encodeURIComponent(paymentId)}`);
    if (!isPlainObject(res.data) || res.data.identifier !== paymentId) {
      throw new HttpError(502, "pi_payment_mismatch", "Pi returned an unexpected payment record.");
    }
    return res.data;
  } catch (e) {
    if (e instanceof HttpError) throw e;
    throw piFailure(e, "GET payment");
  }
}

async function piPost(paymentId, action, body) {
  try {
    await piServerRequest("POST", `/payments/${encodeURIComponent(paymentId)}/${action}`, body);
  } catch (e) {
    throw piFailure(e, "POST " + action);
  }
}

// ======================================================
// 6. PIONEER AUTHENTICATION
// ======================================================

const tokenCache = new Map(); // sha256(token) -> { uid, username, exp }
const TOKEN_CACHE_MS = 60 * 1000;

async function verifyPioneerToken(accessToken) {
  if (!accessToken || accessToken.length > 4096 || /\s/.test(accessToken) || accessToken.toLowerCase() === "demo") {
    throw new HttpError(401, "invalid_token", "Invalid or expired Pioneer session token.");
  }
  const key = crypto.createHash("sha256").update(accessToken).digest("hex");
  const cached = tokenCache.get(key);
  if (cached && cached.exp > Date.now()) return cached;

  let data;
  try {
    const res = await axios.get(`${PI_API_BASE}/me`, {
      headers: { Authorization: `Bearer ${accessToken}` },
      timeout: 20000
    });
    data = res.data;
  } catch (e) {
    const status = e.response && e.response.status;
    console.error(`[VERIFY ERROR] HTTP ${status || "n/a"} ${e.code || ""}`);
    if (status === 401 || status === 403) {
      throw new HttpError(401, "invalid_token", "Invalid or expired Pioneer session token.");
    }
    throw new HttpError(502, "pi_api_error", "Pi identity service unavailable.");
  }

  if (!isPlainObject(data) || typeof data.uid !== "string" || !data.uid || data.uid.length > 128) {
    throw new HttpError(401, "invalid_token", "Pi identity could not be verified.");
  }
  if (data.uid.toLowerCase() === "demo") {
    throw new HttpError(403, "demo_not_allowed", "Demo identity cannot access real payment endpoints.");
  }

  const identity = {
    uid: data.uid,
    username: typeof data.username === "string" ? data.username.slice(0, 128) : null,
    exp: Date.now() + TOKEN_CACHE_MS
  };
  if (tokenCache.size > 2000) {
    for (const [k, v] of tokenCache) if (v.exp <= Date.now()) tokenCache.delete(k);
    if (tokenCache.size > 2000) tokenCache.clear();
  }
  tokenCache.set(key, identity);
  return identity;
}

const requirePioneer = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || "";
  if (!header.startsWith("Bearer ")) {
    throw new HttpError(401, "missing_token", "Missing Bearer access token.");
  }
  const token = header.slice(7).trim();
  if (!token) throw new HttpError(401, "missing_token", "Empty access token.");
  req.pioneer = await verifyPioneerToken(token);
  next();
});

// ======================================================
// 7. PAYMENT VALIDATION AGAINST THE ACTUAL PI RECORD
// ======================================================
//
// Fields used (Pi Platform PaymentDTO): identifier, user_uid, amount, memo,
// metadata, direction, network, status{developer_approved, transaction_verified,
// developer_completed, cancelled, user_cancelled}, transaction{txid, verified}.

function paymentFlags(p) {
  const s = isPlainObject(p.status) ? p.status : {};
  return {
    approved: s.developer_approved === true,
    txVerified: s.transaction_verified === true,
    completed: s.developer_completed === true,
    cancelled: s.cancelled === true || s.user_cancelled === true
  };
}

function validatePaymentRecord(piPayment, paymentId, uid, clientProjectId) {
  if (piPayment.identifier !== paymentId) {
    throw new HttpError(409, "payment_mismatch", "Payment identifier mismatch.");
  }
  if (piPayment.network !== PI_MAINNET_NETWORK_NAME) {
    throw new HttpError(403, "not_mainnet", "Payment is not a Pi Mainnet payment. Testnet is disabled.");
  }
  if (piPayment.user_uid !== uid) {
    throw new HttpError(403, "payment_owner_mismatch", "Payment does not belong to the authenticated Pioneer.");
  }
  if (piPayment.direction !== "user_to_app") {
    throw new HttpError(409, "invalid_direction", "Payment direction is not user-to-app.");
  }

  const metadata = isPlainObject(piPayment.metadata) ? piPayment.metadata : null;
  if (!metadata || typeof metadata.projectId !== "string") {
    throw new HttpError(409, "metadata_invalid", "Payment metadata is missing a project ID.");
  }
  const project = catalog.get(metadata.projectId);
  if (!project) {
    throw new HttpError(409, "unknown_project", "Payment references an unknown project.");
  }
  if (clientProjectId !== undefined && clientProjectId !== project.id) {
    throw new HttpError(409, "project_mismatch", "Submitted project ID does not match the payment record.");
  }

  const units = toUnits(piPayment.amount);
  if (units === null || units !== project.fixedUnits) {
    throw new HttpError(409, "amount_mismatch", "Payment amount does not equal the project's fixed contribution amount.");
  }
  if (piPayment.memo !== project.memo) {
    throw new HttpError(409, "memo_mismatch", "Payment memo does not match the expected project memo.");
  }
  return project;
}

// Prevents concurrent processing of the same payment inside this process.
const inFlight = new Set();
async function exclusive(paymentId, fn) {
  if (inFlight.has(paymentId)) {
    throw new HttpError(409, "in_progress", "This payment is already being processed.");
  }
  inFlight.add(paymentId);
  try {
    return await fn();
  } finally {
    inFlight.delete(paymentId);
  }
}

/**
 * Shared completion path used by /complete and /incomplete.
 * Success is reported only when Pi's own record shows developer_completed.
 */
async function finalizePayment({ pioneer, paymentId, piPayment, project, clientTxid }) {
  const flags = paymentFlags(piPayment);
  const piTxid = piPayment.transaction && piPayment.transaction.txid;

  if (flags.completed) {
    if (typeof piTxid !== "string" || !piTxid) {
      throw new HttpError(502, "pi_record_incomplete", "Pi marks the payment completed but returned no transaction ID.");
    }
    if (clientTxid && clientTxid !== piTxid) {
      throw new HttpError(409, "txid_mismatch", "The submitted transaction ID does not match the Pi payment record.");
    }
    await reservePayment({
      paymentId, uid: pioneer.uid, username: pioneer.username, project,
      memo: piPayment.memo, status: "completed", skipCapacity: true
    });
    await markLedger(paymentId, "completed", piTxid);
    return { status: "already_completed", txid: piTxid };
  }

  if (!flags.approved) {
    return { status: "pending", reason: "Payment has not been developer-approved yet.", http: 202 };
  }
  if (typeof piTxid !== "string" || !piTxid) {
    return { status: "pending", reason: "Pi has no transaction ID for this payment yet. No cancellation was attempted.", http: 202 };
  }
  if (clientTxid && clientTxid !== piTxid) {
    throw new HttpError(409, "txid_mismatch", "The submitted transaction ID does not match the Pi payment record.");
  }
  if (REQUIRE_TX_VERIFIED && !flags.txVerified) {
    return { status: "pending", reason: "Blockchain transaction is not verified by Pi yet.", http: 202 };
  }

  const reservation = await reservePayment({
    paymentId, uid: pioneer.uid, username: pioneer.username, project,
    memo: piPayment.memo, status: "approved"
  });
  if (reservation.alreadyCompleted) {
    return { status: "already_completed", txid: reservation.txid || piTxid };
  }

  await piPost(paymentId, "complete", { txid: piTxid });

  // Confirm from the authoritative Pi record, not from the HTTP result.
  const confirmed = await fetchPiPayment(paymentId);
  const confirmedFlags = paymentFlags(confirmed);
  const confirmedTxid = confirmed.transaction && confirmed.transaction.txid;
  if (!confirmedFlags.completed || confirmedTxid !== piTxid) {
    throw new HttpError(502, "completion_unconfirmed", "Pi did not confirm developer completion. The payment was not recorded as completed.");
  }

  await markLedger(paymentId, "completed", piTxid);
  console.log(`[COMPLETED] Payment: ${paymentId} | Project: ${project.id} | TxID: ${piTxid}`);
  return { status: "completed", txid: piTxid };
}

// ======================================================
// 8. MIDDLEWARE: SECURITY HEADERS, CORS, BODY, RATE LIMIT
// ======================================================

app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Referrer-Policy", "no-referrer");
  next();
});

app.use(express.json({ limit: "16kb" }));

app.use(cors({
  origin(origin, callback) {
    // No Origin header: health checks / server-to-server. CORS is NOT authentication;
    // every payment route still requires a verified Pioneer token.
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    const err = new Error("Origin not allowed by PiCivic CORS policy.");
    err.status = 403;
    err.code = "origin_not_allowed";
    return callback(err);
  },
  methods: ["GET", "POST", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  maxAge: 600
}));

function rateLimit({ windowMs, max }) {
  const hits = new Map();
  setInterval(() => {
    const now = Date.now();
    for (const [k, v] of hits) if (v.reset <= now) hits.delete(k);
  }, windowMs).unref();
  return (req, res, next) => {
    const key = req.ip || "unknown";
    const now = Date.now();
    let entry = hits.get(key);
    if (!entry || entry.reset <= now) {
      entry = { count: 0, reset: now + windowMs };
      hits.set(key, entry);
    }
    entry.count += 1;
    if (entry.count > max) {
      res.setHeader("Retry-After", Math.ceil((entry.reset - now) / 1000));
      return res.status(429).json({ error: "Too many requests. Please try again later.", code: "rate_limited" });
    }
    return next();
  };
}

const generalLimiter = rateLimit({ windowMs: 60 * 1000, max: 120 });
const paymentLimiter = rateLimit({ windowMs: 60 * 1000, max: 30 });
app.use(generalLimiter);

// ======================================================
// 9. ROUTES
// ======================================================

// 9.1 Health check
app.get("/", (req, res) => {
  res.status(200).json({
    status: "online",
    service: "PiCivic Legacy Verified Pi Payment API",
    supportedNetworks: ["MAINNET"],
    financialOperationsEnabled: catalog.size > 0 && !!PI_API_KEY && ledgerReady,
    timestamp: new Date().toISOString()
  });
});

// 9.2 Pioneer identity verification
app.post("/api/verify", paymentLimiter, asyncHandler(async (req, res) => {
  const header = req.headers.authorization || "";
  if (!header.startsWith("Bearer ")) {
    return res.status(401).json({ verified: false, error: "Missing Bearer access token." });
  }
  const token = header.slice(7).trim();
  if (!token) return res.status(401).json({ verified: false, error: "Empty access token." });

  try {
    const identity = await verifyPioneerToken(token);
    return res.status(200).json({ verified: true, uid: identity.uid, username: identity.username });
  } catch (e) {
    if (e instanceof HttpError) {
      return res.status(e.status).json({ verified: false, error: e.message, code: e.code });
    }
    throw e;
  }
}));

// 9.3 Public funding status for a project (read-only; derived from the ledger)
app.get("/api/projects/:projectId/funding", asyncHandler(async (req, res) => {
  requireFinancialInfrastructure();
  const projectId = validateId(req.params.projectId, "projectId", 128);
  const project = catalog.get(projectId);
  if (!project) throw new HttpError(404, "unknown_project", "Unknown project.");
  res.status(200).json(await getFunding(project));
}));

// 9.4 Payment approval
app.post("/api/payments/approve", paymentLimiter, requirePioneer, asyncHandler(async (req, res) => {
  requireFinancialInfrastructure();
  requireMainnet(req.body && req.body.network);
  const paymentId = validateId(req.body.paymentId, "paymentId");
  const clientProjectId = req.body.projectId === undefined ? undefined : validateId(req.body.projectId, "projectId", 128);
  const pioneer = req.pioneer;

  const result = await exclusive(paymentId, async () => {
    const piPayment = await fetchPiPayment(paymentId);
    const flags = paymentFlags(piPayment);

    if (flags.cancelled) {
      try { await markLedger(paymentId, "cancelled"); } catch (_) { /* best effort */ }
      throw new HttpError(409, "payment_cancelled", "Payment was cancelled.");
    }
    if (flags.completed) {
      throw new HttpError(409, "payment_closed", "Payment is already completed.");
    }
    const project = validatePaymentRecord(piPayment, paymentId, pioneer.uid, clientProjectId);

    const reservation = await reservePayment({
      paymentId, uid: pioneer.uid, username: pioneer.username, project,
      memo: piPayment.memo, status: "reserved"
    });
    if (reservation.alreadyCompleted) {
      throw new HttpError(409, "payment_closed", "Payment is already completed.");
    }

    if (flags.approved) {
      await markLedger(paymentId, "approved");
      return { duplicate: true, projectId: project.id };
    }

    try {
      await piPost(paymentId, "approve", {});
      const confirmed = await fetchPiPayment(paymentId);
      if (!paymentFlags(confirmed).approved) {
        throw new HttpError(502, "approval_unconfirmed", "Pi did not confirm developer approval.");
      }
    } catch (e) {
      try { await markLedger(paymentId, "cancelled"); } catch (_) { /* best effort: releases reservation */ }
      throw e;
    }

    await markLedger(paymentId, "approved");
    console.log(`[APPROVED] Payment: ${paymentId} | Project: ${project.id}`);
    return { duplicate: false, projectId: project.id };
  });

  res.status(200).json({
    approved: true,
    duplicate: result.duplicate,
    network: "MAINNET",
    paymentId,
    projectId: result.projectId
  });
}));

// 9.5 Payment completion
app.post("/api/payments/complete", paymentLimiter, requirePioneer, asyncHandler(async (req, res) => {
  requireFinancialInfrastructure();
  requireMainnet(req.body && req.body.network);
  const paymentId = validateId(req.body.paymentId, "paymentId");
  const clientTxid = validateId(req.body.txid, "txid");
  const clientProjectId = req.body.projectId === undefined ? undefined : validateId(req.body.projectId, "projectId", 128);
  const pioneer = req.pioneer;

  const outcome = await exclusive(paymentId, async () => {
    const piPayment = await fetchPiPayment(paymentId);
    const flags = paymentFlags(piPayment);
    if (flags.cancelled) {
      try { await markLedger(paymentId, "cancelled"); } catch (_) { /* best effort */ }
      throw new HttpError(409, "payment_cancelled", "Payment was cancelled.");
    }
    const project = validatePaymentRecord(piPayment, paymentId, pioneer.uid, clientProjectId);
    return finalizePayment({ pioneer, paymentId, piPayment, project, clientTxid });
  });

  if (outcome.status === "pending") {
    return res.status(202).json({ completed: false, status: "pending", reason: outcome.reason, network: "MAINNET", paymentId });
  }
  res.status(200).json({
    completed: true,
    duplicate: outcome.status === "already_completed",
    status: outcome.status,
    network: "MAINNET",
    paymentId,
    txid: outcome.txid
  });
}));

// 9.6 Incomplete payment recovery (txid always comes from Pi, never the client)
app.post("/api/payments/incomplete", paymentLimiter, requirePioneer, asyncHandler(async (req, res) => {
  requireFinancialInfrastructure();
  requireMainnet(req.body && req.body.network);
  const payment = req.body.payment;
  if (!isPlainObject(payment)) {
    throw new HttpError(400, "missing_payment", "Missing payment information.");
  }
  const paymentId = validateId(payment.identifier, "paymentId");
  const clientTxid = payment.transaction && payment.transaction.txid !== undefined
    ? validateId(payment.transaction.txid, "txid")
    : undefined;
  const pioneer = req.pioneer;

  const outcome = await exclusive(paymentId, async () => {
    const piPayment = await fetchPiPayment(paymentId);
    const flags = paymentFlags(piPayment);

    if (flags.cancelled) {
      try { await markLedger(paymentId, "cancelled"); } catch (_) { /* best effort */ }
      return { status: "rejected", reason: "Payment was cancelled.", http: 200 };
    }
    const project = validatePaymentRecord(piPayment, paymentId, pioneer.uid);
    return finalizePayment({ pioneer, paymentId, piPayment, project, clientTxid });
  });

  const body = { ok: outcome.status !== "rejected", action: outcome.status, status: outcome.status, network: "MAINNET", paymentId };
  if (outcome.txid) body.txid = outcome.txid;
  if (outcome.reason) body.message = outcome.reason;
  res.status(outcome.http || 200).json(body);
}));

// ======================================================
// 10. ERROR HANDLING
// ======================================================

app.use((req, res) => {
  res.status(404).json({ error: "Not found." });
});

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);

  if (error instanceof HttpError) {
    return res.status(error.status).json({
      error: error.message,
      code: error.code,
      approved: false,
      completed: false,
      ok: false
    });
  }
  if (error && error.code === "origin_not_allowed") {
    return res.status(403).json({ error: "Origin not allowed.", code: "origin_not_allowed" });
  }
  if (error && error.type === "entity.too.large") {
    return res.status(413).json({ error: "Request body too large.", code: "payload_too_large" });
  }
  if (error && error.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Invalid JSON body.", code: "invalid_json" });
  }

  console.error("[SERVER ERROR]", error && (error.code || error.message));
  return res.status(500).json({ error: "An internal server error occurred.", code: "internal_error" });
});

// ======================================================
// 11. START SERVER
// ======================================================

const PORT = process.env.PORT || 3000;

initLedger().finally(() => {
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`PiCivic Legacy backend (MAINNET only) listening on port ${PORT}`);
    if (!PI_API_KEY) console.error("[CONFIG] PI_API_KEY is not set.");
  });
});
