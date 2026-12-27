/* Trozo jugable (Pulido 73) · pagina independiente: genera una ciudad pequena y deja caminar/conducir en 300x300 m alrededor del punto de partida. */
import { Viewer } from './viewer.js';
import { generateWorld } from './world.js';
import { FACTIONS } from './factions.js';
import { Play } from './play/play.js';
import { PLAY_PEOPLE, PLAY_CARS, PLAY_CAR_META } from './playAssets.js';

const $ = (id) => document.getElementById(id), qs = new URLSearchParams(location.search);
const fs = $('faction'); for (const f of Object.values(FACTIONS)) { const o = document.createElement('option'); o.value = f.id; o.textContent = f.name; fs.appendChild(o); }
if (FACTIONS[qs.get('faccion')]) fs.value = qs.get('faccion'); if (qs.get('semilla')) $('seed').value = Math.floor(+qs.get('semilla')) || 1;
const JP = ['ninja', 'kunoichi'], pickPerson = (f) => (f === 'kurita' || f === 'liao' ? JP[$('seed').value % 2] : ['hiker', 'man-in-t-shirt', 'mechanic', 'business-woman'][$('seed').value % 4]);
const v = new Viewer($('c')); window.viewer = v; let play = null;
async function start() {
  $('start').style.display = 'none'; $('gen').style.display = 'flex'; await new Promise((r) => setTimeout(r, 30));
  play?.dispose(); play = null; v.noCrowd = true;
  const w = generateWorld(Math.floor(+$('seed').value) || 1, fs.value, { citySize: 'small', airfield: false, sea: false, river: 'auto' }); window.world = w;
  v.load(w, 'none'); v.setTod($('tod').value); v.setQuality('high'); v.setCamera('walk', true); v.mode = 'play';
  play = new Play(v, { people: PLAY_PEOPLE, cars: PLAY_CARS, carMeta: PLAY_CAR_META, faction: fs.value, person: pickPerson(fs.value) }); window.play = play; await play.init();
  const orig = v.step.bind(v); if (!v._playWrapped) { v._playWrapped = true; v.step = (dt) => (play && play.active && !(v.interior && v.interior.active) ? (play.resumeFromInterior(), play.step(dt)) : orig(dt)); }
  play.active = true; $('gen').style.display = 'none'; $('c').requestPointerLock?.();
}
$('go').onclick = start; $('tod').onchange = (e) => v.setTod(e.target.value);
if (qs.get('auto')) start();
