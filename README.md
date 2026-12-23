# ops-console

An operations console for monitoring live ledger postings, built with React and TypeScript.

## Development

Requires Node.js 22.12 or newer.

```bash
npm install
npm run mock
```

In a second terminal, run `npm run dev` and open the URL printed by Vite. Filter by either account ID. The local mock sends a new posting every three seconds. Use `SEED_ROWS=10000 npm run mock` to try a large table.

To use a compatible server, set `LEDGER_API_URL` in `.env.local` and restart Vite. See the [stream contract](docs/api-contract.md).

```bash
npm run build
```

## License

[MIT](LICENSE).
