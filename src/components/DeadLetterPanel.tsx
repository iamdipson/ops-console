import { useCallback, useEffect, useRef, useState } from 'react';
import { errorMessage, getDeadLetters, resubmitDeadLetter } from '../ledger/api';
import type { DeadLetter } from '../ledger/types';
import { clock } from '../ledger/format';

export default function DeadLetterPanel({ notify }: { notify: (message: string, error: boolean) => void }) {
  const [rows, setRows] = useState<DeadLetter[]>([]);
  const [loading, setLoading] = useState(true);
  const [failure, setFailure] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const active = useRef<AbortController | null>(null);
  const refresh = useCallback(async () => {
    active.current?.abort();
    const controller = new AbortController(); active.current = controller;
    setLoading(true); setFailure('');
    try {
      const next = await getDeadLetters(controller.signal);
      if (!controller.signal.aborted) setRows(next);
    } catch (error) {
      if (!controller.signal.aborted) setFailure(errorMessage(error));
    } finally { if (!controller.signal.aborted) setLoading(false); }
  }, []);
  useEffect(() => { void refresh(); return () => active.current?.abort(); }, [refresh]);
  async function resubmit(row: DeadLetter) {
    if (busy) return;
    setBusy(row.id);
    try {
      await resubmitDeadLetter(row.id);
      setRows(current => current.filter(item => item.id !== row.id));
      notify('Message resubmitted to the ledger queue.', false);
      await refresh();
    } catch (error) { notify(errorMessage(error), true); }
    finally { setBusy(null); }
  }
  return <section className="panel">
    <div className="panel-head"><div><h2>Failed messages</h2><p>{rows.length} waiting for review</p></div><button className="secondary" onClick={() => void refresh()} disabled={loading || busy !== null}>Refresh</button></div>
    {failure ? <div className="empty" role="alert">{failure} <button className="secondary" onClick={() => void refresh()}>Retry</button></div> :
      loading ? <div className="empty" role="status">Loading messages…</div> :
      rows.length === 0 ? <div className="empty">No dead letters. The queue is clear.</div> :
      <div className="dlq-scroll"><table className="dlq-table"><thead><tr><th>Message</th><th>Posting ID</th><th>Failure reason</th><th>Attempts</th><th>Failed at</th><th>Action</th></tr></thead>
        <tbody>{rows.map(row => <tr key={row.id} data-testid="dead-letter-row"><td className="mono">{row.id}</td><td className="mono">{row.postingId}</td><td>{row.reason}</td><td>{row.attempts}</td><td className="mono">{clock(row.failedAt)}</td><td><button className="secondary" disabled={busy !== null} onClick={() => void resubmit(row)}>{busy === row.id ? 'Resubmitting…' : 'Resubmit'}</button></td></tr>)}</tbody>
      </table></div>}
  </section>;
}
