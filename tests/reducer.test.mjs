import { test } from 'node:test';
import assert from 'node:assert/strict';
import { reducer } from '../src/ledger/reducer.ts';

const pending = { id: 'pending-key', source: 'a', destination: 'b', amount: 100, idempotencyKey: 'key', createdAt: '2026-12-22T00:00:00Z', status: 'pending' };
const committed = { ...pending, id: 'server-id', status: 'committed' };
test('stream and response commit reconcile one optimistic row', () => {
  const optimistic = reducer([], { type: 'optimistic', row: pending });
  assert.equal(optimistic[0].status, 'pending');
  const stream = reducer(optimistic, { type: 'commit', row: committed });
  assert.deepEqual(reducer(stream, { type: 'commit', row: committed }), [committed]);
  assert.deepEqual(reducer(stream, { type: 'rollback', key: 'key' }), [committed]);
});
test('rollback affects only matching pending row', () => {
  assert.deepEqual(reducer([pending], { type: 'rollback', key: 'key' }), []);
  assert.deepEqual(reducer([pending], { type: 'rollback', key: 'other' }), [pending]);
});
test('reconnect snapshot preserves unresolved optimistic row and reconciles confirmed key', () => {
  assert.deepEqual(reducer([pending], { type: 'snapshot', rows: [] }), [pending]);
  assert.deepEqual(reducer([pending], { type: 'snapshot', rows: [committed, committed] }), [committed]);
});
test('a conflicting submission cannot replace an existing committed row', () => {
 const next = reducer([committed], {type:'optimistic',row:{...pending,amount:999}});
 assert.deepEqual(reducer(next,{type:'rollback',key:'key'}),[committed]);
});
