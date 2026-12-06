# API del módulo city

Lógica de la vida del personaje y la ciudad de BattleTech (sin interfaz). Código en `godot/scripts/city/`, datos en `godot/data/city_*.json`
(generados por `godot/tools/export-city.js` a partir de `src/js/ui/29, 30, 36, 40-45`), pruebas en `godot/tests/city/` (`godot/tools/gtest.sh city res://tests/city/run.tscn`, 440 comprobaciones).

Todas las clases son `class_name` con `static func` que operan sobre `GameState.s` (mismos campos que el estado web). Nombres en snake_case
traducidos de la web (`rpgCheck` -> `rpg_check`, `cityStart` -> `city_start`...). No hay HTML ni modales: cada flujo web con `modal()`/`setTimeout` se
reduce a **estado + valores de retorno**; la UI pinta `view()` y llama a las acciones.

## Arranque (una vez)

```gdscript
CityHooks.install()      # escucha career:pay, sol:month, battle:career_after, órdenes de cadete, city:eq_of, raid:foot_fight
CityDeps.wire_default()  # enlaza city con Company/EcoRules/Warehouse/Universe/Contracts reales (sin esto usa mínimos y stubs)
```

`CityDeps` es un registro de inyección (`set_impl(nombre, Callable)`) para lo que pertenece a otros módulos: `start_campaign mk_mech fresh_state gen_contracts
gen_market add_days mech_name comp_rating rating repair_quote loot_parts wh_add parts_lines mrb_sync exp_level sys_name own pop inhab hub war_of sysk month_idx`.
`wire_default()` los apunta a las implementaciones reales; las pruebas usan stubs propios.

Datos con texto en tres idiomas: los valores que difieren están como `{"es","en","de"}` y se resuelven con `Scenes.lt(v)` / `Scenes.deep_lt(v)` según `I18n.lang`.
Las API que devuelven escenas/vistas ya los resuelven.

## Fichas MechWarrior (`Fichas`, 29-mw-fichas)

| Función | Descripción |
|---|---|
| `rpg_check(w, sk, diff=0) -> {need, p, mod, parts}` | dificultad 2d6 de una habilidad (`SKL()` claves: arm, pil, gun, sig, tac, ldr, neg, cal, med, tec, per, ing, ...) |
| `rpg_roll(w, c) -> {dice, roll, ok, need}` | tira 2d6 con `Rng` |
| `skill_level(w,k)`, `attr_bonus`, `edge_max`, `trait_mod` | niveles y bonificaciones |
| `sheet_data(w, recruit=false) -> {attrs[], skills[], traits[], life[], edge, edge_max, g, p, w, xp, pc, name, call}` | datos de la hoja; cada atributo/habilidad lleva `cost`, `can`, `max` |
| `train_skill(w,k)`, `train_attr(w,a) -> bool` | gastan XP (Artillería/Pilotaje: menos es mejor, hasta 0) |
| `mk_warrior()`, `rpg_gen(npc)`, `recruit_cost(w)` | PNJ y reclutas |
| `hire(id)`, `set_role(rol, id)`, `auto_roles(force, cmd_id)`, `role_w(rol)` | plantilla y roles (`ROLES`) |
| `negotiate(contrato) -> {ev, msg}` | tirada de Negociación sobre un contrato (+10 % / salvamento / transporte; -5 % si falla) |
| `pc_w()`, `pc_mech()`, `warrior_by_id(id)` | accesos rápidos |
| `cc_new(pk,name,custom,era,career)`, `cc_roll`, `cc_set_path`, `cc_add_attr(ccp,a,±1)`, `cc_points_left`, `cc_char`, `cc_go` | creación del comandante (6 puntos de atributo, 5 etapas de vida + sucesos). `cc_go` arranca la campaña (o devuelve `{career:true, offers}` en modo carrera) |

## Escenas y efectos (`Scenes`)

Las escenas son datos: `{id,t,tx,art?,cond?,o:[{t,sk,d,none?,ok:{...fx},ko:{...fx}}]}` (`Scenes.scenes()`, `csc()`). `apply_fx(fx, actor) -> Array[String]` interpreta
los efectos: `tx cb rep xp w heal skill recruit rumor patch item job story fame solpts`.

Flujo (equivale a `sceneModal`):
1. `Scenes.start_scene(Scenes.deep_lt(escena))` fija `Scenes.sc` (`actor`, `pend`, `used`).
2. `Scenes.view()` -> `{title,text,art,actor,actor_name,loc,id, options:[{i,t,none,sk,skill,need,p,parts}]}`; con tirada pendiente trae `pend:{ev,text,can_edge,edge}` en lugar de `options`.
3. `Scenes.set_actor(id)` cambia de piloto (recalcula dificultades). `Scenes.choose(i)` -> `{done}`: `done:true` = opción «no hacer nada» (escena cerrada); si no, deja `pend`.
4. `Scenes.spend_edge()` gasta Suerte y repite la tirada fallida (una vez por escena). `Scenes.finish() -> Array[String]` aplica efectos y cierra la escena (devuelve las líneas de resultado).
5. Si un efecto es `story`, `Scenes.take_pending_story()` devuelve el id de historia a iniciar al cerrar (`Stories.begin`).

Otras: `pick_scene()`, `scene_ok(s)` (condiciones `wounded|hub|solaris|refugees`), `best_actor(s)`, `give_item()`, `clear()`.

## Ciudad (`CityLogic`, 36 + 44 + 45)

Lugares (`pois()`, 15; `pois_here()` filtra por sistema, la arena solo en Solaris). Cada uno: `{id,n,ic,col,s:[franjas 0=mañana 1=tarde 2=noche],sc:[escenas]}`. **La clínica abre las 3 franjas.**
`poi_open(p, slot)`, `poi_scene(p)`.

Ciclo de salida (`S.out = {live, slot, vis[], node, sys, enc}`; `S.cityDay`):
- `city_start() -> {ok, msg?, resume}`: abre la salida (consume un día; una por día). Si ya hay una viva, `resume:true`.
- `poi_visit(id) -> {ok, msg?}`: visita un lugar (cerrado a esa hora = `ok:false`); gasta franja y abre su escena en `Scenes.sc`.
- `city_back() -> bool`: tras cerrar una escena; `false` si ya no quedan franjas (la salida termina). `city_exit()`, `out_live()`, `slots_left()`, `slot_names()`.

Plano procedural (portado con paridad exacta, mulberry32 + FNV-1a: `make_rng`, `hash_str`, verificado contra `city_fixture.json` en 51 sistemas):
- `city_gen(system_id) -> {nodes[], cells[], blocks[], bridges[], E, NC, NR, river, rowR, start, th}`; los dibuja la UI con `bl`, `in_quad`, `themes()`, `CVW/CVH`.
- Pathing: `city_path(m, a, b)`, `path_length`. Paseo: `walk_map()`, `walk_to(node) -> {path,length,stay}`, `walk_arrive(node, length, fast=true) -> {enc, scene?}` (encuentros callejeros), `tap(x,y) -> {kind: poi|lm|info|goto|none, node?, block?, msg?}`.
- Lugares singulares de capitales (`caps()`): `lm_enter(bloque) -> {state: locked|scene|none}`, `lm_sneak(id) -> {ok, ev}` (colarse: Calle +2, falla = -1 reputación), `lm_force(id)`, `lm_scene(lm)`, `eff_rep()` (reputación + campeón + fama/10).
- Encuentros: `city_enc_scene()`, `city_enc(length, force=false) -> bool` (máx. 2 por salida; probabilidad según distancia).
- `lm_art_ids()`: metadatos de 45-lugares-arte (ids con ilustración).

## Trabajos locales y combate a pie (`LocalJobs`, 30)

- Tablón: `jobs_ensure() -> Array` (renueva por semana/sistema), `job_make(k, df, bonus, cl)`, `job_desc(j)`, `job_new_search()` (cuesta 1 día), `can_work()`. Tipos `JK()`: bnt ban esc crg hos inf sab def.
- Equipo: `eq_of(w)`, `eq_line(w)`, `fc_mig()`, `arm_buy(item)`, `arm_equip(w,item,slot)`, `arm_kit(w)`; catálogos `FW()` (armas) y `FA()` (armaduras).
- Equipo de misión: `squad_new(job_id) -> {ids}`, `squad_toggle`, `squad_recommended(job)`.
- Combate: `fc_start(job, ids)` crea `LocalJobs.fc` y ejecuta la fase inicial. **El motor es síncrono** (equivale al modo FCFAST de la web): las fases de IA se resuelven en el acto.
  La UI lee `fc` (`g` cuadrícula 0 suelo/1 muro/2 caja, `units[]`, `log[]` entradas dict, `round`, `max`, `phase`, `terms`, `cargo`, `alarm`...) y llama a las acciones:
  `act_select(id)`, `act_tile(x,y)` (mover/disparar/golpear según `fc.mode`), `act_weapon(i)`, `act_aim`, `act_cover`, `act_melee_toggle`, `act_kit`, `act_sneak`, `act_hack`, `act_free`, `act_skip`, `act_abort` (pide confirmación 2 veces), `fx_end()` (fin de turno).
  Consultas: `fc_th(a,t)` (probabilidad/tirada de disparo), `fc_reach(u)`, `fc_line`, `fc_at`, `fc_objective()`.
- Cierre: `fc_finish(res, why)` cobra, reparte heridas/XP/muertes, avanza días y deja `fc=null` y `LocalJobs.last_result = {lines, pay, days, result: win|lose|time|abort, title}`. La UI lee `last_result` al ver `fc == null`.
  Antes emite `Hooks.first("fc:finish", [res, why, fc])`: si algún oyente devuelve verdadero (las incursiones de economy), city no cierra.
- Los registros del combate son dicts (`{t:"atk"|"init"|"txt",...}`) con BBCode en el texto.

## Carrera (`Career`, 40)

- `offers() -> 3 ofertas {k: merc|house|mil, emp, mechs, sal, share}`, `start_career(oferta, ch, era) -> {ok, emp, name}`.
- Estado `S.career = {emp,k,sal,share,pts,wins,indep,start,spare?}`; `cr()` (null si no hay o te independizaste), `cr_rank(c)`, `rank_name(c)`, `career_sal`, `card()` (datos de la tarjeta: rango, progreso, `can_found`...).
- Mech de reserva: `needs_spare()`, `spare_list(c)` (tope de peso por rango), `spare_pick(key)`.
- Independizarse: `found_info()`, `found(nombre) -> {ok}`; `career_price()`, `career_need()`.
- Ganchos que **debe llamar quien posee el flujo** (CityHooks ya enlaza los de eventos): `career_pay()` (mensual), `career_after(res, contrato, lines, ps)` (tras misión),
  `repair_plan_adjust(m, q)` (la unidad paga las reparaciones del material prestado), `can_sell(m)`, `lance_plan(ids, contrato) -> {list, ai, tmp, rank}` + `lance_apply_to_battle(units, plan) -> String` + `lance_cleanup()` (lanza de la unidad antes/después de la batalla).

## Historias (`Stories`, 41 + 42)

9 módulos trilingües (`STORY()`): primera, kestrel, frontera, eco, sombra, amara, kaplan, mando, vance. Nodos: texto `x`, opciones `o` (`t go sk d ok ko if not cost item mech pts flag fame solpts rep xp cb tx`), `ms` (misión), `sw`, `end`, `fx`.
Estado `S.story = {done{}, flags{}, cur{mod,node,wait,pend,res,lines}, last}`.

- `available()`, `st_ok(m)`, `st_rank()`, `rumor_scene() -> escena|null` (ofrece una historia disponible; al aceptar `Scenes.take_pending_story()` + `begin`).
- `begin(id) -> bool`, `view() -> {title,text,lines,actor,state: opts|pend|ms|end, options[], pend{}, mission{}}`, `opt(i)` (opción; con `sk` deja tirada en `pend`), `next()` (tras la tirada), `cont() -> {msg}|{advanced}|{view}`, `end_story()`.
- Misiones de historia: `st_setup` crea un contrato especial (`story:{mod,node}`; no pisa el contrato activo; en Solaris, `arena:{ty:"story", purse:0, boss:1}`).
  **Enganches**: `on_battle_result(res, contract_id)` tras la batalla, y `st_after() -> String` tras cobrar/cerrar el contrato (devuelve el nodo al que avanzar con `st_go(id)`, o `""` si hay que esperar); `lost()` si el contrato se rescinde.

## Solaris (`Solaris`, 43)

Estado `S.sol = {pts,fame,w,l,streakL,champ,sp,bet,mech,of,nb}`. Clases por puntos 5/12/22 + campeón: `sol_cl()`, `class_name_of(cl)`.
- `arena_view() -> {cl,cl_name,champ,fame,w,l,pts,next_pts,progress,sponsor,sponsor_pay,mech,own[],rent[],bet,offers[{opp,cl,purse,fee,exh_purse}],title}`.
- `set_mech("<id>" | "rent:<clave>")`, `set_bet(v)`, `sol_offers()` (3 rivales por día), `sol_mech_opts()`.
- `sol_start(i, "liga"|"exh"|"title") -> {ok,msg,ids,contract}`: inscribe, cobra inscripción/alquiler/apuesta y crea el contrato de arena. Después: `arena_battle_spec(contrato, ids) -> {mech,pilot,opp,mission}` para que el módulo battle monte el duelo 13x13,
  y al acabar `arena_result(res: win|lose|retreat, contrato, unidad_final) -> Array[String]` (bolsa, puntos, fama, daño del mech, patrocinio).
- `sol_month()` (patrocinador, mensual; lo llama CityHooks), `sol_bets()`/`sol_bet("A"|"B", cantidad)` (apuestas diarias), `on_fx(fx, L)` (efectos fame/solpts de escenas), `st_sol()`.

## Divergencias respecto a la web

- Combate a pie síncrono (sin animaciones ni temporizadores); `LocalJobs.last_result` sustituye al modal final.
- Texto de registros en BBCode (no HTML); la UI es responsable de la presentación.
- El dibujo del plano de la ciudad y el arte de los lugares no se porta (solo la geometría y `lm_art_ids()`).
- Las envolturas web (`genContracts`, `repairPlan`, `startBattle`, `addDays`, `careerAfter`) son funciones explícitas que el dueño del flujo llama o que `CityHooks` engancha.
