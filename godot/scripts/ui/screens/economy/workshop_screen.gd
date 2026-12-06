class_name EWorkshop
extends RefCounted
## Taller de diseño de mechs (25-taller.js): lista de diseños (fabricar, editar, eliminar) y editor con tonelaje, motor, blindaje por
## localización, armas, munición, calor, coste y guardado. La lógica (pesos, ranuras, errores) es Workshop.dstats.
static var des: Variant = null        ## diseño en edición (null = lista)
static var base_pick := ""            ## chasis del que partir al crear
static var _sum_holder: VBoxContainer = null

const ARK_NAMES := {
	"H": ["Cabeza", "Head", "Kopf"], "CT": ["Torso central", "Center torso", "Mitteltorso"], "CTr": ["TC atrás", "CT rear", "MT hinten"],
	"LT": ["Torso izq.", "Left torso", "Linker Torso"], "LTr": ["TI atrás", "LT rear", "LT hinten"], "RT": ["Torso der.", "Right torso", "Rechter Torso"], "RTr": ["TD atrás", "RT rear", "RT hinten"],
	"LA": ["Brazo izq.", "Left arm", "Linker Arm"], "RA": ["Brazo der.", "Right arm", "Rechter Arm"], "LL": ["Pierna izq.", "Left leg", "Linkes Bein"], "RL": ["Pierna der.", "Right leg", "Rechtes Bein"]}

static func ark_name(k: String) -> String:
	var a: Array = ARK_NAMES[k]; return EcoUI.T(a[0], a[1], a[2])

static func loc_name(l: String) -> String:
	return ark_name(l)

static func page(ctx: Dictionary) -> Control:
	return editor(ctx) if des != null else list_view(ctx)

static func _rebuild() -> void:
	AppShell.refresh()

# ------------------------------------------------------------------------------------------------ lista
static func list_view(ctx: Dictionary) -> Control:
	var s: Dictionary = ctx["state"]
	Workshop.reg_customs()
	var box := UIK.vbox(12); box.name = "WorkshopList"
	box.add_child(EcoUI.note(EcoUI.T("Diseña tus propios mechs: chasis, motor, blindaje, disipadores y armas, con las reglas de peso y de ranuras. Fabricarlos cuesta C-bills y unos días.", "Design your own mechs: chassis, engine, armor, heat sinks and weapons, following weight and slot rules. Building them costs C-bills and a few days.", "Konstruiere eigene Mechs: Chassis, Motor, Panzerung, Wärmetauscher und Waffen nach den Gewichts- und Slotregeln. Der Bau kostet C-Bills und einige Tage.")))
	var nc := UIK.card(); var nb := UIK.cbox(nc)
	nb.add_child(UIK.label(EcoUI.T("Nuevo diseño", "New design", "Neuer Entwurf"), "H3"))
	var items: Array = [["", EcoUI.T("Chasis vacío", "Empty chassis", "Leeres Chassis")]]
	var keys: Array = []
	for k in GameData.mechs:
		var d: Dictionary = GameData.mechs[k]
		if d.get("custom", false): continue
		if GameState.dkey() < 305101 and d.get("clan", false): continue
		keys.append(k)
	keys.sort_custom(func(a, b): return str(GameData.mechs[a]["n"]) + str(GameData.mechs[a]["v"]) < str(GameData.mechs[b]["n"]) + str(GameData.mechs[b]["v"]))
	for k in keys:
		var d: Dictionary = GameData.mechs[k]
		items.append([k, "%s %s (%d t)%s" % [d["n"], d["v"], int(d["t"]), " · Clan" if d.get("clan", false) else ""]])
	var row := UIK.hbox(10); row.add_child(UIK.label(EcoUI.T("Partir de", "Start from", "Ausgehen von"), "Sub"))
	var opt := UIK.option(items, base_pick, func(v): base_pick = str(v)); opt.name = "BaseOpt"; opt.size_flags_horizontal = Control.SIZE_EXPAND_FILL; row.add_child(opt)
	nb.add_child(row)
	var cb := UIK.btn(EcoUI.T("Crear diseño", "Create design", "Entwurf anlegen"), func(): new_design(); _rebuild(), "pri"); cb.name = "NewDesign"
	nb.add_child(cb); box.add_child(nc)
	var customs: Array = s.get("customs", [])
	if customs.is_empty(): box.add_child(EcoUI.empty_card(EcoUI.T("Aún no has guardado ningún diseño.", "You have not saved any design yet.", "Du hast noch keinen Entwurf gespeichert.")))
	var g := EcoUI.grid(2)
	for c in customs: g.add_child(design_card(s, c))
	box.add_child(g)
	return box

static func new_design() -> void:
	des = Workshop.design_from(base_pick) if base_pick != "" else Workshop.empty_design()

static func design_card(s: Dictionary, c: Dictionary) -> Control:
	var key := "C%d" % int(c["id"])
	var used := 0
	for m in s["mechs"]: if m["key"] == key: used += 1
	var card := UIK.card(); var cb := UIK.cbox(card); card.name = "Design_%d" % int(c["id"])
	var h := UIK.hbox(12); h.add_child(EcoUI.thumb(key, 72))
	var v := UIK.vbox(2); v.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	var tl := UIK.hbox(8); tl.add_child(UIK.label(str(c["n"]), "H3")); tl.add_child(UIK.label(str(c["v"]), "Sub")); v.add_child(tl)
	v.add_child(UIK.label("%d t · %s %s · %s · %d %s" % [int(c["t"]), EcoUI.T("mov", "move", "Bew."), EcoUI.move_str(c), "Clan" if c.get("clan", false) else EcoUI.T("Esfera Interior", "Inner Sphere", "Innere Sphäre"), used, EcoUI.T("fabricado(s)", "built", "gebaut")], "Sub", true))
	var ws := EcoUI.weapon_summary(c.get("wp", []))
	v.add_child(UIK.label(ws if ws != "" else EcoUI.T("sin armas", "no weapons", "keine Waffen"), "Sub", true))
	h.add_child(v); h.add_child(UIK.label(EcoUI.C(c["c"]), "Brass")); cb.add_child(h)
	var q := Warehouse.build_quote(key)
	if int(q.get("saved", 0)) > 0: cb.add_child(UIK.label(EcoUI.T("Con piezas del almacén: %s (−%s)", "With warehouse parts: %s (−%s)", "Mit Lagerteilen: %s (−%s)") % [EcoUI.C(q["cost"]), EcoUI.C(q["saved"])], "Ok", true))
	var days := maxi(3, ceili(float(c["t"]) / 10.0))
	var br := UIK.hbox(8)
	var fb := UIK.btn(EcoUI.T("Fabricar (%d d)", "Build (%d d)", "Bauen (%d T)") % days, func(): EcoUI.done(Workshop.build(c["id"])), "smpri", "wrench"); fb.name = "Build"
	br.add_child(fb)
	var eb := UIK.btn(EcoUI.T("Editar", "Edit", "Bearbeiten"), func(): des = Workshop.design_of_custom(c); _rebuild(), "sm"); eb.name = "Edit"; br.add_child(eb)
	var db := UIK.btn(EcoUI.T("Eliminar", "Delete", "Löschen"), func(): EcoUI.confirm(EcoUI.T("Eliminar diseño", "Delete design", "Entwurf löschen"), str(c["n"]), func(): EcoUI.done(Workshop.delete_design(c["id"]))), "sm"); db.name = "Delete"; br.add_child(db)
	cb.add_child(br)
	return card

# ------------------------------------------------------------------------------------------------ editor
static func ft(x: float) -> String:
	return Workshop.ft(x)

static func summary_card() -> Control:
	var D: Dictionary = des; var st := Workshop.dstats(D)
	var c := UIK.card(true); var cb := UIK.cbox(c); c.name = "DesignSummary"
	var over: bool = st["tot"] > float(D["t"])
	var head := UIK.hbox(14)
	var v := UIK.vbox(2); v.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	var l1 := UIK.label("%s / %d t  (%s %s t)" % [ft(st["tot"]), int(D["t"]), ft(float(D["t"]) - st["tot"]), EcoUI.T("libres", "free", "frei")], "Bad" if over else "Ok"); l1.name = "WeightLabel"; v.add_child(l1)
	var l2 := UIK.label(EcoUI.T("Coste %s · mov %s · calor %d / disipa %d", "Cost %s · move %s · heat %d / dissipates %d", "Kosten %s · Bew. %s · Wärme %d / Abfuhr %d") % [EcoUI.C(st["cost"]), EcoUI.move_str(D), int(st["heat"]), int(st["diss"])], "Sub", true); l2.name = "CostLabel"; v.add_child(l2)
	head.add_child(v)
	var sb := UIK.btn(EcoUI.T("Guardar", "Save", "Speichern"), func(): save(), "pri"); sb.name = "SaveDesign"; sb.disabled = not st["errs"].is_empty()
	head.add_child(sb); cb.add_child(head)
	if not st["errs"].is_empty():
		var errs: Array = []
		for e in st["errs"]: errs.append(EcoUI.X(str(e)))
		var el := UIK.label(" · ".join(errs), "Bad", true); el.name = "Errors"; cb.add_child(el)
	return c

static func _refresh_summary() -> void:
	if _sum_holder == null or not is_instance_valid(_sum_holder): return
	UIK.clear(_sum_holder); _sum_holder.add_child(summary_card())

static func _lab_opt(label: String, items: Array, cur, cb: Callable, name: String) -> Control:
	var v := UIK.vbox(2); v.add_child(UIK.label(label, "Sub"))
	var o := UIK.option(items, cur, cb); o.name = name; o.size_flags_horizontal = Control.SIZE_EXPAND_FILL; v.add_child(o)
	v.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	return v

static func _line(label: String, val: String, name := "") -> Control:
	var r := UIK.kv(label, val)
	if name != "": r.name = name
	return r

static func editor(ctx: Dictionary) -> Control:
	var D: Dictionary = des; var st := Workshop.dstats(D)
	var box := UIK.vbox(12); box.name = "WorkshopEditor"
	box.add_child(UIK.label(EcoUI.T("Editar diseño", "Edit design", "Entwurf bearbeiten") if D["id"] != null else EcoUI.T("Nuevo diseño", "New design", "Neuer Entwurf"), "H3"))
	_sum_holder = UIK.vbox(0); _sum_holder.add_child(summary_card()); box.add_child(_sum_holder)
	var cols := EcoUI.grid(2)
	# chasis
	var cc := UIK.card(); var ccb := UIK.cbox(cc)
	ccb.add_child(UIK.label(EcoUI.T("Chasis", "Chassis", "Chassis"), "H3"))
	var gr := GridContainer.new(); gr.columns = 2; gr.add_theme_constant_override("h_separation", 12); gr.add_theme_constant_override("v_separation", 8); gr.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	var nm := LineEdit.new(); nm.text = str(D["n"]); nm.max_length = 20; nm.name = "NameEdit"; nm.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	nm.text_changed.connect(func(t): D["n"] = t; _refresh_summary())
	var vr := LineEdit.new(); vr.text = str(D["v"]); vr.max_length = 10; vr.name = "VariantEdit"; vr.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	vr.text_changed.connect(func(t): D["v"] = t; _refresh_summary())
	var c1 := UIK.vbox(2); c1.add_child(UIK.label(EcoUI.T("Nombre", "Name", "Name"), "Sub")); c1.add_child(nm); c1.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	var c2 := UIK.vbox(2); c2.add_child(UIK.label(EcoUI.T("Variante", "Variant", "Variante"), "Sub")); c2.add_child(vr); c2.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	gr.add_child(c1); gr.add_child(c2)
	var techs: Array = [["0", EcoUI.T("Esfera Interior", "Inner Sphere", "Innere Sphäre")]]
	if GameState.dkey() >= 305101: techs.append(["1", "Clan"])
	gr.add_child(_lab_opt(EcoUI.T("Tecnología", "Technology", "Technologie"), techs, "1" if D["clan"] else "0", func(v): Workshop.set_field(D, "clan", v); _rebuild(), "TechOpt"))
	var tons: Array = []
	var tk: Array = (EcoData.tab("IS_TAB") as Dictionary).keys().map(func(x): return int(x))
	tk.sort()
	for t in tk: tons.append([t, "%d t" % t])
	gr.add_child(_lab_opt(EcoUI.T("Tonelaje", "Tonnage", "Tonnage"), tons, int(D["t"]), func(v): Workshop.set_field(D, "t", v); _rebuild(), "TonsOpt"))
	var mw := Workshop.max_walk(D["t"])
	var ws: Array = []
	for i in range(1, mw + 1): ws.append([i, str(i)])
	gr.add_child(_lab_opt(EcoUI.T("Movimiento (andar)", "Movement (walk)", "Bewegung (gehen)"), ws, int(D["w"]), func(v): Workshop.set_field(D, "w", v); _rebuild(), "WalkOpt"))
	var js: Array = []
	for i in range(0, int(D["w"]) + 1): js.append([i, str(i)])
	gr.add_child(_lab_opt(EcoUI.T("Salto", "Jump", "Sprung"), js, int(D["j"]), func(v): Workshop.set_field(D, "j", v); _rebuild(), "JumpOpt"))
	var hss: Array = []
	for i in range(10, 41): hss.append([i, str(i)])
	gr.add_child(_lab_opt(EcoUI.T("Disipadores", "Heat sinks", "Wärmetauscher"), hss, int(D["hs"]), func(v): Workshop.set_field(D, "hs", v); _rebuild(), "HsOpt"))
	ccb.add_child(gr)
	var dh := CheckBox.new(); dh.text = EcoUI.T("Disipadores dobles", "Double heat sinks", "Doppelte Wärmetauscher"); dh.button_pressed = bool(D["dh"]) or bool(D["clan"]); dh.disabled = bool(D["clan"]); dh.name = "DhCheck"
	dh.toggled.connect(func(on): Workshop.set_field(D, "dh", on); _rebuild())
	var ff := CheckBox.new(); ff.text = EcoUI.T("Blindaje ferro-fibroso", "Ferro-fibrous armor", "Ferrofaser-Panzerung"); ff.button_pressed = bool(D["ff"]); ff.name = "FfCheck"
	ff.toggled.connect(func(on): Workshop.set_field(D, "ff", on); _rebuild())
	ccb.add_child(dh); ccb.add_child(ff)
	cols.add_child(cc)
	# peso
	var wc := UIK.card(); var wcb := UIK.cbox(wc)
	wcb.add_child(UIK.label(EcoUI.T("Peso", "Weight", "Gewicht"), "H3"))
	for r in [[EcoUI.T("Estructura interna", "Internal structure", "Interne Struktur"), st["struct"]], [EcoUI.T("Motor (rating %d)", "Engine (rating %d)", "Motor (Rating %d)") % int(st["rat"]), st["eng"]], [EcoUI.T("Giroscopio", "Gyro", "Gyroskop"), st["gyro"]], [EcoUI.T("Cabina", "Cockpit", "Cockpit"), st["cock"]], [EcoUI.T("Disipadores extra (%d)", "Extra heat sinks (%d)", "Zusätzliche Wärmetauscher (%d)") % int(st["hsx"]), st["hsx"]], [EcoUI.T("Propulsores de salto", "Jump jets", "Sprungdüsen"), st["jj"]], [EcoUI.T("Blindaje (%d pts)", "Armor (%d pts)", "Panzerung (%d Pkt.)") % int(st["arP"]), st["arT"]], [EcoUI.T("Armas", "Weapons", "Waffen"), st["wep"]], [EcoUI.T("Munición", "Ammo", "Munition"), st["amm"]]]:
		wcb.add_child(UIK.kv(str(r[0]), "%s t" % ft(float(r[1]))))
	wcb.add_child(UIK.hsep())
	var tot := UIK.kv(EcoUI.T("Total", "Total", "Gesamt"), "%s t" % ft(st["tot"]), UITheme.ENEMY if st["tot"] > float(D["t"]) else UITheme.OK); wcb.add_child(tot)
	cols.add_child(wc)
	box.add_child(cols)
	# blindaje
	var ac := UIK.card(); var acb := UIK.cbox(ac); ac.name = "ArmorCard"
	acb.add_child(UIK.label(EcoUI.T("Blindaje", "Armor", "Panzerung"), "H3"))
	var fr := UIK.hbox(8)
	for p in [[1.0, EcoUI.T("Máximo", "Maximum", "Maximum")], [0.75, "75 %"], [0.5, "50 %"], [0.0, EcoUI.T("Vaciar", "Clear", "Leeren")]]:
		var fb := UIK.btn(p[1], func(): Workshop.fill_armor(D, p[0]); _rebuild(), "sm"); fb.name = "Fill_%d" % int(p[0] * 100)
		fr.add_child(fb)
	acb.add_child(fr)
	var ag := GridContainer.new(); ag.columns = 4; ag.add_theme_constant_override("h_separation", 14); ag.add_theme_constant_override("v_separation", 6); ag.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	var iso := EcoRules.is_of(D["t"])
	for kk in Workshop.ARK():
		var k: String = kk[0]
		var lab := ark_name(k) + ((" (E %d)" % int(iso[k])) if k.length() < 3 and k != "H" else "")
		var cell := UIK.vbox(2); cell.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		cell.add_child(UIK.label(lab, "Sub"))
		var sp := EcoUI.spin(float(D["ar"].get(k, 0)), 0, Workshop.max_ar(D, k), 1, 96); sp.name = "Ar_" + k
		sp.value_changed.connect(func(v): Workshop.set_armor(D, k, v); _rebuild())
		cell.add_child(sp); ag.add_child(cell)
	acb.add_child(ag); box.add_child(ac)
	# armas y munición
	var wl := Workshop.weapon_list(D["clan"])
	var left := func(l: String) -> int: return int(Workshop.FREE()[l]) - int(st["used"][l])
	var wcard := UIK.card(); var wcb2 := UIK.cbox(wcard); wcard.name = "WeaponsCard"
	wcb2.add_child(UIK.label(EcoUI.T("Armas", "Weapons", "Waffen"), "H3"))
	var chips := UIK.flow(6)
	for l in EcoRules.LOCS:
		var ch := UIK.chip("%s %d/%d" % [loc_name(l), int(st["used"][l]), int(Workshop.FREE()[l])], UITheme.ENEMY if left.call(l) < 0 else Color(0, 0, 0, 0)); chips.add_child(ch)
	wcb2.add_child(chips)
	if D["wp"].is_empty(): wcb2.add_child(UIK.label(EcoUI.T("Sin armas.", "No weapons.", "Keine Waffen."), "Sub"))
	for i in D["wp"].size():
		var k: String = D["wp"][i][0]; var l: String = D["wp"][i][1]; var W: Dictionary = GameData.weapons[k]; var idx: int = i
		var r := UIK.hbox(10)
		var tl := UIK.label("%s · %s · %s t · %d %s · %s %s" % [W["n"], loc_name(l), Eco.ns(W["tn"]), int(W["sl"]), EcoUI.T("ranuras", "slots", "Slots"), EcoUI.T("calor", "heat", "Wärme"), Eco.ns(float(W["heat"]) * (2 if W.get("ultra", false) else 1))], "", true)
		tl.size_flags_horizontal = Control.SIZE_EXPAND_FILL; r.add_child(tl)
		var xb := UIK.btn("✕", func(): Workshop.del_weapon(D, idx); _rebuild(), "sm"); xb.name = "DelW_%d" % i; r.add_child(xb)
		wcb2.add_child(r)
	var witems: Array = []
	for k in wl: witems.append([k, "%s · %s t · %d r." % [GameData.weapons[k]["n"], Eco.ns(GameData.weapons[k]["tn"]), int(GameData.weapons[k]["sl"])]])
	var litems: Array = []
	for l in EcoRules.LOCS: litems.append([l, "%s (%d %s)" % [loc_name(l), left.call(l), EcoUI.T("libres", "free", "frei")]])
	var sel := {"w": wl[0] if not wl.is_empty() else "", "l": "RA"}
	var ar := UIK.hbox(10)
	var wo := UIK.option(witems, sel["w"], func(v): sel["w"] = v); wo.name = "WeaponOpt"; wo.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	var lo := UIK.option(litems, sel["l"], func(v): sel["l"] = v); lo.name = "LocOpt"
	ar.add_child(wo); ar.add_child(lo)
	var ab := UIK.btn(EcoUI.T("Añadir", "Add", "Hinzufügen"), func():
		var r2 := Workshop.add_weapon(D, str(sel["w"]), str(sel["l"]))
		if not r2.get("ok", true): AppShell.toast_result(r2)
		_rebuild(), "smpri"); ab.name = "AddWeapon"
	ar.add_child(ab); wcb2.add_child(ar)
	# munición
	wcb2.add_child(UIK.hsep())
	wcb2.add_child(UIK.label(EcoUI.T("Munición", "Ammunition", "Munition"), "H3"))
	if D["am"].is_empty(): wcb2.add_child(UIK.label(EcoUI.T("Sin munición.", "No ammo.", "Keine Munition."), "Sub"))
	for i in D["am"].size():
		var a: Array = D["am"][i]; var W: Dictionary = GameData.weapons[a[0]]; var idx: int = i
		var r := UIK.hbox(10)
		var tl := UIK.label("%s · %s · %d t (%d %s)" % [W["n"], loc_name(a[1]), int(a[2]), int(a[2]) * int(W["am"]), EcoUI.T("disparos", "shots", "Schuss")], "", true); tl.size_flags_horizontal = Control.SIZE_EXPAND_FILL; r.add_child(tl)
		var xb := UIK.btn("−1 t", func(): Workshop.del_ammo(D, idx); _rebuild(), "sm"); xb.name = "DelA_%d" % i; r.add_child(xb)
		wcb2.add_child(r)
	var ammo_keys: Array = []
	for x in D["wp"]:
		if GameData.weapons[x[0]].get("am") != null and not ammo_keys.has(x[0]): ammo_keys.append(x[0])
	if ammo_keys.is_empty(): wcb2.add_child(UIK.label(EcoUI.T("Añade un arma con munición para poder cargarla.", "Add a weapon that uses ammo to load it.", "Füge eine Waffe mit Munition hinzu, um sie zu laden."), "Sub", true))
	else:
		var asel := {"k": ammo_keys[0], "l": "RT"}
		var aitems: Array = ammo_keys.map(func(k): return [k, GameData.weapons[k]["n"]])
		var ar2 := UIK.hbox(10)
		var ao := UIK.option(aitems, asel["k"], func(v): asel["k"] = v); ao.name = "AmmoOpt"; ao.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		var alo := UIK.option(litems, asel["l"], func(v): asel["l"] = v); alo.name = "AmmoLocOpt"
		var aab := UIK.btn("+1 t", func():
			var r3 := Workshop.add_ammo(D, str(asel["k"]), str(asel["l"]))
			if not r3.get("ok", true): AppShell.toast_result(r3)
			_rebuild(), "smpri"); aab.name = "AddAmmo"
		ar2.add_child(ao); ar2.add_child(alo); ar2.add_child(aab); wcb2.add_child(ar2)
	box.add_child(wcard)
	var back := UIK.btn(EcoUI.T("Volver al taller", "Back to workshop", "Zurück zur Werkstatt"), func(): des = null; _rebuild(), "sm"); back.name = "BackWorkshop"
	box.add_child(back)
	return box

static func save() -> Dictionary:
	if des == null: return {"ok": false, "msg": ""}
	var r := Workshop.save_design(des)
	if r.get("ok", false):
		des = null
		SaveManager.autosave()
		var msg: String = EcoUI.X(str(r.get("msg", "")))
		AppShell.toast(msg if msg != "" else EcoUI.T("Diseño guardado.", "Design saved.", "Entwurf gespeichert."), "ok")
		AppShell.refresh()
	else:
		AppShell.toast_result(r)
	return r
