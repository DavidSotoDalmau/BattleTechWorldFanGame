class_name Warships
extends RefCounted
## WarShips (3050+): astillero, misiones navales y escolta en emboscadas. Traducción de ui/34-warships.js.
## Se juegan con el motor de BattleSpace; los enganches sb:check / sb:start / sb:pre-end / sb:end se registran con Warships.register() (Eco.init()).
static func WSH() -> Dictionary: return EcoData.tab("WSH")
static func WK() -> Dictionary: return EcoData.tab("WK")
static func space(k: String) -> Dictionary: return EcoData.tab("SPACE")[k]

static var _reg := false
static func register() -> void:
	if _reg: return
	_reg = true
	Hooks.on("sb:check", Callable(Warships, "_on_check"))
	Hooks.on("sb:start", Callable(Warships, "_on_start"))
	Hooks.on("sb:pre-end", Callable(Warships, "_on_pre_end"))
	Hooks.on("sb:end", Callable(Warships, "_on_end"))

static func year() -> int:
	return GameState.dkey() / 100

static func avail() -> bool:
	return year() >= 3050

static func ws_max(k: String) -> Dictionary:
	return {"ar": space(k).ar.duplicate(), "si": space(k).si}

static func monthly() -> int:
	var S := GameState.s
	if S.get("ws") == null: return 0
	var d: Dictionary = WSH()[S.ws.k]
	return int(float(d.crew) * 1200 + Eco.jround(float(d.c) * 0.0003))

static func missing() -> Dictionary:
	var w: Dictionary = GameState.s.ws
	var m := ws_max(w.k)
	var d: Dictionary = w.d if w.get("d") != null else m
	var ar := 0.0
	for k in m.ar: ar += float(m.ar[k]) - float(d.ar[k])
	return {"ar": ar, "si": float(m.si) - float(d.si)}

static func repair_cost() -> int:
	var S := GameState.s
	if S.get("ws") == null: return 0
	var x := missing()
	var sc: float = float(WSH()[S.ws.k].c) / 250000000.0
	return Eco.jround((x.ar * 9000 + x.si * 45000) * sc / 1000.0) * 1000

static func cond() -> float:
	var w: Dictionary = GameState.s.ws
	var m := ws_max(w.k)
	var d: Dictionary = w.d if w.get("d") != null else m
	var t: float = Eco.sum_vals(m.ar) + float(m.si) * 2
	var c: float = Eco.sum_vals(d.ar) + float(d.si) * 2
	return c / t

static func summary(k: String) -> String:
	var d := space(k)
	var ff := 0.0
	for b in d.bays: ff += float(b.ff)
	return "%s t · empuje %d · estructura %d · blindaje %d · %d baterías (FF total %d) · tripulación %d" % [U.fmt(WSH()[k].t), int(d.tp), int(d.si), int(Eco.sum_vals(d.ar)), d.bays.size(), int(ff), int(WSH()[k].crew)]

static func alias(n: int) -> Array:
	var names: Array = EcoData.tab("WNAMES").duplicate()
	names.append_array(["Sable", "Garra", "Hiena", "Víbora", "Cuervo"])
	return Eco.shuffled(names).slice(0, n)

static func ship_name(c: String) -> String:
	var d := space(c)
	return d.get("n", c)

# ---- astillero
static func buy(k: String) -> Dictionary:
	var S := GameState.s
	var m = WSH().get(k)
	if m == null or not Eco.b(m.buy) or Eco.b(S.get("ws")) or S.cb < m.c or not avail():
		return Eco.toast("No puedes comprarlo: ya tienes un WarShip o faltan fondos.")
	S.cb -= int(m.c)
	S.ws = {"k": k, "name": alias(1)[0], "d": null, "m": 0, "k0": 0}
	Company.jlog("Compras un WarShip clase %s («%s») por %s C." % [m.n, S.ws.name, U.fmt(m.c)])
	Eco.save()
	return Eco.ok()

static func salvage_offer():
	var S := GameState.s
	var sv = S.get("wsalv")
	if sv != null and sv.sys == S.loc and S.day - sv.day <= 30: return sv
	return null

static func buy_salvage() -> Dictionary:
	var S := GameState.s
	var sv = S.get("wsalv")
	if sv == null or Eco.b(S.get("ws")): return {"ok": false, "msg": ""}
	var m: Dictionary = WSH()[sv.k]
	var p: int = Eco.jround(float(m.c) * 0.35 / 1000.0) * 1000
	if S.cb < p: return Eco.toast("Fondos insuficientes.")
	S.cb -= p
	var ar := {}
	for a in space(sv.k).ar: ar[a] = Eco.jround(float(space(sv.k).ar[a]) * 0.3)
	S.ws = {"k": sv.k, "name": alias(1)[0], "d": {"ar": ar, "si": Eco.jround(float(space(sv.k).si) * 0.5)}, "m": 0, "k0": 0}
	S.wsalv = null
	Company.jlog("Rehabilitas un casco capturado: WarShip clase %s («%s»)." % [m.n, S.ws.name])
	Eco.save()
	return Eco.ok()

static func repair() -> Dictionary:
	var S := GameState.s
	var c := repair_cost()
	if S.get("ws") == null or c <= 0 or S.cb < c: return {"ok": false, "msg": ""}
	var days: int = maxi(1, int(ceil((1 - cond()) * 12)))
	S.cb -= c
	S.ws.d = null
	Company.add_days(days)
	Company.jlog("Reparas tu WarShip (%s C, %d días)." % [U.fmt(c), days])
	Eco.save()
	return Eco.ok({"cost": c, "days": days})

static func sell_price() -> int:
	var S := GameState.s
	return Eco.jround(float(WSH()[S.ws.k].c) * 0.5 * maxf(0.4, cond()))

static func sell() -> Dictionary:
	var S := GameState.s
	if S.get("ws") == null: return {"ok": false, "msg": ""}
	var p := sell_price()
	S.cb += p
	Company.jlog("Vendes tu WarShip «%s» por %s C." % [S.ws.name, U.fmt(p)])
	S.ws = null
	Eco.save()
	return Eco.ok({"p": p})

# ---- misiones navales
static func job_gen() -> void:
	var S := GameState.s
	var L := []
	var ks := ["esc", "int", "blk"]
	var JM: Array = EcoData.tab("JM")
	var CL: Array = EcoData.tab("CLIENTS")
	for i in 3:
		var k: String = ks[i]
		var r := Eco.rf()
		var df: int
		if k == "blk": df = 1 + (0 if r < 0.5 else (1 if r < 0.85 else 2))
		else: df = 0 if r < 0.3 else (1 if r < 0.65 else (2 if r < 0.9 else 3))
		var id: int = Eco.new_id()
		L.append({"id": id, "k": k, "df": df, "rew": Eco.jround(float(WK()[k].b) * float(JM[df]) * (0.85 + Eco.rf() * 0.3) / 50000.0) * 50000, "days": int(WK()[k].d), "cl": Rng.pick(CL)})
	S.wjobs = {"sys": S.loc, "day": S.day, "list": L}

static func jobs_ensure() -> Array:
	var S := GameState.s
	if S.get("wjobs") == null or S.wjobs.sys != S.loc or S.day - S.wjobs.day >= 14:
		job_gen()
		Eco.save()
	return S.wjobs.list

static func intel(j: Dictionary) -> String:
	var n := []
	for c in EcoData.tab("WENEMY")[j.k][j.df]: n.append(ship_name(c))
	return ", ".join(n)

## wsStart: arranca la misión naval (crea BattleSpace.sb)
static func start(jid) -> void:
	var S := GameState.s
	var j = null
	for x in S.wjobs.list:
		if x.id == jid: j = x; break
	var w = S.get("ws")
	if j == null or w == null: return
	var sb := BattleSpace.new_sb()
	sb["maxT"] = 14
	sb["ws"] = {"job": j}
	BattleSpace.sb = sb
	var me := BattleSpace.make("p", w.k, "%s «%s»" % [WSH()[w.k].n, w.name], 3, 9, 1, BattleSpace.gunnery_skill())
	me.f = 1
	if w.get("d") != null:
		me.ar = w.d.ar.duplicate(); me.si = w.d.si
	sb.ships.append(me)
	var cls: Array = EcoData.tab("WENEMY")[j.k][j.df]
	var al := alias(cls.size() + 3)
	var clan: bool = j.k == "blk"
	var i := 0
	for c in cls:
		var e := BattleSpace.make("e", c, "%s%s «%s»" % ["" if clan else "Pirata ", ship_name(c), al[i]], 19 + Rng.rnd(3), 9 if cls.size() == 1 else 5 + i * 8, 4, 5)
		sb.ships.append(e)
		i += 1
	if j.k == "esc":
		var n: int = 2 + (1 if j.df >= 2 else 0)
		for q in n:
			var m := BattleSpace.make("p", "MRC", "Mercante «%s»" % al[cls.size() + q], 7 + q, 5 + q * 4, 0, 5)
			m["ai"] = true; m["conv"] = true; m["runs"] = true; m.f = 3
			sb.ships.append(m)
	for e in sb.ships:
		if e.side == "e":
			var rel := EcoHex.rel_ang(e, 0, me)
			e.f = Eco.jround(rel / 60.0 + 6) % 6
	sb.ui.sel = me.id
	BattleSpace.new_turn()

# ---- enganches con el combate espacial
static func _on_check() -> void:
	var sb = BattleSpace.sb
	var j = sb.get("ws").job if (sb != null and sb.has("ws")) else null
	if j == null or sb.over != null or j.k != "esc": return
	var cv := []
	for x in sb.ships:
		if Eco.b(x.get("conv")): cv.append(x)
	for x in cv:
		if BattleSpace.alive(x): return
	var fled := false
	for x in cv:
		if x.fled: fled = true
	sb.over = "win" if fled else "fail"

## escolta en emboscadas piratas: tu WarShip entra como aliado controlado por la IA
static func _on_start() -> void:
	var S := GameState.s
	var sb = BattleSpace.sb
	if S.get("ws") == null or sb.has("ws"): return
	var w: Dictionary = S.ws
	var a := BattleSpace.make("p", w.k, "%s «%s»" % [WSH()[w.k].n, w.name], 3, 13, 1, 4)
	a["ai"] = true; a.f = 1; a["esc"] = true
	if w.get("d") != null:
		a.ar = w.d.ar.duplicate(); a.si = w.d.si
	sb.ships.append(a)

static func _on_pre_end(_res = null) -> void:
	var S := GameState.s
	var sb = BattleSpace.sb
	if sb == null: return
	var a = null
	for x in sb.ships:
		if Eco.b(x.get("esc")): a = x; break
	if a == null or S.get("ws") == null: return
	S.ws.d = {"ar": a.ar.duplicate(), "si": maxi(int(a.si), Eco.jround(float(a.siMax) * 0.15))}

static func _on_end(res = null) -> bool:
	var S := GameState.s
	var sb = BattleSpace.sb
	if sb == null or not sb.has("ws"): return false
	var j: Dictionary = sb.ws.job
	var w: Dictionary = S.ws
	var me: Dictionary = BattleSpace.player()
	var lines := []
	var total := 0; var deliv := 0
	var dead := []
	for x in sb.ships:
		if Eco.b(x.get("conv")):
			total += 1
			if x.fled or x.si > 0: deliv += 1
		if x.side == "e" and x.si <= 0: dead.append(x)
	w.m = int(w.get("m", 0)) + 1
	w.k0 = int(w.get("k0", 0)) + dead.size()
	var rew := 0
	if me.si > 0: w.d = {"ar": me.ar.duplicate(), "si": me.si}
	if res == "win":
		if j.k == "esc": rew = Eco.jround(float(j.rew) * (0.4 + 0.6 * deliv / float(maxi(1, total))) / 1000.0) * 1000
		else: rew = int(j.rew)
		S.cb += rew
		S.rep = mini(100, int(S.rep) + 3)
		lines.append("Misión cumplida. Cobras %s C.%s" % [U.fmt(rew), (" Mercantes a salvo: %d/%d." % [deliv, total]) if j.k == "esc" else ""])
		var cap = null
		for x in dead:
			if WSH().has(x.cls): cap = x; break
		if cap != null and Eco.rf() < 0.5:
			S.wsalv = {"k": cap.cls, "sys": S.loc, "day": S.day}
			lines.append("Recuperas el casco de un %s: queda a la venta en el Astillero durante 30 días." % WSH()[cap.cls].n)
	elif res == "lose":
		S.ws = null
		S.rep = maxi(0, int(S.rep) - 5)
		lines.append("Tu WarShip ha sido destruido. La nave y buena parte de su tripulación se pierden.")
	elif res == "fail":
		S.rep = maxi(0, int(S.rep) - 4)
		lines.append("Misión fallida: los mercantes han sido destruidos.")
	elif res == "surrender":
		S.rep = maxi(0, int(S.rep) - 2)
		lines.append("Ordenas la retirada. No cobras nada.")
	else:
		lines.append("Sales del mapa y abandonas la misión. No cobras nada." if res == "escape" else "El combate termina sin un vencedor. No cobras nada.")
	if S.get("ws") != null and repair_cost() > 0:
		lines.append("Daños del WarShip: %s C de reparación (Astillero)." % U.fmt(repair_cost()))
	BattleSpace.sb = null
	S.wjobs = null
	Company.add_days(2 if res == "lose" else int(j.days))
	Eco.save()
	last_report = lines
	return true

static var last_report: Array = []  ## líneas del último informe naval (la interfaz las muestra)

static func accept(jid) -> bool:
	var S := GameState.s
	if S.get("ws") == null or cond() < 0.4: return false
	for j in S.wjobs.list:
		if j.id == jid:
			start(jid)
			return true
	return false

static func new_jobs() -> void:
	## ACT.wsnew: buscar más (1 día)
	var S := GameState.s
	Company.add_days(1)
	S.wjobs = null
	jobs_ensure()
