# Needs / integracion: screens-economy

Ningun fichero de `scripts/ui/` fue editado. Todo se engancha por `TabRegistry` desde `scripts/ui/screens/economy/register.gd` (`EcoScreens.install()`, ya listado en `GameBoot.REGISTERS`).

## Secciones sustituidas (mismo id, orden propio)
- `unit`: head, mechs, support, aero, ships. `market`: intro, mechs, parts, support, aero, links.
- `company`: warehouse, raid. `contracts`: raid, aero, warships.
- Pestanas nuevas (padre `more`, fuera del nav): `workshop` (Taller) y `shipyard` (Astillero).

## APIs para otros modulos
- `SpaceScreens.ambush(trv, on_dice, on_done)`: aviso de emboscada en viaje. World aporta `on_dice` (tirada/continuacion de viaje) y `on_done`. Abre `SpaceBattle` si se combate; `trv` recibe dias/costes al rendirse.
- `ERaids.foot_finish(res, why, fc)` y `RaidScreen.resume_after_fight()`: city/integracion los llaman al terminar un combate a pie lanzado desde una incursion (el hook `fc:finish` lo consume `Raids`, la UI no lo ve).
- Incursiones: `Raids.raid_battle(rk)` usa el hook `raid:build_battle`; battle debe atenderlo.
- Alarma de incursion: hook `ui:tab_built` (al construir `company`) llama a `ERaids.alert()`.
- El hook `toast` de Eco NO se escucha en la UI (los resultados se muestran con `AppShell.toast_result` via `EcoUI.done`), para evitar toasts dobles.

## Pantallas a pantalla completa
Los combates aereo, espacial e incursion (`AeroBattle`, `SpaceBattle`, `RaidScreen`, base `CombatFrame`) usan `AppShell.instance._set_screen(...)` (metodo con guion bajo) y vuelven con `show_hub`. Convendria un metodo publico `AppShell.set_screen`.

## Pruebas
`godot/tools/gtest.sh screens_economy res://tests/screens_economy/run.tscn` (78 comprobaciones). Capturas: `tests/screens_economy/shot.tscn` con `SHOT_SCREEN=unit|market|workshop|editor|shipyard|warehouse|aero|space|raid`.
