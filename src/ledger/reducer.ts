import type { CommittedPosting, Posting } from './types';

export type Action =
  | { type: 'snapshot'; rows: CommittedPosting[] }
  | { type: 'commit'; row: CommittedPosting }
  | { type: 'optimistic'; row: Posting & { status: 'pending' } }
  | { type: 'rollback'; key: string };

export function reducer(rows: Posting[], action: Action): Posting[] {
  switch (action.type) {
    case 'snapshot': {
      const committed = new Map(action.rows.map(row => [row.idempotencyKey, row]));
      // Preserve local submissions while the connection is restoring.
      return [...rows.filter(row => row.status === 'pending' && !committed.has(row.idempotencyKey)),
        ...committed.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }
    case 'commit':
      if (rows.some(row => row.status === 'committed' && row.id === action.row.id)) return rows;
      return [action.row, ...rows.filter(row => row.id !== action.row.id && row.idempotencyKey !== action.row.idempotencyKey)];
    case 'optimistic':
      return rows.some(row => row.idempotencyKey === action.row.idempotencyKey)
        ? rows : [action.row, ...rows];
    case 'rollback':
      return rows.filter(row => row.idempotencyKey !== action.key || row.status === 'committed');
  }
}
