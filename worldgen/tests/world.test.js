import { describe, it, expect } from 'vitest';
import { generateWorld, FACTIONS } from '../src/world.js';

const ids = Object.keys(FACTIONS);
const sig = (w) => JSON.stringify([w.stats, w.buildings.slice(0, 40).map((b) => [b.id, b.archetype, b.position.x.toFixed(2), b.position.z.toFixed(2)]), w.roads.edges.length, w.landmarks.map((l) => [l.key, l.x.toFixed(1), l.z.toFixed(1)])]);

describe('generacion determinista', () => {
  it('misma semilla y facción => mundo identico', () => { const a = generateWorld(7, 'kurita'), b = generateWorld(7, 'kurita'); expect(sig(a)).toBe(sig(b)); });
  it('semillas distintas => mundos distintos', () => { expect(sig(generateWorld(7, 'steiner'))).not.toBe(sig(generateWorld(8, 'steiner'))); });
});
for (const f of ids) describe('ciudad ' + f, () => {
  const w = generateWorld(11, f);
  it('tiene edificios, hitos y distritos obligatorios', () => { expect(w.buildings.length).toBeGreaterThan(150); expect(w.landmarks.length).toBeGreaterThanOrEqual(3); const t = new Set(w.districts.map((d) => d.type)); for (const k of ['government', 'industrial', 'military']) expect(t.has(k)).toBe(true); });
  it('la red viaria es un unico grafo conexo', () => { const { nodes, edges } = w.roads, adj = nodes.map(() => []); edges.forEach((e) => { adj[e.a].push(e.b); adj[e.b].push(e.a); }); const seen = new Set([0]), st = [0]; while (st.length) { const u = st.pop(); for (const v of adj[u]) if (!seen.has(v)) { seen.add(v); st.push(v); } } expect(seen.size).toBe(nodes.length); });
  it('los edificios no pisan calzada ni agua', () => { for (const b of w.buildings) { if (b.landmark) continue; expect(w.roadMask.at(b.position.x, b.position.z)).toBe(0); expect(w.terrain.heightAt(b.position.x, b.position.z)).toBeGreaterThan(1); } });
  it('los edificios no se solapan', () => { const bs = w.buildings.filter((b) => !b.landmark); let bad = 0; for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) { const a = bs[i], b = bs[j], d = Math.hypot(a.position.x - b.position.x, a.position.z - b.position.z); if (d < Math.min(a.dimensions.width, a.dimensions.depth) * .3 + Math.min(b.dimensions.width, b.dimensions.depth) * .3) bad++; } expect(bad).toBe(0); });
  it('hay spawn del jugador sobre la red viaria', () => { expect(w.spawns.player.nodeId).toBeDefined(); expect(w.navigation.mechEdges.length).toBeGreaterThan(0); });
  it('ids estables y unicos', () => { const s = new Set(w.buildings.map((b) => b.id)); expect(s.size).toBe(w.buildings.length); });
});
