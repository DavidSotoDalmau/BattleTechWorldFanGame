class_name League
extends RefCounted
## Liga Estelar: diplomacia y Consejo para ser Primer Señor y reunificar la Esfera Interior (ui/50-liga.js).
## Con suficiente reputación con las cinco grandes Casas puedes convocar el Consejo; cada Casa vota según tu relación con ella;
## con mayoría (3 de 5) eres elegido Primer Señor.

static func slh() -> Array:
	WorldData.ensure()
	return WorldData.C["SLH"]

static func slmin() -> int: return int(WorldData.C["SLMIN"])
static func slcost() -> int: return int(WorldData.C["SLCOST"])
static func sltrib() -> int: return int(WorldData.C["SLTRIB"])

static func p(c: String) -> float:
	## slP: probabilidad de voto a favor de una Casa
	var s := GameState.s
	var P := Politics.pol()
	var planets := (P["realm"]["planets"] as Array).size() if P["realm"] != null else 0
	var b := minf(3.0, planets) * .05
	return clampf((Politics.val(c) - 55.0) / 35.0 + b, .05, .97)

static func ready() -> bool:
	for c in slh():
		if Politics.val(c) < slmin(): return false
	return float(GameState.s.get("rep", 0)) >= 70

static func cool() -> int:
	return maxi(0, int(Politics.pol().get("cd", 0)) - int(GameState.s["day"]))

static func don_cost(c: String) -> int:
	return 50000 * (1 + floori(maxf(0.0, Politics.val(c)) / 20.0))

## slDonate: donación para mejorar la relación (hasta Respetado). Devuelve {ok,msg}.
static func donate(c: String) -> Dictionary:
	var s := GameState.s
	var P := Politics.pol()
	var v := Politics.val(c)
	if not P.has("don"): P["don"] = {}
	var nm := Politics.pol_name(c)
	if v >= 60:
		return {"ok": false, "msg": Universe.tx("Una donación ya no basta: con %s la reputación se gana con hechos." % nm, "A donation is no longer enough: with %s reputation is earned by deeds." % nm, "Eine Spende genügt nicht mehr: bei %s verdient man Ansehen durch Taten." % nm)}
	if float(P["don"].get(c, -99)) + 30 > float(s["day"]):
		return {"ok": false, "msg": Universe.tx("Ya donaste a %s hace poco. Espera unos días." % nm, "You donated to %s recently. Wait a few days." % nm, "Du hast %s kürzlich gespendet. Warte ein paar Tage." % nm)}
	var cost := don_cost(c)
	if int(s["cb"]) < cost:
		return {"ok": false, "msg": Universe.tx("Fondos insuficientes (%s C)." % Universe.fmt(cost), "Not enough funds (%s C)." % Universe.fmt(cost), "Nicht genug Geld (%s C)." % Universe.fmt(cost))}
	s["cb"] = int(s["cb"]) - cost
	P["don"][c] = s["day"]
	Politics.set_rep(c, 3)
	Politics.plog("Donación a %s (%s C)." % [nm, Universe.fmt(cost)])
	Universe.save()
	return {"ok": true, "msg": ""}

## slCouncil: convoca el Consejo. `rolls` (opcional) fija las tiradas 0..1 de las cinco Casas, para pruebas.
## Devuelve {ok, msg, votes:[{c,yes}], yes, elected}.
static func council(rolls: Array = []) -> Dictionary:
	var s := GameState.s
	var P := Politics.pol()
	var mn := slmin()
	if not ready():
		return {"ok": false, "msg": Universe.tx("Necesitas reputación %d con las cinco grandes Casas y reputación general 70." % mn, "You need reputation %d with all five great Houses and general reputation 70." % mn, "Du brauchst Ansehen %d bei allen fünf Großen Häusern und allgemeines Ansehen 70." % mn)}
	if cool() > 0:
		return {"ok": false, "msg": Universe.tx("El Consejo no volverá a reunirse hasta dentro de %d días." % cool(), "The Council will not meet again for %d days." % cool(), "Der Rat tritt erst in %d Tagen wieder zusammen." % cool())}
	if int(s["cb"]) < slcost():
		return {"ok": false, "msg": Universe.tx("La convocatoria cuesta %s C." % Universe.fmt(slcost()), "Convening the Council costs %s C." % Universe.fmt(slcost()), "Die Einberufung kostet %s C." % Universe.fmt(slcost()))}
	s["cb"] = int(s["cb"]) - slcost()
	var votes: Array = []
	var yes := 0
	var H := slh()
	for i in H.size():
		var u: float = rolls[i] if rolls.size() > i else Rng.r.randf()
		var y := u < p(H[i])
		votes.append({"c": H[i], "yes": y})
		if y: yes += 1
	if yes >= 3:
		elect(yes)
		return {"ok": true, "msg": "", "votes": votes, "yes": yes, "elected": true}
	for v in votes:
		if not v["yes"]: Politics.set_rep(v["c"], -2)
	P["cd"] = int(s["day"]) + 60
	Politics.plog("El Consejo rechaza tu candidatura (%d/5)." % yes)
	Universe.save()
	return {"ok": true, "msg": "", "votes": votes, "yes": yes, "elected": false}

static func elect(yes: int) -> void:
	var s := GameState.s
	var P := Politics.pol()
	P["sl"] = {"day": s["day"], "yes": yes}
	P["cd"] = 0
	for c in slh(): Politics.set_rep(c, 10)
	s["rep"] = mini(100, int(s["rep"]) + 10)
	for w in s["warriors"]: w["xp"] = int(w.get("xp", 0)) + 25
	Politics.plog("Eres elegido Primer Señor de la Liga Estelar.")
	Universe.save()

## Epílogo de la elección (datos para la ventana).
static func epilogue() -> Dictionary:
	var s := GameState.s
	var P := Politics.pol()
	return {"name": s["name"], "days": s["day"], "medals": (P["medals"] as Array).size(), "planets": (P["realm"]["planets"] as Array).size() if P["realm"] != null else 0}

## Tributo mensual y crisis de secesión (manejador del hook "days").
static func tick() -> void:
	var s := GameState.s
	var P = s.get("pol")
	if s.is_empty() or not (P is Dictionary) or not Universe.truthy(P.get("sl")): return
	var m: int = int(s["day"]) / 30
	if not P.has("slm"): P["slm"] = int(P["sl"]["day"]) / 30
	while int(P["slm"]) < m:
		P["slm"] = int(P["slm"]) + 1
		var low: Array = slh().filter(func(c): return Politics.val(c) < 20)
		if not low.is_empty():
			var n := ", ".join(low.map(func(c): return Politics.pol_name(c)))
			Politics.plog("La Liga se rompe: %s rechaza tu autoridad." % n)
			P["sl"] = null
			P["cd"] = int(s["day"]) + 90
			continue
		s["cb"] = int(s["cb"]) + sltrib() * slh().size()
		Politics.plog("Tributo de la Liga Estelar: %s C." % Universe.fmt(sltrib() * slh().size()))
		var wk: Array = slh().filter(func(c): return Politics.val(c) < 40)
		if not wk.is_empty(): Politics.plog("Crisis: %s amenaza con la secesión." % ", ".join(wk.map(func(c): return Politics.pol_name(c))))
