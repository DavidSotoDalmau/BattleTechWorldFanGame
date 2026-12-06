extends Node
## Prueba de humo del juego completo en modo headless: menú -> campaña -> hub (todas las pestañas) -> contrato -> ganchos de UI -> combate con HUD -> informe -> hub.
## godot/tools/gtest.sh game res://tests/game/smoke.tscn
var fails := 0
var total := 0
func ok(c: bool, l: String) -> void:
	total += 1
	print(("  ✓ " if c else "  ✗ ") + l)
	if not c: fails += 1

func frames(n: int) -> void:
	for i in n: await get_tree().process_frame

func _ready() -> void:
	var shell: AppShell = load("res://scenes/menu.tscn").instantiate()
	add_child(shell)
	await frames(3)
	ok(AppShell.instance == shell and GameBoot.booted, "AppShell arranca y llama a GameBoot.boot()")
	ok(shell.screen_name == "menu", "menú principal visible")
	for p in GameBoot.registers: ok(GameBoot.registers[p] == "ok", "register %s: %s" % [p.get_file().get_basename() if false else p.trim_prefix("res://scripts/"), GameBoot.registers[p]])
	Rng.seed_with(7)
	GameFlow.new_campaign("bal", "Humo", null, "3025")
	shell.show_hub("company"); await frames(3)
	ok(shell.screen_name == "hub", "hub con la campaña nueva")
	var tabs := 0
	for id in TabRegistry.tabs.keys():
		shell.show_hub(id); await frames(2)
		tabs += 1
	ok(tabs >= 7, "%d pestañas del hub construyen sin errores" % tabs)
	# contrato
	var c: Variant = null
	for x in GameState.s.contracts:
		if Universe.req_ok(x) == "" and not Universe.truthy(x.get("pl")) and (x.sys == GameState.s.loc or Universe.plan_trip(GameState.s.loc, x.sys) != null) and Universe.bond_for(x) <= GameState.s.cb: c = x; break
	ok(c != null and GameFlow.accept(c.id).ok, "contrato aceptado")
	GameFlow.travel_to_contract()
	var d := GameFlow.deploy_prepare()
	ok(d.ok, "despliegue preparado (%s)" % d.get("kind", d.get("msg")))
	if d.ok and d.kind == "battle":
		var handled = Hooks.first("ui:start_battle", [d.ids])
		await frames(3)
		ok(handled == true and shell.screen_name == "battle" and GameState.battle != null, "ui:start_battle abre la pantalla de combate (BattleRegister)")
		var b: Battle = GameState.battle
		var scr: BattleScreen = shell.current as BattleScreen
		ok(scr != null and scr.ctl != null, "BattleScreen con controlador")
		if scr != null:
			b.all_ai()
			var n := 0
			while b.over == "" and n < 60:
				b.auto_turn(); n += 1
			if b.over == "": b.end_battle("timeout")
			await frames(2)
			scr.ctl.show_result()
			ok(scr.ctl.result_lines.size() > 0 and b.reported, "informe de misión con %d líneas" % scr.ctl.result_lines.size())
			scr.ctl.finish(); await frames(3)
			ok(shell.screen_name == "hub" and GameState.battle == null, "de vuelta al hub, combate cerrado")
	# ciudad y guardado
	var city = Hooks.first("ui:open_city", [])
	await frames(2)
	ok(city == true or city == false, "ui:open_city responde (%s)" % str(city))
	SaveManager.autosave()
	ok(SaveManager.exists("auto") and SaveManager.load_slot("auto"), "guarda y carga con migración")
	shell.show_hub("company"); await frames(2)
	print("%d fallos de %d" % [fails, total] if fails else "TODO OK (%d pruebas)" % total)
	get_tree().quit(1 if fails else 0)
