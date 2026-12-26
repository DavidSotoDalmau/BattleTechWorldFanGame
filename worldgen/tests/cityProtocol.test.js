import { describe, it, expect } from 'vitest';
import { parseIn, cleanMarks, requestOf, FACTION_OF_THEME } from '../src/cityProtocol.js';

describe('protocolo juego <-> ciudad', () => {
  it('ignora mensajes ajenos o invalidos y normaliza los validos', () => {
    expect(parseIn(null)).toBeNull(); expect(parseIn({ bt: 'otra' })).toBeNull(); expect(parseIn('init')).toBeNull();
    const m = parseIn({ bt: 'init', seed: '12.7', faction: 'kurita', size: 'enorme', marks: { poi: [{ id: 'cafe', name: 'Cafe', ic: '☕' }, { name: 'sin id' }], jobs: [{ id: 5, k: 'bnt' }], encs: 'x' } });
    expect(m.seed).toBe(12); expect(m.size).toBe('small'); expect(m.marks.poi).toHaveLength(1); expect(m.marks.poi[0].open).toBe(true); expect(m.marks.jobs[0].id).toBe('5'); expect(m.marks.encs).toEqual([]);
    expect(parseIn({ bt: 'pause', on: 1 }).on).toBe(true); expect(parseIn({ bt: 'tp', x: 'a', z: 3 })).toEqual({ bt: 'tp', x: 0, z: 3 });
    expect(requestOf(cleanMarks({ lm: [{ id: 'nama' }] })).lm[0].id).toBe('nama'); expect(FACTION_OF_THEME.FS).toBe('davion');
  });
});
