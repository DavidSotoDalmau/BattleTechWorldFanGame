/* RPG · punto de entrada: ciudad de worldgen + modo Play en primera persona + RpgSession. */
import { Viewer } from '../worldgen/src/viewer.js';
import { generateWorld } from '../worldgen/src/world.js';
import { FACTIONS } from '../worldgen/src/factions.js';
import { Play } from '../worldgen/src/play/play.js';
import { PLAY_PEOPLE, PLAY_CARS, PLAY_CAR_META } from '../worldgen/src/playAssets.js';
import { fromBuild } from './src/character.js';
import { Character } from './src/character.js';
import { loadGame, clearGame, describeSave } from './src/save.js';
import { RpgSession } from './src/rpgPlay.js';

const $ = (id) => document.getElementById(id), qs = new URLSearchParams(location.search);
const fs = $('faction'); for (const f of Object.values(FACTIONS)) { const o = document.createElement('option'); o.value = f.id; o.textContent = f.name; fs.appendChild(o); }
if (FACTIONS[qs.get('faccion')]) fs.value = qs.get('faccion'); if (qs.get('semilla')) $('seed').value = Math.floor(+qs.get('semilla')) || 1; if (qs.get('clase')) $('build').value = qs.get('clase');
const v = new Viewer($('c')); window.viewer = v; let play = null, rpg = null;
const sv = loadGame(localStorage); if (sv) { $('cont').style.display = 'block'; $('cont').textContent = 'Continuar: ' + describeSave(sv); $('cont').onclick = () => start(sv); $('wipe').style.display = 'block'; $('wipe').onclick = () => { clearGame(localStorage); location.reload(); }; }
async function start(resume) {
  $('start').style.display = 'none'; $('gen').style.display = 'grid'; await new Promise((r) => setTimeout(r, 30));
  rpg?.dispose(); play?.dispose(); v.noCrowd = true;
  if (resume && resume.faction) { fs.value = resume.faction; $('seed').value = resume.seed; if (resume.size) $('size').value = resume.size; }
  const seed = Math.floor(+$('seed').value) || 1, w = generateWorld(seed, fs.value, { citySize: $('size').value, airfield: false, sea: false, river: 'auto' }); window.world = w;
  v.load(w, 'none'); v.setTod('noon'); v.setQuality('high'); v.setCamera('walk', true); v.mode = 'play';
  play = new Play(v, { people: PLAY_PEOPLE, cars: PLAY_CARS, carMeta: PLAY_CAR_META, faction: fs.value, person: 'mechanic', missions: false, whole: true }); window.play = play; await play.init();
  const ch = resume ? Character.from(resume.ch) : fromBuild($('build').value, $('name').value || 'Mercenario'); rpg = new RpgSession(play, ch, { seed, faction: fs.value, size: $('size').value, opened: resume ? resume.open : [], storage: localStorage }); rpg.save(); window.rpg = rpg;
  if (!v._rpgWrapped) { v._rpgWrapped = true; const orig = v.step.bind(v); v.step = (dt) => { if (play && play.active && !(v.interior && v.interior.active)) { play.resumeFromInterior && play.resumeFromInterior(); if (!rpg.open) play.step(dt); rpg.update(dt); } else { orig(dt); rpg.update(dt); } }; }
  play.active = true; $('gen').style.display = 'none'; $('c').requestPointerLock?.();
}
$('go').onclick = () => start(); if (qs.get('auto')) start();
