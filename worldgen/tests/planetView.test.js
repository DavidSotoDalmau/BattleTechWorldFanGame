import { describe, it, expect } from 'vitest';
import { generatePlanet } from '../src/planet/planet.js';
import { PlanetViewer } from '../src/planet/planetScene.js';

/* Humo del visor en Node con un renderer falso: selección de parches, origen flotante, capas y cámaras sin excepciones. */
const fakeRenderer = { info: { render: { calls: 0, triangles: 0 } }, setSize() {}, setPixelRatio() {}, render() {}, shadowMap: { enabled: false } };
describe('visor de planeta (renderer falso)', () => {
  const model = generatePlanet({ seed: 5, clima: 'templado', edad: 'normal', radio: 30 });
  const v = new PlanetViewer({}, { renderer: fakeRenderer, width: 800, height: 600 });
  v.load(model, 'medio');
  it('orbita: dibuja la esfera completa y genera parches progresivamente', () => {
    for (let i = 0; i < 40; i++) v.update(1 / 30);
    expect(v.active.length).toBeGreaterThan(20); expect(v.stats.tris).toBeLessThan(3e6);
    for (const e of v.active) { const p = e.tm ? e.tm.position : e.wm.position; expect(Number.isFinite(p.x + p.y + p.z)).toBe(true); }
  });
  it('vuelo a ras de suelo en una ciudad: LOD fino, sin excepciones, altura >= suelo', () => {
    const s = model.settle.list[0]; v.goTo(s.dir, 300, 800);
    for (let i = 0; i < 400; i++) { v.keys.KeyW = i < 40; v.update(1 / 30); }
    expect(v.alt).toBeGreaterThan(1); const levels = new Set(v.active.map((e) => e.data.L)); expect(Math.max(...levels)).toBeGreaterThanOrEqual(v.maxL - 3);
    expect(v.stats.patches).toBeLessThan(900); expect(v.stats.genMs).toBeLessThan(40);
    const p = v.probe(); expect(p).toBeTruthy(); expect(Number.isFinite(p.h)).toBe(true);
    v.camMode('orbit'); for (let i = 0; i < 10; i++) v.update(1 / 30); expect(v.mode).toBe('orbit');
  });
  it('proyeccion de pantalla y horas', () => { for (const h of ['manana', 'mediodia', 'atardecer', 'noche', 'auto']) { v.setHour(h); v.update(1 / 30); } v.update(1 / 30); const s = model.settle.list[0]; const o = v.screenOf({ x: s.dir[0] * v.R, y: s.dir[1] * v.R, z: s.dir[2] * v.R }); expect(o === null || Number.isFinite(o.x)).toBe(true); });
});
