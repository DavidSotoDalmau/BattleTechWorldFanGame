class_name TravelDialog
extends RefCounted
## Planificación y diario del viaje (travelModal + diario de viaje). La travesía la resuelve WorldAdapter.travel.
static var ids: Array = []

static func open(hub: HubScreen, dest: String, via: Array = []) -> void:
	var s := GameState.s
	var P := WorldAdapter.plan_trip(s["loc"], dest, via, s)
	if P.is_empty(): AppShell.toast(UIK.T("No hay ruta de salto hasta ese sistema.", "There is no jump route to that system.", "Keine Sprungroute zu diesem System."), "warn"); return
	var here: Array = []
	for m in s["mechs"]: if m.get("sys") == s["loc"]: here.append(m)
	here.sort_custom(func(a, b): return RulesAdapter.rating(a["key"]) > RulesAdapter.rating(b["key"]))
	var bays := WorldAdapter.fleet_bays(s); var pcm := int(s.get("pcmech", -1))
	ids = []
	for m in here.slice(0, bays): ids.append(m["id"])
	if pcm in [] or pcm >= 0:
		for m in here: if int(m["id"]) == pcm and not (pcm in ids): ids.append(pcm); if ids.size() > bays: ids.remove_at(0)
	_show(hub, dest, via, P, here)

static func _show(hub: HubScreen, dest: String, via: Array, P: Dictionary, here: Array) -> void:
	var s := GameState.s
	var adv := WorldAdapter.tr_adv(dest, P, s); var bays := WorldAdapter.fleet_bays(s)
	var over := ids.size() > bays; var poor: bool = int(P["cost"]) - adv > int(s["cb"]); var pcm := int(s.get("pcmech", -1))
	var box := UIK.vbox(8)
	var sm := UIK.T("%d salto(s) · ~%d días · %s C (pasaje %s + combustible %s).", "%d jump(s) · ~%d days · %s C (passage %s + fuel %s).", "%d Sprung/Sprünge · ~%d Tage · %s C (Passage %s + Treibstoff %s).") % [P["jumps"], P["days"], U.fmt(P["cost"]), U.fmt(P["fee"]), U.fmt(P["fuel"])]
	box.add_child(UIK.label(sm, "Sub", true))
	if adv > 0: box.add_child(UIK.label(UIK.T("El contratante paga %s C.", "The client pays %s C.", "Der Auftraggeber zahlt %s C.") % U.fmt(adv), "Ok"))
	box.add_child(UIK.label(UIK.T("Mechs a bordo: %d/%d. Los que no subas se quedan en el hangar de %s.", "Mechs aboard: %d/%d. Those you leave behind stay in the hangar on %s.", "Mechs an Bord: %d/%d. Die übrigen bleiben im Hangar auf %s.") % [ids.size(), bays, WorldAdapter.sys_name(s["loc"])], "Bad" if over else "Sub", true))
	for m in here:
		var cbx := CheckBox.new(); cbx.text = RulesAdapter.mech_name(m); cbx.button_pressed = m["id"] in ids
		cbx.disabled = int(m["id"]) == pcm
		cbx.toggled.connect(func(on: bool):
			if on and not (m["id"] in ids): ids.append(m["id"])
			elif not on: ids.erase(m["id"])
			var top := AppShell.top_modal()
			if top: top.queue_free(); AppShell.instance.modals.erase(top)
			_show(hub, dest, via, P, here))
		box.add_child(cbx)
	if here.is_empty(): box.add_child(UIK.label(UIK.T("No hay mechs tuyos aquí.", "None of your mechs are here.", "Hier sind keine deiner Mechs."), "Sub"))
	box.add_child(UIK.label(UIK.T("Durante el trayecto pueden surgir encuentros: piratas, tormentas solares o tasas.", "Encounters may occur on the way: pirates, solar storms or fees.", "Unterwegs kann es zu Begegnungen kommen: Piraten, Sonnenstürme oder Gebühren.") + (" " + UIK.T("No tienes fondos suficientes.", "You lack the funds.", "Du hast nicht genug Mittel.") if poor else ""), "Bad" if poor else "Sub", true))
	var go := UIK.btn(UIK.T("Zarpar", "Set sail", "Aufbrechen"), Callable(), "pri", "ship"); go.disabled = over or poor
	go.pressed.connect(func(): _sail(hub, dest, via))
	var w := AppShell.open_modal("%s %s" % [UIK.T("Viaje a", "Trip to", "Reise nach"), WorldAdapter.sys_name(dest)], box, {"width": 760, "close_button": false, "buttons": [{"text": UIK.T("Cancelar", "Cancel", "Abbrechen"), "cb": Callable()}]})
	w.footer.add_child(go)

static func _sail(hub: HubScreen, dest: String, via_now: Array = []) -> void:
	AppShell.close_modals()
	var ev := WorldAdapter.travel(dest, ids.duplicate(), via_now)
	SaveManager.autosave()
	var box := UIK.vbox(8)
	for e in ev:
		var kind := str(e.get("k", "txt"))
		if kind == "sec": box.add_child(UIK.label(UITr.t(str(e.get("t", ""))), "H3"))
		else: box.add_child(UIK.rich(UITr.t(str(e.get("t", e.get("text", ""))))))
	AppShell.open_modal(UIK.T("Diario de viaje", "Travel log", "Reisetagebuch"), box, {"lock": true, "width": 760, "buttons": [{"text": UIK.T("Continuar", "Continue", "Weiter"), "kind": "pri", "cb": func(): hub.refresh()}]})
