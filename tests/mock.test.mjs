import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';

const port = 4197, base = `http://127.0.0.1:${port}/api`;
let child;
before(async () => {
  child = spawn(process.execPath, ['mock/server.mjs'], { env: { ...process.env, MOCK_PORT: String(port), SEED_ROWS: '10000', MOCK_TEST_MODE: '1' }, stdio: ['ignore', 'pipe', 'inherit'] });
  await Promise.race([once(child.stdout, 'data'), once(child, 'exit').then(() => { throw new Error('Mock startup failed'); })]);
});
after(async () => { if (child && child.exitCode === null) { child.kill(); await once(child, 'exit'); } });
const submit = (key, amount) => fetch(base + '/postings', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key }, body: JSON.stringify({ source: 'acct-1000', destination: 'acct-1001', amount }) });

test('SSE snapshot and live event, idempotent replay and conflict', async () => {
  const abort = new AbortController();
  const timeout = setTimeout(() => abort.abort(), 10000);
  try {
    const response = await fetch(base + '/postings/stream', { signal: abort.signal });
    assert.match(response.headers.get('content-type'), /text\/event-stream/);
    const reader = response.body.getReader(), decoder = new TextDecoder();
    let buffer = '';
    const next = async () => {
      while (!buffer.includes('\n\n')) {
        const part = await reader.read(); assert.equal(part.done, false);
        buffer += decoder.decode(part.value, { stream: true });
      }
      const end = buffer.indexOf('\n\n'), frame = buffer.slice(0, end); buffer = buffer.slice(end + 2);
      return { event: frame.split('\n')[0].slice(7), data: JSON.parse(frame.split('\n')[1].slice(6)) };
    };
    const snapshot = await next(); assert.equal(snapshot.event, 'snapshot'); assert.equal(snapshot.data.length, 10000);
    const posting = await submit('api-test', 12345);
    assert.equal(posting.status, 201); const body = await posting.json();
    let event;
    do { event = await next(); } while (event.event !== 'posting' || event.data.id !== body.id);
    assert.equal(event.data.id, body.id);
    const replay = await submit('api-test', 12345); assert.equal(replay.status, 200); assert.equal((await replay.json()).id, body.id);
    const conflict = await submit('api-test', 12346); assert.equal(conflict.status, 409);
    assert.equal((await conflict.json()).code, 'DUPLICATE_KEY');
  } finally { clearTimeout(timeout); abort.abort(); }
});
test('mock rejects server failure and resubmits a DLQ message idempotently', async () => {
  assert.equal((await submit('test-500', 300)).status, 500);
  const before = await (await fetch(base + '/dead-letters')).json();
  const url = base + '/dead-letters/' + before[0].id + '/resubmit';
  assert.equal((await fetch(url, { method: 'POST' })).status, 200);
  assert.equal((await fetch(url, { method: 'POST' })).status, 200);
  const after = await (await fetch(base + '/dead-letters')).json();
  assert.equal(after.length, before.length - 1);
});
