const express = require('express');
const path = require('path');
const axios = require('axios');
const cors = require('cors');

const app = express();
app.use(express.json());
app.use(cors({
  origin: [
    "https://pinet.com",
    "https://github.io",
    "https://onrender.com",
    "https://minepi.com"
  ],
  methods: ["GET", "POST", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"]
}));
app.options('*', cors());

app.use(express.static(__dirname));

const MAINNET_KEY = process.env.PI_API_KEY;
const TESTNET_KEY = process.env.PI_TESTNET_API_KEY || process.env.PI_API_KEY;
const PI_API_BASE = 'https://minepi.com';

const processedPayments = new Set();

async function callPiApi(method, endpoint, payload = null) {
  const keys = [MAINNET_KEY];
  if (TESTNET_KEY && TESTNET_KEY !== MAINNET_KEY) keys.push(TESTNET_KEY);

  let lastErr;
  for (const apiKey of keys) {
    if (!apiKey) continue;
    try {
      const config = {
        headers: {
          Authorization: `Key ${apiKey}`,
          'Content-Type': 'application/json'
        }
      };
      if (method === 'GET') return await axios.get(`${PI_API_BASE}${endpoint}`, config);
      return await axios.post(`${PI_API_BASE}${endpoint}`, payload || {}, config);
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr || new Error('Pi API Key not configured on server');
}

app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'online',
    service: 'PiCivic Legacy Verified Pi Payment API',
    financialOperationsEnabled: true,
    timestamp: new Date().toISOString()
  });
});

app.post('/api/verify', async (req, res) => {
  const accessToken = req.headers.authorization?.replace('Bearer ', '');
  if (!accessToken) return res.status(401).json({ verified: false, error: 'Missing Bearer accessToken' });

  try {
    const piRes = await axios.get(`${PI_API_BASE}/me`, {
      headers: { Authorization: `Bearer ${accessToken}` }
    });
    return res.status(200).json({ verified: true, uid: piRes.data.uid, username: piRes.data.username });
  } catch (error) {
    return res.status(401).json({ verified: false, error: 'Invalid Pioneer session token' });
  }
});

app.post('/api/payments/approve', async (req, res) => {
  const { paymentId } = req.body;
  if (!paymentId) return res.status(400).json({ approved: false, error: 'Missing paymentId' });
  if (processedPayments.has(`approve:${paymentId}`)) return res.status(200).json({ approved: true, duplicate: true });

  try {
    const response = await callPiApi('POST', `/payments/${paymentId}/approve`, {});
    processedPayments.add(`approve:${paymentId}`);
    return res.status(200).json({ approved: true, data: response.data });
  } catch (error) {
    return res.status(500).json({ approved: false, error: error.response?.data || error.message });
  }
});

app.post('/api/payments/complete', async (req, res) => {
  const { paymentId, txid } = req.body;
  if (!paymentId) return res.status(400).json({ completed: false, error: 'Missing paymentId' });
  if (processedPayments.has(`complete:${paymentId}`)) return res.status(200).json({ completed: true, duplicate: true, txid });

  try {
    const checkRes = await callPiApi('GET', `/payments/${paymentId}`);
    const resolvedTxid = txid || checkRes.data?.transaction?.txid;
    if (!resolvedTxid) return res.status(400).json({ completed: false, error: 'No blockchain txid found yet' });

    const response = await callPiApi('POST', `/payments/${paymentId}/complete`, { txid: resolvedTxid });
    processedPayments.add(`complete:${paymentId}`);
    return res.status(200).json({ completed: true, txid: resolvedTxid, data: response.data });
  } catch (error) {
    return res.status(500).json({ completed: false, error: error.response?.data || error.message });
  }
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`PiCivic Legacy Server listening on port ${PORT}`);
});
