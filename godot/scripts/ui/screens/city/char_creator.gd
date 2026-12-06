class_name CharCreator
extends RefCounted
## Creación del comandante (pantalla de 29-mw-fichas/40-carrera): cinco etapas de vida con sucesos al azar, 6 puntos de atributo, nombre e
## indicativo. En modo carrera termina eligiendo la oferta de unidad (Career.offers/start_career); si no, arranca la campaña elegida.
## Se abre con CharCreator.open(pack, name, custom, era, career) (hook `ui:new_campaign` / `ui:new_career` del menú).
static var ccp: Dictionary = {}
static var win: SWC.Win = null

static func open(pack: Variant, cname: String, custom: Variant, era: String, career := false) -> SWC.Win:
	ccp = Fichas.cc_new(pack, cname, custom, era, career)
	Fichas.cc_roll(ccp)
	win = SWC.win(SWC.T("Crea a tu comandante", "Create your commander", "Erschaffe deinen Kommandanten"), func(w): _build(w), {"width": 1180, "lock": false})
	return win

static func path_desc(p: Dictionary) -> String:
	var a: Array = []
	for k in p.get("at", {}): a.append("%s%d %s" % ["+" if int(p["at"][k]) > 0 else "", int(p["at"][k]), k])
	for k in p.get("sk", {}):
		var nm: String = str(Fichas.SKL().get(k, [k])[0])
		a.append("+%d %s" % [int(p["sk"][k]), UITr.t(nm).split(" (")[0]])
	if p.has("tr"): a.append(UITr.t(str(Fichas.TRAITS().get(p["tr"], {"n": p["tr"]})["n"])))
	return ", ".join(a)

static func _build(w: SWC.Win) -> void:
	var box := w.box
	var career: bool = bool(ccp.get("career", 0))
	var top := UIK.hbox(12)
	top.add_child(UIK.label(SWC.T("Nombre", "Name", "Name"), "Sub"))
	var ne := LineEdit.new(); ne.text = str(ccp["nm"]); ne.max_length = 24; ne.custom_minimum_size = Vector2(240, 0); ne.name = "CmdName"
	ne.text_changed.connect(func(t: String): ccp["nm"] = t.strip_edges() if t.strip_edges() != "" else ("Cadete" if career else "Comandante"))
	top.add_child(ne)
	top.add_child(UIK.label(SWC.T("Indicativo", "Callsign", "Rufzeichen"), "Sub"))
	var ce := LineEdit.new(); ce.text = str(ccp.get("call", "")); ce.max_length = 18; ce.custom_minimum_size = Vector2(200, 0); ce.name = "CmdCall"
	ce.text_changed.connect(func(t: String): ccp["call"] = t)
	top.add_child(ce)
	top.add_child(UIK.spacer())
	var rb := UIK.btn(SWC.T("Todo al azar", "Randomise all", "Alles zufällig"), func():
		for stg in Fichas.D()["STAGES"]:
			ccp["paths"][stg[0]] = Rng.rnd((Fichas.D()["PATHS"][stg[0]] as Array).size())
		Fichas.cc_roll(ccp); w.refresh(), "sm", "wait")
	rb.name = "RandomAll"; top.add_child(rb)
	box.add_child(top)
	var cols := HBoxContainer.new(); cols.add_theme_constant_override("separation", 22); cols.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	var left := UIK.vbox(8); left.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	for stg in Fichas.D()["STAGES"]:
		var key: String = stg[0]
		var card := UIK.card(); var cb := UIK.cbox(card)
		var items: Array = []
		var paths: Array = Fichas.D()["PATHS"][key]
		for i in paths.size(): items.append([i, "%s — %s" % [UITr.t(str(paths[i]["n"])), path_desc(paths[i])]])
		var h := UIK.hbox(10)
		var lab := UIK.label(UITr.t(str(stg[1])), "Brass"); lab.custom_minimum_size = Vector2(180, 0); h.add_child(lab)
		var o := UIK.option(items, int(ccp["paths"][key]), func(i): Fichas.cc_set_path(ccp, key, int(i)); _reroll_stage(key); w.refresh())
		o.name = "Path_" + key; o.size_flags_horizontal = Control.SIZE_EXPAND_FILL; h.add_child(o)
		cb.add_child(h)
		var e: Variant = ccp["ev"].get(key)
		if e != null:
			var evt: Dictionary = Fichas.D()["EVT"][str(int(e["roll"]))]
			var eff := ""
			if evt.has("sk"): eff = " (+1 %s)" % UITr.t(str(Fichas.SKL()[e["sk"]][0])).split(" (")[0]
			cb.add_child(UIK.label("%s %d: %s%s" % [SWC.T("Suceso", "Event", "Ereignis"), int(e["roll"]), UITr.t(str(evt["t"])), eff], "Sub", true))
		left.add_child(card)
	cols.add_child(left)
	# vista previa y atributos
	var ch := Fichas.cc_char(ccp)
	var right := UIK.vbox(8); right.custom_minimum_size = Vector2(340, 0)
	var pc := UIK.card(true); var pb := UIK.cbox(pc)
	var hd := UIK.hbox(12); hd.add_child(SheetDialog.portrait(str(ccp["nm"]), 84))
	var hv := UIK.vbox(2)
	hv.add_child(UIK.label(str(ccp["nm"]), "H3"))
	hv.add_child(UIK.label("%s %d · %s %d · %s %d" % [SWC.T("Art.", "Gun.", "Schieß."), int(ch["g"]), SWC.T("Pil.", "Pil.", "Pil."), int(ch["p"]), SWC.T("Suerte", "Edge", "Glück"), int(ch["edge"])], "Sub"))
	hd.add_child(hv); pb.add_child(hd)
	pb.add_child(UIK.label("%s: %d" % [SWC.T("Puntos por repartir", "Points to spend", "Punkte zu verteilen"), Fichas.cc_points_left(ccp)], "Brass"))
	for pair in Fichas.ATTR():
		var a: String = pair[0]
		var row := UIK.hbox(6)
		var nl := UIK.label("%s (%s)" % [UITr.t(str(pair[1])), a], "Sub"); nl.size_flags_horizontal = Control.SIZE_EXPAND_FILL; row.add_child(nl)
		var minus := UIK.btn("−", func(): Fichas.cc_add_attr(ccp, a, -1); w.refresh(), "sm"); minus.name = "AttrMinus_" + a; minus.disabled = int(ccp["add"][a]) <= 0
		row.add_child(minus)
		row.add_child(UIK.label(str(ch["at"][a]), "Brass"))
		var plus := UIK.btn("+", func(): Fichas.cc_add_attr(ccp, a, 1); w.refresh(), "sm"); plus.name = "AttrPlus_" + a; plus.disabled = Fichas.cc_points_left(ccp) <= 0 or int(ch["at"][a]) >= 10
		row.add_child(plus); pb.add_child(row)
	var sk := UIK.flow(4)
	for k in ch["sk"]: sk.add_child(UIK.chip("%s %d" % [UITr.t(str(Fichas.SKL()[k][0])).split(" (")[0], int(ch["sk"][k])]))
	pb.add_child(sk)
	right.add_child(pc)
	var go := UIK.btn(SWC.T("Elegir unidad", "Choose a unit", "Einheit wählen") if career else SWC.T("Comenzar campaña", "Start campaign", "Kampagne beginnen"), func(): finish(w), "pri", "check"); go.name = "CcGo"
	right.add_child(go)
	cols.add_child(right)
	box.add_child(cols)

static func _reroll_stage(key: String) -> void:
	var roll := Rng.r2()
	ccp["ev"][key] = {"roll": roll, "dice": Rng.last_dice.duplicate(), "sk": Rng.pick(Fichas.skeys())}

## cc_go: arranca la campaña o, en modo carrera, muestra las ofertas de unidad
static func finish(w: SWC.Win) -> Dictionary:
	var r := Fichas.cc_go(ccp)
	if r.get("career", false):
		w.close()
		offers_dialog(r["offers"], r["ch"], str(ccp["era"]))
	elif r.get("started", false):
		w.close(); _enter_hub()
	else:
		AppShell.toast(SWC.T("No se pudo crear la campaña.", "Could not create the campaign.", "Kampagne konnte nicht erstellt werden."), "bad")
	return r

static func _enter_hub() -> void:
	SaveManager.autosave()
	if AppShell.instance: AppShell.instance.show_hub("company")

static func offers_dialog(offers: Array, ch: Dictionary, era: String) -> SWC.Win:
	return SWC.win(SWC.T("Elige tu unidad", "Choose your unit", "Wähle deine Einheit"), func(w):
		w.box.add_child(UIK.label(SWC.T("Entras como cadete: solo mandas tu mech hasta tu primer ascenso. Ahorra para independizarte.", "You join as a cadet: you only command your own mech until your first promotion. Save up to go independent.", "Du trittst als Kadett ein: bis zur ersten Beförderung befehligst du nur deinen Mech. Spare, um dich selbstständig zu machen."), "Sub", true))
		for o in offers:
			var od: Dictionary = o
			var card := UIK.card(); var cb := UIK.cbox(card)
			var hh := UIK.hbox(10)
			var t := UIK.label(UITr.t(str(od["emp"])), "H3"); t.size_flags_horizontal = Control.SIZE_EXPAND_FILL; hh.add_child(t)
			hh.add_child(UIK.chip("%s C/mes" % SWC.fmt(od["sal"]), UITheme.BRASS)); hh.add_child(UIK.chip("%d %% %s" % [roundi(float(od["share"]) * 100.0), SWC.T("del pago", "of pay", "der Bezahlung")]))
			cb.add_child(hh)
			cb.add_child(UIK.label(UITr.t(Career.kind_text(str(od["k"]))), "Sub", true))
			var fl := UIK.flow(6)
			for k in od["mechs"]: fl.add_child(UIK.chip(str(CityDeps.mechs_data()[k]["n"]) + " " + str(CityDeps.mechs_data()[k].get("v", ""))))
			cb.add_child(fl)
			var b := UIK.btn(SWC.T("Firmar", "Sign", "Unterschreiben"), func():
				var r := Career.start_career(od, ch, era)
				if r.get("ok", false): w.close(); _enter_hub()
				else: AppShell.toast(SWC.T("No se pudo firmar.", "Could not sign.", "Unterschrift fehlgeschlagen."), "bad"), "smpri")
			b.name = "Sign_" + str(od["k"]); cb.add_child(b); w.box.add_child(card), {"width": 900, "lock": true})
