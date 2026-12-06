# Necesidades del módulo ui respecto a otros módulos

- **battle**: escuchar `Hooks.first("ui:start_battle", [ids])` (devolver true) y abrir la escena de combate; al terminar, volver con `AppShell.instance.show_hub()`.
- **city**: la interfaz de la ciudad (mapa del distrito, fichas MW, trabajos locales, Solaris, carrera/creación de personaje) no tiene dueño de UI: hace falta
  escuchar `ui:open_city` y construirla. El botón «Carrera» del menú usa un stub sin mech (falta `Career.start_career` con su pantalla de creación).
- **economy**: pantallas Taller, Almacén, Astillero, Mercado de repuestos, apoyo CityTech, aerotech, battlespace, incursiones y warships se enganchan con
  `TabRegistry.add_section("market"|"unit"|..., id, builder, orden)` y `register_tab(..., {parent:"more"})`; la UI ya muestra resúmenes (almacén, flota, apoyo, aero).
- **world**: `Universe.do_travel` se usa de una pieza (encuentros con piratas automáticos); si se quiere decidir los encuentros en la UI, exponer `travel_start/travel_step` (ya existen) y la UI puede pausar en cada encuentro.
- Textos de la lógica en español: se traducen con `UITr.t`; las plantillas nuevas deben estar en `data/i18n.json` ("p").
