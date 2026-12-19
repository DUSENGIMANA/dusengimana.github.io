'use strict';

const path = require('path');
const express = require('express');
const axios = require('axios');
const cors = require('cors');

const app = express();

const PI_API_BASE = 'https://api.minepi.com/v2';
const PI_API_KEY = process.env.PI_API_KEY;

const BASE_ALLOWED_ORIGINS = [
  'https://apppiciviclegacy0989.pinet.com',
  'https://apppiciviclegacy0618.pinet.com',
  'https://dusengimana.github.io',
  'https://dusengimana-github-io.onrender.com'
];

/*
  Extra origins can be added WITHOUT editing code: set the ALLOWED_ORIGINS
  environment variable on Render to a comma-separated list of https origins.
  The built-in origins above are always kept, so the live app cannot be locked out.
*/
const EXTRA_ORIGINS = String(process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map(origin => origin.trim().replace(/\/+$/, ''))
  .filter(origin => /^https:\/\/[^\s/]+$/.test(origin));

const ALLOWED_ORIGINS = Array.from(
  new Set(BASE_ALLOWED_ORIGINS.concat(EXTRA_ORIGINS))
);

const MAX_BODY_BYTES = '64kb';
const API_TIMEOUT_MS = 15000;

const DEFAULT_PROJECTS = [
  { id: 'a1', target: 500, raised: 385.5, minStake: 5, maxCap: 50, status: 'FUNDING' },
  { id: 'a2', target: 300, raised: 210, minStake: 4, maxCap: 40, status: 'FUNDING' },
  { id: 'a3', target: 400, raised: 400, minStake: 3, maxCap: 30, status: 'OPERATIONAL' },
  { id: 'a4', target: 85000, raised: 1200, minStake: 10, maxCap: 850, status: 'FUNDING' }
];

function normalizeProject(value) {
  if (!value || typeof value !== 'object') return null;

  const project = {
    id: String(value.id || '').trim(),
    target: Number(value.target),
    raised: Number(value.raised || 0),
    minStake: Number(value.minStake),
    maxCap: Number(value.maxCap),
    status: value.status === 'OPERATIONAL'
      ? 'OPERATIONAL'
      : 'FUNDING'
  };

  if (
    !project.id ||
    project.id.length > 150 ||
    !Number.isFinite(project.target) ||
    project.target <= 0 ||
    !Number.isFinite(project.raised) ||
    project.raised < 0 ||
    !Number.isFinite(project.minStake) ||
    project.minStake <= 0 ||
    !Number.isFinite(project.maxCap) ||
    project.maxCap < project.minStake ||
    project.maxCap > project.target * 0.25 + 1e-9 ||
    project.raised > project.target + 1e-9
  ) {
    return null;
  }

  return project;
}

function loadProjectCatalog() {
  const raw = process.env.PROJECT_CATALOG_JSON;

  if (!raw) {
    return DEFAULT_PROJECTS
      .map(normalizeProject)
      .filter(Boolean);
  }

  try {
    const parsed = JSON.parse(raw);
    const source = Array.isArray(parsed)
      ? parsed
      : parsed && Array.isArray(parsed.projects)
        ? parsed.projects
        : null;

    if (!source) {
      throw new Error(
        'Expected a JSON array or an object with a projects array.'
      );
    }

    const projects = source.map(normalizeProject);

    if (projects.some(project => !project)) {
      throw new Error(
        'Every project must contain valid id, target, raised, minStake, and maxCap fields.'
      );
    }

    return projects;
  } catch (error) {
    console.error(
      '[PROJECT_CATALOG_JSON] Invalid catalog; using built-in fallback:',
      error.message
    );

    return DEFAULT_PROJECTS
      .map(normalizeProject)
      .filter(Boolean);
  }
}

const projectCatalog = new Map(
  loadProjectCatalog().map(project => [project.id, project])
);

const paymentRecords = new Map();
const paymentLocks = new Map();

app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(express.json({ limit: MAX_BODY_BYTES }));

const corsOptions = {
  origin(origin, callback) {
    if (!origin || ALLOWED_ORIGINS.includes(origin)) {
      return callback(null, origin || true);
    }

    return callback(null, false);
  },
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
};

app.use(cors(corsOptions));
app.options('*', cors(corsOptions));

/*
  Small in-memory rate limiter for /api/* (no extra package needed).
  Protects the payment server from floods and repeated token guessing.
  Health checks are exempt so Render wake-up pings never get blocked.
*/
const RATE_WINDOW_MS = 60 * 1000;
const RATE_MAX_REQUESTS = 120;
const rateBuckets = new Map();

function rateLimiter(req, res, next) {
  if (req.method === 'OPTIONS' || req.path === '/health') {
    return next();
  }

  const now = Date.now();
  const key = req.ip || 'unknown';
  let bucket = rateBuckets.get(key);

  if (!bucket || now - bucket.start >= RATE_WINDOW_MS) {
    bucket = { start: now, count: 0 };
    rateBuckets.set(key, bucket);
  }

  bucket.count += 1;

  if (bucket.count > RATE_MAX_REQUESTS) {
    res.set(
      'Retry-After',
      String(Math.ceil((bucket.start + RATE_WINDOW_MS - now) / 1000))
    );
    return res.status(429).json({
      error: 'Too many requests. Please wait a moment and try again.'
    });
  }

  return next();
}

setInterval(() => {
  const now = Date.now();
  for (const [key, bucket] of rateBuckets) {
    if (now - bucket.start >= RATE_WINDOW_MS) rateBuckets.delete(key);
  }
}, RATE_WINDOW_MS).unref();

app.use('/api', rateLimiter);

function bearerToken(req) {
  const header = req.get('authorization') || '';
  const match = header.match(/^Bearer\s+(.+)$/i);
  return match && match[1].trim();
}

/*
  Confirms the Pioneer's identity with the Pi Platform (GET /v2/me).
  Retries once on network errors / 5xx (short blips), but never on 401/403,
  because an invalid or expired token will not improve on retry.
*/
async function getPiUser(accessToken) {
  let lastError = null;

  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const response = await axios.get(`${PI_API_BASE}/me`, {
        headers: { Authorization: `Bearer ${accessToken}` },
        timeout: API_TIMEOUT_MS
      });

      const user = response.data;

      if (!user || !user.uid || !user.username) {
        const error = new Error(
          'Pi Platform returned an incomplete Pioneer identity.'
        );
        error.status = 401;
        throw error;
      }

      return {
        uid: String(user.uid),
        username: String(user.username)
      };
    } catch (error) {
      lastError = error;
      const status = error.status || error.response?.status;

      if (status === 401 || status === 403) break;

      if (attempt < 2) {
        await new Promise(resolve => setTimeout(resolve, 800));
      }
    }
  }

  throw lastError;
}

async function requirePiUser(req, res) {
  const token = bearerToken(req);

  if (!token) {
    res.status(401).json({
      verified: false,
      error: 'Missing Bearer access token.'
    });
    return null;
  }

  try {
    return await getPiUser(token);
  } catch (error) {
    console.warn('[PI IDENTITY]', error.message);

    const invalidToken =
      error.status === 401 ||
      error.response?.status === 401 ||
      error.response?.status === 403;

    res.status(invalidToken ? 401 : 502).json({
      verified: false,
      error: invalidToken
        ? 'Pi Platform rejected this Pioneer session token.'
        : 'Pi Platform identity verification is temporarily unavailable.'
    });

    return null;
  }
}

function platformError(error) {
  const result = new Error('Pi Platform request failed.');
  result.status =
    error.code === 'PI_API_KEY_MISSING'
      ? 503
      : 502;

  if (error.code === 'PI_API_KEY_MISSING') {
    result.message = error.message;
  }

  return result;
}

async function callPiApi(method, endpoint, payload) {
  if (!PI_API_KEY) {
    const error = new Error(
      'Pi payment operations require PI_API_KEY to be configured on the server.'
    );
    error.code = 'PI_API_KEY_MISSING';
    throw error;
  }

  const config = {
    headers: {
      Authorization: `Key ${PI_API_KEY}`,
      'Content-Type': 'application/json'
    },
    timeout: API_TIMEOUT_MS
  };

  try {
    if (method === 'GET') {
      return await axios.get(
        `${PI_API_BASE}${endpoint}`,
        config
      );
    }

    return await axios.post(
      `${PI_API_BASE}${endpoint}`,
      payload || {},
      config
    );
  } catch (error) {
    console.error(
      '[PI PLATFORM API]',
      method,
      endpoint,
      error.response?.status ||
        error.code ||
        error.message
    );
    throw platformError(error);
  }
}

function paymentStatus(payment, key) {
  return Boolean(
    payment &&
    payment.status &&
    typeof payment.status === 'object' &&
    payment.status[key]
  );
}

function paymentDetails(payment) {
  const metadata =
    payment &&
    payment.metadata &&
    typeof payment.metadata === 'object'
      ? payment.metadata
      : {};

  const transaction =
    payment &&
    payment.transaction &&
    typeof payment.transaction === 'object'
      ? payment.transaction
      : {};

  return {
    identifier: String(
      (payment && payment.identifier) || ''
    ),
    uid: String(
      (payment &&
        (payment.user_uid || payment.uid)) ||
      ''
    ),
    projectId: String(metadata.projectId || ''),
    amount: Number(payment && payment.amount),
    txid: String(
      transaction.txid ||
      (payment && payment.txid) ||
      ''
    ),
    status: payment && payment.status
  };
}

function validatePayment(
  payment,
  user,
  requestedProjectId,
  expectedPaymentId
) {
  const details = paymentDetails(payment);

  if (
    expectedPaymentId &&
    details.identifier !== expectedPaymentId
  ) {
    const error = new Error(
      'Pi Platform payment identifier does not match the requested payment.'
    );
    error.status = 502;
    throw error;
  }

  if (
    !details.identifier ||
    !details.uid ||
    details.uid !== user.uid
  ) {
    const error = new Error(
      'Payment does not belong to the authenticated Pioneer.'
    );
    error.status = 403;
    throw error;
  }

  if (
    requestedProjectId &&
    requestedProjectId !== details.projectId
  ) {
    const error = new Error(
      'Payment project does not match the requested project.'
    );
    error.status = 400;
    throw error;
  }

  const project = projectCatalog.get(details.projectId);

  if (!project) {
    const error = new Error(
      'This project is not present in the server payment catalog.'
    );
    error.status = 400;
    throw error;
  }

  if (project.status !== 'FUNDING') {
    const error = new Error(
      'This project is not accepting contributions.'
    );
    error.status = 409;
    throw error;
  }

  if (
    !Number.isFinite(details.amount) ||
    details.amount <= 0
  ) {
    const error = new Error(
      'Pi Platform returned an invalid payment amount.'
    );
    error.status = 400;
    throw error;
  }

  return { details, project };
}

function reservedAmounts(projectId, uid, exceptPaymentId) {
  let projectReserved = 0;
  let userReserved = 0;

  for (const [id, record] of paymentRecords) {
    if (
      id === exceptPaymentId ||
      record.projectId !== projectId
    ) {
      continue;
    }

    if (record.status === 'completed') {
      if (record.uid === uid) {
        userReserved += record.amount;
      }
      continue;
    }

    projectReserved += record.amount;

    if (record.uid === uid) {
      userReserved += record.amount;
    }
  }

  return { projectReserved, userReserved };
}

function reservePayment(details, project) {
  const existing = paymentRecords.get(details.identifier);

  if (existing && existing.status === 'completed') {
    return existing;
  }

  const reserved = reservedAmounts(
    project.id,
    details.uid,
    details.identifier
  );

  const remaining = Math.max(
    0,
    project.target -
      project.raised -
      reserved.projectReserved
  );

  const capLeft = Math.max(
    0,
    project.maxCap -
      reserved.userReserved
  );

  const maxAllowed = Math.min(
    remaining,
    capLeft
  );

  const minAllowed = Math.min(
    project.minStake,
    maxAllowed
  );

  if (
    maxAllowed <= 1e-9 ||
    details.amount < minAllowed - 1e-9 ||
    details.amount > maxAllowed + 1e-9
  ) {
    const error = new Error(
      `Payment amount is outside the permitted range (${minAllowed}-${maxAllowed} Pi).`
    );
    error.status = 409;
    throw error;
  }

  const record = {
    identifier: details.identifier,
    uid: details.uid,
    projectId: project.id,
    amount: details.amount,
    txid: details.txid,
    status: 'approving'
  };

  paymentRecords.set(
    details.identifier,
    record
  );

  return record;
}

async function withPaymentLock(paymentId, callback) {
  const prior =
    paymentLocks.get(paymentId) ||
    Promise.resolve();

  let release;

  const gate = new Promise(resolve => {
    release = resolve;
  });

  const tail = prior
    .catch(() => {})
    .then(() => gate);

  paymentLocks.set(paymentId, tail);
  await prior.catch(() => {});

  try {
    return await callback();
  } finally {
    release();

    if (paymentLocks.get(paymentId) === tail) {
      paymentLocks.delete(paymentId);
    }
  }
}

async function fetchPayment(paymentId) {
  const response = await callPiApi(
    'GET',
    `/payments/${encodeURIComponent(paymentId)}`
  );

  return response.data;
}

async function finishPayment(
  paymentId,
  callbackTxid,
  user,
  requestedProjectId
) {
  const existing =
    paymentRecords.get(paymentId);

  if (
    existing &&
    existing.status === 'completed'
  ) {
    if (
      existing.uid !== user.uid ||
      (
        requestedProjectId &&
        existing.projectId !== requestedProjectId
      )
    ) {
      const error = new Error(
        'Payment does not belong to this Pioneer or project.'
      );
      error.status = 403;
      throw error;
    }

    return {
      record: existing,
      duplicate: true
    };
  }

  const payment = await fetchPayment(paymentId);
  const details = paymentDetails(payment);

  const { project } = validatePayment(
    payment,
    user,
    requestedProjectId,
    paymentId
  );

  if (
    callbackTxid &&
    details.txid &&
    callbackTxid !== details.txid
  ) {
    const error = new Error(
      'The blockchain transaction ID does not match the Pi Platform payment.'
    );
    error.status = 409;
    throw error;
  }

  const txid =
    details.txid ||
    callbackTxid;

  if (!txid) {
    return {
      pending: true,
      message:
        'The payment has no verified blockchain transaction yet.'
    };
  }

  if (
    payment.status &&
    !paymentStatus(
      payment,
      'transaction_verified'
    ) &&
    !paymentStatus(
      payment,
      'developer_completed'
    )
  ) {
    return {
      pending: true,
      message:
        'The Pi Platform has not verified the blockchain transaction yet.'
    };
  }

  if (
    !paymentStatus(
      payment,
      'developer_approved'
    ) &&
    (
      !existing ||
      existing.status !== 'approved'
    )
  ) {
    return {
      pending: true,
      message:
        'The payment is not yet approved by the Pi Platform.'
    };
  }

  const record =
    existing &&
    existing.status === 'approved'
      ? existing
      : reservePayment(details, project);

  record.status = 'completing';
  record.txid = txid;

  try {
    if (
      !paymentStatus(
        payment,
        'developer_completed'
      )
    ) {
      await callPiApi(
        'POST',
        `/payments/${encodeURIComponent(paymentId)}/complete`,
        { txid }
      );
    }

    project.raised = Math.min(
      project.target,
      project.raised +
        record.amount
    );

    project.status =
      project.raised >=
      project.target - 1e-9
        ? 'OPERATIONAL'
        : project.status;

    record.status = 'completed';

    return {
      record,
      duplicate: false
    };
  } catch (error) {
    record.status = 'approved';
    throw error;
  }
}

function respondPaymentError(res, error, action) {
  console.error(
    `[PAYMENT ${action}]`,
    error.message
  );

  res.status(error.status || 500).json({
    [action]: false,
    error:
      error.message ||
      'Payment operation failed.'
  });
}

app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'online',
    service: 'PiCivic Legacy Pi Payment API',
    financialOperationsEnabled:
      Boolean(PI_API_KEY),
    paymentApiKeyConfigured:
      Boolean(PI_API_KEY),
    storageMode: 'in-memory',
    network: 'mainnet',
    settlement:
      'User-to-app payments settle to the app wallet registered in the Pi Developer Portal; ' +
      'release to project recipients is a separate, documented disbursement.',
    projectCatalogSize:
      projectCatalog.size,
    timestamp:
      new Date().toISOString()
  });
});

/*
  POST /api/verify
  Authorization: Bearer <Pi accessToken>
  -> asks the Pi Platform (GET /v2/me) who the token belongs to
  -> { verified: true, uid, username }
*/
app.post('/api/verify', async (req, res) => {
  res.set('Cache-Control', 'no-store');

  const user =
    await requirePiUser(
      req,
      res
    );

  if (!user) return;

  res.status(200).json({
    verified: true,
    uid: user.uid,
    username: user.username
  });
});

app.post('/api/payments/approve', async (req, res) => {
  const user =
    await requirePiUser(
      req,
      res
    );

  if (!user) return;

  const paymentId =
    typeof req.body?.paymentId === 'string'
      ? req.body.paymentId.trim()
      : '';

  const requestedProjectId =
    typeof req.body?.projectId === 'string'
      ? req.body.projectId.trim()
      : '';

  if (
    !paymentId ||
    paymentId.length > 150
  ) {
    return res.status(400).json({
      approved: false,
      error:
        'A valid paymentId is required.'
    });
  }

  try {
    const result =
      await withPaymentLock(
        paymentId,
        async () => {
          const existing =
            paymentRecords.get(paymentId);

          if (
            existing &&
            (
              existing.status ===
                'approved' ||
              existing.status ===
                'completed'
            )
          ) {
            if (
              existing.uid !== user.uid ||
              (
                requestedProjectId &&
                existing.projectId !==
                  requestedProjectId
              )
            ) {
              const error = new Error(
                'Payment does not belong to this Pioneer or project.'
              );
              error.status = 403;
              throw error;
            }

            return {
              duplicate: true
            };
          }

          const payment =
            await fetchPayment(
              paymentId
            );

          const {
            details,
            project
          } = validatePayment(
            payment,
            user,
            requestedProjectId,
            paymentId
          );

          const record =
            reservePayment(
              details,
              project
            );

          try {
            if (
              !paymentStatus(
                payment,
                'developer_approved'
              ) &&
              !paymentStatus(
                payment,
                'developer_completed'
              )
            ) {
              await callPiApi(
                'POST',
                `/payments/${encodeURIComponent(paymentId)}/approve`,
                {}
              );
            }

            record.status =
              'approved';

            return {
              duplicate: false
            };
          } catch (error) {
            paymentRecords.delete(
              paymentId
            );
            throw error;
          }
        }
      );

    res.status(200).json({
      approved: true,
      duplicate:
        result.duplicate === true
    });
  } catch (error) {
    respondPaymentError(
      res,
      error,
      'approved'
    );
  }
});

app.post('/api/payments/complete', async (req, res) => {
  const user =
    await requirePiUser(
      req,
      res
    );

  if (!user) return;

  const paymentId =
    typeof req.body?.paymentId === 'string'
      ? req.body.paymentId.trim()
      : '';

  const txid =
    typeof req.body?.txid === 'string'
      ? req.body.txid.trim()
      : '';

  const projectId =
    typeof req.body?.projectId === 'string'
      ? req.body.projectId.trim()
      : '';

  if (
    !paymentId ||
    paymentId.length > 150 ||
    !txid ||
    txid.length > 200
  ) {
    return res.status(400).json({
      completed: false,
      error:
        'A valid paymentId and txid are required.'
    });
  }

  try {
    const result =
      await withPaymentLock(
        paymentId,
        async () =>
          finishPayment(
            paymentId,
            txid,
            user,
            projectId
          )
      );

    if (result.pending) {
      return res.status(202).json({
        completed: false,
        pending: true,
        message:
          result.message
      });
    }

    const record =
      result.record;

    res.status(200).json({
      completed: true,
      duplicate:
        result.duplicate === true,
      txid:
        record.txid,
      payment: {
        identifier:
          record.identifier,
        uid:
          record.uid,
        projectId:
          record.projectId,
        amount:
          record.amount,
        txid:
          record.txid,
        developerCompleted:
          true
      }
    });
  } catch (error) {
    respondPaymentError(
      res,
      error,
      'completed'
    );
  }
});

app.post('/api/payments/incomplete', async (req, res) => {
  const user =
    await requirePiUser(
      req,
      res
    );

  if (!user) return;

  const paymentId =
    typeof req.body?.paymentId === 'string'
      ? req.body.paymentId.trim()
      : '';

  if (
    !paymentId ||
    paymentId.length > 150
  ) {
    return res.status(400).json({
      completed: false,
      error:
        'A valid paymentId is required.'
    });
  }

  try {
    const result =
      await withPaymentLock(
        paymentId,
        async () =>
          finishPayment(
            paymentId,
            '',
            user
          )
      );

    if (result.pending) {
      return res.status(200).json({
        completed: false,
        pending: true,
        message:
          result.message
      });
    }

    const record =
      result.record;

    res.status(200).json({
      completed: true,
      duplicate:
        result.duplicate === true,
      payment: {
        identifier:
          record.identifier,
        uid:
          record.uid,
        projectId:
          record.projectId,
        amount:
          record.amount,
        txid:
          record.txid,
        developerCompleted:
          true
      }
    });
  } catch (error) {
    respondPaymentError(
      res,
      error,
      'completed'
    );
  }
});

app.use(express.static(__dirname));

app.get('*', (req, res) => {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({
      error:
        'API endpoint not found.'
    });
  }

  return res.sendFile(
    path.join(
      __dirname,
      'index.html'
    )
  );
});

process.on('unhandledRejection', reason => {
  console.error(
    '[UNHANDLED REJECTION]',
    reason && reason.message ? reason.message : reason
  );
});

const PORT =
  process.env.PORT ||
  3000;

if (require.main === module) {
  app.listen(
    PORT,
    '0.0.0.0',
    () => {
      console.log(
        `PiCivic Legacy Server listening on port ${PORT} ` +
        `(Pi API: ${PI_API_BASE}; storage: in-memory)`
      );
    }
  );
}

module.exports = {
  app,
  PI_API_BASE,
  ALLOWED_ORIGINS,
  projectCatalog,
  paymentRecords
};
