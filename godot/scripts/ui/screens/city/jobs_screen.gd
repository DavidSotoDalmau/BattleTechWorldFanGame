class_name JobsScreen
extends RefCounted
## Trabajos locales (30-trabajos-locales.js): tablón del sistema, elección del equipo a pie (hasta 3), armería y arranque del combate a pie
## (FootCombat). Al terminar muestra el resultado (LocalJobs.last_result).
static var squad: Dictionary = {}
static var main_win: SWC.Win = null

static func open() -> SWC.Win:
	LocalJobs.fc_mig()
	squad = {}
	main_win = SWC.win(SWC.T("Trabajos locales", "Local jobs", "Lokale Jobs"), func(win): _build(win), {"width": 1000})
	return main_win

static func _kind_name(k: String) -> String:
	return UITr.t(str(LocalJobs.JK()[k]["n"]))

static func _dn(df: int) -> String:
	var d: Array = Fichas.D()["DIFF"]
	return UITr.t(str(d[clampi(df, 0, d.size() - 1)]["n"]))

static func _build(win: SWC.Win) -> void:
	var box := win.box
	if LocalJobs.fc != null:
		box.add_child(UIK.label(SWC.T("Hay un trabajo en curso.", "A job is in progress.", "Ein Job läuft."), "Warn"))
		var rb := UIK.btn(SWC.T("Volver al combate", "Back to the fight", "Zurück zum Kampf"), func(): FootCombat.open(), "pri"); rb.name = "ResumeFight"; box.add_child(rb)
		return
	if not squad.is_empty() and squad.get("job") != null:
		_build_squad(win); return
	var jobs := LocalJobs.jobs_ensure()
	if not LocalJobs.can_work():
		box.add_child(UIK.label(SWC.T("Tu comandante está demasiado herido para trabajar a pie.", "Your commander is too wounded to work on foot.", "Dein Kommandant ist zu verwundet für Einsätze zu Fuß."), "Bad", true))
	var top := UIK.hbox(10)
	top.add_child(UIK.label(SWC.T("Encargos en %s", "Jobs at %s", "Aufträge auf %s") % WorldAdapter.sys_name(str(GameState.s["loc"])), "H3"))
	top.add_child(UIK.spacer())
	var ab := UIK.btn(SWC.T("Armería", "Armory", "Waffenkammer"), func(): ArmoryDialog.open(), "sm", "target"); ab.name = "ArmoryBtn"; top.add_child(ab)
	var sb := UIK.btn(SWC.T("Buscar más (1 día)", "Look for more (1 day)", "Mehr suchen (1 Tag)"), func(): LocalJobs.job_new_search(); SWC.save(); SWC.refresh_hub(); win.refresh(), "sm", "search"); sb.name = "SearchJobs"; top.add_child(sb)
	box.add_child(top)
	if jobs.is_empty(): box.add_child(UIK.label(SWC.T("No hay encargos.", "No jobs.", "Keine Aufträge."), "Sub"))
	for j in jobs:
		var jd: Dictionary = j
		var card := UIK.card(); var cb := UIK.cbox(card)
		var h := UIK.hbox(10)
		var t := UIK.label(_kind_name(str(jd["k"])), "H3"); t.size_flags_horizontal = Control.SIZE_EXPAND_FILL; h.add_child(t)
		h.add_child(UIK.chip(_dn(int(jd["df"]))))
		h.add_child(UIK.chip("%s C" % SWC.fmt(jd["rew"]), UITheme.BRASS))
		h.add_child(UIK.chip(SWC.T("%d día(s)", "%d day(s)", "%d Tag(e)") % int(jd["days"])))
		cb.add_child(h)
		cb.add_child(SWC.rich(LocalJobs.job_desc(jd)))
		var go := UIK.btn(SWC.T("Preparar equipo", "Prepare squad", "Team zusammenstellen"), func(): squad = LocalJobs.squad_new(jd["id"]); squad["job"] = jd; win.refresh(), "smpri", "pe")
		go.name = "Job_%s" % str(jd["id"]); go.disabled = not LocalJobs.can_work()
		cb.add_child(go); box.add_child(card)

static func _build_squad(win: SWC.Win) -> void:
	var box := win.box
	var j: Dictionary = squad["job"]
	box.add_child(UIK.label("%s · %s" % [_kind_name(str(j["k"])), _dn(int(j["df"]))], "H3"))
	box.add_child(SWC.rich(LocalJobs.job_desc(j)))
	box.add_child(UIK.label(SWC.T("Elige a quién enviar (máx. 3, recomendado %d). Los heridos y los caídos no cuentan; los PNJ pueden morir.", "Choose who to send (max 3, recommended %d). Wounded pilots count less; NPCs can die.", "Wähle, wen du schickst (max. 3, empfohlen %d). NPCs können sterben.") % LocalJobs.squad_recommended(j), "Sub", true))
	for w in GameState.s["warriors"]:
		var wd: Dictionary = w
		var on: bool = wd["id"] in squad["ids"]
		var card := UIK.card(on); var cb := UIK.cbox(card)
		var h := UIK.hbox(12); h.add_child(SheetDialog.portrait(wd["name"], 56))
		var v := UIK.vbox(0); v.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		v.add_child(UIK.label(wd["name"] + (" ★" if wd.get("pc", false) else ""), "Brass"))
		v.add_child(UIK.label("%s · %s" % [LocalJobs.eq_line(wd), (SWC.T("%d herida(s)", "%d wound(s)", "%d Verwundung(en)") % int(wd["w"])) if int(wd.get("w", 0)) > 0 else SWC.T("sano", "healthy", "gesund")], "Sub", true))
		h.add_child(v)
		var b := UIK.btn(SWC.T("En el equipo", "In squad", "Im Team") if on else SWC.T("Reserva", "Reserve", "Reserve"), func(): LocalJobs.squad_toggle(squad, wd["id"]); win.refresh(), "smpri" if on else "sm")
		b.name = "Pick_%s" % str(wd["id"]); b.disabled = wd.get("pc", false) or int(wd.get("w", 0)) >= 4
		h.add_child(b); cb.add_child(h); box.add_child(card)
	var row := UIK.hbox(10); row.alignment = BoxContainer.ALIGNMENT_END
	row.add_child(UIK.btn(SWC.T("Armería", "Armory", "Waffenkammer"), func(): ArmoryDialog.open(), "sm"))
	row.add_child(UIK.btn(SWC.T("Atrás", "Back", "Zurück"), func(): squad = {}; win.refresh(), ""))
	var go := UIK.btn(SWC.T("Comenzar el trabajo", "Start the job", "Job beginnen"), func(): start(squad["job"], squad["ids"].duplicate(), win), "pri", "target"); go.name = "StartJob"
	row.add_child(go); box.add_child(row)

static func start(job: Dictionary, ids: Array, win: SWC.Win = null) -> bool:
	if ids.is_empty(): return false
	LocalJobs.fc_start(job, ids)
	if win != null: win.close()
	squad = {}
	if LocalJobs.fc != null: FootCombat.open()
	return LocalJobs.fc != null

## Resultado final (LocalJobs.last_result)
static func show_result() -> void:
	var r: Dictionary = LocalJobs.last_result
	if r.is_empty(): return
	var win := SWC.win(UITr.t(str(r.get("title", ""))), func(w):
		var res := str(r.get("result", ""))
		w.box.add_child(UIK.label({"win": SWC.T("Trabajo cumplido", "Job done", "Job erledigt"), "lose": SWC.T("Fracaso", "Failed", "Gescheitert"), "time": SWC.T("Tiempo agotado", "Out of time", "Zeit abgelaufen"), "abort": SWC.T("Abandonado", "Abandoned", "Abgebrochen")}.get(res, res), "Ok" if res == "win" else "Bad"))
		w.box.add_child(SWC.lines_box(r.get("lines", [])))
		if int(r.get("pay", 0)) > 0: w.box.add_child(UIK.label("+%s C" % SWC.fmt(r["pay"]), "Brass"))
		var row := UIK.hbox(10); row.alignment = BoxContainer.ALIGNMENT_END
		var cb := UIK.btn(SWC.T("Continuar", "Continue", "Weiter"), func(): w.close(); SWC.save(); SWC.refresh_hub(), "pri"); cb.name = "ResultOk"
		row.add_child(cb); w.box.add_child(row), {"width": 780, "lock": true})
	win.data["result"] = r

## Sección de la pestaña Contratos: acceso al tablón
static func section(ctx: Dictionary) -> Control:
	var card := UIK.card(); var cb := UIK.cbox(card)
	var left := UIK.vbox(2)
	left.add_child(UIK.label(SWC.T("Trabajos locales", "Local jobs", "Lokale Jobs"), "H3"))
	left.add_child(UIK.label(SWC.T("Encargos a pie en el sistema: bandidos, escoltas, sabotajes... Tu equipo cobra y gana experiencia.", "On-foot jobs in the system: bandits, escorts, sabotage... Your team earns pay and experience.", "Einsätze zu Fuß im System: Banditen, Eskorten, Sabotage... Dein Team verdient Geld und Erfahrung."), "Sub", true))
	var b := UIK.btn(SWC.T("Ver encargos", "See jobs", "Aufträge ansehen"), func(): open(), "smpri", "ct"); b.name = "OpenJobs"
	cb.add_child(UIK.rowh(left, b))
	return card
