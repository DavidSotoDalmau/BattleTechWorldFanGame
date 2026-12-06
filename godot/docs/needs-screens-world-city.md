# screens-world-city: API, enganches y necesidades

Código: `godot/scripts/ui/screens/city/` (`CityScreens.install()`) y `godot/scripts/ui/screens/world/` (`WorldScreens.install()`); ambos son idempotentes
y los invoca `game/boot.gd`. Pruebas: `godot/tools/gtest.sh screens_world_city res://tests/screens_world_city/run.tscn` (85 comprobaciones).
Capturas: `godot/tools/swc-shot.sh <city|scene|foot|planetary|brief|sheet|jobs|solaris|creator|contracts|politics|league|lances|chronicle> [es|en|de] [png]`.

## Hooks que escucha (registrados por install)
- `ui:open_city` -> `CityScreen.enter()` (consume el día, sustituye al hub hasta volver a la nave).
- `ui:new_campaign [pack, nombre, custom, era]` / `ui:new_career [nombre, era]` -> `CharCreator` (creación de comandante; en carrera, ofertas de unidad).
- `ui:story_after` -> `StoryDialog.after_battle()` (llamar tras cobrar una misión de historia; la pestaña Compañía también lo comprueba al construirse).
- `ui:open_planetary` -> `PlanetaryScreen.open()` (volver al mapa planetario tras un choque táctico).

## Hooks que emite y que otro módulo debe atender
- `ui:planetary_battle [choque]` (Hooks.first): el módulo battle debe montar el choque (`GameFlow.start_planetary_clash(choque)`), mostrarlo y, al terminar
  (`Planetary.on_battle_result` ya lo enlaza GameHooks), reabrir `Hooks.first("ui:open_planetary")`. Sin oyente la pantalla auto-resuelve el choque.
- `ui:start_battle [ids]`: arena de Solaris (`SolarisScreen.start`) y despliegue normal (`DeployDialog`, de ui).

## Secciones/pestañas de TabRegistry
company: `career` (15), `story_after` (90) · people: `mw` (5), `recruits` (30, sustituye) · contracts: `list` (20, sustituye: informe, negociación, Junta,
despliegue y rescisión), `local_jobs` (40), `solaris` (45) · unit: `lances` (25) · map: `sysinfo` (90) · chronicle: `tl` (sustituye).
Páginas del menú Más: `stories`, `politics`, `league`.

## Cambios mínimos en ui (aditivos)
- `scripts/ui/menu_screen.gd::_start`: llama primero a `Hooks.first("ui:new_career"|"ui:new_campaign", ...)`; si nadie lo atiende, arranque directo (stub previo).

## Qué queda fuera / notas
- Bases (47), incursiones (33), astillero: combate y economy, otros agentes. HUD de patrullas/bases pertenece a battle.
- La lógica deja corrupción de memoria al cerrar (`malloc_consolidate`/`corrupted size vs. prev_size`) tras `CityLogic.city_start()` -> `Company.add_days` en headless;
  las 85 pruebas pasan antes. Reproducible sin ninguna UI mía (solo `new_game(); CityLogic.city_start()`): conviene que economy/world lo revisen.
- Los dados y el paseo se animan con tweens; `DiceView.fast`/`CityMapView.fast = true` los hacen instantáneos (pruebas).
