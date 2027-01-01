import { defineConfig } from 'vite';
// Proyecto RPG (independiente de worldgen): importa sus modulos desde ../worldgen/src. Salida: dist/ (un solo html autocontenido con `npm run build`).
export default defineConfig({ root: '.', base: './', define: { __CROWD__: false }, server: { fs: { allow: ['..'] } }, build: { target: 'es2020', outDir: 'dist', emptyOutDir: true, assetsInlineLimit: 100000000 } });
