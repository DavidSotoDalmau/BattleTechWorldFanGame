import { describe, it, expect } from 'vitest';
import { detectMobile, parseMovilParam, looksLikePhone, adaptProfile, nextResScale, trimProps, MOBILE_PROFILE, DESKTOP_PROFILE } from '../src/mobileProfile.js';

const REDMI = { userAgent: 'Mozilla/5.0 (Linux; Android 14; 2405CPX3DG) AppleWebKit/537.36 Chrome/126 Mobile Safari/537.36', maxTouchPoints: 5, width: 411, height: 914, coarse: true };
const PC = { userAgent: 'Mozilla/5.0 (X11; Linux x86_64) Chrome/126', maxTouchPoints: 0, width: 1920, height: 1080, coarse: false };

describe('deteccion de perfil movil (funcion pura)', () => {
  it('el escritorio nunca se activa por heuristica', () => { expect(detectMobile({ ...PC, search: '' })).toEqual({ mobile: false, suggest: false }); });
  it('un movil sin parametro NO activa el perfil: solo sugiere (aviso opcional)', () => { expect(detectMobile({ ...REDMI, search: '' })).toEqual({ mobile: false, suggest: true }); });
  it('?movil=1 activa; ?movil=0 desactiva y no sugiere', () => {
    expect(detectMobile({ ...PC, search: '?movil=1' }).mobile).toBe(true); expect(detectMobile({ ...REDMI, search: '?a=2&movil=1' }).mobile).toBe(true);
    expect(detectMobile({ ...REDMI, search: '?movil=0' })).toEqual({ mobile: false, suggest: false }); });
  it('indexphone.html (file=phone) siempre es movil', () => { expect(detectMobile({ ...PC, file: 'phone' }).mobile).toBe(true); });
  it('parseMovilParam', () => { expect(parseMovilParam('')).toBe(null); expect(parseMovilParam('?movil=1')).toBe(1); expect(parseMovilParam('?x=1&movil=0')).toBe(0); });
  it('un portatil tactil ancho no se considera telefono', () => { expect(looksLikePhone({ userAgent: 'Mozilla/5.0 (Windows NT 10.0) Chrome', maxTouchPoints: 10, width: 1366, height: 768 })).toBe(false); });
  it('el perfil de escritorio es no-movil por defecto', () => { expect(DESKTOP_PROFILE.mobile).toBe(false); expect(MOBILE_PROFILE.mobile).toBe(true); });
});
describe('perfil movil: parametros y presupuestos', () => {
  it('apunta al Redmi 13: dpr<=1, 30 fps, sin sombras, <=500k tris y <=100 draw calls', () => { const P = MOBILE_PROFILE; expect(P.dprMax).toBeLessThanOrEqual(1); expect(P.fpsCap).toBe(30); expect(P.budget.tris).toBeLessThanOrEqual(500000); expect(P.budget.draws).toBeLessThanOrEqual(100); expect(P.quality).toBe('low'); });
  it('los limites de GPU pequenos bajan parametros (sin mutar el perfil base)', () => { const a = adaptProfile(MOBILE_PROFILE, { maxTextureSize: 2048, maxVertexUniforms: 64, uint32: false }); expect(a.winCell).toBeLessThan(MOBILE_PROFILE.winCell); expect(a.maxCars).toBeLessThan(MOBILE_PROFILE.maxCars); expect(a.terrainStride).toBeGreaterThan(MOBILE_PROFILE.terrainStride); expect(MOBILE_PROFILE.winCell).toBe(64); });
  it('los reintentos (nivel 1..3) recortan radio y poblacion de forma monotona', () => { let prev = MOBILE_PROFILE; for (const l of [1, 2, 3]) { const p = adaptProfile(MOBILE_PROFILE, {}, l); expect(p.radius).toBeLessThan(prev.radius); expect(p.maxTrees).toBeLessThanOrEqual(prev.maxTrees); expect(p.maxBuildings).toBeLessThan(prev.maxBuildings); prev = p; } });
  it('resolucion dinamica: baja si no llega, sube con holgura y respeta limites', () => {
    let s = { scale: 1, holdUntil: 0 }; s = nextResScale(s, 20, 1000); expect(s.scale).toBeCloseTo(.9); s = nextResScale(s, 30, 2000); expect(s.scale).toBeCloseTo(.9); /* en espera */
    s = nextResScale(s, 30, 10000); expect(s.scale).toBeCloseTo(.95); for (let i = 0; i < 20; i++) s = nextResScale(s, 10, 20000 + i); expect(s.scale).toBeGreaterThanOrEqual(.55); for (let i = 0; i < 50; i++) s = nextResScale(s, 30, 30000 + i * 9000); expect(s.scale).toBeLessThanOrEqual(1); });
  it('trimProps es determinista y respeta los maximos por tipo', () => {
    const props = []; for (let i = 0; i < 2000; i++) props.push({ type: i % 3 ? 'tree' : 'lamp', x: (i * 37) % 600 - 300, z: (i * 91) % 600 - 300 });
    const a = trimProps(props, { x: 0, z: 0 }, MOBILE_PROFILE), b = trimProps(props, { x: 0, z: 0 }, MOBILE_PROFILE);
    expect(a).toEqual(b); expect(a.filter((p) => p.type === 'tree').length).toBeLessThanOrEqual(MOBILE_PROFILE.maxTrees); expect(a.filter((p) => p.type === 'lamp').length).toBeLessThanOrEqual(MOBILE_PROFILE.maxLamps); });
});
