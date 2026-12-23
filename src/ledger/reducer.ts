import type { CommittedPosting } from './types';

export type Action =
  | { type: 'snapshot'; rows: CommittedPosting[] }
  | { type: 'commit'; row: CommittedPosting };

export function reducer(rows: CommittedPosting[], action: Action): CommittedPosting[] {
  if (action.type === 'snapshot') {
    return [...new Map(action.rows.map(row => [row.id, row])).values()];
  }
  if (rows.some(row => row.id === action.row.id)) return rows;
  return [action.row, ...rows];
}
