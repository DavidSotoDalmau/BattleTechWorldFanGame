# Lo que economy necesita de otros módulos (y lo que deja hecho por si acaso)

## De world
- `tl:tick` (cada día) en lugar de `tlTick()`: world debe escuchar `Hooks "tl:tick"` (o llamar a su `tl_tick` desde un `Hooks.on`).
- `world:traveling`: `Hooks.on("world:traveling", ...)` devolviendo `true` mientras `TRV` esté activo (evita incursiones en pleno viaje).
- Tras `BattleSpace.end(res, trv)` world continúa el viaje (`travelStep`). `BattleSpace.surrender_without_fight(trv)` cubre `ACT.sbsurr`.
- **Flota de DropShips**: economy porta `Fleet` (`fleetKeys/Bays/Ftr/T/G/Cap`, `shipMonthly`, `buyxds/sellxds/buyds/buyjs`) porque el almacén (`10 + 3*bays`), el apoyo y los cazas dependen de ella. Si world ya tiene la suya, que delegue en `Fleet` o viceversa (misma lógica, sin duplicar estado: todo vive en `S.ds`, `S.fleet`, `S.js`).
- Economy lleva un adaptador mínimo `EcoWorld` (propietario, población, `war_of`, `urb_p`, `exp_level`, `rep_mul`, `hub`) traducido de core/13 para generar contratos; puede sustituirse por el de world. Contratos: `Company.gen_contracts` (faltan `negotiate`, `accept/cancel contract`, `dueDays`/`planTrip`, que son de world/city).

## De rules
- `EcoRules` replica `freshState`, `layout`, `isOf`, `armorOf`, `stHp`, `rating`, `kRating`, `mkVeh`, `mkInf`, `uname`. Si rules publica las suyas, basta con delegar (las pruebas de paridad numérica de economy fijan los resultados).
- Hooks `rules:mk_veh` / `rules:mk_inf` (opcionales) para que `Support.units()` use los constructores de combate reales.
- El resultado de batalla de rules debe llamar a `Warehouse.salvage_enemy(u, pct, lines)`, `Warehouse.salvage_veh/salvage_inf`, `Warehouse.wh_add(parts)` y `Support.after(u, lines)`, y emitir `Hooks "battle:result" [res]` (devuelve `true` si lo consumió `Raids`). `Company.init_bonus()` lo usa el turno de rules; `Company.battle_prep(mt, map)` se llama al montar un combate de mechs.

## De city
- `raid:foot_fight [plan]` (plan = `{job, ids}`): arrancar el combate a pie (`fcStart`). Al terminar, emitir `fc:finish [res, why, fc]` (con `fc.units[].{side,wr,st,hp0,hp,mhp,kit}`, `fc.job.raid`).
- `city:eq_of [w]` (opcional) para guardar el kit tras el combate a pie.
- Escuchar `career:pay` y `sol:month` (se emiten cada 30 días en `Company.add_days`).
- `applyFx` (regatear repuestos) debe usar `Warehouse.loot_parts()` + `Warehouse.wh_add()`.

## De battle / ui
- Toda la interfaz: modales de almacén/taller/hangar/astillero, informes (`Aero.at.ev`, `BattleSpace.sb.ev`), pantallas del combate espacial y aéreo, mapa de incursión (`Raids.rc`).
- Escuchar `Hooks "toast"` y `Hooks "save"`.
- Montar la batalla urbana de incursión a partir de `Raids.battle_plan(rk)` (`Hooks.first("raid:build_battle", [plan])`): usa `plan.mine`, `plan.sup` (unidades de apoyo ya creadas), `plan.target` (puntos de enemigo), `plan.skill` ([artillería, pilotaje]), `plan.mt` (tipo de misión), `plan.intro` (texto del registro). `urbanForce(target)` y `genCity(15,17)` son de rules/city.

## No portado (o diferente) en economy
- `negotiate`, `acceptc/cancelc`, `dueDays`, bonos/fianzas (`bondFor`) y el pago de contratos: pertenecen a world/rules (core/13, 16, ui/26, 29).
- HTML/modales (`whModal`, `viewMarket`, `aeroOwn`, etc.), canvases (`sbDraw`, `atDraw`, `rcDraw`), enlazado de ratón/táctil, `show()`/`hubView()`: son de la capa de interfaz.
- Los informes ya no llevan HTML (`<b class="ok">`...) sino texto plano.
