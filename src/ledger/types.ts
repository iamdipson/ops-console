export interface PostingInput {
  source: string;
  destination: string;
  amount: number; // integer cents
  idempotencyKey: string;
}
export interface Posting extends PostingInput {
  id: string;
  createdAt: string;
  status: 'pending' | 'committed';
}
export type CommittedPosting = Posting & { status: 'committed' };
export type StreamStatus = 'connecting' | 'live' | 'reconnecting';
export interface DeadLetter {
  id: string;
  postingId: string;
  reason: string;
  attempts: number;
  failedAt: string;
}
