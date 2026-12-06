class_name SpaceScreens
extends RefCounted
## Operaciones navales (WarShips): tarjeta en Contratos y lista de misiones; emboscada pirata del viaje (combatir, dados, rendirse).
const WK_NAMES := {
	"esc": ["Escolta de convoy", "Convoy escort", "Konvoi-Eskorte"],
	"int": ["Interceptar flotilla", "Intercept flotilla", "Flottille abfangen"],
	"blk": ["Ruptura de bloqueo Clan", "Clan blockade run", "Clan-Blockadebruch"]}

static func wk_name(k: String) -> String:
	var a: Array = WK_NAMES[k]; return EcoUI.T(a[0], a[1], a[2])

static func ws_desc(j: Dictionary) -> String:
	var sy := EcoWorld.sys_name(EcoUI.st()["loc"]); var cl := str(j["cl"])
	match j["k"]:
		"esc": return EcoUI.T("Una caravana de %s debe atravesar el espacio de %s. Protege a los mercantes mientras salen del mapa; los asaltantes los perseguirán.", "A %s caravan must cross the space of %s. Protect the merchants as they leave the map; raiders will chase them.", "Eine Karawane von %s muss den Raum von %s durchqueren. Schütze die Händler beim Verlassen der Karte; Angreifer werden sie verfolgen.") % [cl, sy]
		"int": return EcoUI.T("Una flotilla hostil acecha las rutas de %s. Destrúyela: no te lo pondrán fácil.", "A hostile flotilla stalks the lanes of %s. Destroy it: they will not make it easy.", "Eine feindliche Flottille lauert auf den Routen von %s. Zerstöre sie: Sie machen es dir nicht leicht.") % sy
	return EcoUI.T("Una flotilla Clan bloquea %s. Destruye sus naves o rómpela con tu WarShip.", "A Clan flotilla blockades %s. Destroy its ships or break through with your WarShip.", "Eine Clan-Flottille blockiert %s. Zerstöre ihre Schiffe oder brich mit deinem WarShip durch.") % sy

## Tarjeta de Contratos (solo desde 3050)
static func card(ctx: Dictionary) -> Control:
	if not Warships.avail(): return null
	var s: Dictionary = ctx["state"]
	var L: Array = Warships.jobs_ensure() if s.get("ws") != null else []
	var best := 0
	for j in L: best = maxi(best, int(j["rew"]))
	var c := UIK.card(); var cb := UIK.cbox(c); c.name = "WarshipOpsCard"
	var t := UIK.vbox(2)
	t.add_child(UIK.label(EcoUI.T("Operaciones navales · WarShips", "Naval operations · WarShips", "Marineoperationen · WarShips"), "H3"))
	if s.get("ws") != null:
		t.add_child(UIK.label(EcoUI.T("%d oferta(s) en %s · hasta %s · tu %s al %d %%", "%d offer(s) at %s · up to %s · your %s at %d %%", "%d Angebot(e) bei %s · bis zu %s · dein %s bei %d %%") % [L.size(), EcoWorld.sys_name(s["loc"]), EcoUI.C(best), EcoData.tab("WSH")[s["ws"]["k"]]["n"], roundi(Warships.cond() * 100.0)], "Sub", true))
	else:
		t.add_child(UIK.label(EcoUI.T("Necesitas un WarShip: cómpralo o rescata un casco en el Astillero.", "You need a WarShip: buy one or recover a hull at the Shipyard.", "Du brauchst ein WarShip: Kaufe eines oder birg einen Rumpf auf der Werft."), "Sub", true))
	var b := UIK.btn(EcoUI.T("Ver misiones", "View missions", "Missionen ansehen"), func(): jobs_modal(), "smpri", "ship"); b.name = "WsView"; b.disabled = s.get("ws") == null
	cb.add_child(t); cb.add_child(b)
	return c

static func jobs_modal() -> ModalWindow:
	if EcoUI.st().get("ws") == null: return null
	return EcoUI.live_modal(EcoUI.T("Operaciones navales en %s", "Naval operations at %s", "Marineoperationen bei %s") % EcoWorld.sys_name(EcoUI.st()["loc"]), func(m): return _jobs_body(m), {"width": 900})

static func _jobs_body(m: ModalWindow) -> Control:
	var L: Array = Warships.jobs_ensure()
	var box := UIK.vbox(10); box.name = "WsJobs"
	box.add_child(EcoUI.note(EcoUI.T("Cobras al cumplir. Si tu WarShip es destruido, lo pierdes. Puedes retirarte saliendo del mapa.", "You are paid on completion. If your WarShip is destroyed, you lose it. You can retreat by leaving the map.", "Bezahlt wird bei Erfüllung. Wird dein WarShip zerstört, verlierst du es. Du kannst dich zurückziehen, indem du die Karte verlässt.")))
	for j in L:
		var c := UIK.card(); var cb := UIK.cbox(c); c.name = "WJob_%d" % int(j["id"])
		var h := UIK.hbox(12)
		var v := UIK.vbox(2); v.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		v.add_child(UIK.label(wk_name(j["k"]), "H3")); v.add_child(UIK.label(EcoUI.T("Cliente: %s · %d días", "Client: %s · %d days", "Kunde: %s · %d Tage") % [j["cl"], int(j["days"])], "Sub"))
		h.add_child(v)
		var r := UIK.vbox(2); r.add_child(UIK.chip(EAero.diff_name(int(j["df"])))); r.add_child(UIK.label(EcoUI.C(j["rew"]), "Brass"))
		h.add_child(r); cb.add_child(h)
		cb.add_child(UIK.label(ws_desc(j), "Sub", true))
		cb.add_child(UIK.label(EcoUI.T("Inteligencia: %s", "Intel: %s", "Aufklärung: %s") % Warships.intel(j), "Sub", true))
		var ab := UIK.btn(EcoUI.T("Aceptar", "Accept", "Annehmen"), func(): accept(j["id"]), "smpri"); ab.name = "Accept"; ab.disabled = Warships.cond() < 0.4
		cb.add_child(ab); box.add_child(c)
	if Warships.cond() < 0.4: box.add_child(UIK.label(EcoUI.T("Tu WarShip está demasiado dañado: repáralo en el Astillero.", "Your WarShip is too badly damaged: repair it at the Shipyard.", "Dein WarShip ist zu stark beschädigt: Repariere es auf der Werft."), "Bad", true))
	var nb := UIK.btn(EcoUI.T("Buscar más (1 día)", "Look for more (1 day)", "Mehr suchen (1 Tag)"), func(): Warships.new_jobs(); EcoUI.done({"ok": true, "msg": ""}, m), "sm"); nb.name = "WsMore"
	box.add_child(nb)
	return box

static func accept(jid) -> bool:
	if not Warships.accept(jid): return false
	AppShell.close_modals()
	SpaceBattle.open(null, Callable())
	return true

# ------------------------------------------------------------------------------------------------ emboscada pirata
## Pregunta qué hacer ante una emboscada en el viaje trv. on_dice: resolver con dados (lo hace world); on_done: tras combatir o rendirse
## (el llamante continúa el viaje). Equivale a promptAmbush() de 27-battlespace.js.
static func ambush(trv: Dictionary, on_dice: Callable, on_done: Callable) -> ModalWindow:
	var s := EcoUI.st(); var ds: Dictionary = GameData.dropships[s["ds"]]
	var sp: Dictionary = EcoData.tab("SPACE")[s["ds"]]
	var box := UIK.vbox(10)
	box.add_child(UIK.label(EcoUI.T("Naves piratas te salen al paso en %s. Tu %s tiene %d bahías de armas y %d puntos de empuje.", "Pirate ships intercept you at %s. Your %s has %d weapon bays and %d thrust points.", "Piratenschiffe fangen dich bei %s ab. Deine %s hat %d Waffenbuchten und %d Schubpunkte.") % [str(trv.get("enc", {}).get("where", "?")), ds["n"], sp["bays"].size(), int(sp["tp"])], "", true))
	box.add_child(EcoUI.note(EcoUI.T("Si combates, lo juegas en un mapa de hexágonos (inspirado en BattleSpace). Si resuelves con dados, se decide al instante. Si te rindes, pagas un rescate. Perder un combate cuesta un rescate y puede costarte un mech.", "If you fight, you play it on a hex map (inspired by BattleSpace). If you roll the dice, it is decided instantly. If you surrender, you pay a ransom. Losing a fight costs a ransom and may cost you a mech.", "Wenn du kämpfst, spielst du es auf einer Hexkarte (inspiriert von BattleSpace). Wenn du würfelst, wird es sofort entschieden. Wenn du dich ergibst, zahlst du Lösegeld. Eine Niederlage kostet Lösegeld und womöglich einen Mech.")))
	return AppShell.open_modal(EcoUI.T("¡Emboscada pirata!", "Pirate ambush!", "Piratenhinterhalt!"), box, {"lock": true, "width": 780, "buttons": [
		{"text": EcoUI.T("Combatir", "Fight", "Kämpfen"), "kind": "pri", "cb": func(): BattleSpace.start(); SpaceBattle.open(trv, on_done)},
		{"text": EcoUI.T("Resolver con dados", "Roll the dice", "Auswürfeln"), "cb": func(): if on_dice.is_valid(): on_dice.call()},
		{"text": EcoUI.T("Rendirse", "Surrender", "Ergeben"), "kind": "dan", "cb": func(): BattleSpace.surrender_without_fight(trv); if on_done.is_valid(): on_done.call()}]})
