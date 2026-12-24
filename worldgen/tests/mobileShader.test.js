import { describe, it, expect, vi } from 'vitest';
const { installFakeDom } = await import('./helpers/fakeEnv.js');
installFakeDom();
const THREE = await import('three');
const { addDetail } = await import('../src/materials.js');
const { MOB, SM } = await import('../src/mat.js');

const expand = (s) => { let out = s, n = 0; while (/#include <([\w/]+)>/.test(out) && n++ < 40) out = out.replace(/#include <([\w/]+)>/g, (m, k) => THREE.ShaderChunk[k] ?? '/*FALTA ' + k + '*/'); return out; };
function patched(mob, kind) { MOB.on = mob; const m = addDetail(SM({ vertexColors: true, roughness: .9 }), kind); const lib = THREE.ShaderLib[mob ? 'lambert' : 'standard'], sh = { uniforms: {}, vertexShader: lib.vertexShader, fragmentShader: lib.fragmentShader }; m.onBeforeCompile(sh, {}); MOB.on = false; return { m, fs: expand(sh.fragmentShader), vs: expand(sh.vertexShader) }; }
const reads = (s) => (s.match(/texture2D\(/g) || []).length;
describe('shader de detalle en movil', () => {
  const terr = { a: 'grass_path_2', b: 'rock_boulder_cracked', scaleA: .22, scaleB: .12, str: .9, nk: 1, fade: 380, road: { tex: new THREE.Texture(), size: 1800, half: 900 } };
  it('SM() es Standard en escritorio y Lambert (sin parametros fisicos) en movil', () => { MOB.on = false; expect(SM({ roughness: .5 }).type).toBe('MeshStandardMaterial'); MOB.on = true; const l = SM({ roughness: .5, metalness: 1, vertexColors: true }); MOB.on = false; expect(l.type).toBe('MeshLambertMaterial'); });
  it('terreno movil: sin mapas de normales, sin triplanar y muchas menos lecturas de textura que en escritorio', () => {
    const m = patched(true, terr), d = patched(false, terr);
    expect(m.fs).not.toMatch(/triN\(/); expect(m.fs).not.toMatch(/FALTA/); expect(m.fs).not.toMatch(/\bvec3 triN\b/);
    expect(reads(d.fs)).toBeGreaterThan(reads(m.fs) * 2); expect(m.fs).toContain('w.y>.5?p.xz'); });
  it('el shader de escritorio conserva el codigo original (triplanar + normales)', () => { const d = patched(false, terr); expect(d.fs).toContain('triN('); expect(d.fs).toContain('texture2D(t,p.zy*s)*w.x'); });
  it('clave de programa distinta entre movil y escritorio', () => { MOB.on = true; const a = addDetail(SM({}), terr).customProgramCacheKey(); MOB.on = false; const b = addDetail(SM({}), terr).customProgramCacheKey(); expect(a).not.toBe(b); });
});
