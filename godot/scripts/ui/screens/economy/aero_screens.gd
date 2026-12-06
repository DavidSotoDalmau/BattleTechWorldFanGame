class_name EAero
extends RefCounted
## Misiones aéreas (AeroTech): tarjeta en Contratos, lista de misiones, elección de escuadrilla y arranque del combate (AeroBattle).
static var sq: Dictionary = {}   ## {jid, ids}

const AK_NAMES := {
	"cap": ["Patrulla de superioridad aérea", "Air superiority patrol", "Luftüberlegenheitspatrouille"],
	"esc": ["Escolta de convoy", "Convoy escort", "Konvoi-Eskorte"],
	"int": ["Interdicción de DropShip", "DropShip interdiction", "DropShip-Abfangeinsatz"],
	"gnd": ["Ataque a tierra", "Ground attack", "Bodenangriff"]}

static func ak_name(k: String) -> String:
	var a: Array = AK_NAMES[k]; return EcoUI.T(a[0], a[1], a[2])

static func diff_name(df: int) -> String:
	var a: Array = [["Rutina", "Routine", "Routine"], ["Peligroso", "Dangerous", "Gefährlich"], ["Muy peligroso", "Very dangerous", "Sehr gefährlich"], ["Letal", "Deadly", "Tödlich"]][df]
	return EcoUI.T(a[0], a[1], a[2])

static func job_desc(j: Dictionary) -> String:
	var sy := EcoWorld.sys_name(EcoUI.st()["loc"]); var cl := str(j["cl"])
	match j["k"]:
		"cap": return EcoUI.T("%s paga por despejar de cazas hostiles el espacio sobre %s. Habrá cazas piratas o de un rival.", "%s pays to clear hostile fighters from the space above %s. Expect pirate or rival fighters.", "%s zahlt dafür, den Raum über %s von feindlichen Jägern zu säubern. Es gibt Piraten- oder Rivalenjäger.") % [cl, sy]
		"esc": return EcoUI.T("Un convoy de %s debe llegar al punto de salto en %s. Protege la nave de carga de los asaltantes.", "A %s convoy must reach the jump point at %s. Protect the freighter from raiders.", "Ein Konvoi von %s muss den Sprungpunkt bei %s erreichen. Schütze das Frachtschiff vor Angreifern.") % [cl, sy]
		"int": return EcoUI.T("Un DropShip hostil opera cerca de %s. Destrúyelo: tiene baterías de defensa y cazas de escolta.", "A hostile DropShip operates near %s. Destroy it: it has defensive batteries and escort fighters.", "Ein feindliches DropShip operiert nahe %s. Zerstöre es: Es hat Abwehrbatterien und Begleitjäger.") % sy
	return EcoUI.T("Fuerzas hostiles ocupan una zona de %s. Destruye al menos el 60 %% de sus vehículos; hay defensa antiaérea. Usa las bombas.", "Hostile forces hold an area of %s. Destroy at least 60 %% of their vehicles; there is anti-air defense. Use your bombs.", "Feindliche Kräfte halten ein Gebiet von %s. Zerstöre mindestens 60 %% ihrer Fahrzeuge; es gibt Flugabwehr. Setze deine Bomben ein.") % sy

static func ready_count() -> int:
	var n := 0
	for a in Aero.list(): if Aero.flyable(a): n += 1
	return n

## Tarjeta de Contratos
static func card(ctx: Dictionary) -> Control:
	var s: Dictionary = ctx["state"]
	var L := Aero.jobs_ensure()
	var best := 0
	for j in L: best = maxi(best, int(j["rew"]))
	var c := UIK.card(); var cb := UIK.cbox(c); c.name = "AeroCard"
	var t := UIK.vbox(2)
	t.add_child(UIK.label(EcoUI.T("Misiones aéreas · AeroTech", "Air missions · AeroTech", "Luftmissionen · AeroTech"), "H3"))
	t.add_child(UIK.label(EcoUI.T("%d oferta(s) en %s · hasta %s · %d caza(s) listo(s). Combate aeroespacial por turnos.", "%d offer(s) at %s · up to %s · %d fighter(s) ready. Turn-based aerospace combat.", "%d Angebot(e) bei %s · bis zu %s · %d Jäger bereit. Rundenbasierter Luft- und Raumkampf.") % [L.size(), EcoWorld.sys_name(s["loc"]), EcoUI.C(best), ready_count()], "Sub", true))
	var row := UIK.hbox(8)
	var b := UIK.btn(EcoUI.T("Ver misiones", "View missions", "Missionen ansehen"), func(): jobs_modal(), "smpri", "jet"); b.name = "AeroView"
	row.add_child(b)
	cb.add_child(t); cb.add_child(row)
	return c

static func jobs_modal() -> ModalWindow:
	return EcoUI.live_modal(EcoUI.T("Misiones aéreas en %s", "Air missions at %s", "Luftmissionen bei %s") % EcoWorld.sys_name(EcoUI.st()["loc"]), func(m): return _jobs_body(m), {"width": 900})

static func _jobs_body(m: ModalWindow) -> Control:
	var L := Aero.jobs_ensure(); var ready := ready_count()
	var box := UIK.vbox(10); box.name = "AeroJobs"
	box.add_child(EcoUI.note(EcoUI.T("Cada misión lleva 1 día. Cobras al cumplirla. Los cazas dañados se reparan en el hangar y las bombas gastadas cuestan 4.000 C cada una.", "Each mission takes 1 day. You are paid on completion. Damaged fighters are repaired in the hangar and spent bombs cost 4,000 C each.", "Jeder Einsatz dauert 1 Tag. Bezahlt wird bei Erfüllung. Beschädigte Jäger werden im Hangar repariert; verbrauchte Bomben kosten je 4.000 C.")))
	for j in L:
		var c := UIK.card(); var cb := UIK.cbox(c); c.name = "AJob_%d" % int(j["id"])
		var h := UIK.hbox(12)
		var v := UIK.vbox(2); v.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		v.add_child(UIK.label(ak_name(j["k"]), "H3")); v.add_child(UIK.label(EcoUI.T("Cliente: %s", "Client: %s", "Kunde: %s") % j["cl"], "Sub"))
		h.add_child(v)
		var r := UIK.vbox(2); r.add_child(UIK.chip(diff_name(int(j["df"])))); r.add_child(UIK.label(EcoUI.C(j["rew"]), "Brass"))
		h.add_child(r); cb.add_child(h)
		cb.add_child(UIK.label(job_desc(j), "Sub", true))
		var ab := UIK.btn(EcoUI.T("Aceptar", "Accept", "Annehmen"), func(): accept(j["id"]), "smpri"); ab.name = "Accept"; ab.disabled = ready == 0
		cb.add_child(ab); box.add_child(c)
	if L.is_empty(): box.add_child(EcoUI.empty_card(EcoUI.T("No hay ofertas ahora mismo.", "No offers right now.", "Derzeit keine Angebote.")))
	if ready == 0: box.add_child(UIK.label(EcoUI.T("Necesitas al menos un caza con piloto y en condiciones de volar (compra uno en el Mercado).", "You need at least one fighter with a pilot in flying condition (buy one at the Market).", "Du brauchst mindestens einen flugfähigen Jäger mit Piloten (kaufe einen auf dem Markt)."), "Bad", true))
	var nb := UIK.btn(EcoUI.T("Buscar más (1 día)", "Look for more (1 day)", "Mehr suchen (1 Tag)"), func():
		Company.add_days(1); Aero.job_gen(); Eco.save(); EcoUI.done({"ok": true, "msg": ""}, m), "sm"); nb.name = "AeroMore"
	box.add_child(nb)
	return box

static func accept(jid) -> void:
	var s := EcoUI.st()
	var ok: Array = Aero.list().filter(func(a): return Aero.flyable(a))
	ok.sort_custom(func(a, b): return Aero.cond(a) > Aero.cond(b))
	sq = {"jid": jid, "ids": ok.slice(0, mini(4, ok.size())).map(func(a): return a["id"])}
	AppShell.close_modals()
	squad_modal()

static func squad_modal() -> ModalWindow:
	var j = null
	for x in EcoUI.st()["ajobs"]["list"]: if x["id"] == sq.get("jid"): j = x
	if j == null: return null
	return EcoUI.live_modal(ak_name(j["k"]), func(m): return _squad_body(m, j), {"width": 820, "lock": false})

static func _squad_body(m: ModalWindow, j: Dictionary) -> Control:
	var box := UIK.vbox(10); box.name = "AeroSquad"
	box.add_child(EcoUI.note(job_desc(j)))
	box.add_child(EcoUI.note(EcoUI.T("Dificultad: %s · envía de 1 a 4 cazas.", "Difficulty: %s · send 1 to 4 fighters.", "Schwierigkeit: %s · sende 1 bis 4 Jäger.") % diff_name(int(j["df"]))))
	box.add_child(UIK.label(EcoUI.T("Escuadrilla", "Squadron", "Staffel"), "H3"))
	for a in Aero.list():
		var d: Dictionary = Aero.AFT()[a["key"]]; var on: bool = sq["ids"].has(a["id"]); var ok := Aero.flyable(a); var p = a.get("pil")
		var c := UIK.card(); var cb := UIK.cbox(c); c.name = "Squad_%d" % int(a["id"])
		var v := UIK.vbox(2); v.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		var tl := UIK.hbox(8); tl.add_child(UIK.label(str(d["n"]), "H3")); tl.add_child(UIK.label(str(d["v"]), "Sub")); v.add_child(tl)
		v.add_child(UIK.label("%s · %s %d %%" % [(EcoUI.T("%s · artillería %d · pilotaje %d", "%s · gunnery %d · piloting %d", "%s · Schießen %d · Fliegen %d") % [p["name"], int(p["g"]), int(p["p"])]) if p != null else EcoUI.T("sin piloto", "no pilot", "kein Pilot"), EcoUI.T("estado", "condition", "Zustand"), roundi(Aero.cond(a) * 100.0)], "Sub", true))
		var b := UIK.btn(EcoUI.T("En la escuadrilla", "In the squadron", "In der Staffel") if (ok and on) else (EcoUI.T("Enviar", "Send", "Senden") if ok else EcoUI.T("No disponible", "Unavailable", "Nicht verfügbar")), func():
			if sq["ids"].has(a["id"]): sq["ids"].erase(a["id"])
			elif sq["ids"].size() < 4: sq["ids"].append(a["id"])
			EcoUI.refill(m), "smpri" if on else "sm"); b.name = "Toggle"; b.disabled = not ok
		cb.add_child(UIK.rowh(v, b)); box.add_child(c)
	var br := UIK.hbox(10)
	var back := UIK.btn(EcoUI.T("Volver", "Back", "Zurück"), func(): AppShell.close_modals(); jobs_modal(), "sm"); back.name = "SquadBack"
	var go := UIK.btn(EcoUI.T("Despegar", "Launch", "Starten"), func(): launch(), "pri"); go.name = "Launch"; go.disabled = sq["ids"].is_empty()
	br.add_child(back); br.add_child(go); box.add_child(br)
	return box

static func launch() -> bool:
	if sq.is_empty() or sq["ids"].is_empty(): return false
	AppShell.close_modals()
	if not Aero.start(sq["jid"], sq["ids"].duplicate()): return false
	AeroBattle.open()
	return true
