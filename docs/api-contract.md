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
