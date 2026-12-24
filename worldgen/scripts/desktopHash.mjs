// Genera/compara la huella del mundo de escritorio: node scripts/desktopHash.mjs [salida.json]
import { writeFileSync } from 'node:fs';
import { generateWorld, FACTIONS } from '../src/world.js';
import { worldDigest } from '../tests/helpers/worldHash.js';
const out = {};
for (const f of Object.keys(FACTIONS)) for (const s of [11, 12, 14]) { const t = performance.now(); out[f + ':' + s] = worldDigest(generateWorld(s, f)); console.error(f, s, out[f + ':' + s].all, ((performance.now() - t) / 1000).toFixed(1) + 's'); }
if (process.argv[2]) writeFileSync(process.argv[2], JSON.stringify(out, null, 1) + '\n'); else console.log(JSON.stringify(out, null, 1));
