class_name ArmoryDialog
extends RefCounted
## Armería del equipo a pie: comprar armas y armaduras, equipar a cada piloto y comprar botiquines (LocalJobs.arm_*).

static func open() -> SWC.Win:
	LocalJobs.fc_mig()
	return SWC.win(SWC.T("Armería", "Armory", "Waffenkammer"), func(win): _build(win), {"width": 980})

static func _build(win: SWC.Win) -> void:
	var box := win.box
	var S := GameState.s
	box.add_child(UIK.label("%s: %s C" % [SWC.T("Fondos", "Funds", "Mittel"), SWC.fmt(S["cb"])], "Brass"))
	var inv: Dictionary = S["inv"]
	box.add_child(UIK.label(SWC.T("Tienda", "Shop", "Laden"), "H3"))
	var grid := GridContainer.new(); grid.columns = 2; grid.add_theme_constant_override("h_separation", 10); grid.add_theme_constant_override("v_separation", 8); grid.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	for cat in [LocalJobs.FW(), LocalJobs.FA()]:
		for id in cat:
			var it: Dictionary = cat[id]
			if int(it.get("c", 0)) <= 0: continue
			var card := UIK.card(); var cb := UIK.cbox(card)
			var h := UIK.hbox(8)
			var v := UIK.vbox(0); v.size_flags_horizontal = Control.SIZE_EXPAND_FILL
			v.add_child(UIK.label("%s%s" % [UITr.t(str(it["n"])), (" ×%d" % int(inv.get(id, 0))) if int(inv.get(id, 0)) > 0 else ""], "Brass"))
			v.add_child(UIK.label(UITr.t(str(it.get("d", ""))), "Sub", true))
			h.add_child(v)
			var iid: String = id
			var b := UIK.btn("%s C" % SWC.fmt(it["c"]), func(): if LocalJobs.arm_buy(iid): SWC.save(); SWC.refresh_hub(); win.refresh(), "smpri")
			b.name = "Buy_" + iid; b.disabled = float(S["cb"]) < float(it["c"]); h.add_child(b)
			cb.add_child(h); grid.add_child(card)
	box.add_child(grid)
	box.add_child(UIK.label(SWC.T("Equipo de la plantilla", "Squad equipment", "Ausrüstung der Mannschaft"), "H3"))
	for w in S["warriors"]:
		var wd: Dictionary = w
		var e := LocalJobs.eq_of(wd)
		var card := UIK.card(); var cb := UIK.cbox(card)
		cb.add_child(UIK.label(wd["name"], "Brass"))
		var row := UIK.flow(8)
		for slot in [["a", SWC.T("Arma", "Weapon", "Waffe"), LocalJobs.FW()], ["s", SWC.T("Secundaria", "Sidearm", "Zweitwaffe"), LocalJobs.FW()], ["ar", SWC.T("Armadura", "Armor", "Rüstung"), LocalJobs.FA()]]:
			var sl: String = slot[0]
			var opts: Array = [[e[sl], UITr.t(str(slot[2][e[sl]]["n"]))]]
			for id in slot[2]:
				if id != e[sl] and int(inv.get(id, 0)) > 0: opts.append([id, "%s (×%d)" % [UITr.t(str(slot[2][id]["n"])), int(inv[id])]])
			var o := UIK.option(opts, e[sl], func(v): if v != e[sl] and LocalJobs.arm_equip(wd, str(v), sl): SWC.save(); win.refresh())
			o.name = "Eq_%s_%s" % [str(wd["id"]), sl]
			row.add_child(UIK.label(str(slot[1]), "Sub")); row.add_child(o)
		var kb := UIK.btn(SWC.T("Botiquín +1 (%d/4) · %s C", "Medkit +1 (%d/4) · %s C", "Verbandskasten +1 (%d/4) · %s C") % [int(e["kit"]), SWC.fmt(LocalJobs.KITC())], func(): if LocalJobs.arm_kit(wd): SWC.save(); SWC.refresh_hub(); win.refresh(), "sm")
		kb.disabled = float(S["cb"]) < LocalJobs.KITC() or int(e["kit"]) >= 4
		row.add_child(kb); cb.add_child(row); box.add_child(card)
