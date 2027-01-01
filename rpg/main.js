/* RPG · punto de entrada: ciudad de worldgen + modo Play en primera persona + RpgSession. */
import { Viewer } from '../worldgen/src/viewer.js';
import { generateWorld } from '../worldgen/src/world.js';
import { FACTIONS } from '../worldgen/src/factions.js';
import { Play } from '../worldgen/src/play/play.js';
import { PLAY_PEOPLE, PLAY_CARS, PLAY_CAR_META } from '../worldgen/src/playAssets.js';
import { fromBuild } from './src/character.js';
import { RpgSession } from './src/rpgPlay.js';

const $ = (id) => document.getElementById(id), qs = new URLSearchParams(location.search);
const fs = $('faction'); for (const f of Object.values(FACTIONS)) { const o = document.createElement('option'); o.value = f.id; o.textContent = f.name; fs.appendChild(o); }
if (FACTIONS[qs.get('faccion')]) fs.value = qs.get('faccion'); if (qs.get('semilla')) $('seed').value = Math.floor(+qs.get('semilla')) || 1; if (qs.get('clase')) $('build').value = qs.get('clase');
const v = new Viewer($('c')); window.viewer = v; let play = null, rpg = null;
async function start() {
  $('start').style.display = 'none'; $('gen').style.display = 'grid'; await new Promise((r) => setTimeout(r, 30));
  rpg?.dispose(); play?.dispose(); v.noCrowd = true;
  const seed = Math.floor(+$('seed').value) || 1, w = generateWorld(seed, fs.value, { citySize: 'small', airfield: false, sea: false, river: 'auto' }); window.world = w;
  v.load(w, 'none'); v.setTod('noon'); v.setQuality('high'); v.setCamera('walk', true); v.mode = 'play';
  play = new Play(v, { people: PLAY_PEOPLE, cars: PLAY_CARS, carMeta: PLAY_CAR_META, faction: fs.value, person: 'mechanic', missions: false }); window.play = play; await play.init();
  rpg = new RpgSession(play, fromBuild($('build').value, $('name').value || 'Mercenario'), { seed }); window.rpg = rpg;
  if (!v._rpgWrapped) { v._rpgWrapped = true; const orig = v.step.bind(v); v.step = (dt) => { if (play && play.active && !(v.interior && v.interior.active)) { play.resumeFromInterior && play.resumeFromInterior(); if (!rpg.open) play.step(dt); rpg.update(dt); } else { orig(dt); rpg.update(dt); } }; }
  play.active = true; $('gen').style.display = 'none'; $('c').requestPointerLock?.();
}
$('go').onclick = start; if (qs.get('auto')) start();
