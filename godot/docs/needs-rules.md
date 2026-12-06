# Lo que `rules` necesita de otros módulos (y lo que ofrece)

El combate es autónomo; las partes que dependen de economía/almacén/mundo/ciudad se enganchan con `Hooks` (equivalen a las funciones globales de la web que `src/js/core/15` y `16` llamaban). Si un gancho no está registrado, la parte correspondiente se omite sin error.

## Enganches que `rules` llama (registrar con `Hooks.on(evento, callable)`)
| Evento | Tipo | Argumentos → retorno | Equivale a (web) | Quién |
|---|---|---|---|---|
| `battle:sup_units` | `filter` | `(lista: Array)` → lista con unidades de apoyo (`Battle.mk_veh/mk_inf(0,'p',key,crew)` con `u.sid`) | `supUnits()` (DEPS) | economy |
| `battle:sup_after` | `emit` | `(u, lines: Array)` | `supAfter(u,lines)` | economy |
| `battle:skill_test` | `first` | `(sk: String, diff: int)` → `{w, sk, r:{roll,need,dice,ok}, margin, ok, line?}` o `false` | `skillTest(sk,diff)` (`prc`, `sur`, `tec`) | city/economy (MechWarrior) |
| `battle:init_bonus` | `filter` | `(valor, battle)` → valor + bonus del comandante (liderazgo/táctica) | `initBonus()` sin el `prepInit` (lo suma rules) | city/economy |
| `battle:salvage` | `first` | `(kind: 'mech'\|'veh'\|'inf'\|'own', u, pct, lines)` → `{arm,isp,loc,ieq,wep:{},cmp:{}}` o `false` | `salvageEnemy/Veh/Inf` (puede añadir a `S.mechs`/`wh().hulks` y escribir en `lines`) | economy |
| `battle:wh_add` | `first` | `(tot)` → pesos vendidos por almacén lleno (número) o `false` | `whAdd(tot)` | economy |
| `battle:wh_trim` | `emit` | `()` | `whTrim()` | economy |
| `battle:parts_text` | `filter` | `(texto, tot)` → texto con nombres de piezas | `partsHTML` | economy |
| `battle:air_after` | `emit` | `(battle, lines)` | `airAfter(lines)` | battle/economy (apoyo aéreo) |
| `battle:career_after` | `emit` | `(res, contrato, lines, ps)` | `careerAfter` | city (carrera) |
| `battle:mrb_sync` | `emit` | `()` | `mrbSync()` | world |
| `rules:add_days` | `emit` | `(5)` | `addDays(5)` tras la misión | world |
| `battle:result` | `first` | `(res)` → `true` para interceptar el informe | `HOOK.first('battle:result')` | cualquiera |
| `battle:base_check` | `first` | `(battle)` → `'win'\|'lose'\|...` o `false` (si `mission.objs`) | `baseCheck()` | world (bases) |
| `battle:end_move` | `emit` | `(battle)` tras `end_move` | wrapper de `endMove` (patCheck + checkEnd) | world (misiones de rutina) |
| `battle:ord_cadet` | `first` | `()` → `true` si eres cadete (sin órdenes permanentes) | `ordCadet()` | city |
| `battle:ord_locked` | `first` | `(u)` → `true` si no puedes pasar la unidad a manual | `ordLocked(u)` | city |
| `battle:clan_name` | `filter` | `(texto, codigo_clan)` → nombre del Clan | `FAC[c.cl].n` | world |

Eventos que `rules` **emite** para la UI: `battle:started(b)`, `battle:over(b, res)`, `battle:result_done(b, res, lines)`.

## Estado de campaña que `Battle.start` / `apply_result` leen y escriben (`GameState.s`)
`contracts[]` (`id, df, types[], done, foe, cl, ef, emp, salv, bond, trans, tcost, special`), `active`, `mechs[]` (`id, key, pilot, st, sord?`), `warriors[]` (`id, name, g, p, w, xp, m, pc, call`), `loc`, `cb`, `rep`, `mrb{ok,bad}`, `career{indep,share}`. `skill_test` para `tec` usa tu `MechWarrior`; `Battle.pc_mech()` busca el guerrero con `pc = true`.

## Qué necesita `rules` de otros (resumen)
- **economy**: `battle:sup_units`, `battle:sup_after`, `battle:salvage`, `battle:wh_add/wh_trim/parts_text`.
- **city** (MechWarrior/carrera): `battle:skill_test` (`prc`, `sur`, `tec`), `battle:init_bonus`, `battle:career_after`, `battle:ord_cadet/ord_locked`.
- **world**: `battle:mrb_sync`, `rules:add_days`, `battle:base_check`, `battle:end_move`, `battle:clan_name`.
- **battle (HUD)**: nada; usa la API de `rules-api.md`. El apoyo aéreo (39-apoyo-aereo.js: pasadas, `airStrip`, `B.air`) no está en `rules`: `Battle.air` y `Battle.extra` están reservados para ese módulo.

## Qué ofrece `rules` a los demás
`RulesData.rating/k_rating/u_rating/fresh_state/layout/is_of/armor_of` (almacén, taller, reparaciones), `RulesMaps.gen_map/gen_city/bio_force/mech_force/clan_force/urban_force/enemy_list/form_of/bio_for`, `Battle.create/start/skirmish`, `BattleCore.mk_unit/mk_veh/mk_inf`, `Battle.rep_mul()`.
