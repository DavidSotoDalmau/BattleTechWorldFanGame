import { defineConfig } from 'vite';
// Tercer objetivo: visor de planeta (indexplanet.html). Salida en dist-planet/ para no mezclarse con dist/ ni dist-phone/.
export default defineConfig({ base: process.env.WORLDGEN_BASE || './', define: { __CROWD__: false }, build: { target: 'es2020', outDir: 'dist-planet', assetsInlineLimit: 100000000, rollupOptions: { input: 'planet.html' } } });
