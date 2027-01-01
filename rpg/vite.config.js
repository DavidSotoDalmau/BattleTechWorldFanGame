import { defineConfig } from 'vite';
// Proyecto RPG (independiente de worldgen): importa sus modulos desde ../worldgen/src. Fuente: dev.html; `npm run build` deja rpg/index.html autocontenido (GitHub Pages).
export default defineConfig({ root: '.', base: './', define: { __CROWD__: false }, server: { fs: { allow: ['..'] } }, build: { target: 'es2020', outDir: 'dist', emptyOutDir: true, assetsInlineLimit: 100000000, rollupOptions: { input: 'dev.html' } } });
