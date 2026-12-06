class_name ERaids
extends RefCounted
## Incursiones en la ciudad (33-incursiones.js): tarjeta de alerta en Compañía/Contratos, aviso de alarma, pantalla del mapa urbano
## (RaidScreen), ventana de cada punto de destino y informes finales.
const RKN := {"hg": ["Hangar", "Hangar", "Hangar"], "ds": ["DropShip", "DropShip", "DropShip"], "cc": ["Centro de control", "Control center", "Kontrollzentrum"]}
const RKD := {"hg": ["Pilotas tus mechs en tierra (hasta 2).", "You pilot your mechs on the ground (up to 2).", "Du steuerst deine Mechs am Boden (bis zu 2)."], "ds": ["Despliegas tu lanza completa (hasta 4 mechs).", "You deploy your whole lance (up to 4 mechs).", "Du setzt deine ganze Lanze ein (bis zu 4 Mechs)."], "cc": ["Desplegas tus tropas CityTech (hasta 4).", "You deploy your CityTech troops (up to 4).", "Du setzt deine CityTech-Truppen ein (bis zu 4)."]}
const RKC := {"hg": Color("d2b25f"), "ds": Color("5d9be0"), "cc": Color("b07ad6")}

static func door_name(k: String) -> String:
	var a: Array = RKN[k]; return EcoUI.T(a[0], a[1], a[2])

static func door_desc(k: String) -> String:
	var a: Array = RKD[k]; return EcoUI.T(a[0], a[1], a[2])

static func name_of(R: Dictionary) -> String:
	if R["kind"] == "pir": return EcoUI.T("Incursión pirata en %s", "Pirate raid on %s", "Piratenüberfall auf %s") % EcoWorld.sys_name(R["sys"])
	return EcoUI.T("Ofensiva de %s en %s", "Offensive by %s on %s", "Offensive von %s auf %s") % [EcoWorld.fac_name(R["foe"]), EcoWorld.sys_name(R["sys"])]

static func active(s: Dictionary) -> bool:
	return s.get("raid") != null and s["raid"]["sys"] == s["loc"]

## Tarjeta de alerta (Compañía y Contratos); null si no hay incursión aquí
static func card(ctx: Dictionary) -> Control:
	var s: Dictionary = ctx["state"]
	if not active(s): return null
	var R: Dictionary = s["raid"]
	var left := maxi(0, int(R["exp"]) - int(s["day"])) + 1
	var c := UIK.card(true); var cb := UIK.cbox(c); c.name = "RaidCard"
	cb.add_child(UIK.label("⚠ " + name_of(R), "H3"))
	cb.add_child(UIK.label(EcoUI.T("Intensidad: %s · quedan %d día(s). Cruza la ciudad hasta el hangar, tu DropShip o el centro de control.", "Intensity: %s · %d day(s) left. Cross the city to the hangar, your DropShip or the control center.", "Intensität: %s · noch %d Tag(e). Durchquere die Stadt bis zum Hangar, deinem DropShip oder dem Kontrollzentrum.") % [EAero.diff_name(int(R["df"])), left], "Warn", true))
	var row := UIK.hbox(8)
	var go := UIK.btn(EcoUI.T("Acudir", "Respond", "Eingreifen"), func(): go_out(), "smpri"); go.name = "RaidGo"
	var ig := UIK.btn(EcoUI.T("Ignorar", "Ignore", "Ignorieren"), func(): EcoUI.confirm(EcoUI.T("Ignorar la incursión", "Ignore the raid", "Überfall ignorieren"), EcoUI.T("La ciudad sufrirá pérdidas y tu reputación bajará.", "The city will suffer losses and your reputation will drop.", "Die Stadt erleidet Verluste und dein Ansehen sinkt."), func(): Raids.ignore(); EcoUI.done({"ok": true, "msg": ""})), "sm"); ig.name = "RaidIgnore"
	row.add_child(go); row.add_child(ig); cb.add_child(row)
	return c

static func go_out() -> void:
	var r := Raids.start()
	if not r.get("ok", false):
		AppShell.toast_result(r)
		return
	AppShell.close_modals()
	RaidScreen.open()

## Alarma al llegar a la pestaña (una sola vez por incursión)
static func alert() -> void:
	var s := EcoUI.st()
	if not active(s) or s["raid"].get("seen", false) or AppShell.top_modal() != null: return
	var R: Dictionary = s["raid"]
	Raids.mark_seen()
	var box := UIK.vbox(10)
	box.add_child(UIK.label(EcoUI.T("Piratas han irrumpido en la ciudad.", "Pirates have broken into the city.", "Piraten sind in die Stadt eingedrungen.") if R["kind"] == "pir" else EcoUI.T("%s ha lanzado una ofensiva sobre la ciudad.", "%s has launched an offensive on the city.", "%s hat eine Offensive auf die Stadt gestartet.") % EcoWorld.fac_name(R["foe"]), "", true))
	box.add_child(EcoUI.note(EcoUI.T("Tienes unos días para responder. Cruza la ciudad a pie, esquivando patrullas, hasta uno de tres puntos: el hangar (pilotas tus mechs), tu DropShip (despliegas tu lanza) o el centro de control (despliegas tu apoyo CityTech). Alguna calle puede estar cortada.", "You have a few days to respond. Cross the city on foot, dodging patrols, to one of three points: the hangar (you pilot your mechs), your DropShip (you deploy your lance) or the control center (you deploy your CityTech support). Some streets may be blocked.", "Du hast einige Tage, um zu reagieren. Durchquere die Stadt zu Fuß und weiche Patrouillen aus bis zu einem von drei Punkten: dem Hangar (du steuerst deine Mechs), deinem DropShip (du setzt deine Lanze ein) oder dem Kontrollzentrum (du setzt deine CityTech-Unterstützung ein). Manche Straße kann gesperrt sein.")))
	AppShell.open_modal(EcoUI.T("¡Alarma en %s!", "Alarm at %s!", "Alarm bei %s!") % EcoWorld.sys_name(R["sys"]), box, {"width": 800, "buttons": [
		{"text": EcoUI.T("Acudir", "Respond", "Eingreifen"), "kind": "pri", "cb": func(): go_out()},
		{"text": EcoUI.T("Más tarde", "Later", "Später"), "cb": Callable()}]})

## Informe final de la incursión (Raids.last_end o el dado)
static func end_report(rep: Dictionary) -> void:
	if rep.is_empty(): CombatFrame.back_to_hub("company"); return
	var box := UIK.vbox(8)
	if str(rep.get("text", "")) != "": box.add_child(UIK.rich(EcoUI.X(str(rep["text"]))))
	box.add_child(EcoUI.lines_box(rep.get("lines", [])))
	AppShell.open_modal(EcoUI.X(str(rep.get("title", ""))), box, {"lock": true, "width": 800, "buttons": [{"text": EcoUI.T("Aceptar", "OK", "OK"), "kind": "pri", "cb": func(): CombatFrame.back_to_hub("company")}]})

## Tras un combate a pie: city debe llamar a esto (o emitir fc:finish con la incursión registrada antes que Raids).
static func foot_finish(res: String, why, fc: Dictionary) -> void:
	var r := Raids.foot_end(res, why, fc)
	if r.get("continues", false):
		var box := EcoUI.lines_box(r.get("lines", []))
		if r.get("lines", []).is_empty(): box = UIK.label(EcoUI.T("Sales sin un rasguño.", "You walk away unscathed.", "Du kommst unversehrt davon."), "", true)
		AppShell.open_modal(EcoUI.T("Patrulla neutralizada", "Patrol neutralized", "Patrouille ausgeschaltet"), box, {"lock": true, "width": 760, "buttons": [{"text": EcoUI.T("Seguir ▶", "Continue ▶", "Weiter ▶"), "kind": "pri", "cb": func(): RaidScreen.resume_after_fight()}]})
	else:
		end_report(Raids.last_end)

# ------------------------------------------------------------------------------------------------ punto de destino
static func door_modal(k: String) -> ModalWindow:
	var info := Raids.door_info(k)
	var box := UIK.vbox(8); box.name = "RaidDoor"
	box.add_child(UIK.label(door_desc(k), "", true))
	if k == "cc":
		for u in info["sup"]:
			var d := Support.def(u)
			var c := UIK.card(); UIK.cbox(c).add_child(UIK.label("%s %s" % [d["n"], d["v"]])); box.add_child(c)
		if not info["can"]: box.add_child(EcoUI.note(EcoUI.T("No tienes tropas CityTech. Solo puedes coordinar a la milicia local (resultado por dados, pago reducido).", "You have no CityTech troops. You can only coordinate the local militia (dice result, reduced pay).", "Du hast keine CityTech-Truppen. Du kannst nur die lokale Miliz koordinieren (Würfelergebnis, reduzierte Bezahlung).")))
	else:
		for m in info["mechs"]:
			var w = null
			for x in EcoUI.st()["warriors"]: if x["id"] == m.get("pilot"): w = x
			var c := UIK.card(); var cb := UIK.cbox(c)
			cb.add_child(UIK.label(EcoRules.mech_name(m), "H3"))
			cb.add_child(UIK.label("%s · %d %%" % [w["name"] if w != null else "?", roundi(EcoRules.st_hp(m["st"], m["key"]) * 100.0)], "Sub"))
			box.add_child(c)
		if not info["can"]: box.add_child(EcoUI.note(EcoUI.T("No hay mechs listos aquí.", "No mechs are ready here.", "Hier sind keine Mechs bereit.")))
	var btns: Array = []
	if info["can"]: btns.append({"text": EcoUI.T("Desplegar", "Deploy", "Einsetzen"), "kind": "pri", "cb": func(): deploy(k)})
	elif k == "cc": btns.append({"text": EcoUI.T("Coordinar la milicia", "Coordinate the militia", "Miliz koordinieren"), "kind": "pri", "cb": func(): militia()})
	btns.append({"text": EcoUI.T("Seguir moviéndome", "Keep moving", "Weiterziehen"), "cb": Callable()})
	return AppShell.open_modal(door_name(k), box, {"width": 760, "buttons": btns})

static func deploy(k: String) -> void:
	var r: Variant = Raids.raid_battle(k)
	if not r:
		AppShell.toast(EcoUI.T("El módulo de combate aún no está enlazado (raid:build_battle).", "The battle module is not linked yet (raid:build_battle).", "Das Kampfmodul ist noch nicht verknüpft (raid:build_battle)."), "warn")

static func militia() -> void:
	var r := Raids.militia()
	SaveManager.autosave()
	if r["win"]:
		var box := UIK.rich("[color=#5fb383]%s[/color] %s" % [EcoUI.T("La milicia local, bien coordinada, rechaza el ataque.", "The local militia, well coordinated, repels the attack.", "Die gut koordinierte lokale Miliz schlägt den Angriff zurück."), EcoUI.T("Cobras %s.", "You collect %s.", "Du erhältst %s.") % EcoUI.C(r["pay"])])
		AppShell.open_modal(EcoUI.T("Centro de control", "Control center", "Kontrollzentrum"), box, {"lock": true, "buttons": [{"text": EcoUI.T("Aceptar", "OK", "OK"), "kind": "pri", "cb": func(): CombatFrame.back_to_hub("company")}]})
	else:
		end_report(Raids.last_end)
