# API del módulo `rules` (combate)

Lógica pura de combate (sin nodos ni UI), traducción fiel de `src/js/core/02`–`12`, `15`, `16`, `05`, `05b` y `battlePrep` (14b).
Todo el azar pasa por `Rng` (reproducible con `Rng.seed_with(n)`). Pruebas: `godot/tools/gtest.sh rules res://tests/rules/run.tscn` (245 pruebas).

## Ficheros (`godot/scripts/rules/`)
| Fichero | Clase | Contenido (fuente web) |
|---|---|---|
| `hex_rules.gd` | `HexRules` | geometría de combate: `hk`, `hdist`, `from_off/to_off`, `hex_line`, `rel_ang`, `arc_of`, `in_map`, `is_edge`… (usa `Hex`) |
| `rules_data.gd` | `RulesData` | tablas (02), `is_of`, `armor_of`, `fresh_state`, `layout`, `rating`, `k_rating`, `exp_dmg`, `tmm`, `heat_mod`… ; carga y normaliza `data/*.json` |
| `rules_maps.gd` | `RulesMaps` | `gen_map`, `gen_city`, `bio_for`, `mech_force`, `clan_force`, `bio_force`, `urban_force`, `enemy_list`, `form_of` (05b/05/15) |
| `battle_core.gd` | `BattleCore` | estado B, fábricas `mk_unit/mk_veh/mk_inf`, `walk_mp`, `run_mp`, `jump_mp`, `is_alive`, `can_act`… (07) |
| `battle_damage.gd` | `BattleDamage` | `apply_dmg`, `crit_roll`, `fall`, `psr`, `pilot_hit`, `hit_at`, edificios/vehículos/infantería (07 + 05) |
| `battle_vis.gd` | `BattleVis` | `los_info`, `to_hit_w`, `to_hit_phys`, `move_mods`, `side_of` (08) |
| `battle_move.gd` | `BattleMove` | `reach`, `jump_reach`, `reach_for`, `apply_move`, `stand_still`, `rotate`, `stand_up`, `retire` (09) |
| `battle_ai.gd` | `BattleAI` | `ai_move_unit/side`, `plan_fire`, `ai_fire_side`, `ai_split`, `set_decl`, `add_decl`, `ai_phys_side` (10) |
| `battle_res.gd` | `BattleRes` | `resolve_fire`, `resolve_phys`, `heat_phase`, `assign_duels` (zellbrigen) (11) |
| `battle.gd` | **`Battle`** | punto de entrada: montaje, turno, fin de combate, resultado (12, 15, 16) |

La pila es `BattleCore → BattleDamage → BattleVis → BattleMove → BattleAI → BattleRes → Battle`; `Battle` es la clase que se usa desde fuera.
Los nombres son los de la web en `snake_case` (`toHitW` → `to_hit_w`, `aiFireSide` → `ai_fire_side`, `afterPhys` → `after_phys`).

## Convenciones de datos
- **Unidades de combate** = `Dictionary` con los campos de JS: `id, side ('p'|'e'|'n'), kind, key, d, mech, pilot, ar, is, gone, crit, ammo, fresh, heat, turnHeat, q, r, f, tw, moved, hexes, mpLeft, prone, shut, unc, dead, retired, done, dmgPhase, k, ai, ord, duel, sens` y, en vehículos/infantería, `mot, wout, n`.
  - **`kind` es `""` en los mechs** (en JS es `undefined`); `'veh'`, `'inf'` o `'bld'` (edificio, ver `unit_by_id("b:q,r")`).
  - **`is` es palabra reservada** de GDScript: se lee con `u["is"]["CT"]`. El resto con punto (`u.ar.CT`, `u.heat`).
  - `u.d` apunta a la entrada de `RulesData.mechs/vehs/infs` (compartida). `u.pilot` es el diccionario del guerrero (compartido con `GameState.s.warriors`: las heridas persisten). `u.mech` es la entrada de `S.mechs` (o `null` en escaramuzas).
  - Todos los enteros son `int` (los JSON se normalizan: `RulesData.norm`). Las claves numéricas de tablas son `int`.
- **Hexágonos** = `{q, r}` (axiales; `HexRules.from_off(x, y)` para columnas/filas del mapa). Mapa `b.map = {W, H, t: {"q,r": 'c'|'lw'|'hw'|'hl'|'mt'|'la'|'ic'|'sw'|'dp'|'ro'|'wa'|'rd'|'ru'|'bl'|'bm'|'bh'|'bx'}, bd: {"q,r": {cf, max, obj?}}, biome}`.
- **Registro**: `b.log` (más reciente primero, máx. 80) y `b.ev` (eventos `{k:...}` iguales a los de la web: `sec, init, chk, atk, cl, loc, vloc, iloc, bloc, bcol, crit, heat, loc1, txt`) usan **BBCode** (`[b]`, `[i]`, `[color]`) en vez de HTML. Los textos están en español (sin I18n: las cadenas son dinámicas); la UI puede traducir con `I18n.tr_es` las estáticas.
- Campos de `Battle` (equivalen a `B.*`): `map, units, turn, phase ('move'|'fire'|'phys'|'over'), first, init{p,e}, decl, pdecl, log, ev, quick, pending_ai, mission, ui, uid, over (""|'win'|'lose'|'retreat'|'timeout'), reported, prep, prep_init, clan_foe, zell, dezgra, clan_code, auto_note, air, extra`. `extra` es un diccionario libre para campos de otros módulos.

## Crear un combate
```gdscript
# 1) Con la campaña (equivale a startBattle(ids, quick)): usa GameState.s (contrato activo, S.mechs, S.warriors...)
var b := Battle.start([101, 102], quick)          # asigna GameState.battle = b

# 2) Escaramuza sin campaña (pruebas, modo libre). Claves de mech o {"k","kind":"mech|veh|inf"}
var b := Battle.skirmish(["AS7D","WHM6R"], ["TDR5S", {"k":"SCRP","kind":"veh"}], {"biome":"vol","mission":"raid","ai_p":false,"clan_foe":false})

# 3) A mano (incursiones, arena de Solaris, planetaria...)
var b := Battle.create(map, units, mission_dict, quick)   # luego b.new_turn()
```
`Battle.mk_unit(id, side, mech_entry, pilot, key, st)`, `mk_veh`, `mk_inf` crean unidades. `RulesMaps.gen_map(W,H,bio)` / `gen_city()` crean mapas.

## Bucle de turno (lo que hace la UI)
```
b.new_turn()                       # lo llama start/after_phys; tira iniciativa; si mueve primero el enemigo y b.quick, mueve la IA ('pending_ai' si no)
-- fase de movimiento (jugador) --
b.reach_for(u, "walk"|"run"|"jump") -> {"q,r": {q,r,f,c,hx,prev}}   # casillas alcanzables
b.apply_move(u, mode, state) / b.stand_still(u) / b.rotate(u, ±1) / b.stand_up(u) / b.retire(u)
b.end_move()                       # mueve la IA propia y la enemiga, pasa a 'fire'
-- fase de fuego --
b.to_hit_w(a, t, weapon_index) -> {ok, need, parts[[etiqueta, mod]], why}      # parts = desglose para la UI
b.set_decl(a, t, [armas]) / b.add_decl(a, t, [armas])   # varios objetivos: el 1º declarado es el principal, los demás secundarios (+1 de frente, +2 de lado)
b.resolve_fire(); b.after_fire()   # IA declara, se resuelve todo, comprueba fin; pasa a 'phys' si hay mechs adyacentes (si no, hace after_phys)
-- cuerpo a cuerpo --
b.to_hit_phys(a, t, "punch"|"kick"|"push"|"charge"|"dfa"); b.pdecl.append({a: id, t: id, type})
b.resolve_phys(); b.after_phys()   # calor, fin de combate / siguiente turno
```
- `b.over != ""` cuando termina (`end_battle` emite `Hooks "battle:over" [b, res]`). Después: `var lines: Array = b.apply_result(b.over)` aplica pagos, bajas, XP, salvamento y contrato a `GameState.s` y devuelve las líneas del informe (BBCode); `b.close()` libera `GameState.battle`.
- **Combate sin UI**: `b.auto_turn()` ejecuta un turno completo (`end_move → resolve_fire → after_fire → resolve_phys → after_phys`). Con `b.all_ai()` (o `opts.ai_p`) todas las unidades del jugador las juega la IA: base de las simulaciones de las pruebas.
- Si cae tu mech y quedan aliados vivos (`ai = true`), `check_end()` no termina el combate (aviso único en el registro).
- Pausas para la UI: con `quick=false` y `first=="e"`, `new_turn` deja `b.pending_ai = true`; la UI llama a `b.ai_move_side("e")` tras mostrar la iniciativa.

## Órdenes de unidades autónomas
`b.set_order(u, "man"|"agg"|"def"|"sup"|"ret")` (equivale a `bsetord`; devuelve `false` si es la última unidad bajo tu mando). `u.ai`/`u.ord` los usa `ai_move_unit`, `ai_fire_side` y `ai_phys_side`. Las órdenes permanentes por mech (`S.mechs[i].sord`) se aplican en `Battle.start` (`apply_standing_orders`; el mech del protagonista, `Battle.pc_mech()`, siempre es manual).

## Zellbrigen
`b.zell` (batalla Clan con zellbrigen activo: `Battle.zell_enabled`, equivale a `window.ZELL !== false`) y `b.dezgra` (roto). `assign_duels()` asigna rivales (`u.duel`); si dos de tus unidades manuales declaran sobre el mismo enemigo, `resolve_fire` pone `dezgra = true`. `apply_result` da el premio de honor solo si no hay dezgra.

## Puntos de extensión (Hooks) — ver `needs-rules.md`
`battle:sup_units`, `battle:skill_test`, `battle:init_bonus`, `battle:base_check`, `battle:end_move`, `battle:salvage`, `battle:wh_add`, `battle:wh_trim`, `battle:parts_text`, `battle:sup_after`, `battle:air_after`, `battle:career_after`, `battle:mrb_sync`, `battle:result`, `battle:result_done`, `battle:started`, `battle:over`, `battle:ord_cadet`, `battle:ord_locked`, `battle:clan_name`, `rules:add_days`.

## Datos
`RulesData.mechs/wpn/vehs/infs/biomes/bld/mtypes/diff/clanpref/clancodes/critc` (normalizados; `mechs` admite diseños propios con `custom=true`; llama a `RulesData._lc.erase(key)` si cambias un diseño ya usado en `layout`). Se cargan de `data/*.json` (`export-data.js`) y `data/rules_tables.json` (`export-rules.js`). `data/rules_golden.json` son valores de referencia de la web para las pruebas de paridad.
