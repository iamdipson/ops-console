import { defineConfig, loadEnv } from 'vite';
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '');
  const proxy = { '/api': { target: env.LEDGER_API_URL || 'http://127.0.0.1:4100', changeOrigin: true } };
  return { server: { proxy }, preview: { proxy } };
});
