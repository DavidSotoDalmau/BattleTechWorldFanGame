class_name SpaceBattle
extends CombatFrame
## Pantalla del combate espacial (emboscada pirata del viaje o misión naval de WarShip): sbBuildView/sbUI de 27-battlespace.js.
## La lógica es BattleSpace (BattleSpace.sb). trv = viaje en curso para la emboscada (null en misiones navales); on_done se llama al terminar.
var trv: Variant = null
var on_done := Callable()

static func open(trv_: Variant, on_done_: Callable) -> SpaceBattle:
	var s := SpaceBattle.new(); s.trv = trv_; s.on_done = on_done_
	CombatFrame.show_screen(s, "space")
	return s

func _ready() -> void:
	build_frame(true)
	name = "SpaceBattle"
	menu_btn.pressed.connect(_menu)
	board.hex_tapped.connect(_tap)
	refresh()

func sb() -> Dictionary:
	return BattleSpace.sb

func _items() -> Array:
	var out: Array = []
	var me = BattleSpace.player()
	for x in sb()["ships"]:
		if not BattleSpace.alive(x): continue
		var tot := 0.0; var mt := 0.0
		for k in x["ar"]: tot += float(x["ar"][k]); mt += float(x["arMax"][k])
		var col := Color("5fb3a0") if x.get("conv", false) else (Color("5d9be0") if x["side"] == "p" else Color("e0675c"))
		var it := {"q": x["q"], "r": x["r"], "f": x["f"], "vq": x["vq"], "vr": x["vr"], "col": col, "kind": "ship" if x["cls"] != "MRC" else "cnv", "label": str(x["name"]).replace("Pirata ", ""), "armor": tot / maxf(1.0, mt), "si": float(x["si"]) / maxf(1.0, float(x["siMax"])),
			"sel": x["id"] == me["id"], "tgt": x["id"] == sb()["ui"]["tgt"], "vel": true, "plan": null}
		if x["id"] == me["id"] and sb()["phase"] == "move" and x["plan"] != null:
			var e := BattleSpace.plan_end(x)
			it["plan"] = {"q": e["q"], "r": e["r"], "f": x["plan"]["f"], "ok": BattleSpace.is_in(e["q"], e["r"])}
		out.append(it)
	return out

func _tap(q: int, r: int) -> void:
	if sb()["over"] != null or sb()["phase"] != "fire": return
	for x in sb()["ships"]:
		if BattleSpace.alive(x) and x["side"] == "e" and x["q"] == q and x["r"] == r:
			pick_target(x["id"]); return

func pick_target(id) -> void:
	var me: Dictionary = BattleSpace.player()
	sb()["ui"]["tgt"] = id
	var asg: Array = []
	for d in sb()["decl"]: if d["a"] == me["id"] and d["t"] == id: asg.append(int(d["bay"]))
	sb()["ui"]["asg"] = asg
	refresh()

func refresh() -> void:
	if BattleSpace.sb == null: return
	var B := sb(); var me: Dictionary = BattleSpace.player()
	h1.text = EcoUI.T("Turno %d/%d", "Turn %d/%d", "Runde %d/%d") % [int(B["turn"]), int(B.get("maxT", 12))]
	h2.text = EcoUI.T("Combate terminado", "Battle over", "Gefecht beendet") if B["over"] != null else (EcoUI.T("Movimiento", "Movement", "Bewegung") if B["phase"] == "move" else EcoUI.T("Fuego", "Fire", "Feuer"))
	board.set_items(_items())
	UIK.clear(sheet)
	var hd := UIK.vbox(2)
	hd.add_child(UIK.label(str(me["name"]), "Brass"))
	hd.add_child(UIK.label(EcoUI.T("Estructura %d/%d · habilidad de artillería %d", "Structure %d/%d · gunnery skill %d", "Struktur %d/%d · Schießfertigkeit %d") % [int(me["si"]), int(me["siMax"]), int(me["skill"])], "Sub", true))
	var vl := UIK.label(EcoUI.T("Vel. %d hex/turno", "Speed %d hex/turn", "Tempo %d Hex/Runde") % BattleSpace.speed(me["vq"], me["vr"]), "Sub"); vl.name = "SpeedLabel"; hd.add_child(vl)
	sheet.add_child(hd)
	sheet.add_child(CombatFrame.arc_bars(me, CombatFrame.arc_names()))
	if B["over"] != null: return
	if B["phase"] == "move": _move_panel(me)
	else: _fire_panel(me)

func _move_panel(me: Dictionary) -> void:
	var pl: Dictionary = me["plan"]; var e := BattleSpace.plan_end(me); var inside := BattleSpace.is_in(e["q"], e["r"]); var can: bool = pl["tp"] >= 1
	var tl := EcoUI.note(EcoUI.T("Puntos de empuje: %d/%d · velocidad prevista %d hex/turno", "Thrust points: %d/%d · planned speed %d hex/turn", "Schubpunkte: %d/%d · geplantes Tempo %d Hex/Runde") % [int(pl["tp"]), int(me["tp"]), BattleSpace.speed(pl["vq"], pl["vr"])]); tl.name = "PlanLabel"; sheet.add_child(tl)
	sheet.add_child(EcoUI.note(EcoUI.T("Tu nave seguirá su inercia (línea dorada) hasta el hexágono marcado.", "Your ship will follow its inertia (gold line) to the marked hex.", "Dein Schiff folgt seiner Trägheit (goldene Linie) bis zum markierten Hex.") if inside else EcoUI.T("⚠ Con este plan saldrás del mapa y escaparás del combate.", "⚠ With this plan you will leave the map and escape the fight.", "⚠ Mit diesem Plan verlässt du die Karte und entkommst dem Gefecht."), "Sub" if inside else "Warn"))
	var r1 := UIK.flow(8)
	for bt in [[EcoUI.T("⟲ Girar", "⟲ Turn", "⟲ Drehen"), "TurnL", func(): BattleSpace.turn(-1); refresh()], [EcoUI.T("Girar ⟳", "Turn ⟳", "Drehen ⟳"), "TurnR", func(): BattleSpace.turn(1); refresh()], [EcoUI.T("Acelerar", "Accelerate", "Beschleunigen"), "Accel", func(): BattleSpace.accel(1); refresh()], [EcoUI.T("Frenar", "Brake", "Bremsen"), "Brake", func(): BattleSpace.accel(-1); refresh()]]:
		var b := UIK.btn(bt[0], bt[2], "sm"); b.name = bt[1]; b.disabled = not can; r1.add_child(b)
	var rb := UIK.btn(EcoUI.T("Reiniciar", "Reset", "Zurücksetzen"), func(): me["plan"] = {"f": me["f"], "vq": me["vq"], "vr": me["vr"], "tp": me["tp"]}; refresh(), "sm"); rb.name = "Reset"; r1.add_child(rb)
	sheet.add_child(r1)
	sheet.add_child(EcoUI.note(EcoUI.T("Girar, acelerar y frenar cuestan 1 punto de empuje. Acelerar suma 1 hex/turno hacia donde apunta la nave; frenar resta.", "Turning, accelerating and braking cost 1 thrust point. Accelerating adds 1 hex/turn in the direction the ship faces; braking subtracts.", "Drehen, Beschleunigen und Bremsen kosten 1 Schubpunkt. Beschleunigen addiert 1 Hex/Runde in Blickrichtung; Bremsen subtrahiert.")))
	var go := UIK.btn(EcoUI.T("Confirmar movimiento ▶", "Confirm movement ▶", "Bewegung bestätigen ▶"), func(): do_move(), "pri"); go.name = "ConfirmMove"
	sheet.add_child(go)

func _fire_panel(me: Dictionary) -> void:
	var B := sb()
	var pk := UIK.flow(6)
	for x in B["ships"]:
		if x["side"] != "e": continue
		var b := UIK.btn("%s %s" % [str(x["name"]).replace("Pirata ", ""), ("%d/%d" % [int(x["si"]), int(x["siMax"])]) if BattleSpace.alive(x) else (EcoUI.T("huyó", "fled", "geflohen") if x["fled"] else EcoUI.T("destruida", "destroyed", "zerstört"))], func(): pick_target(x["id"]), "on" if x["id"] == B["ui"]["tgt"] else "sm")
		b.disabled = not BattleSpace.alive(x); b.name = "Tgt_%d" % int(x["id"]); pk.add_child(b)
	sheet.add_child(pk)
	var t = BattleSpace.ship(B["ui"]["tgt"]) if B["ui"]["tgt"] != null else null
	if t != null and BattleSpace.alive(t):
		sheet.add_child(EcoUI.note(EcoUI.T("Objetivo: %s a %d hex. · ataque por %s", "Target: %s at %d hex. · attack on %s", "Ziel: %s auf %d Hex. · Angriff auf %s") % [t["name"], EcoHex.hdist(me, t), str(CombatFrame.arc_names().get(BattleSpace.arcmap(EcoHex.arc_of(EcoHex.rel_ang(t, t["f"], me))), "?"))]))
		sheet.add_child(CombatFrame.arc_bars(t, CombatFrame.arc_names()))
		var asg: Array = B["ui"]["asg"]
		for i in me["bays"].size():
			var bay: Dictionary = me["bays"][i]; var a := BattleSpace.bay_attack(me, bay, t)
			var other := false
			for d in B["decl"]: if d["a"] == me["id"] and d["bay"] == i and d["t"] != t["id"]: other = true
			var r := UIK.hbox(8)
			var cbx := CheckBox.new(); cbx.button_pressed = asg.has(i); cbx.disabled = not a["ok"]; cbx.name = "Bay_%d" % i
			cbx.toggled.connect(func(p): _toggle(i, p))
			r.add_child(cbx)
			var lbl := UIK.label("%s · FF %d · %s%s" % [EcoUI.X(str(bay["n"])), int(bay["ff"]), "/".join(bay["r"].map(func(q): return str(int(q)))), (" · " + EcoUI.T("asignada a otro objetivo", "assigned to another target", "anderem Ziel zugewiesen")) if other else ""], "Sub" if a["ok"] else "Bad", true)
			lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL; r.add_child(lbl)
			r.add_child(UIK.label(CombatFrame.pct(U.p2(int(a["need"]))) if a["ok"] else EcoUI.X(str(a["why"])), "Brass" if a["ok"] else "Sub"))
			sheet.add_child(r)
		var db := UIK.btn(EcoUI.T("Fijar fuego", "Set fire", "Feuer festlegen"), func(): declare(), "smpri"); db.name = "Declare"
		sheet.add_child(db)
	else:
		sheet.add_child(EcoUI.note(EcoUI.T("Toca una nave enemiga o elige una de la lista.", "Tap an enemy ship or pick one from the list.", "Tippe auf ein feindliches Schiff oder wähle eines aus der Liste.")))
	var n := 0
	for d in B["decl"]: if d["a"] == me["id"]: n += 1
	var nb := 0
	for b in me["bays"]: if b["ok"]: nb += 1
	sheet.add_child(EcoUI.note(EcoUI.T("Bahías con objetivo: %d/%d", "Bays with a target: %d/%d", "Buchten mit Ziel: %d/%d") % [n, nb]))
	var r2 := UIK.flow(8)
	var ab := UIK.btn(EcoUI.T("Fuego automático", "Auto fire", "Automatisches Feuer"), func(): BattleSpace.auto_player(); refresh(), "sm"); ab.name = "AutoFire"
	var fb := UIK.btn(EcoUI.T("Resolver fuego ▶", "Resolve fire ▶", "Feuer auflösen ▶"), func(): do_fire(), "pri"); fb.name = "ResolveFire"
	r2.add_child(ab); r2.add_child(fb); sheet.add_child(r2)

func _toggle(i: int, on: bool) -> void:
	var asg: Array = sb()["ui"]["asg"]
	if on and not asg.has(i): asg.append(i)
	elif not on: asg.erase(i)
	refresh()

## sbdecl: fija las bahías marcadas contra el objetivo elegido
func declare() -> void:
	var B := sb(); var me: Dictionary = BattleSpace.player(); var t = B["ui"]["tgt"]
	var asg: Array = B["ui"]["asg"]
	B["decl"] = B["decl"].filter(func(d): return not (d["a"] == me["id"] and (asg.has(d["bay"]) or d["t"] == t)))
	for i in asg: B["decl"].append({"a": me["id"], "bay": i, "t": t})
	B["ui"]["tgt"] = null; B["ui"]["asg"] = []
	refresh()

func do_move() -> void:
	BattleSpace.apply_move(); refresh(); _report()

func do_fire() -> void:
	BattleSpace.fire(); refresh()
	if not _report() and sb()["over"] == null:
		BattleSpace.new_turn(); refresh()

## Muestra las tiradas si las hay (o si terminó el combate). Devuelve true si abrió el informe.
func _report() -> bool:
	var B := sb()
	var ev: Array = B["ev"]; B["ev"] = []
	var any := false
	for e in ev: if e["k"] != "sec" and e["k"] != "txt": any = true
	if B["over"] == null and not any: return false
	EcoUI.ev_modal(EcoUI.T("Tiradas", "Rolls", "Würfe"), ev, CombatFrame.arc_names(), EcoUI.T("Terminar el combate ▶", "End the battle ▶", "Gefecht beenden ▶") if B["over"] != null else EcoUI.T("Continuar ▶", "Continue ▶", "Weiter ▶"), func(): _continue())
	return true

func _continue() -> void:
	var B := sb()
	if B["over"] != null:
		end(str(B["over"]))
		return
	BattleSpace.new_turn()
	refresh()

## sbEnd: resultado. Emboscada: rinde cuentas al viaje; misión naval: informe de Warships.last_report.
func end(res: String) -> void:
	var lines: Variant = BattleSpace.end(res, trv if trv != null else {})
	var rep: Array = Warships.last_report if lines == null else lines
	SaveManager.autosave()
	var title := EcoUI.T("Informe del combate", "Battle report", "Gefechtsbericht")
	var cb := func():
		if on_done.is_valid(): on_done.call()
		else: CombatFrame.back_to_hub("contracts")
	AppShell.open_modal(title, EcoUI.lines_box(rep), {"lock": true, "width": 820, "buttons": [{"text": EcoUI.T("Continuar ▶", "Continue ▶", "Weiter ▶"), "kind": "pri", "cb": cb}]})

func _menu() -> void:
	if BattleSpace.sb == null: return
	var box := UIK.vbox(10)
	box.add_child(LangSelector.new())
	AppShell.open_modal(EcoUI.T("Menú del combate", "Battle menu", "Gefechtsmenü"), box, {"buttons": [
		{"text": EcoUI.T("Rendirse (pagar rescate)", "Surrender (pay ransom)", "Ergeben (Lösegeld zahlen)"), "kind": "dan", "cb": func(): sb()["over"] = "surrender"; end("surrender")},
		{"text": EcoUI.T("Seguir", "Resume", "Weiter"), "cb": Callable()}]})
