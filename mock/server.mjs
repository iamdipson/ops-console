import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';

const port = Number(process.env.MOCK_PORT || 4100);
const clients = new Set();
const count = Number(process.env.SEED_ROWS || 36);
const rows = Array.from({ length: count }, (_, i) => ({
  id: `txn-${String(i + 1).padStart(8, '0')}`,
  idempotencyKey: `seed-${i + 1}`, source: `acct-${1000 + i % 12}`,
  destination: `acct-${1000 + (i + 1) % 12}`, amount: 250 + (i * 197) % 82500,
  createdAt: new Date(Date.now() - i * 37000).toISOString(), status: 'committed'
}));
const deadLetters = Array.from({ length: Math.min(rows.length, 3) }, (_, i) => ({
  id: `dlq-${100 + i}`, postingId: rows[i].id,
  reason: ['Consumer timeout', 'Temporary broker failure', 'Receipt write failed'][i],
  attempts: 4, failedAt: new Date(Date.now() - (i + 1) * 60000).toISOString()
}));
const resubmitted = new Set();
const event = (res, name, data) => res.write(`event: ${name}\ndata: ${JSON.stringify(data)}\n\n`);
const broadcast = row => { for (const client of clients) event(client, 'posting', row); };
const send = (res, code, body) => {
  res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(body));
};
const readBody = async req => {
  let raw = '';
  for await (const chunk of req) {
    raw += chunk.toString();
    if (raw.length > 16384) throw new Error('Request body too large');
  }
  return JSON.parse(raw);
};
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
const byKey = new Map(rows.map(row => [row.idempotencyKey, row]));
const server = createServer(async (req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname;
  if (req.method === 'GET' && path === '/api/postings/stream') {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache, no-transform', 'Connection': 'keep-alive', 'X-Accel-Buffering': 'no' });
    clients.add(res);
    event(res, 'snapshot', rows);
    res.on('close', () => clients.delete(res));
    return;
  }
  if (req.method === 'POST' && path === '/api/postings') {
    let input;
    try { input = await readBody(req); } catch { return send(res, 400, { code: 'INVALID_JSON', message: 'Invalid request body' }); }
    const key = req.headers['idempotency-key'];
    if (!input || typeof input.source !== 'string' || typeof input.destination !== 'string' ||
      !input.source.trim() || !input.destination.trim() || input.source.trim() === input.destination.trim() ||
      !Number.isSafeInteger(input.amount) || input.amount <= 0 ||
      typeof key !== 'string' || !/^[A-Za-z0-9._:-]{1,100}$/.test(key)) {
      return send(res, 400, { code: 'INVALID_POSTING', message: 'Invalid posting' });
    }
    input.source = input.source.trim();
    input.destination = input.destination.trim();
    await delay(400);
    if (process.env.MOCK_TEST_MODE === '1' && key === 'test-500') return send(res, 500, { code: 'SERVER_ERROR', message: 'Posting rejected by server' });
    const existing = byKey.get(key);
    if (existing) {
      if (existing.source === input.source && existing.destination === input.destination && existing.amount === input.amount) return send(res, 200, existing);
      return send(res, 409, { code: 'DUPLICATE_KEY', message: 'Idempotency key conflict' });
    }
    const row = { id: randomUUID(), idempotencyKey: key, source: input.source, destination: input.destination, amount: input.amount, createdAt: new Date().toISOString(), status: 'committed' };
    byKey.set(key, row);
    rows.unshift(row);
    if (rows.length > Math.max(count, 10000)) rows.pop();
    broadcast(row);
    return send(res, 201, row);
  }
  if (req.method === 'GET' && path === '/api/dead-letters') return send(res, 200, deadLetters);
  const retry = path.match(/^\/api\/dead-letters\/([^/]+)\/resubmit$/);
  if (req.method === 'POST' && retry) {
    const id = retry[1];
    if (resubmitted.has(id)) return send(res, 200, { id, status: 'resubmitted' });
    const index = deadLetters.findIndex(row => row.id === id);
    if (index === -1) return send(res, 404, { code: 'NOT_FOUND', message: 'Message no longer exists' });
    deadLetters.splice(index, 1);
    resubmitted.add(id);
    return send(res, 200, { id, status: 'resubmitted' });
  }
  res.writeHead(404).end();
});

setInterval(() => {
  if (!clients.size) return;
  const id = randomUUID();
  const index = Math.floor(Math.random() * 12);
  const row = {
    id, idempotencyKey: id, source: 'acct-' + (1000 + index),
    destination: 'acct-' + (1000 + (index + 1) % 12),
    amount: 500 + index * 100, status: 'committed', createdAt: new Date().toISOString()
  };
  rows.unshift(row);
  if (rows.length > Math.max(count, 10000)) rows.pop();
  broadcast(row);
}, 3000);
setInterval(() => {
  for (const client of clients) event(client, 'heartbeat', null);
}, 10000);
server.listen(port, '127.0.0.1', () => console.log('Mock ledger listening on port', port));
