import { useEffect } from 'react';
import type { Dispatch } from 'react';
import type { Action } from './reducer';
import type { CommittedPosting, StreamStatus } from './types';

const HEARTBEAT_TIMEOUT = 25000;
const isPosting = (value: unknown): value is CommittedPosting => {
  if (!value || typeof value !== 'object') return false;
  const row = value as Record<string, unknown>;
  return row.status === 'committed' && typeof row.id === 'string' &&
    typeof row.idempotencyKey === 'string' && typeof row.source === 'string' &&
    typeof row.destination === 'string' && typeof row.createdAt === 'string' && Number.isFinite(Date.parse(row.createdAt)) &&
    Number.isSafeInteger(row.amount) && Number(row.amount) > 0;
};

export default function EventStream({ dispatch, onStatus }: {
  dispatch: Dispatch<Action>; onStatus: (value: StreamStatus) => void;
}) {
  useEffect(() => {
    let source: EventSource | undefined;
    let retry: ReturnType<typeof setTimeout> | undefined;
    let watchdog: ReturnType<typeof setTimeout> | undefined;
    let attempt = 0;
    let stopped = false;
    const clearWatchdog = () => clearTimeout(watchdog);
    const reconnect = () => {
      if (stopped || retry !== undefined) return;
      source?.close();
      clearWatchdog();
      onStatus('reconnecting');
      const delay = Math.min(15000, 1000 * 2 ** Math.min(attempt++, 4));
      retry = setTimeout(() => { retry = undefined; connect(); }, delay);
    };
    const resetWatchdog = () => {
      clearWatchdog();
      watchdog = setTimeout(reconnect, HEARTBEAT_TIMEOUT);
    };
    function connect() {
      if (stopped) return;
      const stream = source = new EventSource('/api/postings/stream');
      const active = () => !stopped && source === stream && stream.readyState !== EventSource.CLOSED;
      resetWatchdog();
      stream.addEventListener('snapshot', event => {
        if (!active()) return;
        try {
          const rows: unknown = JSON.parse((event as MessageEvent).data);
          if (!Array.isArray(rows) || !rows.every(isPosting)) throw new Error('Invalid snapshot');
          dispatch({ type: 'snapshot', rows });
          attempt = 0;
          onStatus('live');
          resetWatchdog();
        } catch { reconnect(); }
      });
      stream.addEventListener('posting', event => {
        if (!active()) return;
        try {
          const row: unknown = JSON.parse((event as MessageEvent).data);
          if (!isPosting(row)) throw new Error('Invalid posting');
          dispatch({ type: 'commit', row });
          resetWatchdog();
        } catch { reconnect(); }
      });
      stream.addEventListener('heartbeat', () => { if (active()) resetWatchdog(); });
      stream.onerror = () => { if (source === stream) reconnect(); };
    }
    onStatus('connecting');
    connect();
    return () => { stopped = true; source?.close(); clearTimeout(retry); clearWatchdog(); };
  }, [dispatch, onStatus]);
  return null;
}
