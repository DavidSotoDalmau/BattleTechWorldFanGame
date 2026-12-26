import { defineConfig } from 'vite';
// Cuarto objetivo: trozo jugable (indexplay.html). Salida en dist-play/. Sin la multitud/coches GLB del visor (solo los pocos de playAssets.js).
export default defineConfig({ base: process.env.WORLDGEN_BASE || './', define: { __CROWD__: false }, build: { target: 'es2020', outDir: 'dist-play', assetsInlineLimit: 100000000, rollupOptions: { input: 'play.html' } } });
