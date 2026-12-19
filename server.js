/**
 * PiCivic Legacy — Mainnet payment backend (Render)
 * Endpoints: GET /  •  POST /api/verify  •  POST /api/payments/approve
 *            POST /api/payments/incomplete  •  POST /api/payments/complete
 *
 * Environment variable required on Render:  PI_API_KEY  (your Mainnet App API key)
 * Testnet is NOT supported.
 */
const express = require('express');
const axios = require('axios');
const cors = require('cors');

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '20kb' }));

/* ---------- CORS: only the official Mainnet origins ---------- */
const ALLOWED_ORIGINS = [
  'https://apppiciviclegacy0618.pinet.com',
  'https://dusengimana.github.io'
];
app.use(cors({
  origin: (origin, cb) => cb(null, !origin || ALLOWED_ORIGINS.includes(origin)),
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

const PI_API_KEY = process.env.PI_API_KEY;
const PI_API_BASE = 'https://api.minepi.com/v2'; // Pi Platform API (NOT the minepi.com website)

/* ---------------------------------------------------------------------
   TRUSTED PROJECT CATALOG — the ONLY source of truth for money rules.
   contributionPi = the exact fixed amount per contribution for the project.
   null = NOT CONFIGURED: payments for that project are rejected.
   These values must be identical to PROJECT_CONTRIBUTION_PI in index.html.
   --------------------------------------------------------------------- */
const PROJECT_CATALOG = {
  a1: { name: 'Nyamagabe Solar Mini-Grid Phase I',      country: 'Rwanda', targetPi: 500, capPi: 50, contributionPi: null },
  a2: { name: 'Southern Province Clean Water Kiosks',   country: 'Rwanda', targetPi: 300, capPi: 40, contributionPi: null },
  a3: { name: 'Kigali Innovation District Fiber Ring',  country: 'Rwanda', targetPi: 400, capPi: 30, contributionPi: null }
};

/* In-memory records (Render free tier restarts clear them; use a database for permanence). */
const completed = new Map();           // paymentId -> normalized payment
const projectTotals = {};              // projectId -> total Pi completed
const userTotals = {};                 // `${uid}|${projectId}` -> total Pi completed
const approvedIds = new Set();

const EPS = 1e-9;
const r7 = (n) => Math.round(Number(n) * 1e7) / 1e7;

function errDetail(err) {
  return (err && err.response && err.response.data) || (err && err.message) || String(err);
}

async function piGet(path, headers) {
  return axios.get(PI_API_BASE + path, { headers, timeout: 20000 });
}
async function piPost(path, body) {
  if (!PI_API_KEY) throw new Error('PI_API_KEY is not configured on the server');
  return axios.post(PI_API_BASE + path, body || {}, {
    headers: { Authorization: 'Key ' + PI_API_KEY, 'Content-Type': 'application/json' }, timeout: 20000
  });
}
async function getPayment(paymentId) {
  if (!PI_API_KEY) throw new Error('PI_API_KEY is not configured on the server');
  const r = await piGet('/payments/' + encodeURIComponent(paymentId), { Authorization: 'Key ' + PI_API_KEY });
  return r.data;
}

function bearerToken(req) {
  const h = req.headers.authorization || '';
  return /^Bearer\s+\S+$/i.test(h) ? h.replace(/^Bearer\s+/i, '') : null;
}

/** Verifies a Pioneer access token with the Pi Platform and returns { uid, username }. */
async function verifyPioneer(token) {
  const r = await piGet('/me', { Authorization: 'Bearer ' + token });
  if (!r.data || !r.data.uid) throw new Error('Pi did not return a uid');
  return { uid: String(r.data.uid), username: r.data.username };
}

/** Checks a Pi payment against the trusted catalog. Throws an Error with .status on failure. */
function validatePayment(payment, opts) {
  const fail = (status, msg) => { const e = new Error(msg); e.status = status; throw e; };
  const o = opts || {};
  if (!payment || !payment.identifier) fail(400, 'Payment not found');
  if (/testnet/i.test(String(payment.network || ''))) fail(400, 'Testnet payments are not accepted');
  const md = payment.metadata || {};
  const projectId = String(md.projectId || '');
  const project = PROJECT_CATALOG[projectId];
  if (!project) fail(400, 'Unknown project');
  if (typeof project.contributionPi !== 'number' || !(project.contributionPi > 0)) fail(409, 'Fixed contribution is not configured for this project');
  if (o.projectId && o.projectId !== projectId) fail(400, 'Project mismatch');
  const amount = Number(payment.amount);
  if (!isFinite(amount) || Math.abs(amount - project.contributionPi) > EPS) fail(400, 'Amount does not match the fixed contribution for this project');
  if (o.uid && String(payment.user_uid) !== String(o.uid)) fail(403, 'Payment does not belong to the authenticated Pioneer');
  if (payment.status && (payment.status.cancelled || payment.status.user_cancelled)) fail(409, 'Payment was cancelled');
  if (!o.skipTotals) {
    const total = projectTotals[projectId] || 0;
    if (r7(total + amount) > project.targetPi + EPS) fail(409, 'Project funding would exceed 100% of its target');
    const key = payment.user_uid + '|' + projectId;
    if (r7((userTotals[key] || 0) + amount) > project.capPi + EPS) fail(409, 'Per-citizen equity cap would be exceeded');
  }
  return { project, projectId, amount };
}

function normalize(payment, projectId) {
  return {
    identifier: payment.identifier,
    amount: Number(payment.amount),
    projectId,
    txid: payment.transaction && payment.transaction.txid,
    uid: String(payment.user_uid),
    developerCompleted: !!(payment.status && payment.status.developer_completed)
  };
}

/** Completes a payment on the Pi Platform (idempotent). */
async function completeValidated(payment, txid) {
  const id = payment.identifier;
  if (completed.has(id)) return completed.get(id);
  const v = validatePayment(payment, { skipTotals: payment.status && payment.status.developer_completed });
  const chainTxid = payment.transaction && payment.transaction.txid;
  if (chainTxid && txid && chainTxid !== txid) { const e = new Error('Transaction id mismatch'); e.status = 400; throw e; }
  const useTxid = chainTxid || txid;
  if (!useTxid) { const e = new Error('No blockchain txid found yet for this payment'); e.status = 409; throw e; }
  let finalPayment = payment;
  if (!(payment.status && payment.status.developer_completed)) {
    const r = await piPost('/payments/' + encodeURIComponent(id) + '/complete', { txid: useTxid });
    finalPayment = r.data && r.data.identifier ? r.data : Object.assign({}, payment, { status: Object.assign({}, payment.status, { developer_completed: true }) });
  }
  const norm = normalize(Object.assign({}, finalPayment, { transaction: finalPayment.transaction || { txid: useTxid } }), v.projectId);
  norm.developerCompleted = true;
  norm.txid = norm.txid || useTxid;
  completed.set(id, norm);
  projectTotals[v.projectId] = r7((projectTotals[v.projectId] || 0) + v.amount);
  const key = norm.uid + '|' + v.projectId;
  userTotals[key] = r7((userTotals[key] || 0) + v.amount);
  console.log('[COMPLETED]', id, v.projectId, v.amount, useTxid);
  return norm;
}

function sendError(res, tag, err, flag) {
  const status = err && err.status ? err.status : 500;
  console.error('[' + tag + ']', errDetail(err));
  const body = {}; body[flag] = false; body.error = status === 500 ? errDetail(err) : err.message;
  return res.status(status).json(body);
}

/* ---------- routes ---------- */
app.get('/', (req, res) => {
  res.status(200).json({ status: 'online', service: 'PiCivic Legacy Mainnet Payment API', timestamp: new Date().toISOString() });
});

app.post('/api/verify', async (req, res) => {
  const token = bearerToken(req);
  if (!token) return res.status(401).json({ verified: false, error: 'Missing Bearer accessToken' });
  try {
    const me = await verifyPioneer(token);
    return res.status(200).json({ verified: true, uid: me.uid, username: me.username });
  } catch (error) {
    console.error('[VERIFY ERROR]', errDetail(error));
    return res.status(401).json({ verified: false, error: 'Invalid Pioneer session token' });
  }
});

app.post('/api/payments/approve', async (req, res) => {
  const { paymentId, projectId } = req.body || {};
  if (!paymentId) return res.status(400).json({ approved: false, error: 'Missing paymentId' });
  const token = bearerToken(req);
  if (!token) return res.status(401).json({ approved: false, error: 'Missing Bearer accessToken' });
  try {
    const me = await verifyPioneer(token);
    const payment = await getPayment(paymentId);
    validatePayment(payment, { uid: me.uid, projectId });
    if (approvedIds.has(paymentId) || (payment.status && payment.status.developer_approved)) {
      return res.status(200).json({ approved: true, duplicate: true });
    }
    await piPost('/payments/' + encodeURIComponent(paymentId) + '/approve', {});
    approvedIds.add(paymentId);
    console.log('[APPROVED]', paymentId);
    return res.status(200).json({ approved: true });
  } catch (error) { return sendError(res, 'APPROVE ERROR', error, 'approved'); }
});

app.post('/api/payments/complete', async (req, res) => {
  const { paymentId, txid, projectId } = req.body || {};
  if (!paymentId) return res.status(400).json({ completed: false, error: 'Missing paymentId' });
  const token = bearerToken(req);
  if (!token) return res.status(401).json({ completed: false, error: 'Missing Bearer accessToken' });
  try {
    const me = await verifyPioneer(token);
    if (completed.has(paymentId)) {
      const prev = completed.get(paymentId);
      if (prev.uid !== me.uid) { const e = new Error('Payment does not belong to the authenticated Pioneer'); e.status = 403; throw e; }
      return res.status(200).json({ completed: true, duplicate: true, payment: prev });
    }
    const payment = await getPayment(paymentId);
    validatePayment(payment, { uid: me.uid, projectId, skipTotals: true });
    const norm = await completeValidated(payment, txid);
    return res.status(200).json({ completed: true, payment: norm });
  } catch (error) { return sendError(res, 'COMPLETE ERROR', error, 'completed'); }
});

// Called by the Pi SDK during authentication. Only the payment identifier is trusted: the real payment is re-read from Pi.
app.post('/api/payments/incomplete', async (req, res) => {
  const { paymentId } = req.body || {};
  if (!paymentId) return res.status(400).json({ completed: false, error: 'Missing paymentId' });
  try {
    const payment = await getPayment(paymentId);
    if (completed.has(paymentId)) return res.status(200).json({ completed: true, duplicate: true, payment: completed.get(paymentId) });
    if (payment.status && (payment.status.cancelled || payment.status.user_cancelled)) {
      return res.status(200).json({ completed: false, pending: false, message: 'Payment was cancelled.' });
    }
    const txid = payment.transaction && payment.transaction.txid;
    if (!txid) {
      // Never cancel automatically: the transaction id may simply not exist yet.
      return res.status(200).json({ completed: false, pending: true, message: 'Waiting for the blockchain transaction id.' });
    }
    const norm = await completeValidated(payment, txid);
    return res.status(200).json({ completed: true, payment: norm });
  } catch (error) { return sendError(res, 'INCOMPLETE ERROR', error, 'completed'); }
});

const PORT = process.env.PORT || 3000;
if (require.main === module) {
  app.listen(PORT, '0.0.0.0', () => console.log('PiCivic Legacy backend listening on port ' + PORT));
}
module.exports = { app, PROJECT_CATALOG, validatePayment, _state: { completed, projectTotals, userTotals } };
