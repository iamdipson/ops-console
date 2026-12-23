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
const event = (res, name, data) => res.write(`event: ${name}\ndata: ${JSON.stringify(data)}\n\n`);
const broadcast = row => { for (const client of clients) event(client, 'posting', row); };
const server = createServer(async (req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname;
  if (req.method === 'GET' && path === '/api/postings/stream') {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache, no-transform', 'Connection': 'keep-alive', 'X-Accel-Buffering': 'no' });
    clients.add(res);
    event(res, 'snapshot', rows);
    res.on('close', () => clients.delete(res));
    return;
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
