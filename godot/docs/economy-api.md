# API del módulo economy

Lógica sin interfaz de la compañía, el almacén, el mercado de repuestos, el taller, el apoyo CityTech, AeroTech, BattleSpace, WarShips e incursiones.
Código en `godot/scripts/economy/`, datos en `godot/data/economy_*.json` (los genera `node godot/tools/export-economy.js`), pruebas en `godot/tests/economy/` (`godot/tools/gtest.sh economy res://tests/economy/run.tscn`).

## Convenciones
- Todo opera sobre `GameState.s` (el `S` web, mismos nombres de campo) y `GameState.battle` (el `B` web). Las funciones JS pasan a `snake_case` (`repairPlan` → `Warehouse.repair_plan`, `pmSell` → `PartsMarket.sell`...).
- Azar solo con `Rng` (`Rng.rnd/d6/r2/pick/shuffle`; `Math.random()` → `Eco.rf()`). Texto con `I18n.tx` donde la web usa `TX`.
- Las acciones que en la web hacían `toast(msg)` devuelven `{ok:false, msg}` y emiten `Hooks "toast" [msg]` (también `Eco.last_toast`). Las correctas devuelven `{ok:true, ...}` con datos extra. `save()` → `Hooks "save"`.
- Los informes con HTML se devuelven como líneas de texto plano (`Array[String]`).
- Los números que vienen de JSON son `float`; se compara con `==` y se muestra con `U.fmt`/`Eco.ns`.
- El combate espacial, aéreo y de incursión viven en estáticos (`BattleSpace.sb`, `Aero.at`, `Raids.rc`; null fuera de combate), como `SB`, `AT` y `RC`. Sus tiradas se anotan en `.ev` (mismos eventos `{k:'atk'|'sdmg'|'scrit'|'chk'|'txt'|'sec'}`).
- `Eco.init()` registra los enganches de raids y warships (idempotente). Llamar una vez al arrancar la partida (y `Eco.init_reset()` tras `Hooks.clear_all()` en pruebas).
- Datos: `EcoData.tab("AFT")`, `("SPACE")`, `("WSH")`, `("SKL")`, `("PATHS")`, `("CRITC")`, `("JM")`, `("JDIFF")`, `("CLIENTS")`, `("MTYPES")`, `("DIFF")`, `("PACKS")`...: mismo nombre que la constante web.

## Clases
### `Company` (core/14, 14b, hub)
`rpg_gen(npc)`, `rpg_check(w,sk,diff)`, `rpg_roll(w,check)`, `skill_level`, `attr_bonus`, `edge_max`, `recruit_cost`, `pc_w/pc_mech/ensure_pc/role_w/role_lvl/auto_roles/init_bonus/nav_factor/tech_disc/med_lvl`,
`start_campaign(pack, name, custom, era, cmdr)` (crea `GameState.s`), `gen_market()`, `gen_contracts()`, `comp_rating()`, `mk_mech(key, used)`, `mk_warrior()`,
`add_days(n)` (calendario, curación, nómina mensual, mercado cada 30 días, emite `days`), `monthly_cost()`, `date_str()`, `jlog(msg)`, `battle_prep(mt, map)` (pruebas Percepción/Supervivencia antes del combate).
Acciones del hub: `buy_mech(i)`, `sell_mech(id)`, `sell_price(m)`, `hire_tech()`, `hire(id)`, `set_role(r,id)`, `assign_pilot(mech_id,pilot_id)`, `repair(id)`, `repair_all(only_here)`, `search_contracts()`, `wait_days(n)`, `mrb_review()`.

### `Warehouse` (core/14c, ui/35)
`wh()`, `wh_stock()`, `wh_used()/wh_used_n()/wh_cap()`, `part_val`, `salvage_parts(st,key,pct)`, `salvage_enemy(u,pct,lines)`, `salvage_veh`, `salvage_inf`, `wh_add(parts)` (lo que no cabe se vende al 40 %), `repair_plan(m,stk)`, `repair_quote(m)`, `do_repair(ids)`,
`hulk_quote/hulk_restore/hulk_scrap/hulk_merge`, `wh_sell_parts()`, `build_plan(key,stk)`, `build_quote(key)`, `sup_plan(s,stk)`, `loot_parts()`, `parts_text/parts_lines`.

### `PartsMarket` (ui/55)
Ids de pieza `'arm'|'isp'|'loc'|'ieq'|'wep:K'|'cmp:K'`: `base(id)`, `pm_name(id)`, `have(id)`, `set_n(id,n)`, `list()`, `sell(id,qty,pct)` (hasta 40 % se vende todo; más caro, parcial y un intento por día y pieza), `stock()` (existencias por sistema, renovadas cada mes), `gen(ym)`, `buy(i,qty)`, `clan_w()`.

### `Workshop` (ui/25)
`empty_design()`, `design_from(key)`, `design_of_custom(rec)`, `dstats(D)` (peso, ranuras, calor, coste, errores), `fill_armor/set_armor/clamp_armor/max_ar`, `set_field(D,f,v)`, `add_weapon/del_weapon/add_ammo/del_ammo`, `save_design(D)` (devuelve `new_version` si ya había mechs fabricados), `build(id)`, `delete_design(id)`, `reg_customs()` (registra `GameData.mechs["C<id>"]`), `weapon_list(clan)`, `max_walk`, `engine_tons`.

### `Support` (ui/31)
`cap()`, `cond(s)`, `monthly()`, `crew(s)`, `buy(key,kind)`, `repair(id)`, `sell(id)`, `toggle_deploy(id)` / `deps` (desplegados), `init_deploy()`, `units()` (unidades de combate; usa `rules:mk_veh`/`rules:mk_inf`), `after(u,lines)` (tras el combate), `follow_loc()`.

### `Aero` (ui/32) — hangar, misiones y motor táctico
Hangar: `buy(k)`, `repair(id)`, `sell(id)`, `hire_pilot(id)`, `cond(a)`, `flyable(a)`, `repair_cost(a)`, `monthly()`, `cap()` (= cazas de la flota), `default_squad()`.
Misiones: `job_gen()`, `jobs_ensure()`, `job_desc(j)`. Combate: `start(job_id, ids)`, `new_turn()`, `turn(dir)`, `accel(k)`, `reset_plan()`, `apply_move()`, `declare(me,tgt,asg)`, `auto_fire(x)/auto_all()`, `fire()`, `check()`, `end(res) -> líneas`. Estado en `Aero.at`.

### `BattleSpace` (ui/27) y `Warships` (ui/34)
`BattleSpace.start()` (emboscada), `new_turn`, `turn`, `accel`, `bay_attack`, `ai_move`, `apply_move`, `auto_player`, `fire`, `check`, `end(res, trv)` (rinde cuentas al viaje en curso `trv={X:{cost,days},ev,ids,enc}`; devuelve líneas, o `null` si lo gestiona una misión naval), `surrender_without_fight(trv)`.
`Warships`: `buy(k)`, `repair()`, `sell()`, `buy_salvage()`, `salvage_offer()`, `job_gen/jobs_ensure/intel`, `start(job_id)`, `accept(job_id)`, `cond()`, `repair_cost()`, `monthly()`; el informe de la última misión naval queda en `Warships.last_report`.

### `Raids` (ui/33)
`roll(days)` (alarma, 4 % diario, se engancha a `days`), `start()`, `gen(df,kind)`, `bfs`, `tap(x,y)`, `move()`, `wait()`, `enemy_phase()`, `fight(patrol)`, `foot_end(res,why,fc)`, `door_info(k)`, `battle_plan(rk)`, `raid_battle(rk)`, `result(res,B)`, `end(why,lines)`, `militia()`, `abort()`, `ignore()`. Estado en `Raids.rc` y `GameState.s.raid`.

### `Fleet` (13-universo + 26: solo compraventa y capacidad)
`keys()`, `bays()`, `ftr()`, `tons()`, `g()`, `cap()`, `ship_monthly()`, `buy_xds/sell_xds/buy_ds/buy_js`.

### Adaptadores internos
`EcoRules` (estado de un mech, `layout`, `rating`, `k_rating`, `mk_veh`, `mk_inf`), `EcoWorld` (propietarios, población, guerras, hiperdistancia, `exp_level`, `rep_mul`), `EcoHex` (geometría hexagonal sobre `{q,r}`). Son traducciones mínimas de `rules`/`world` para que economy se pruebe sola; si esos módulos publican las suyas pueden sustituirse con la misma interfaz.

## Enganches (Hooks) que emite o escucha economy
| Evento | Dirección | Significado |
|---|---|---|
| `toast [msg]`, `save []` | emite | avisos y guardado (la UI los atiende) |
| `days [n]` | emite (`Company.add_days`), escucha (`Raids.roll`) | como `HOOK.emit('days')` |
| `tl:tick []` | emite cada día | el equivalente de `tlTick()` de world (cronología/noticias) |
| `career:pay []`, `sol:month []` | emite cada mes | `careerPay()` / `solMonth()` de city |
| `sb:start/sb:check/sb:pre-end/sb:end` | emite y escucha (Warships) | idénticos a la web |
| `battle:result [res]` | escucha (`Raids`) | devuelve `true` si era una batalla de incursión |
| `fc:finish [res, why, fc]` | escucha (`Raids`) | combate a pie de una incursión |
| `raid:foot_fight [plan]` | emite | city debe arrancar el combate a pie (`fcStart(plan.job, plan.ids)`) |
| `raid:build_battle [plan]` | `Hooks.first` | battle/rules monta la batalla urbana a partir de `Raids.battle_plan` |
| `rules:mk_veh/rules:mk_inf [id,side,key,crew]` | `Hooks.first` | constructores de vehículo/infantería de rules (si no, los de `EcoRules`) |
| `city:eq_of [warrior]` | `Hooks.first` | `eqOf(w)` de city (equipo del personaje) |
| `world:traveling []` | `Hooks.first` | world devuelve `true` si hay un viaje en curso (no hay incursiones durante el viaje) |
