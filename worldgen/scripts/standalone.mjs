// Empaqueta dist/dev.html en un unico index.html autocontenido (GitHub Pages: sube worldgen/index.html tal cual).
import { readFileSync, writeFileSync } from 'node:fs';
const d = new URL('../dist/', import.meta.url);
let h = readFileSync(new URL('dev.html', d), 'utf8');
const m = h.match(/<script type="module"[^>]*src="([^"]+)"><\/script>/);
if (!m) throw new Error('no se encontro el script del bundle');
const js = readFileSync(new URL(m[1].replace(/^\.\//, ''), d), 'utf8').replace(/<\/script>/g, '<\\/script>');
h = h.replace(m[0], '').replace('</body>', () => '<script type="module">' + js + '</script></body>');
writeFileSync(new URL('../index.html', import.meta.url), h);
console.log('index.html autocontenido:', (h.length / 1e6).toFixed(2), 'MB');
