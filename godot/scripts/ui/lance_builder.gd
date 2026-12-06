class_name LanceBuilder
extends RefCounted
## "Elegir mi propia lanza": compra hasta 6 mechs con 18.000.000 C (buildView de la web).
static var picks: Array = []
static var budget := 18000000

static func open(cname: String, era: String, on_done: Callable) -> void:
	picks = []
	_show(cname, era, on_done)

static func _show(cname: String, era: String, on_done: Callable) -> void:
	var spent := 0
	for k in picks: spent += int(GameData.mechs[k]["c"])
	var left := budget - spent
	var box := UIK.vbox(10)
	box.add_child(UIK.label(UIK.T("Presupuesto restante: %s C · %d/6 mechs", "Remaining budget: %s C · %d/6 mechs", "Verbleibendes Budget: %s C · %d/6 Mechs") % [U.fmt(left), picks.size()], "Brass"))
	var chosen := UIK.flow(6)
	for i in picks.size():
		var idx := i
		chosen.add_child(UIK.btn("%s ✕" % GameData.mechs[picks[i]]["n"], func(): picks.remove_at(idx); _reload(cname, era, on_done), "sm"))
	box.add_child(chosen)
	var keys: Array = GameData.mechs.keys()
	keys.sort_custom(func(a, b): return GameData.mechs[a]["c"] < GameData.mechs[b]["c"])
	var grid := GridContainer.new(); grid.columns = 2; grid.add_theme_constant_override("h_separation", 8); grid.add_theme_constant_override("v_separation", 8); grid.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	for k in keys:
		var d: Dictionary = GameData.mechs[k]
		var b := UIK.btn("%s %s · %d t · %s C" % [d["n"], d["v"], d["t"], U.fmt(d["c"])], func(): if picks.size() < 6 and int(d["c"]) <= left: picks.append(k); _reload(cname, era, on_done), "sm")
		b.disabled = picks.size() >= 6 or int(d["c"]) > left; b.alignment = HORIZONTAL_ALIGNMENT_LEFT; b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		grid.add_child(b)
	box.add_child(grid)
	var go := UIK.btn(UIK.T("Comenzar campaña", "Start campaign", "Kampagne beginnen"), func(): if not picks.is_empty(): AppShell.close_modals(); on_done.call({"mechs": picks.duplicate(), "cb": left}), "pri")
	go.disabled = picks.is_empty()
	var w := AppShell.open_modal(UIK.T("Elige tu lanza", "Choose your lance", "Wähle deine Lanze"), box, {"width": 980, "close_button": false, "buttons": [{"text": UIK.T("Volver", "Back", "Zurück"), "cb": Callable()}]})
	w.footer.add_child(go)

static func _reload(cname: String, era: String, on_done: Callable) -> void:
	var top := AppShell.top_modal()
	if top: top.queue_free(); AppShell.instance.modals.erase(top)
	_show(cname, era, on_done)
