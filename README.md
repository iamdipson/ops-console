# ops-console

An operations console for monitoring live ledger postings, built with React and TypeScript.

## Features

- Live transaction updates over server-sent events, with reconnect handling.
- Virtualized transaction history and account filtering.
- Optimistic posting with rollback on failure and idempotency-key conflict feedback.
- Dead-letter message resubmission and independent error boundaries for each panel.

## Development

Requires Node.js 22.18 or newer for the full test suite.

```bash
npm ci
npm run mock
```

In a second terminal, run `npm run dev` and open the URL printed by Vite. Filter by either account ID. The local mock sends a new posting every three seconds. Use `SEED_ROWS=10000 npm run mock` instead to try a large table.

To use a compatible server, set `LEDGER_API_URL` in `.env.local` and restart Vite. See the [API contract](docs/api-contract.md).

## Tests

```bash
npx playwright install chromium
npm run verify
```

This runs the production build, four reducer tests, two mock API tests and six browser tests. The browser tests cover posting, replay, duplicate-key conflicts, rollback, dead-letter recovery and scrolling/filtering a 10,000-row history without rendering all rows at once.

The tests start their own mock and Vite instances, so stop any existing processes on ports 4101 and 4173 first. GitHub Actions runs the same verification on main and pull requests to main.

## Limitations

The mock is in-memory and resets when restarted. It does not exercise a real ledger or message broker. The table test checks virtualization and interaction, not a measured frame rate.

## License

[MIT](LICENSE).
