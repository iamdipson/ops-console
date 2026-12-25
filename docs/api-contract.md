# Posting stream

GET /api/postings/stream returns text/event-stream. Each event has JSON data.

- snapshot replaces the table with an array of committed postings, newest first.
- posting prepends a single committed posting. Duplicate IDs are ignored.
- heartbeat carries null and keeps idle connections open.

Example posting (amount in USD cents)

```json
{"id":"txn-1","idempotencyKey":"seed-1","source":"acct-1000","destination":"acct-1001","amount":250,"createdAt":"2026-12-22T08:00:00Z","status":"committed"}
```

After an error or 25 seconds of silence the client reconnects with exponential backoff from 1 to 15 seconds. Each new connection must send a fresh snapshot.

## Submit a posting

Send POST /api/postings with Content-Type application/json and an Idempotency-Key header (1–100 letters, digits, dots, underscores, colons or hyphens).

```json
{"source":"acct-1000","destination":"acct-1001","amount":250}
```

Use distinct, nonempty accounts and a positive safe integer amount in cents. The mock trims account names. A new posting returns 201 with the committed row and emits one posting event. Retrying the same key and payload returns 200 with the original row. Changing the payload returns 409. Invalid requests return 400. The mock keeps keys in memory until restart.

## Dead-letter messages

- `GET /api/dead-letters`: array of messages with `id`, `postingId`, `reason`, `attempts`, and `failedAt` (ISO timestamp).
- `POST /api/dead-letters/{id}/resubmit`: requeue that message and return `{"id":"dlq-100","status":"resubmitted"}`. A repeated resubmit of an already accepted message must be safe.

Resubmitting a message must not transfer money again. In production the backend should enforce operator authorization, durable retry and audit logging. The in-memory mock demonstrates the interface only.
