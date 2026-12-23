import { useState } from 'react';
import type { Dispatch, FormEvent } from 'react';
import type { Action } from '../ledger/reducer';
import { errorMessage, submitPosting } from '../ledger/api';

export default function PostingForm({ dispatch, notify }: { dispatch: Dispatch<Action>; notify: (message: string, error: boolean) => void }) {
  const [source, setSource] = useState('acct-1000');
  const [destination, setDestination] = useState('acct-1001');
  const [amount, setAmount] = useState('');
  const [key, setKey] = useState<string>(() => crypto.randomUUID());
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    if (!/^\d+(\.\d{1,2})?$/.test(amount.trim())) { notify('Enter a positive amount with at most two decimal places.', true); return; }
    const [whole, fraction = ''] = amount.trim().split('.');
    const cents = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
    const input = { source: source.trim(), destination: destination.trim(), amount: cents, idempotencyKey: key.trim() };
    if (!Number.isSafeInteger(cents) || cents <= 0 || !input.source || !input.destination || input.source === input.destination || !/^[A-Za-z0-9._:-]{1,100}$/.test(input.idempotencyKey)) {
      notify('Enter distinct accounts, a positive amount and a valid idempotency key.', true); return;
    }
    setBusy(true);
    dispatch({ type: 'optimistic', row: { ...input, id: 'pending-' + input.idempotencyKey, status: 'pending', createdAt: new Date().toISOString() } });
    try {
      const row = await submitPosting(input);
      dispatch({ type: 'commit', row });
      notify('Posting committed.', false);
      setAmount(''); setKey(crypto.randomUUID());
    } catch (error) {
      dispatch({ type: 'rollback', key: input.idempotencyKey });
      notify(errorMessage(error), true);
    } finally { setBusy(false); }
  }
  return <section className="panel form-panel">
    <div className="panel-head"><div><h2>New posting</h2><p>Transfer funds between accounts</p></div></div>
    <form onSubmit={submit} className="posting-form">
      <label>Source account<input value={source} onChange={e => setSource(e.target.value)} required disabled={busy}/></label>
      <label>Destination account<input value={destination} onChange={e => setDestination(e.target.value)} required disabled={busy}/></label>
      <label>Amount (USD)<input value={amount} onChange={e => setAmount(e.target.value)} inputMode="decimal" placeholder="0.00" required disabled={busy}/></label>
      <label>Idempotency key<input value={key} onChange={e => setKey(e.target.value)} required maxLength={100} disabled={busy}/></label>
      <button className="primary" disabled={busy}>{busy ? 'Submitting…' : 'Submit posting'}</button>
    </form>
  </section>;
}
