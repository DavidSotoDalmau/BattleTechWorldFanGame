# battle — API (presentación y control del combate)

Carpetas: `scripts/battle/`, `scenes/battle/`, `tests/battle/`. Usa el módulo de reglas (`Battle`) sin duplicarlo.

## Piezas
- `AirSupport` (air_support.gd): port de 39-apoyo-aereo.js. `deployed`, `eligible()`, `toggle_deploy(id)`, `setup(b, entries)`, `on_started(b)`, `can_strike`, `strike(b, fid, h, dir)`, `after(b, lines)`.
- `BattleController` (Node, sin ventana): estado y órdenes de la UI sobre `b.ui`. Señales `changed`, `report_ready`, `result_ready`, `air_report`, `prep_ready`, `finished`. Métodos: `pick`, `set_mode`, `move_to`, `still`, `stand`, `rot`, `torso`, `retire_unit`, `end_move`, `set_target`, `toggle_weapon`, `declare`, `auto_fire`, `resolve_fire`, `phys_declare`, `resolve_phys`, `set_order`, `air_select/air_set_dir/air_go/air_cancel`, `abandon`, `finish`. Sin `view` corre síncrono (`auto_continue=true`); con vista espera `view.play(plan)`.
- `BattleMap3D`, `BattleUnit3D`, `BattleView` (escena 3D, cámara orbital, overlays de alcance/arco/líneas de fuego/pasada aérea, animaciones derivadas de diferencias de estado), `BattleFx` (adaptador de `Vfx`, protegido con `ResourceLoader.exists`).
- `BattleReport`: tarjetas de tiradas (dados, tablas de localización/misiles). `BattleHud`: HUD completo. `BattleScreen`: `create(b, opts)` / `open(b, opts)`; opts `hud`, `view`, `fast`, `go_hub`, `begin`.
- `BattleRegister.install()` (register.gd): engancha `battle:air_after`, `battle:started` y `ui:start_battle`. Vuelve con `AppShell.instance.show_hub()`.

## Uso por código
```gdscript
var b := Battle.start(ids)  # o GameFlow.start_battle
var s := BattleScreen.create(b, {"hud": false, "view": false})
s.ctl.pick(unit_id); s.ctl.move_to(q, r); s.ctl.end_move()
```
Escena autónoma: `scenes/battle/battle.tscn` (env BT_SEED, BT_BIOME, BT_URBAN, BT_AIR).

## Pruebas y capturas
- `godot/tools/gtest.sh battle res://tests/battle/run.tscn` (133 comprobaciones).
- `godot/tools/battle-shot.sh <init|move|reach|fire|air|report|result> out.png` (xvfb).
