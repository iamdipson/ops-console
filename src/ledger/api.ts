import type { CommittedPosting, DeadLetter, PostingInput } from './types';

export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string) { super(message); }
}
export async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch('/api' + path, { ...options, headers: { 'Content-Type': 'application/json', ...options?.headers } });
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new ApiError(response.status, data?.code ?? 'HTTP_ERROR', data?.message ?? `Request failed (${response.status})`);
  return data as T;
}
export const submitPosting = (input: PostingInput) => request<CommittedPosting>('/postings', {
  method: 'POST', headers: { 'Idempotency-Key': input.idempotencyKey },
  body: JSON.stringify({ source: input.source, destination: input.destination, amount: input.amount })
});
export function errorMessage(error: unknown) {
  if (error instanceof ApiError && error.status === 409) return 'This idempotency key was already used for a different posting.';
  return error instanceof Error ? error.message : 'The request failed. Please try again.';
}
export const getDeadLetters = (signal?: AbortSignal) => request<DeadLetter[]>('/dead-letters', { signal });
export const resubmitDeadLetter = (id: string) => request<{ id: string; status: 'resubmitted' }>(
  '/dead-letters/' + encodeURIComponent(id) + '/resubmit', { method: 'POST' }
);
