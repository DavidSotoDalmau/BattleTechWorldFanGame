# API del módulo `world` (godot/scripts/world/)

Lógica pura (sin nodos ni UI) del universo, los viajes, los contratos, la política y la campaña planetaria. Todo opera sobre `GameState.s` (mismos campos que el `S` web) y usa `Rng`, `Hooks`, `I18n`. Traducción de `src/js`: core/13, ui/26 (viaje y astillero), 28, 46, 47, 48, 49, 50, 52, 54.

Convenciones
- Funciones `static` en clases con `class_name`; nombres JS en `snake_case` (`planTrip` → `Universe.plan_trip`).
- Los textos de informe llevan **BBCode** (`[b]..[/b]`, `[color=#e0705f]..[/color]`) en lugar del HTML de la web; sin emojis. Los textos se pasan por `I18n.tx(es,en,de)`.
- Donde la web abría un modal / `toast`, la función devuelve un `Dictionary` (`{ok,msg}`, `{kind:"report",lines}`…) para que la UI lo presente.
- `save()` de la web se convierte en `Hooks.emit("save")` (la UI/guardado se suscribe).
- Propietario vacío = `""` (en JS `null`). Los identificadores de contrato pueden ser enteros o cadenas (`"plc12"`): compara con `Universe.id_eq(a,b)` o busca con `Universe.find_by_id(arr,id)`.
- Distancias en doble precisión (`Universe.hypot`), no `Vector2.length()`.
- Arranque: llamar una vez a `Universe.init_hooks()` (registra el tick político y de la Liga en el hook `"days"`).
- Partida nueva: `Universe.init_world_fields(era, n_mechs)` pone los campos del universo (loc, ds, js, fleet, mrb, tlk, rep, nid…); después `Contracts.gen_contracts()`.
- Partida cargada: `Universe.migrate()`.

## WorldData (datos)
`WorldData.ensure()` carga `data/sysdata.json` + `data/world_*.json` (generados por `godot/tools/export-world.js`). `WorldData.SYS` (id → `{k,n,x,y,sp,a0,pop:[3025,3050],st,ev,i}`), `SYSK`, `FAC` (código → `{n,c}`), `FCODE`, `C` (constantes: `EMPN`, `TL`, `JUMPS`, `DROPS`, `MTYPES`, `DIFF`, `POLRIV`, `POLALLY`, `POLTIER`, `MEDT`, `TITT`, `LORD`, `PTY`, `PGL`, `GQ`, `GA`, `BRIEF`…). `world_golden.json` es la referencia del juego web que usan las pruebas.

## Universe
Sistemas y dueños: `sys(id)`, `sysk()`, `sys_name(id)`, `fac(code)`, `fac_name(code)`, `empn()`, `emp_of(code)`, `is_clan(code)`, `owner_at(id,key)` (balance > conquista `REALM` > historia), `owner_at_base`, `own(id)`, `pop(id)`, `inhab(id)`, `st_bits`, `has_station`, `hub()` (Galatea/Outreach), `sys_key(k)` (alias antiguos), `hyp(a,b)`, `war_of(id,K)` / `war_of_base` (`{prev,nw,ym,dm,clan}` o null), `war_name(K)`, `era_name(K)`, `urb_p(id)`.

Tiempo y cronología: `dkey()`, `ei()`, `month_idx(ym)`, `date_str()`, `jlog(msg)` (con fecha), `tl()`, `tl_tick()` (llena `S.news` con índices de `TL` y `"epi"`, crea el contrato de Tukayyid), `add_days(n)` (día+1, `tl_tick`, `Hooks.emit("days",[n])`; si economy registra `WorldDeps.set_fn("add_days", …)` delega en ella).

Flota: `drops()`, `jumps()`, `fleet_keys()`, `fleet_bays()`, `fleet_ftr()`, `fleet_t()`, `fleet_g()`, `fleet_cap()`, `fleet_max()`, `ship_monthly()`. Astillero (devuelven `{ok,msg}`): `buy_xds(k)`, `sell_xds(i)`, `buy_ds(k)`, `buy_js(k)`.

Rutas y viaje: `route_idx(a,b)`, `plan_trip(a,b,via=[])` → `{D,straight,jumps,hops,stops,out,inn,days,fee,fuel,cost,via}` o null (resultado compartido en caché: no modificarlo; `clear_route_cache()`), `tr_adv(dest,P)`, `due_days(c)`, `risk_at(id)`, `tr_of(id)`, `rc_of(id)`, `charge_days(id)`. Viaje: `do_travel(dest, ids, via=[])` → diario `[{k:"sec"|"txt"|"duel",…}]`, o por pasos: `travel_start(dest,ids,via)` → `{pause:true}` (hay emboscada en `Universe.trv["enc"]`; resolver con `auto_pirates(where)`; poner `trv["enc"]=null`; continuar con `travel_step()`) o `{done:true, ev}`.

Junta de Mercenarios y contratos: `exp_level()`, `rel_letter(r)`, `req_of(df)`, `req_ok(c)` ("" si procede), `bond_for(c)`, `rep_mul()`, `mrb_name()`, `mrb_sync()`, `mrb_review()`, `comp_rating()`, `accept_contract(id)`, `cancel_contract()`, `new_offers()`, `deploy_check()`. Estado: `init_world_fields`, `migrate`.

## Contracts
`gen_contracts()` = `genContracts` completo con todas las capas de la web, en orden: base por mundo/guerra → carrera (`S.career`) → órdenes en servicio → campaña planetaria → política/reputación → mandato de la Liga → contraofensivas. `mtype_pool(urban)`, `mtype(id)`, `diff()`, `plain(c)`, `cr()`.

## Politics (`S.pol`, `S.conq`)
`pol()`, `val(code)`, `set_rep(code,x)`, `rep(code,d,ef)`, `grant(code)`, `finish(code,"win"|"fail",{df,types,ef,pl})` → líneas, `tick()` (mensual, vía hook `days`), `code_of(contrato)`, `pol_name`, `tier(v)`, `fief_inc`, `tax_inc`. Conquista: `conq_targets()`, `conq_cost(df)`, `conq_start(id)` → `{ok,msg}` (abre la campaña planetaria), `conq_win(c)`, `conq_fail(c,why)`, `regs()`, `mechs_in_lances()`. Resultado de misiones: antes de resolver llamar `mission_snapshot(contrato)`; después `mission_finish(snap, "win"|…)` → líneas extra (reputación + equilibrio).

## League
`ready()`, `p(casa)`, `cool()`, `don_cost(casa)`, `donate(casa)` → `{ok,msg}`, `council(rolls=[])` → `{ok,msg,votes,yes,elected}` (`rolls` fija las tiradas para pruebas), `tick()` (tributo/secesión, hook `days`), `epilogue()`.

## Balance (`S.bal`)
`apply(info,win)` → líneas, `info(contrato)`, `active(id,K)`, `counter()` (contraofensivas; se llama dentro de `gen_contracts`), `line(id)` (texto para la ficha del sistema), `thr(id)`, `holds(code)`.

## Fronts / Chronicle
`Fronts.front_list()` → `[{id,w}]`, `legend()`, `legend_text()`, `sys_ctx(id)`, `invalidate()`. `Chronicle.past()`, `tl_date(e)`, `era_name()`, `take_news()`, `news_entry(i)`, `epilogue()`.

## Planetary (`S.lances`, `S.plan`)
Lanzas: `lc_get()`, `lc_live()`, `lc_ready()`, `lc_new(ids)`, `lc_assign(mech,lance)`, `lc_add()`, `lc_disband(id)`, `lc_set_cmd`, `lc_set_mode`, `lc_hp`, `lc_rating`, `lc_mechs`. BattleForce: `bf_from_key`, `bf_lance`, `bf_fight`. Campaña: `deploy(contrato)` → `{ok,msg}`, `turn()`/`clash_next()` → `{kind}`: `"choose"` (lanza manual: `resolve_clash()` o `play()`), `"report"` (`lines`; mostrar y volver a llamar `clash_next()`), `"turn_end"`, `"win"`, `"fail"`, `"conq_win"`, `"conq_fail"`. Órdenes: `sel_node`, `set_mode`, `set_order`, `go_to`. Combate táctico: `play(clash)` → `{contract_id, mech_ids, enemy_keys, auto_mech_ids}`; tras montar el combate `mark_battle(B, auto_mech_ids)`; al terminar `on_battle_result(res)` → `{kind:"report",lines}`. Mapa: `pl_gen(seed)`, `pl_path`, `visible()`, `forces_at`, `lance_at`.

## Bases / Routine / BattleGlue (combate)
`Bases.setup(B)` (tras montar una misión `obj == "base"`), `Bases.check(B)` (→ `"win"`/null), `Bases.update`, `Bases.on_new_turn(B)`, `Bases.hud(B)`, `Bases.heavy_lance()`. `Routine.garrison(c)`, `Routine.quiet_result(c)`, `Routine.on_battle_started(B)` (patrulla/guarnición), `Routine.pat_check(B)` (tras mover), `Routine.hud(B)`, `Routine.rt_base(c)`. Operan sobre el `Dictionary` de combate con los mismos campos que `B` web.

## WorldDeps (dependencias de otros módulos)
`WorldDeps.set_fn(nombre, callable)`; ver la lista en `world_deps.gd` y en `needs-world.md`. Sin registrar nada hay fallbacks fieles (rating, fresh_state, mech_force, vehículos fijos…).

## Pruebas
`godot/tools/gtest.sh world res://tests/world/run.tscn` (211 comprobaciones). Incluye paridad exacta con el juego web: dueños por fecha, frentes, grafo de saltos, rutas y costes, mapas planetarios.
