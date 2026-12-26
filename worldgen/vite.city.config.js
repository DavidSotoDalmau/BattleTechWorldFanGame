import { defineConfig } from 'vite';
// Quinto objetivo: ciudad anfitriona para el juego antiguo (indexcity.html, Pulido 74). Salida en dist-city/. Sin GLB de multitud/coches.
export default defineConfig({ base: process.env.WORLDGEN_BASE || './', define: { __CROWD__: false }, build: { target: 'es2020', outDir: 'dist-city', assetsInlineLimit: 100000000, rollupOptions: { input: 'city.html' } } });
