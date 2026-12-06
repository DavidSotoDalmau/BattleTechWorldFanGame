# Necesidades de city respecto a otros módulos

city funciona de forma autónoma con stubs (las pruebas lo demuestran) y con la implementación real (`CityDeps.wire_default()`, 14 comprobaciones de integración con Company, Contracts, Universe, Warehouse y EcoRules).

## Para integrarlo (quien arranque la aplicación)

- Llamar una vez a `CityHooks.install()` y `CityDeps.wire_default()` (en este orden, tras los autoloads). `Hooks.clear_all()` deshace los enlaces; reinstalar con `CityHooks.install(true)`.

## ui

- Escuchar `Hooks "ui:open_city"` y construir la ciudad: mapa del distrito (`CityLogic.city_gen`/`walk_*`/`tap`), escenas (`Scenes.view()`), fichas (`Fichas.sheet_data`),
  trabajos locales y combate a pie (`LocalJobs`), creación de personaje (`Fichas.cc_*`), tarjeta de carrera (`Career.card`), arena (`Solaris.arena_view`), historias (`Stories.view`). Ver `city-api.md`.
- Tras cerrar un combate a pie (`LocalJobs.fc == null`) leer `LocalJobs.last_result`.
- Tras cualquier acción que gaste días, refrescar (`Hooks "days"` ya se emite por `Company.add_days`).
- Cuando el contrato de una historia se cobra o se cierra: llamar a `Stories.st_after()` y, si devuelve un id, `Stories.st_go(id)` (y mostrar `Stories.view()`).

## economy

- `Company.start_campaign` ya cumple. Si en el futuro el reparto del empleador se aplica en `Company.gen_contracts` en vez de `Contracts._career`, no llamar dos veces a `Career.after_gen_contracts`.
- `Company.add_days` debe seguir emitiendo `career:pay` y `sol:month` cada 30 días (ya lo hace).
- Repuestos en tienda: usar `Career.repair_plan_adjust(m, q)` sobre el resultado de `Warehouse.repair_quote` y `Career.can_sell(m)` antes de vender material prestado (hoy ningún módulo los llama).
- Para guardar el kit tras un combate a pie, `Hooks "city:eq_of"` (enlazado por CityHooks) devuelve el equipo del piloto.

## rules / battle

- Antes de montar la batalla de un contrato en servicio: `Career.lance_plan(ids, contrato)` (devuelve `{}` si no aplica); tras montarla, `Career.lance_apply_to_battle(units, plan)` y al terminar `Career.lance_cleanup()` (en `finally`).
- Tras cada misión: `battle:career_after` (ya enlazado) y, para historias, `Stories.on_battle_result(res, contrato.id)`; al cobrar `Stories.st_after()`.
- Duelos de arena: `Solaris.arena_battle_spec(contrato, ids)` devuelve mech/piloto/rival/misión para montar el duelo 13x13 (jugador en (6, H-1), rival en (6, 0), sin clanes ni zellbrigen) y `Solaris.arena_result(res, contrato, unidad)` al terminar.
- `battle:ord_cadet` / `battle:ord_locked` / `city:eq_of` / `raid:foot_fight` / `fc:finish` ya están enlazados o emitidos por city (ver `CityHooks`).
- `Hooks "battle:skill_test"` (pruebas previas) no lo implementa city; las tiradas de habilidad están en `Fichas.rpg_check/rpg_roll`.

## world

- Nada pendiente: `Universe.war_of/own/pop/inhab/hub/sys_name` se usan vía `wire_default()`; `Contracts._career` aplica el reparto del empleador.

## Divergencias conocidas

- Combate a pie síncrono, registros en BBCode, sin dibujo del plano ni arte (solo metadatos), sin modales ni `setTimeout`: ver «Divergencias» en `city-api.md`.
- Ids de mechs temporales de la lanza (`"tmp1"`...) son cadenas mientras los reales son enteros: comparar con `str()` o `is_same()` fuera de city.
