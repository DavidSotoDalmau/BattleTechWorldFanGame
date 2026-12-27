import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { execSync } from 'node:child_process';

const root = new URL('../', import.meta.url).pathname;
if (!existsSync(root + 'indexphone.html') || !existsSync(root + 'index.html') || process.env.REBUILD) execSync('npm run build', { cwd: root, stdio: 'ignore' });
const base = JSON.parse(readFileSync(new URL('./fixtures/desktopBuildSize.json', import.meta.url), 'utf8'));
describe('npm run build genera index.html e indexphone.html autocontenidos', () => {
  for (const f of ['index.html', 'indexphone.html']) it(f + ': existe, <4 MB (PC <15 MB), sin referencias externas', () => {
    expect(existsSync(root + f)).toBe(true); const s = statSync(root + f).size, h = readFileSync(root + f, 'utf8'); expect(s).toBeLessThan(f === 'index.html' ? 15e6 : 4e6); /* PC lleva los modelos GLB de personas y coches (limite del artefacto: 16 MiB) */
    expect(h).not.toMatch(/<script[^>]+\ssrc=/i); expect(h).not.toMatch(/<link[^>]+(rel="stylesheet"|rel="modulepreload")/i); expect(h).not.toMatch(/(src|href)="(https?:)?\/\//i); expect(h).not.toMatch(/\.\/assets\/(?!people\/|cars\/)/); });
  it('indexphone.html: viewport-fit=cover, sin zoom, arranque movil y modulo en linea', () => { const h = readFileSync(root + 'indexphone.html', 'utf8'); expect(h).toContain('viewport-fit=cover'); expect(h).toContain('user-scalable=no'); expect(h).toContain('id="boot"'); expect(h).toMatch(/<script type="module">/); expect(h).toContain('webglcontextlost'); });
  it('el build de escritorio no crece mas de un 5 % respecto al de main', () => { const s = statSync(root + 'index.html').size; expect(s / base.bytes).toBeLessThan(1.05); });
});
