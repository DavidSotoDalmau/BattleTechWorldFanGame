# Arquitectura de BattleTech HD (Godot 4.4)

Objetivo: **portar el juego web completo** (`src/js`, ~7.000 líneas densas) a Godot con paridad de reglas y de partida, y presentarlo con gráficos 3D de alta resolución. El juego web es la **especificación**: ante la duda, se hace lo que hace `src/js`. Las pruebas de `tests/smoke.js` son el contrato de comportamiento.

## Reglas de oro
1. **Paridad de datos.** El estado de la partida es `GameState.s` (Dictionary) con los mismos nombres de campo que el `S` web (`S.cb`, `S.day`, `S.mechs`, `S.warriors`, `S.contracts`, `S.loc`, `S.wh`, `S.sup`, `S.aero`, `S.fleet`, `S.pol`, `S.news`, `S.bal`...). El combate vive en `GameState.battle` (equivale a `B`). Las unidades de combate son Dictionary con los mismos campos que en JS (`u.ar`, `u.is`, `u.gone`, `u.crit`, `u.ammo`, `u.heat`...). Así una partida web (JSON) se importa tal cual.
2. **Traducción fiel.** Cada función JS se porta a una función GDScript con el mismo nombre en `snake_case` (`toHitW` → `to_hit_w`). Se conservan fórmulas, constantes y tiradas. Si algo se cambia, se anota en el commit.
3. **Lógica sin interfaz.** `rules/`, `world/`, `economy/`, `city/` son lógica pura: sin nodos, sin UI; clases con `static func` o `RefCounted` que operan sobre `GameState.s` / el combate. La UI vive en `ui/` y `battle/` y solo llama a la lógica.
4. **Azar:** siempre `Rng` (autoload, con semilla) — nunca `randi()` directo. **Eventos:** `Hooks` (equivale a `HOOK`). **Texto:** `I18n.tx(es,en,de)`; textos nuevos en español como clave de `data/i18n.json`.
5. **Datos:** JSON en `godot/data/`. Cada módulo exporta los suyos con su propio script `godot/tools/export-<modulo>.js` (patrón de `export-data.js`: arranca `index.html` en jsdom y vuelca constantes) y usa su prefijo de nombre de fichero para no pisarse.
6. **Cada módulo es dueño de su carpeta** y no edita ficheros de otros. Lo compartido (`project.godot`, `scripts/core/*`, `scripts/game_data.gd`) solo se toca si es imprescindible y de forma mínima y aditiva; si hace falta algo en otro módulo, se anota en `godot/docs/needs-<modulo>.md`.
7. **Pruebas:** por módulo, en `godot/tests/<modulo>/`, con escena `run.tscn` que imprime `✓/✗` y termina con `get_tree().quit(fallos)`, y ejecutable con `godot/tools/gtest.sh <modulo> res://tests/<modulo>/run.tscn`. Se portan las secciones correspondientes de `tests/smoke.js` y se añaden más. Un módulo no está terminado hasta que sus pruebas pasan.

## Módulos y dueños (carpetas)
| Módulo | Fuente web | Destino Godot |
|---|---|---|
| rules | core 02-12, 15, 16, 05, 05b (reglas, unidades, visibilidad, movimiento, IA, resolución, turno, montaje y resultado de batalla) | `scripts/rules/`, `tests/rules/` |
| world | core 13, ui 26 (lógica), 28, 47, 48, 49, 50, 52, 54, 46 (universo, historia, viajes, planetaria, política, Liga, frentes, equilibrio, bases, misiones de rutina) | `scripts/world/`, `tests/world/` |
| economy | core 14, 14b, 14c, ui 25, 27, 31, 32, 33, 34, 35, 55 (mechwarrior/RPG, almacén y repuestos, taller, apoyo CityTech, aerotech, battlespace, incursiones, warships) lógica | `scripts/economy/`, `tests/economy/` |
| city | ui 29, 30, 36, 40–45 (fichas MW, trabajos locales, ciudad, carrera, historias, Solaris, lugares) lógica y datos de escenas | `scripts/city/`, `tests/city/` |
| ui | ui 19, 20, 22, 23, 26, 56, 99 (shell del hub, pestañas, ventanas modales, tema, mapa estelar 3D, registro, i18n, guardado) | `scripts/ui/`, `tests/ui/`, `scenes/` |
| battle | ui 21, 24, 37, 38, 39, 51, 53 (HUD de combate, dados, mechs 3D, efectos, apoyo aéreo, órdenes) | `scripts/battle/`, `tests/battle/` |

## Ya existe (base)
- `scripts/core`: `Rng`, `Hooks`, `U` (utilidades), `I18n`, `GameState`. `scripts/hex.gd` (cuadrícula axial). `scripts/game_data.gd` (MECHS, WPN, VEHS, INFS, DROPS, BIOMES, BLD en `data/*.json`).
- `scripts/terrain.gd`, `mech_builder.gd`, `mech_rig.gd`, `orbit_camera.gd`, `battle.gd`: demo 3D (terreno hexagonal, mechs procedurales articulados).
- `data/sysdata.json` (sistemas estelares) y `data/i18n.json` (traducciones por cadena española).

## Cómo ejecutar Godot aquí
Binario: `/tmp/godot/Godot_v4.4.1-stable_linux.x86_64` (4.4.1, sin GPU: solo `--headless`; capturas con `xvfb-run` y `--rendering-method gl_compatibility`). **Nunca ejecutes Godot dentro de `godot/` directamente**: usa `godot/tools/gtest.sh` (copia a `/tmp/work-<modulo>`). Tras crear scripts con `class_name`, `gtest.sh` ya regenera la caché de clases. En modo `--script` los autoloads no existen: las pruebas son escenas.

## Git
Rama `windows-hd`. Haz commits pequeños y frecuentes solo de tus carpetas: `git add godot/scripts/<modulo> godot/tests/<modulo> godot/data/<tus ficheros> godot/tools/export-<modulo>.js && git commit -m "..."` (reintenta si hay `index.lock`; varios agentes comparten el repositorio). No hagas `git push`, ni `git stash`, ni `git checkout`/`reset`. Trailers de commit:
```
Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Lu3nZm5L1R3Da1fNnCDezi
```
