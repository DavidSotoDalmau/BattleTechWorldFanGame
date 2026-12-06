class_name SolarisScreen
extends RefCounted
## Arenas de Solaris (43-solaris.js): clase y fama, elección de mech (propio o alquilado), apuesta propia, rivales del día (liga o exhibición),
## combate por el título y apuestas de espectador. El duelo lo monta el módulo battle (Hooks `ui:start_battle`, Solaris.arena_battle_spec).

static func open() -> SWC.Win:
	return SWC.win(SWC.T("Arenas de Solaris", "Solaris Arenas", "Solaris-Arenen"), func(win): _build(win), {"width": 1040})

static func _mname(k: String) -> String:
	return str(CityDeps.mechs_data()[k]["n"]) + " " + str(CityDeps.mechs_data()[k].get("v", ""))

static func _build(win: SWC.Win) -> void:
	var box := win.box
	var S := GameState.s
	var v := Solaris.arena_view()
	if S["loc"] != "solaris":
		box.add_child(UIK.label(SWC.T("Las arenas solo funcionan en Solaris.", "The arenas only run on Solaris.", "Die Arenen gibt es nur auf Solaris."), "Warn")); return
	var head := UIK.card(true); var hb := UIK.cbox(head)
	var hh := UIK.hbox(14)
	var hv := UIK.vbox(2); hv.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	hv.add_child(UIK.label("%s%s" % [UITr.t(str(v["cl_name"])), " ★" if v["champ"] else ""], "H2"))
	hv.add_child(UIK.label("%s %d · %s %d-%d · %s %d" % [SWC.T("Fama", "Fame", "Ruhm"), int(v["fame"]), SWC.T("Récord", "Record", "Bilanz"), int(v["w"]), int(v["l"]), SWC.T("Puntos", "Points", "Punkte"), int(v["pts"])], "Sub"))
	hh.add_child(hv); hb.add_child(hh)
	hb.add_child(UIK.bar(float(v["progress"]) / 100.0, 8))
	if v["next_pts"] != null: hb.add_child(UIK.label(SWC.T("Siguiente clase a los %d puntos.", "Next class at %d points.", "Nächste Klasse bei %d Punkten.") % int(v["next_pts"]), "Sub"))
	if v["sponsor"]: hb.add_child(UIK.label(SWC.T("Patrocinador: +%s C al mes.", "Sponsor: +%s C per month.", "Sponsor: +%s C pro Monat.") % SWC.fmt(v["sponsor_pay"]), "Ok"))
	box.add_child(head)
	# mech
	box.add_child(UIK.label(SWC.T("Tu mech en la arena", "Your arena mech", "Dein Arena-Mech"), "H3"))
	var items: Array = []
	for m in v["own"]: items.append([str(m["id"]), "%s · %s" % [RulesAdapter.mech_name(m), SWC.T("propio", "own", "eigen")]])
	for k in v["rent"]: items.append(["rent:" + str(k), "%s · %s %s C" % [_mname(str(k)), SWC.T("alquiler", "rental", "Miete"), SWC.fmt(Solaris.sol_rent_fee(str(k)))]])
	var cur: Variant = v["mech"]
	var sel_val := ""
	if cur != null: sel_val = ("rent:" + str(cur["key"])) if cur.has("rent") else str(cur["id"])
	if items.is_empty(): box.add_child(UIK.label(SWC.T("No tienes mechs propios con piloto aquí: alquila uno.", "You have no piloted mechs here: rent one.", "Du hast hier keine besetzten Mechs: miete einen."), "Warn"))
	else:
		var opt := UIK.option(items, sel_val, func(x): Solaris.set_mech(x); win.refresh()); opt.name = "MechPick"; box.add_child(opt)
	var br := UIK.hbox(10)
	br.add_child(UIK.label(SWC.T("Apuesta propia", "Own bet", "Eigene Wette"), "Sub"))
	var bets := [[0, "0"], [10000, "10.000"], [50000, "50.000"], [100000, "100.000"], [250000, "250.000"]]
	var bo := UIK.option(bets, int(v["bet"]), func(x): Solaris.set_bet(int(x)); win.refresh()); bo.name = "BetPick"; br.add_child(bo)
	br.add_child(UIK.label("C", "Sub"))
	box.add_child(br)
	# rivales
	box.add_child(UIK.label(SWC.T("Combates de hoy", "Today's fights", "Heutige Kämpfe"), "H3"))
	var i := 0
	for o in v["offers"]:
		var od: Dictionary = o; var idx := i; i += 1
		var opp: Dictionary = od["opp"]
		var card := UIK.card(); var cb := UIK.cbox(card)
		var h := UIK.hbox(12)
		var tv := UIK.vbox(0); tv.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		tv.add_child(UIK.label(str(opp["name"]), "Brass"))
		tv.add_child(UIK.label("%s · %s %d / %s %d · %s" % [_mname(str(opp["key"])), SWC.T("Art.", "Gun.", "Schieß."), int(opp["g"]), SWC.T("Pil.", "Pil.", "Pil."), int(opp["p"]), UITr.t(str(od["cl_name"]))], "Sub", true))
		h.add_child(tv)
		var bl := UIK.btn("%s · %s C" % [SWC.T("Liga", "League", "Liga"), SWC.fmt(od["purse"])], func(): start(idx, "liga", win), "smpri"); bl.name = "Fight_%d_liga" % idx; bl.tooltip_text = SWC.T("Inscripción %s C", "Entry fee %s C", "Startgebühr %s C") % SWC.fmt(od["fee"])
		var be := UIK.btn("%s · %s C" % [SWC.T("Exhibición", "Exhibition", "Schaukampf"), SWC.fmt(od["exh_purse"])], func(): start(idx, "exh", win), "sm"); be.name = "Fight_%d_exh" % idx
		h.add_child(bl); h.add_child(be); cb.add_child(h); box.add_child(card)
	if v["title"]:
		var tc := UIK.card(true); var tb := UIK.cbox(tc)
		tb.add_child(UIK.label(SWC.T("Combate por el título", "Title fight", "Titelkampf"), "H3"))
		var tbn := UIK.btn(SWC.T("Retar al campeón", "Challenge the champion", "Den Champion herausfordern"), func(): start(0, "title", win), "pri", "target"); tbn.name = "Fight_title"; tb.add_child(tbn)
		box.add_child(tc)
	# apuestas de espectador
	box.add_child(UIK.hsep())
	box.add_child(UIK.label(SWC.T("Apuestas en la arena", "Arena betting", "Arena-Wetten"), "H3"))
	var nb := Solaris.sol_bets()
	var bcard := UIK.card(); var bb := UIK.cbox(bcard)
	for side in ["A", "B"]:
		var f: Dictionary = nb[side]
		var odds: float = nb["odds_a"] if side == "A" else nb["odds_b"]
		var row := UIK.hbox(10)
		var l := UIK.label("%s · %s · ×%.2f" % [str(f["name"]), _mname(str(f["key"])), odds], ""); l.size_flags_horizontal = Control.SIZE_EXPAND_FILL; row.add_child(l)
		for amt in [10000, 50000]:
			var a: int = amt
			var s2: String = side
			var b := UIK.btn("%s %s" % [s2, SWC.fmt(a)], func():
				var r := Solaris.sol_bet(s2, a)
				if r.get("ok", false): AppShell.toast(UITr.t(str(r["text"])), "ok" if r["win"] else "bad"); SWC.save(); SWC.refresh_hub(); win.refresh(), "sm")
			b.name = "Bet_%s_%d" % [side, a]; b.disabled = bool(nb["done"]) or float(S["cb"]) < a
			row.add_child(b)
		bb.add_child(row)
	if nb["done"]: bb.add_child(UIK.label(SWC.T("Ya has apostado hoy.", "You already bet today.", "Du hast heute schon gewettet."), "Sub"))
	box.add_child(bcard)

static func start(i: int, ty: String, win: SWC.Win = null) -> Dictionary:
	var r := Solaris.sol_start(i, ty)
	if not r.get("ok", false):
		AppShell.toast(UITr.t(str(r.get("msg", ""))), "warn"); return r
	if win != null: win.close()
	SWC.save(); SWC.refresh_hub()
	if not bool(Hooks.first("ui:start_battle", [r.get("ids", [])])):
		AppShell.toast(SWC.T("Duelo inscrito. El combate no está enlazado aún.", "Duel entered. Combat is not linked yet.", "Duell angemeldet. Der Kampf ist noch nicht verknüpft."), "info")
	return r

static func section(ctx: Dictionary) -> Control:
	if GameState.s.get("loc") != "solaris": return null
	var card := UIK.card(); var cb := UIK.cbox(card)
	var left := UIK.vbox(2)
	left.add_child(UIK.label(SWC.T("Arenas de Solaris", "Solaris Arenas", "Solaris-Arenen"), "H3"))
	left.add_child(UIK.label(SWC.T("Combates de liga y exhibición, apuestas y fama.", "League and exhibition fights, betting and fame.", "Liga- und Schaukämpfe, Wetten und Ruhm."), "Sub", true))
	var b := UIK.btn(SWC.T("Entrar", "Enter", "Betreten"), func(): open(), "smpri", "target"); b.name = "OpenSolaris"
	cb.add_child(UIK.rowh(left, b))
	return card
