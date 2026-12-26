import { defineConfig } from 'vite';
// Segundo objetivo: perfil movil (indexphone.html). Salida en dist-phone/ para no mezclarse con dist/ (escritorio).
export default defineConfig({ base: process.env.WORLDGEN_BASE || './', define: { __CROWD__: false }, build: { target: 'es2020', outDir: 'dist-phone', assetsInlineLimit: 100000000, rollupOptions: { input: 'phone.html' } } });
