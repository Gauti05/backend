const express = require('express');
const crypto = require('crypto');
const app = express();
app.use(express.json());

let processedEvents = new Map(); 
let aggregates = { totalAmount: 0, count: 0, byClient: {} };
let failedLog = [];

const normalize = (raw) => {
  const { source, payload } = raw;
  const amount = parseFloat(payload?.amount || payload?.amt || 0);
  

  const hash = crypto.createHash('sha256').update(JSON.stringify(raw)).digest('hex');

  return {
    id: hash,
    client_id: source || 'unknown_client',
    metric: payload?.metric || 'generic',
    amount: isNaN(amount) ? 0 : amount,
    timestamp: new Date(payload?.timestamp || Date.now()).toISOString(),
  };
};

app.post('/api/ingest', (req, res) => {
  const { data, simulateFailure } = req.body;

  try {
    const normalized = normalize(data);

    
    if (processedEvents.has(normalized.id)) {
      return res.status(200).json({ message: "Duplicate detected, ignored.", status: "idempotent" });
    }

    if (simulateFailure) {
      throw new Error("Database Write Failed (Simulated)");
    }

  
    processedEvents.set(normalized.id, normalized);
    
   
    aggregates.totalAmount += normalized.amount;
    aggregates.count += 1;
    aggregates.byClient[normalized.client_id] = (aggregates.byClient[normalized.client_id] || 0) + normalized.amount;

    res.status(201).json(normalized);
  } catch (error) {
    failedLog.push({ timestamp: new Date(), error: error.message, raw: data });
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/stats', (req, res) => {
  res.json({ aggregates, events: Array.from(processedEvents.values()), failures: failedLog });
});

app.listen(3001, () => console.log('Backend running on port 3001'));