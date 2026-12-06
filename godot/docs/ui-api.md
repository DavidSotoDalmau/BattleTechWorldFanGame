# API del módulo ui

Escena de arranque de la interfaz: `res://scenes/menu.tscn` (AppShell). `run/main_scene` no se ha cambiado.

## Extender el hub (equivale a `HOOK.filter('view:*')`)
```gdscript
TabRegistry.add_section("market", "repuestos", func(ctx): return MiControl.new(), 20)   # ctx: {state, hub, shell, tab}
TabRegistry.register_tab("taller", ["Taller", "Workshop", "Werkstatt"], "wrench", 95, func(ctx): return UIK.label("..."),
	{"in_nav": false, "parent": "more", "desc": ["Crea mechs.", "Create mechs.", "Mechs bauen."]})
```
Pestañas: company, map, contracts, people, unit, market, more (+ diary, chronicle, mrb). Hooks emitidos: `ui:tab_built [id, vbox]`,
`ui:lang_changed [lang]`. Hooks que la UI consulta: `ui:start_battle [ids]` (devolver true cuando el combate arranca),
`ui:open_city []` (true si abre la ciudad), `ui:news_text [id, id]` (filter -> [titulo, cuerpo]).
Tras cambiar el estado desde otro módulo: `AppShell.refresh()`.

## Utilidades
`AppShell.toast(texto, "ok|warn|bad|info")`, `AppShell.toast_result({ok,msg})`, `AppShell.open_modal(titulo, control, {lock,width,buttons})`,
`Dialogs.info/confirm/event`, `UITr.t(texto_es)` (traduce texto español de la lógica a EN/DE con data/i18n.json), `SaveManager` (huecos, import web),
`UIK`/`UITheme`/`UIIcons`/`UIGfx` (controles, tema, iconos SVG, retratos y siluetas).

## Adaptadores (`scripts/ui/adapters/`)
`WorldAdapter`, `EconomyAdapter`, `RulesAdapter`, `CityAdapter`: interfaz fina que usa la UI. Enlazan dinámicamente (`UILink`) con
world/universe, world/contracts, world/chronicle, world/fronts, economy/company, economy/warehouse, rules/rules_data y caen a stubs si falta el módulo.
`SampleData` genera estados de ejemplo con los campos del S web.

## Pruebas y capturas
`godot/tools/gtest.sh ui res://tests/ui/run.tscn` · `godot/tools/ui-shot.sh <pantalla> [es|en|de] [png] [ancho alto]`
