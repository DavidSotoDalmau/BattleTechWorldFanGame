class_name DeployDialog
extends RefCounted
## Selección de mechs a desplegar para la misión activa (deployModal). Empieza el combate con RulesAdapter.start_battle.
static var dep: Array = []

static func open(hub: HubScreen) -> void:
	var s := GameState.s
	var active: Dictionary = {}
	for c in s["contracts"]: if c.get("id") == s.get("active"): active = c
	if active.is_empty(): return
	var ready: Array = []
	for m in s["mechs"]: if m.get("pilot") != null and m.get("sys") == s["loc"]: ready.append(m)
	if ready.is_empty():
		AppShell.toast(UIK.T("Necesitas mechs con piloto en este sistema.", "You need mechs with pilots in this system.", "Du brauchst Mechs mit Piloten in diesem System."), "warn"); return
	dep = []
	var pcm := int(s.get("pcmech", -1))
	var ordered := ready.duplicate()
	ordered.sort_custom(func(a, b): return (int(a["id"]) == pcm) and not (int(b["id"]) == pcm))
	for m in ordered.slice(0, 4): dep.append(m["id"])
	_show(hub, s, active, ready)

static func _show(hub: HubScreen, s: Dictionary, active: Dictionary, ready: Array) -> void:
	var mt := ContractsTab.mtype(active["types"][mini(int(active.get("done", 0)), active["types"].size() - 1)])
	var box := UIK.vbox(8)
	box.add_child(UIK.label(UIK.T("Elige hasta 6 mechs. El enemigo se ajusta a tu fuerza (%s).", "Choose up to 6 mechs. The enemy scales to your strength (%s).", "Wähle bis zu 6 Mechs. Der Feind passt sich deiner Stärke an (%s).") % ContractsTab.dn(int(active["df"])), "Sub", true))
	var pcm := int(s.get("pcmech", -1))
	for m in ready:
		var w: Dictionary = {}
		for x in s["warriors"]: if x["id"] == m["pilot"]: w = x
		var on: bool = m["id"] in dep
		var card := UIK.card(on); var cb := UIK.cbox(card)
		var row := UIK.hbox(12)
		var tr := TextureRect.new(); tr.texture = UIGfx.mech_thumb(m["key"], 112); tr.custom_minimum_size = Vector2(56, 56); tr.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; row.add_child(tr)
		var v := UIK.vbox(0); v.add_child(UIK.label(RulesAdapter.mech_name(m), "Brass")); v.add_child(UIK.label("%s · %d %%" % [w.get("name", "?"), roundi(RulesAdapter.st_hp(m["st"], m["key"]) * 100.0)], "Sub"))
		row.add_child(v); row.get_child(1).size_flags_horizontal = Control.SIZE_EXPAND_FILL
		var b := UIK.btn(UIK.T("Desplegado", "Deployed", "Eingesetzt") if on else UIK.T("Reserva", "Reserve", "Reserve"), func(): _toggle(hub, s, active, ready, m, pcm), "smpri" if on else "sm")
		row.add_child(b); cb.add_child(row); box.add_child(card)
	var w := AppShell.open_modal("%s: %s" % [UIK.T("Desplegar", "Deploy", "Einsetzen"), EconomyAdapter.tn(mt["n"])], box, {"width": 760, "buttons": [
		{"text": UIK.T("Cancelar", "Cancel", "Abbrechen"), "cb": Callable()},
		{"text": UIK.T("Comenzar misión", "Start mission", "Mission beginnen"), "kind": "pri", "close": true, "cb": func(): _go(hub)}]})
	w.set_meta("dep_dialog", true)

static func _toggle(hub: HubScreen, s: Dictionary, active: Dictionary, ready: Array, m: Dictionary, pcm: int) -> void:
	var id: int = m["id"]
	if id == pcm and id in dep:
		AppShell.toast(UIK.T("Tu comandante pilota este mech: no puede quedarse en reserva.", "Your commander pilots this mech: it can't stay in reserve.", "Dein Kommandant pilotiert diesen Mech: er kann nicht in Reserve bleiben."), "warn"); return
	if id in dep: dep.erase(id)
	elif dep.size() < 6: dep.append(id)
	var top := AppShell.top_modal()
	if top: top.queue_free(); AppShell.instance.modals.erase(top)
	_show(hub, s, active, ready)

static func _go(hub: HubScreen) -> void:
	if dep.is_empty(): return
	if not RulesAdapter.start_battle(dep.duplicate()):
		AppShell.toast(UIK.T("El combate aún no está enlazado (módulo battle).", "Combat is not linked yet (battle module).", "Der Kampf ist noch nicht verknüpft (Modul battle)."), "warn")
