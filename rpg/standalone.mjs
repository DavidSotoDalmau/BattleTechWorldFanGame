// dist/dev.html -> index.html autocontenido (GitHub Pages sirve rpg/index.html tal cual; NO editar a mano).
import { readFileSync, writeFileSync } from 'node:fs';
let h = readFileSync(new URL('dist/dev.html', import.meta.url), 'utf8');
const m = h.match(/<script type="module"[^>]*src="([^"]+)"><\/script>/); if (!m) throw new Error('sin bundle');
const js = readFileSync(new URL('dist/' + m[1].replace(/^\.\//, ''), import.meta.url), 'utf8').replace(/<\/script>/g, '<\\/script>');
h = h.replace(m[0], '').replace('</body>', () => '<script type="module">' + js + '</script></body>');
writeFileSync(new URL('index.html', import.meta.url), h); console.log('rpg/index.html', (h.length / 1e6).toFixed(2), 'MB');
