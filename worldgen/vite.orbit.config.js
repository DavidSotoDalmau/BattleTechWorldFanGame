import { defineConfig } from 'vite';
// Sexto objetivo: órbita del juego antiguo (indexorbit.html, Pulido 94). Salida en dist-orbit/.
export default defineConfig({ base: process.env.WORLDGEN_BASE || './', define: { __CROWD__: false }, build: { target: 'es2020', outDir: 'dist-orbit', assetsInlineLimit: 100000000, rollupOptions: { input: 'orbit.html' } } });
