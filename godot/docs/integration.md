# Integración (módulo game)

Código en `godot/scripts/game/`, pruebas en `godot/tests/game/`, herramientas en `godot/tools/`.

| Fichero | Contenido |
|---|---|
| `boot.gd` `GameBoot` | `boot()` idempotente (lo llama `AppShell._ready`, `GameFlow.new_campaign` y las pruebas) y `reboot()` (borra ganchos y reconecta). Enlaza adaptadores, ganchos y los `register.gd` de la fase 2. |
| `game_hooks.gd` `GameHooks` | Manejadores de los ganchos (ver mapa). |
| `game_flow.gd` `GameFlow` | Flujo de campaña sin interfaz: `new_campaign`, `accept`, `cancel`, `travel_to_contract`, `deploy_prepare`, `start_battle`, `report_battle`/`finish_battle`, `quiet_garrison`, `start_arena`, `start_planetary_clash`, `after_mission`, `run_mission`, `news_texts`. La interfaz y las pruebas llaman a lo mismo. |
| `game_migrate.gd` `GameMigrate` | `migrate()` (equivale a `migrate()` web + `fcMig` + migraciones perezosas), `intify`, `load_text` (JSON web o de Godot). |
| `game_bot.gd` `GameBot` | Jugador automático para pruebas (comprar, reparar, contratar, viajar, ciudad, Junta, Liga, misiones). |

## Arranque
`menu.tscn` -> `AppShell._ready()` -> `GameBoot.boot()` (ui: una línea; meta `no_boot` y `GameBoot.disabled` lo desactivan para las pruebas aisladas de ui). `EconomyAdapter.start_campaign` -> `GameFlow.new_campaign`; `SaveManager.load_slot/import_json` -> `GameMigrate.migrate()`.
`boot()` hace, en orden: datos (`WorldData`, `RulesData`) · `EcoWorld.use_universe = true` (propietarios/población/centro con equilibrio y conquistas) · `WorldDeps.set_fn(...)` (rating, fresh_state, mech/bio/urban_force, nav_factor, **add_days = Company.add_days**, mk_veh/inf/unit, u_rating, is_alive, blog, hit_at) · `CityDeps.wire_default()` · `CityHooks.install()` · `Eco.init()` · `Universe.init_hooks()` · ganchos de abajo · `register.gd` `install()` de battle, economy, world y city (si existen; resultado en `GameBoot.registers`).

## Mapa de ganchos (quién emite -> quién escucha)
| Evento | Emite | Escucha |
|---|---|---|
| `days [n]` | `Company.add_days`, `Universe.add_days` | `Universe._on_days` (Politics.tick, League.tick), `Raids` (alarma) |
| `tl:tick` | `Company.add_days` (cada día) | `GameHooks.tl_tick` -> `Universe.tl_tick` (noticias en `S.news`) |
| `company:gen_contracts` (first) | `Company.gen_contracts` | `GameHooks.gen_contracts` -> `Contracts.gen_contracts` (todas las capas) |
| `career:pay`, `sol:month` | `Company.add_days` (30 días) | city (`CityHooks`) |
| `rules:add_days [5]` | `Battle.apply_result` | `Universe.add_days(5)` |
| `rules:mk_veh/mk_inf` | `EcoRules` (apoyo) | `BattleCore.mk_veh/mk_inf` |
| `battle:sup_units`, `sup_after` | rules | `Support.units/after` |
| `battle:salvage`, `wh_add`, `wh_trim`, `parts_text` | rules | `Warehouse.salvage_*`, `wh_add`, `wh_trim`, `parts_text` |
| `battle:skill_test`, `init_bonus` | rules | `Company.skill_test`; bonus del comandante (sin prepInit, lo suma rules) |
| `battle:mrb_sync`, `battle:clan_name` | rules | `Universe.mrb_sync`, `WorldData.FAC` |
| `battle:base_check`, `battle:end_move` | rules | `Bases.check`; `Routine.pat_check` + `check_end` |
| `battle:started` | `Battle.start` | `Bases.setup`, `Routine.on_battle_started`, `Career.lance_apply_to_battle`, `Planetary.mark_battle`; battle: `AirSupport.on_started` |
| `battle:result` (first) | `Battle.apply_result` | 1º `GameHooks.on_battle_result` (instantánea de política/equilibrio, `Stories.on_battle_result`, arena de Solaris y choque planetario: consume), 2º `Raids` (incursión: consume) |
| `battle:result_done [b,res,lines]` | `Battle.apply_result` | `GameHooks.on_result_done`: `Politics.mission_finish` añade líneas, `Career.lance_cleanup` |
| `battle:career_after`, `ord_cadet`, `ord_locked` | rules | city |
| `battle:air_after` | rules | battle (`AirSupport.after`) |
| `world:traveling` | `Raids` | `Universe.trv != null` |
| `raid:foot_fight`, `city:eq_of`, `fc:finish` | `Raids` / city | city / `Raids` |
| `sb:*` | `BattleSpace` | `Warships` |
| `toast [msg]`, `save` | economy, world | `GameHooks` (solo con AppShell: toast y autoguardado) |
| `ui:start_battle [ids]` (first) | hub/contratos | battle (`BattleRegister` -> `GameFlow.start_battle` -> `BattleScreen`) |
| `ui:open_city`, `ui:new_campaign`, `ui:new_career` | menú/hub | city (screens) |

Ciclo de una misión: `Universe.accept_contract` (fianza, plazo) -> `GameFlow.travel_to_contract` (`do_travel`) -> `GameFlow.deploy_prepare` (plazo, comandante, guarnición sin alarma, campaña planetaria) -> `GameFlow.start_battle` (arena, lanza de carrera, `Battle.start`; ganchos `battle:started`) -> turnos -> `report_battle` (`apply_result`: pago, bajas, XP, salvamento, almacén, apoyo, aire, Junta, carrera, política, equilibrio, +5 días) -> `after_mission` (historias, fin de campaña). La pantalla de combate (`BattleController.show_result`) llama a `GameFlow.report_battle`.

## Partidas web <-> Godot
- `node godot/tools/export-websave.js --era 3050 --seed 3 --days 300` juega en jsdom y vuelca `S` y un «probe» (ratings, fianzas, rutas, propietarios, guerras) a `godot/tests/game/fixtures/`. `t_websave` comprueba que Godot importa (`GameMigrate.load_text`), obtiene los mismos valores, avanza días y genera contratos.
- Godot -> web: `t_hacia_web` escribe `/tmp/godot-save-for-web.json`; `node godot/tools/export-websave.js --roundtrip <fichero>` la carga en la web (`migrate`, `genContracts`, `addDays`) y exige cero errores. Todo junto: `godot/tools/websave-check.sh`.
- Diferencias: `S.era` se mantiene como **texto** (como la web; `SaveManager.normalize` ya no lo convierte). Los números enteros se restauran con `GameMigrate.intify` (JSON de Godot lee todo como float). Las partidas de Godot añaden campos que la web ignora (no los usa, no los rompe). Los textos de informe de Godot usan BBCode en vez de HTML (solo afecta a `S.log` si se escribe desde informes; el diario usa texto plano). Los contratos creados sin `due` lo reciben al migrar (igual que la web).

## Pruebas
- `godot/tools/gtest.sh game res://tests/game/run.tscn` (227 comprobaciones; con `-- --quick` menos semillas) o `godot/tools/game-test.sh` (falla también ante `SCRIPT ERROR`).
- `res://tests/game/smoke.tscn`: menú -> campaña -> 15 pestañas del hub -> contrato -> `ui:start_battle` -> `BattleScreen` -> informe -> hub -> guardar/cargar (headless).
- Capturas: `godot/tools/game-shot.sh menu|hub|contracts` (xvfb, gl_compatibility); en `docs/img/integration-*.png`.
- Suites de módulos: `gtest.sh {rules,world,economy,city,ui,battle} res://tests/<m>/run.tscn`.
- Aviso: tras terminar, Godot imprime a veces `corrupted size vs. prev_size in fastbins` al salir (teardown del motor con 3D/xvfb; no afecta a los resultados ni al código de salida).

## Exportar a Windows
1. Instalar las plantillas de exportación de Godot 4.4.1 (Editor > Gestionar plantillas de exportación) y, para el icono/metadatos, `rcedit` (opcional).
2. `godot/export_presets.cfg` ya define el preset «Windows Desktop». Desde `godot/`: `Godot --headless --path . --export-release "Windows Desktop" build/BattleTechHD.exe`.
3. El proyecto arranca en `res://scenes/main.tscn` (demo 3D); para el juego completo pon `run/main_scene="res://scenes/menu.tscn"` en `project.godot` (no se ha cambiado aquí para no pisar al resto de módulos).
4. Comprobar antes `game-test.sh` y `game/smoke.tscn`. Los datos (`godot/data/*.json`) se incluyen como recursos; las partidas se guardan en `user://` (`%APPDATA%/Godot/app_userdata/<nombre>`).

## Límites conocidos
- Campaña planetaria: `GameFlow.start_planetary_clash` monta el choque con `Battle.start`, pero la web sustituía `bioForce` por las unidades del nodo (`P.cur.keys`); el enemigo del choque es el que genera rules, no el del mapa planetario. Pendiente de un gancho en `RulesMaps.bio_force`.
- Incursiones: `raid:build_battle` no tiene oyente (la batalla urbana de incursión no se monta aún); el combate a pie sí funciona.
- El bot de pruebas no juega la campaña planetaria (rescinde esos contratos).
