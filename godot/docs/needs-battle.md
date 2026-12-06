# needs-battle

- **ui (diálogo de despliegue)**: falta el selector de apoyo aéreo (en la web se inyectaba en deployModal). Disponibles: `AirSupport.eligible()`, `AirSupport.toggle_deploy(id)`, `AirSupport.deployed`. El hook `battle:started` ya recoge los cazas desplegados.
- **art**: vehículos e infantería usan modelos procedurales propios (`BattleUnit3D`); si art aporta rigs, sustituir ahí. Mechs usan `MechBuilder`/`MechRig`/`Vfx` existentes.
- **ui**: se usa `AppShell._set_screen(s, "battle")`; sería preferible un método público `show_screen`.
- **integración**: `ui:start_battle` lo atiende `register.gd` (usa `GameFlow.start_battle` si existe).
