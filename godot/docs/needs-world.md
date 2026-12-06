# Lo que el módulo `world` necesita de otros módulos

El módulo funciona solo (con fallbacks), pero para la paridad completa necesita estas conexiones. Se registran con `WorldDeps.set_fn("nombre", Callable)` salvo que se indique otra cosa.

## economy
- `add_days` (`addDays` de core/14): nómina, mantenimiento, mercado, curación semanal, etc. `Universe.add_days(n)` delega en ella si está registrada; si no, solo avanza el día, ejecuta `tl_tick()` y emite `Hooks.emit("days",[n])`. **Debe emitir `"days"` al final** (los ticks de política y de la Liga cuelgan de ahí).
- `nav_factor` (`1-.05*min(6,roleLvl('nav','spc'))`): riesgo de los viajes.
- Al empezar una campaña (`startCampaign`): `Universe.init_world_fields(era, n_mechs)`, `Universe.init_hooks()`, `Contracts.gen_contracts()`.
- Al cargar una partida: `Universe.migrate()` (parte del universo) y su propia migración de guerreros (`rpgGen`, `ensurePc`, `autoRoles`).
- Campos que world lee de `S`: `mechs[{id,key,pilot,sys,st}]`, `warriors[{id,name,g,p,w,xp,m,pc}]`, `cb`, `rep`, `mrb`, `career{emp,share,indep}`, `nid`.
- `negotiate` (cneg) y la compra/venta de mechs quedan fuera de world.

## rules
Registrar, para las misiones de rutina y bases y la campaña planetaria (todas tienen fallback mínimo salvo las marcadas):
- `rating(key)`, `fresh_state(key)`, `mech_force(target,clan,cl,ef)` (fallbacks fieles ya incluidos).
- `mk_veh(id,side,key,crew)`, `hit_at(t,loc,dmg,quiet)`, `u_rating(u)`, `blog(text)`, `is_alive(u)` (fallbacks simplificados).
- Sin fallback (patrulla): `bio_force(target,biome,clan,cl,ef)`, `urban_force(target,ef)`, `mk_unit(id,side,mech,pilot,key,st)`, `mk_inf(id,side,key,crew)`.
- `GameData.vehicles` debe incluir los vehículos fijos de bases (TMG, TAC5, TSRM, TLL, TLRM, TPPC, DSH, CRG, GEN, TWR, COM, DEP) con `fix`: ya están en `vehicles.json`.

## battle
Ganchos que la web tenía como envoltorios de funciones de combate (equivalentes en world):
- Tras montar el combate (`startBattle`): `Bases.setup(B)` si `B.mission.obj == "base"`; `Routine.on_battle_started(B)` para `gar`/`pat`; y, si es un choque planetario, `Planetary.mark_battle(B, auto_mech_ids)`.
- Fin de movimiento (`endMove`): `Routine.pat_check(B)` y re-evaluar el fin del combate.
- `checkEnd` (core/12-turno.js): para `obj == "base"` usar `Bases.check(B)`; con `B.mission.wps` victoria cuando todos están `done`; las misiones `pat`/`base` terminan por tiempo (`timeout`) al llegar a `mission.turns`.
- Nuevo turno (`newTurn`): `Bases.on_new_turn(B)`; los DropShip (`dsa`/`dsb`) despegan al agotarse `mission.turns`.
- HUD: `Bases.hud(B)` y `Routine.hud(B)` para añadir al título.
- Resultado de misión (`showResult`): antes `var snap = Politics.mission_snapshot(contrato)`; después `Politics.mission_finish(snap, res)` y mostrar las líneas devueltas en el informe. Para choques planetarios: `Planetary.on_battle_result(res)`.
- Guarnición (`ACT.deploy`): `Routine.garrison(c)`; si no hay alarma, `Routine.quiet_result(c)` devuelve el combate vacío ganado.
- Los puntos de control (`mission.wps`) y objetivos (`obj`) hay que dibujarlos en 3D.

## ui
- Mapa estelar 3D: `Universe.sys(id)`, `Universe.own(id)`, `Universe.inhab`, `WorldData.FAC[code].c` (color), `Fronts.front_list()` y `legend_text()` (capa Frentes), `Universe.plan_trip(...)` para dibujar la ruta, `Balance.line(id)` y `Fronts.sys_ctx(id)` para la ficha.
- Escuchar `Hooks` `"save"` para guardar automáticamente.
- Ventanas: política (`Politics.*`, `League.*`), crónica (`Chronicle.*`), astillero (`Universe.buy_*`), viaje (`Universe.do_travel`/`travel_*`), lanzas y campaña planetaria (`Planetary.*`), epílogo.

## core (compartido)
- `GameState.jlog` no antepone la fecha; world usa `Universe.jlog` (fecha `d/m/aaaa · texto`) para igualar el diario web. Si core pasa a anteponer la fecha, cambiar `Universe.jlog` para llamar directamente a `GameState.jlog`.
