class_name Aero
extends RefCounted
## AeroTech: cazas aeroespaciales (hangar, pilotos, mercado), misiones aéreas y su motor táctico por turnos. Traducción de ui/32-aerotech.js.
## El combate vive en Aero.at (equivale a AT); sin interfaz. Entidades: {id,side,kind:'ftr'|'cnv'|'ds'|'gnd'|'aa', ...} con los mismos campos que en la web.
static var at = null   ## null fuera de combate

static func AFT() -> Dictionary: return EcoData.tab("AFT")
static func AK() -> Dictionary: return EcoData.tab("AK")
static func wpn(k: String) -> Dictionary: return GameData.weapons[k]
static func arcmap(a: String) -> String: return EcoData.tab("ARCMAP")[a]

# ---------------------------------------------------------------- hangar
static func cap() -> int:
	return Fleet.ftr()

static func year() -> int:
	return GameState.dkey() / 100

static func pilot_new() -> Dictionary:
	var id: int = Eco.new_id()
	var nm: String = str(Rng.pick(EcoData.tab("FIRST"))) + " " + str(Rng.pick(EcoData.tab("LAST")))
	return {"id": id, "name": nm, "g": 4 + Rng.rnd(2), "p": 4 + Rng.rnd(2), "w": 0, "k": 0, "m": 0}

static func list() -> Array:
	var S := GameState.s
	if not S.has("aero") or S.aero == null: S["aero"] = []
	if not S.has("apool") or S.apool == null: S["apool"] = []
	return S.aero

static func cond(a: Dictionary) -> float:
	var d: Dictionary = AFT()[a.key]
	if a.get("st") == null: return 1.0
	var c := 0.0; var m := 0.0
	for k in ["N", "L", "R", "A"]:
		c += float(a.st.ar[k]); m += float(d.ar[k])
	c += float(a.st.si) * 4; m += float(d.si) * 4
	var bad := 0
	for x in a.st.get("wk", []):
		if not Eco.b(x): bad += 1
	var crit: int = int(a.st.get("eng", 0)) + int(a.st.get("fc", 0)) + int(a.st.get("av", 0)) + bad
	return Eco.cl(c / m - crit * 0.04, 0.0, 1.0)

static func flyable(a: Dictionary) -> bool:
	return a.get("pil") != null and a.pil.w < 2 and cond(a) > 0.25

static func repair_cost(a: Dictionary) -> int:
	return Eco.jround(float(AFT()[a.key].c) * (1 - cond(a)) * 0.35 / 1000.0) * 1000

static func monthly() -> int:
	var t := 0.0
	for a in GameState.s.get("aero", []):
		t += float(AFT()[a.key].t) * 60 + (2500 if a.get("pil") != null else 0)
	t += GameState.s.get("apool", []).size() * 2000
	return int(t)

static func wd(k: String, scale: float) -> Dictionary:
	var w := wpn(k)
	var dmg: float
	if Eco.b(w.get("cl")):
		dmg = float(w.cl) * float(w.dmg) if Eco.b(w.get("st")) else float(Eco.jround(float(w.cl) * float(w.dmg) * 0.65))
	else:
		dmg = float(w.dmg)
	var r := []
	for x in w.r: r.append(float(x) * scale)
	return {"k": k, "dmg": dmg, "heat": w.heat, "r": r}

static func summary(d: Dictionary) -> String:
	var cnt := {}
	for w in d.wp: cnt[w[0]] = cnt.get(w[0], 0) + 1
	var parts := []
	for k in cnt: parts.append(("%d× " % cnt[k] if cnt[k] > 1 else "") + str(wpn(k).n))
	return "%s t · empuje %s/%s · estructura %s · blindaje %d · %s bombas · %s" % [Eco.ns(d.t), Eco.ns(d.ts), Eco.ns(d.tm), Eco.ns(d.si), int(Eco.sum_vals(d.ar)), Eco.ns(d.bb), ", ".join(parts)]

static func buy(k: String) -> Dictionary:
	var S := GameState.s
	var m = AFT().get(k)
	list()
	if m == null or S.cb < m.c or S.aero.size() >= cap() or m.y > year():
		return Eco.toast("No puedes comprarlo: fondos o bahías insuficientes.")
	S.cb -= int(m.c)
	var pil: Dictionary = S.apool.pop_front() if not S.apool.is_empty() else pilot_new()
	S.aero.append({"id": Eco.new_id(), "key": k, "pil": pil, "st": null, "m": 0})
	Company.jlog("Compras un %s por %s C." % [m.n, U.fmt(m.c)])
	Eco.save()
	return Eco.ok()

static func find(id):
	for a in list():
		if a.id == id: return a
	return null

static func repair(id) -> Dictionary:
	var S := GameState.s
	var a = find(id)
	if a == null: return {"ok": false, "msg": ""}
	var c := repair_cost(a)
	if c == 0 or S.cb < c: return {"ok": false, "msg": ""}
	S.cb -= c
	a.st = null
	Company.jlog("Reparas un %s (%s C)." % [AFT()[a.key].n, U.fmt(c)])
	Eco.save()
	return Eco.ok({"cost": c})

static func sell_price(a: Dictionary) -> int:
	return Eco.jround(float(AFT()[a.key].c) * 0.5 * maxf(0.4, cond(a)))

static func sell(id) -> Dictionary:
	var S := GameState.s
	var a = find(id)
	if a == null: return {"ok": false, "msg": ""}
	var v := sell_price(a)
	S.cb += v
	if a.get("pil") != null: S.apool.append(a.pil)
	S.aero.erase(a)
	Eco.save()
	return Eco.ok({"v": v})

static func hire_pilot(id) -> Dictionary:
	var S := GameState.s
	var a = find(id)
	if a == null or a.get("pil") != null: return {"ok": false, "msg": ""}
	if not S.apool.is_empty():
		a.pil = S.apool.pop_front()
	else:
		if S.cb < 30000: return {"ok": false, "msg": ""}
		S.cb -= 30000
		a.pil = pilot_new()
	Eco.save()
	return Eco.ok()

# ---------------------------------------------------------------- misiones aéreas
static func job_gen() -> void:
	var S := GameState.s
	var inh := EcoWorld.inhab(S.loc)
	var n: int = (3 + Rng.rnd(2)) if inh else 2
	var L := []
	var ks := []
	for k in AK():
		if k != "gnd" or inh: ks.append(k)
	var JM: Array = EcoData.tab("JM")
	for i in n:
		var k: String = Rng.pick(ks)
		var r := Eco.rf()
		var df: int = 0 if r < 0.3 else (1 if r < 0.65 else (2 if r < 0.9 else 3))
		var id: int = Eco.new_id()
		L.append({"id": id, "k": k, "df": df, "rew": Eco.jround(float(AK()[k].b) * float(JM[df]) * (0.85 + Eco.rf() * 0.3) / 500.0) * 500, "days": 1, "cl": Rng.pick(EcoData.tab("CLIENTS"))})
	S.ajobs = {"sys": S.loc, "day": S.day, "list": L}

static func jobs_ensure() -> Array:
	var S := GameState.s
	if S.get("ajobs") == null or S.ajobs.sys != S.loc or S.day - S.ajobs.day >= 7:
		job_gen()
		Eco.save()
	return S.ajobs.list

static func job_desc(j: Dictionary) -> String:
	var sy: String = EcoWorld.sys_name(GameState.s.loc)
	match j.k:
		"cap": return "%s paga por despejar de cazas hostiles el espacio sobre %s. Habrá cazas piratas o de un rival." % [j.cl, sy]
		"esc": return "Un convoy de %s debe llegar al punto de salto en %s. Protege la nave de carga de los asaltantes." % [j.cl, sy]
		"int": return "Un DropShip hostil opera cerca de %s. Destrúyelo: tiene baterías de defensa y cazas de escolta." % sy
	return "Fuerzas hostiles ocupan una zona de %s. Destruye al menos el 60 %% de sus vehículos; hay defensa antiaérea. Usa las bombas." % sy

## escuadrilla por defecto al aceptar una misión (hasta 4, los de mejor estado)
static func default_squad() -> Array:
	var ok := []
	for a in list():
		if flyable(a): ok.append(a)
	ok.sort_custom(func(a, b): return cond(a) > cond(b))
	var ids := []
	for i in mini(4, ok.size()): ids.append(ok[i].id)
	return ids

# ---------------------------------------------------------------- motor táctico
static func ent(id):
	for x in at.ents:
		if x.id == id: return x
	return null

static func alive(x: Dictionary) -> bool:
	return x.si > 0 and not x.fled

static func heat_mod(h) -> int:
	return 4 if h >= 24 else (3 if h >= 17 else (2 if h >= 13 else (1 if h >= 8 else 0)))

static func own() -> Array:
	return at.ents.filter(func(x): return x.side == "p" and x.kind == "ftr")

static func foes() -> Array:
	return at.ents.filter(func(x): return x.side == "e")

static func base(o: Dictionary) -> Dictionary:
	at.uid += 1
	var d := {"id": at.uid, "side": "e", "kind": "ftr", "name": "", "short": "", "q": 0, "r": 0, "f": 0, "vq": 0, "vr": 0, "heat": 0, "sd": false, "lc": false, "fled": false, "eng": 0, "fc": 0, "av": 0, "w": 0,
		"kills": 0, "bombs": 0, "fuel": 999, "fuelMax": 999, "hs": 99, "wp": [], "plan": null, "path": [], "tpS": 0, "tpM": 0, "tp": 0, "gun": 5, "pln": 5, "vmax": 0}
	d.merge(o, true)
	return d

static func fighter(side: String, key: String, pil: Dictionary, x: int, y: int, f: int, st, _gun_mod = 0) -> Dictionary:
	var d: Dictionary = AFT()[key]
	var h := EcoHex.from_off(x, y)
	var wps := []
	for w in d.wp:
		var wdd := wd(w[0], 2.0)
		wdd["arc"] = w[1]; wdd["ok"] = true
		wdd["ammo"] = wpn(w[0]).get("am") if Eco.b(wpn(w[0]).get("am")) else null
		wps.append(wdd)
	var e := base({"side": side, "kind": "ftr", "key": key, "short": d.n, "name": d.n + ((" · " + pil.name) if side == "p" else ""), "q": h.q, "r": h.r, "f": f, "gun": pil.g, "pln": pil.p, "w": pil.get("w", 0),
		"ar": d.ar.duplicate(), "arMax": d.ar.duplicate(), "si": d.si, "siMax": d.si, "tpS": d.ts, "tpM": d.tm, "hs": d.hs, "fuel": d.fuel, "fuelMax": d.fuel, "bombs": d.bb, "wp": wps})
	if st != null:
		e.ar = st.ar.duplicate(); e.si = st.si; e.eng = st.get("eng", 0); e.fc = st.get("fc", 0); e.av = st.get("av", 0)
		var i := 0
		for ok in st.get("wk", []):
			if i < e.wp.size():
				e.wp[i].ok = ok
				if st.has("am") and st.am[i] != null: e.wp[i].ammo = st.am[i]
			i += 1
	e.vmax = mini(2 * int(e.tpM), 10)
	var sp := 2
	e.vq = EcoHex.DIRS[f][0] * sp; e.vr = EcoHex.DIRS[f][1] * sp
	return e

static func static_ent(side: String, kind: String, name: String, short: String, x: int, y: int, ar: Dictionary, si: int, wps: Array, skill: int, scale: float) -> Dictionary:
	var h := EcoHex.from_off(x, y)
	var a := ar.duplicate()
	var wl := []
	for w in wps:
		var wdd := wd(w[0], scale)
		wdd["arc"] = "X"; wdd["ok"] = true; wdd["ammo"] = null
		wl.append(wdd)
	return base({"side": side, "kind": kind, "name": name, "short": short, "q": h.q, "r": h.r, "f": 0, "ar": a, "arMax": a.duplicate(), "si": si, "siMax": si, "gun": skill, "wp": wl})

## atStart: misión aérea jid con los cazas ids (de S.aero). Crea Aero.at.
static func start(jid, ids: Array) -> bool:
	var S := GameState.s
	var j = null
	for x in S.ajobs.list:
		if x.id == jid: j = x; break
	if j == null: return false
	var mine := []
	for aid in ids:
		var a = find(aid)
		if a != null: mine.append(a)
	if mine.is_empty(): return false
	var yr := year(); var df: int = j.df; var nP := mine.size()
	at = {"uid": 0, "ents": [], "turn": 0, "phase": "move", "decl": [], "ev": [], "over": null, "job": j, "mis": {"k": j.k}, "maxT": 13 if j.k == "esc" else (10 if j.k == "gnd" else 12),
		"ui": {"sel": null, "tgt": null, "asg": []}, "v": {"x": 0, "y": 0, "s": 1}, "atm": j.k == "gnd", "gndN": 0, "fired": false}
	var ys: Array = [9] if nP == 1 else ([6, 12] if nP == 2 else ([5, 9, 13] if nP == 3 else [4, 7, 11, 14]))
	var i := 0
	for a in mine:
		var e := fighter("p", a.key, a.pil, 3, ys[i], 2, a.st)
		e["src"] = a.id; e.vq = 2; e.vr = -1; e.f = 1
		e.bombs = AFT()[a.key].bb if (j.k == "gnd" or j.k == "int") else 0
		e["b0"] = e.bombs
		at.ents.append(e)
		i += 1
	var pool := ["LTN", "CSR", "SL21"]
	if df >= 1: pool.append("SL15")
	if df >= 3: pool.append_array(["TRB", "STU"])
	if df >= 3 and yr >= 3050: pool.append("CHP")
	var skill := func() -> int:
		return 4 if df >= 3 else ((4 + Rng.rnd(2)) if df == 2 else (5 if df == 1 else 5 + Rng.rnd(2)))
	var mk_en := func(n: int, x0: int, ys0: Callable) -> void:
		for q in n:
			var k: String = Rng.pick(pool)
			var g: int = skill.call()
			var e := fighter("e", k, {"g": g, "p": g, "w": 0, "name": "Piloto"}, x0 + Rng.rnd(3), ys0.call(q), 4, null)
			e.name = "Hostil · " + AFT()[k].n
			e.bombs = 0; e.vq = -2; e.vr = 1; e.hs = AFT()[k].hs
			at.ents.append(e)
	var nE: int = Eco.cl(Eco.jround(nP * (0.5 + 0.15 * df)) + Rng.rnd(2), 1, 5)
	if j.k == "cap":
		mk_en.call(nE, 21, func(q): return 3 + int(floor(q * 12.0 / maxi(1, nE - 1))) + (5 if nE == 1 else 0))
	elif j.k == "esc":
		var c := static_ent("p", "cnv", "Nave de carga", "Convoy", 0, 9, {"N": 50, "L": 40, "R": 40, "A": 30}, 16, [], 5, 1.0)
		c.vq = 2; c.vr = -1; c.f = 1; c.hs = 99
		at.ents.append(c)
		for x in at.ents:
			if x.kind == "ftr" and x.side == "p": x.q += 1
		mk_en.call(Eco.cl(nE - (1 if df >= 2 else 0), 1, 4), 21, func(q): return 4 + int(floor(q * 10.0 / maxi(1, nE))))
	elif j.k == "int":
		var cls := "UNI" if df >= 3 else "LEO"
		var spc: Dictionary = {"N": 50, "L": 40, "R": 40, "A": 28} if cls == "UNI" else {"N": 36, "L": 28, "R": 28, "A": 16}
		var si := 45 if cls == "UNI" else 30
		var wps: Array = [["PPC"], ["PPC"], ["PPC"], ["LL"], ["LL"], ["ML"], ["ML"], ["ML"]] if cls == "UNI" else [["PPC"], ["PPC"], ["LL"], ["LL"], ["ML"], ["ML"]]
		var dn: String = GameData.dropships[cls].n
		var d := static_ent("e", "ds", "DropShip hostil · " + dn, dn, 20, 9, spc, si, wps, 4, 2.0)
		d["big"] = true
		at.ents.append(d)
		mk_en.call(2 if df >= 2 else 1, 17, func(q): return 6 + q * 6)
	else:
		var n: int = 4 + Rng.rnd(2) + (1 if df >= 2 else 0)
		var aa: int = 2 if df >= 1 else 1
		at.gndN = n
		for q in n:
			var gx: int = 13 + Rng.rnd(7)
			var gy: int = 4 + int(floor(q * 9.0 / n)) + Rng.rnd(2)
			at.ents.append(static_ent("e", "gnd", "Blindado %d" % (q + 1), "Blindado", gx, gy, {"N": 16}, 3, [["MG"]], 5, 1.0))
		for q in aa:
			at.ents.append(static_ent("e", "aa", "Batería antiaérea %d" % (q + 1), "Antiaérea", 15 + Rng.rnd(4), 6 + q * 5, {"N": 20}, 3, [["AC5"], ["AC5"]], 4, 1.0))
		if df >= 2: mk_en.call(1, 21, func(_q): return 9)
	at.ui.sel = own()[0].id
	new_turn()
	return true

static func new_turn() -> void:
	at.turn += 1
	at.phase = "move"; at.decl = []; at.ev = []
	for x in at.ents:
		if not alive(x): continue
		if at.turn > 1 and x.kind == "ftr": x.heat = maxi(0, int(x.heat) - int(x.hs))
		x.sd = x.kind == "ftr" and x.heat >= 30
		x.tp = 0 if (x.sd or x.lc or x.fuel <= 0) else maxi(0, int(x.tpS) - int(x.eng))
		var xl: int = 0 if (x.sd or x.lc or x.fuel <= 0) else maxi(0, int(x.tpM) - int(x.tpS))
		x.plan = {"f": x.f, "vq": x.vq, "vr": x.vr, "left": mini(x.tp, int(x.fuel)), "xl": mini(xl, maxi(0, int(x.fuel) - x.tp)), "used": 0, "xu": 0}
		x.lc = false
	at.ui.tgt = null; at.ui.asg = []
	var sel = ent(at.ui.sel) if at.ui.sel != null else null
	if sel == null or not alive(sel):
		var o := own().filter(func(x): return alive(x))
		if not o.is_empty(): at.ui.sel = o[0].id

static func sel():
	return ent(at.ui.sel)

static func speed(vq, vr) -> int:
	return EcoHex.hdist({"q": 0, "r": 0}, {"q": vq, "r": vr})

static func plan_end(x: Dictionary) -> Dictionary:
	return {"q": x.q + x.plan.vq, "r": x.r + x.plan.vr}

static func spend(x: Dictionary) -> bool:
	var pl: Dictionary = x.plan
	if pl.left > 0:
		pl.left -= 1; pl.used += 1
		return true
	if pl.xl > 0:
		pl.xl -= 1; pl.used += 1; pl.xu += 1
		return true
	return false

static func can_spend(x: Dictionary) -> bool:
	return x.plan.left + x.plan.xl > 0

static func turn(dir: int) -> void:
	var x = sel()
	if x == null or not can_spend(x): return
	spend(x)
	x.plan.f = (x.plan.f + dir + 6) % 6

static func accel(k: int) -> void:
	var x = sel()
	if x == null or not can_spend(x): return
	var pl: Dictionary = x.plan
	var D: Array = EcoHex.DIRS[pl.f]
	var nq: int = pl.vq + k * D[0]; var nr: int = pl.vr + k * D[1]
	if speed(nq, nr) > x.vmax: return
	spend(x)
	pl.vq = nq; pl.vr = nr

static func reset_plan() -> void:
	var x = sel()
	if x == null: return
	var tp: int = 0 if (x.sd or x.fuel <= 0) else maxi(0, int(x.tpS) - int(x.eng))
	var xl: int = 0 if (x.sd or x.fuel <= 0) else maxi(0, int(x.tpM) - int(x.tpS))
	x.plan = {"f": x.f, "vq": x.vq, "vr": x.vr, "left": mini(tp, int(x.fuel)), "xl": mini(xl, maxi(0, int(x.fuel) - tp)), "used": 0, "xu": 0}

static func path_of(x: Dictionary) -> Array:
	var n: int = maxi(maxi(absi(x.vq), absi(x.vr)), absi(x.vq + x.vr))
	var out := []
	for i in range(n + 1):
		var t: float = float(i) / n if n != 0 else 0.0
		var q: float = x.q + x.vq * t; var r: float = x.r + x.vr * t
		var h := EcoHex.cube_round(q, -q - r, r)
		out.append({"q": h.q, "r": h.r})
	return out

static func bay(a: Dictionary, w: Dictionary, t: Dictionary) -> Dictionary:
	if a.sd: return {"ok": false, "why": "Apagado por calor"}
	if not w.ok: return {"ok": false, "why": "Destruida"}
	if w.ammo != null and w.ammo <= 0: return {"ok": false, "why": "Sin munición"}
	var d := EcoHex.hdist(a, t)
	if d > w.r[2]: return {"ok": false, "why": "Fuera de alcance"}
	if w.arc != "X" and arcmap(EcoHex.arc_of(EcoHex.rel_ang(a, a.f, t))) != w.arc: return {"ok": false, "why": "Fuera de arco"}
	var parts := [["Artillero", a.gun], ["Alcance", 0 if d <= w.r[0] else (2 if d <= w.r[1] else 4)]]
	if Eco.b(a.fc): parts.append(["Control de tiro dañado", a.fc])
	var hm := heat_mod(a.heat)
	if hm != 0: parts.append(["Calor", hm])
	if Eco.b(a.w): parts.append(["Piloto herido", a.w])
	if t.kind == "ftr" and speed(t.vq, t.vr) >= 6: parts.append(["Objetivo veloz", 1])
	var need := 0
	for p in parts: need += int(p[1])
	return {"ok": need <= 12, "need": need, "parts": parts, "d": d, "why": "Imposible" if need > 12 else ""}

static func bomb_ok(a: Dictionary, t: Dictionary) -> bool:
	if not (a.bombs > 0 and (t.kind == "gnd" or t.kind == "aa" or t.kind == "ds") and alive(t)): return false
	for h in a.path:
		if h.q == t.q and h.r == t.r: return true
	return false

static func bomb_attack(a: Dictionary, t: Dictionary) -> Dictionary:
	if not bomb_ok(a, t): return {"ok": false, "why": "No sobrevuelas el objetivo"}
	var parts := [["Artillero", a.gun], ["Bombardeo en picado", 2]]
	if Eco.b(a.fc): parts.append(["Control de tiro dañado", a.fc])
	if Eco.b(a.w): parts.append(["Piloto herido", a.w])
	var need := 0
	for p in parts: need += int(p[1])
	return {"ok": need <= 12, "need": need, "parts": parts, "d": 0, "why": "Imposible" if need > 12 else ""}

static func ai_move(x: Dictionary) -> void:
	if x.kind != "ftr": return
	var fs := []
	var other: String = "p" if x.side == "e" else "e"
	for y in at.ents:
		if y.side == other and alive(y): fs.append(y)
	if fs.is_empty(): return
	var armt := 0.0; var armm := 0.0
	for k in x.ar: armt += float(x.ar[k])
	for k in x.arMax: armm += float(x.arMax[k])
	var flee: bool = float(x.si) / float(x.siMax) < 0.3 or armt / armm < 0.25
	var best = null
	for df in [0, 1, -1, 2, -2, 3]:
		var c1: int = absi(df)
		if c1 > x.tp: continue
		var f: int = (x.f + df + 6) % 6
		var D: Array = EcoHex.DIRS[f]
		for k in range(-(x.tp - c1), x.tp - c1 + 1):
			var vq: int = x.vq + k * D[0]; var vr: int = x.vr + k * D[1]
			if speed(vq, vr) > x.vmax: continue
			var q: int = x.q + vq; var r: int = x.r + vr
			var sc: float
			if not BattleSpace.is_in(q, r):
				sc = 600.0 if flee else -600.0
			else:
				sc = 0.0
				for t in fs:
					var tp := {"q": t.q + t.vq, "r": t.r + t.vr}
					var d := EcoHex.hdist({"q": q, "r": r}, tp)
					var mine := 0.0; var theirs := 0.0
					for b in x.wp:
						if b.ok and d <= b.r[2] and (b.arc == "X" or arcmap(EcoHex.arc_of(EcoHex.rel_ang({"q": q, "r": r}, f, tp))) == b.arc):
							mine += b.dmg * (1.0 if d <= b.r[1] else 0.6)
					if t.kind == "ftr":
						for b in t.wp:
							if b.ok and d <= b.r[2] and (b.arc == "X" or arcmap(EcoHex.arc_of(EcoHex.rel_ang(tp, t.f, {"q": q, "r": r}))) == b.arc):
								theirs += b.dmg * (1.0 if d <= b.r[1] else 0.6)
					var wgt := 1.6 if t.kind == "cnv" else 1.0
					if flee: sc += -theirs * 1.5 + d * 4
					else: sc += mine * wgt - theirs * 0.6 - absf(d - 7) * 0.7
				sc -= absi(k) * 0.1 + c1 * 0.1
			if best == null or sc > best.sc: best = {"sc": sc, "f": f, "vq": vq, "vr": vr}
	if best != null: x.plan = {"f": best.f, "vq": best.vq, "vr": best.vr, "left": 0, "xl": 0, "used": 0, "xu": 0}

static func apply_move() -> void:
	for x in at.ents:
		if alive(x) and x.side == "e": ai_move(x)
	at.ev = [{"k": "sec", "t": "Movimiento · turno %d" % at.turn}]
	for x in at.ents:
		if not alive(x): continue
		var pl: Dictionary = x.plan
		if x.kind == "cnv":
			x.vq = 2; x.vr = -1
		elif x.kind == "ftr":
			x.fuel = maxi(0, int(x.fuel) - int(pl.get("used", 0)))
			if x.side == "p" and pl.xu > 0:
				var need: int = int(x.pln) + int(pl.xu) + int(x.av)
				var roll: int = Rng.r2()
				var dice: Array = Rng.last_dice.duplicate()
				var ok: bool = roll >= need
				at.ev.append({"k": "chk", "n": x.name, "side": x.side, "title": "Control de sobreempuje (%d punto(s) sobre el empuje seguro)" % pl.xu, "need": need, "dice": dice, "roll": roll, "ok": ok, "okT": "Control mantenido", "failT": "Pérdida de control"})
				if not ok:
					x.lc = true
					pl.f = (pl.f + (-1 if Rng.d6() <= 3 else 1) + 6) % 6
			x.f = pl.f; x.vq = pl.vq; x.vr = pl.vr
		else:
			x.vq = 0; x.vr = 0
		x.path = path_of(x)
		x.q += x.vq; x.r += x.vr
		if not BattleSpace.is_in(x.q, x.r):
			x.fled = true
			at.ev.append({"k": "txt", "t": "%s sale del mapa." % x.name})
	at.phase = "fire"; at.decl = []; at.ui.tgt = null; at.ui.asg = []
	check()
	if at.over != null: return
	ai_fire()

static func ai_fire() -> void:
	for x in at.ents:
		if not (x.side == "e" and alive(x)): continue
		var i := 0
		for w in x.wp:
			var best = null
			for t in at.ents:
				if not (t.side == "p" and alive(t)): continue
				var a := bay(x, w, t)
				if a.ok:
					var sc: float = float(w.dmg) * U.p2(a.need) * (2 - float(t.si) / float(t.siMax)) * (1.5 if t.kind == "cnv" else 1.0)
					if best == null or sc > best.sc: best = {"sc": sc, "t": t}
			if best != null: at.decl.append({"a": x.id, "w": i, "t": best.t.id})
			i += 1

static func auto_fire(x: Dictionary) -> void:
	at.decl = at.decl.filter(func(d): return d.a != x.id)
	var fs := foes().filter(func(y): return alive(y))
	var i := 0
	for w in x.wp:
		var best = null
		for t in fs:
			var a := bay(x, w, t)
			if a.ok:
				var sc: float = float(w.dmg) * U.p2(a.need) * (2 - float(t.si) / float(t.siMax)) * (1.2 if t.kind == "ftr" else 1.0)
				if best == null or sc > best.sc: best = {"sc": sc, "t": t}
		if best != null: at.decl.append({"a": x.id, "w": i, "t": best.t.id})
		i += 1
	if x.bombs > 0:
		var best2 = null
		for t in fs:
			var a2 := bomb_attack(x, t)
			if a2.ok:
				var sc2: float = U.p2(a2.need) * (2 - float(t.si) / float(t.siMax))
				if best2 == null or sc2 > best2.sc: best2 = {"sc": sc2, "t": t}
		var b := 0
		while best2 != null and b < x.bombs:
			at.decl.append({"a": x.id, "bomb": b + 1, "t": best2.t.id})
			b += 1

static func auto_all() -> void:
	for x in own():
		if alive(x): auto_fire(x)

static func damage(t: Dictionary, arc_k: String, dmg: float) -> void:
	var a0: int = int(t.ar[arc_k]); var s0: int = int(t.si)
	var take: int = mini(a0, int(dmg))
	var rem: int = int(dmg) - take
	t.ar[arc_k] = a0 - take
	if rem > 0: t.si = maxi(0, int(t.si) - rem)
	at.ev.append({"k": "sdmg", "u": t.name, "us": t.side, "arc": arc_k, "dmg": dmg, "a0": a0, "a1": t.ar[arc_k], "s0": s0, "s1": t.si})
	if rem > 0 and t.si > 0 and t.kind == "ftr":
		var roll: int = Rng.r2()
		var dice: Array = Rng.last_dice.duplicate()
		var res := ""
		if roll >= 9:
			var k: int = Rng.d6()
			if k == 1:
				t.av += 1; res = "Aviónica dañada (+1 a las tiradas de control)"
			elif k == 2:
				t.fc += 1; res = "Control de tiro dañado (+1 para impactar)"
			elif k == 3:
				t.eng += 1; res = "Motor dañado (−1 de empuje)"
			elif k == 4:
				var okw := []
				for b in t.wp:
					if b.ok: okw.append(b)
				if not okw.is_empty():
					var bw: Dictionary = Rng.pick(okw)
					bw.ok = false
					res = "Arma destruida: %s (%s)" % [wpn(bw.k).n, EcoData.tab("AARC")[bw.arc]]
				else:
					t.hs = maxi(2, int(t.hs) - 2); res = "Disipadores dañados"
			elif k == 5:
				t.fuel = maxi(0, int(t.fuel) - 20); res = "Depósito perforado (−20 de combustible)"
			else:
				t.w += 1; res = "Piloto herido"
				if t.w >= 3:
					t.si = 0; t["pdead"] = true; res = "El piloto muere y el caza se pierde"
		at.ev.append({"k": "scrit", "u": t.name, "us": t.side, "dice": dice, "roll": roll, "res": res})
	if t.si <= 0: at.ev.append({"k": "txt", "t": "%s queda destruido." % t.name})

static func fire() -> void:
	at.ev = [{"k": "sec", "t": "Fuego · turno %d" % at.turn}]
	var plan := []
	for d in at.decl:
		var a: Dictionary = ent(d.a); var t: Dictionary = ent(d.t)
		if d.has("bomb") and Eco.b(d.bomb):
			plan.append({"a": a, "t": t, "bomb": true, "att": bomb_attack(a, t)})
		else:
			var w: Dictionary = a.wp[d.w]
			plan.append({"a": a, "t": t, "w": w, "bomb": false, "att": bay(a, w, t)})
	for p in plan:
		if not p.att.ok: continue
		var roll: int = Rng.r2()
		var dice: Array = Rng.last_dice.duplicate()
		var hit: bool = roll >= p.att.need
		at.ev.append({"k": "atk", "a": p.a.name, "as": p.a.side, "t": p.t.name, "ts": p.t.side, "w": "Bomba de alto explosivo" if p.bomb else "%s (%s)" % [wpn(p.w.k).n, Eco.ns(p.w.dmg)], "wl": "", "need": p.att.need, "parts": p.att.parts, "dice": dice, "roll": roll, "hit": hit})
		if p.bomb:
			p.a.bombs -= 1
		else:
			p.a.heat += p.w.heat
			if p.w.ammo != null: p.w.ammo -= 1
		if hit:
			var arc_k: String = arcmap(EcoHex.arc_of(EcoHex.rel_ang(p.t, p.t.f, p.a))) if (p.t.kind == "ftr" or p.t.kind == "ds" or p.t.kind == "cnv") else "N"
			var was: bool = p.t.si > 0
			damage(p.t, arc_k, 10 if p.bomb else p.w.dmg)
			if was and p.t.si <= 0 and p.a.side == "p": p.a.kills += 1
	at.decl = []
	at.fired = true
	check()

static func check() -> void:
	var P := own()
	var pl := P.filter(func(x): return alive(x))
	var en := foes()
	var e_al := en.filter(func(x): return alive(x))
	var m: String = at.mis.k
	if pl.is_empty():
		var any_fled := false; var any_dead := false
		for x in P:
			if x.fled and x.si > 0: any_fled = true
			if x.si <= 0: any_dead = true
		at.over = "retreat" if (any_fled and not any_dead) else "lose"
		return
	var ftr_alive := false
	for x in e_al:
		if x.kind == "ftr": ftr_alive = true
	var last_turn: bool = at.turn >= at.maxT and at.phase == "fire"
	if m == "cap":
		if not ftr_alive: at.over = "win"
		elif last_turn: at.over = "draw"
	elif m == "esc":
		var c = null
		for x in at.ents:
			if x.kind == "cnv": c = x; break
		if c.si <= 0: at.over = "lose"
		elif c.fled or not ftr_alive: at.over = "win"
		elif last_turn: at.over = "win"
	elif m == "int":
		var d = null
		for x in en:
			if x.kind == "ds": d = x; break
		if d.si <= 0: at.over = "win"
		elif last_turn: at.over = "draw"
	else:
		var g := en.filter(func(x): return x.kind == "gnd")
		var k := 0
		for x in g:
			if x.si <= 0: k += 1
		if k == g.size(): at.over = "win"
		elif last_turn: at.over = "win" if k >= int(ceil(g.size() * 0.6)) else "draw"

## atEnd: resultado de la misión. Devuelve las líneas del informe y deja at = null.
static func end(res: String) -> Array:
	var S := GameState.s
	var j: Dictionary = at.job
	var lines := []
	var bombs_used := 0
	var kills := 0
	list()
	for x in own():
		var a = null
		for z in S.aero:
			if z.id == x.src: a = z; break
		if a == null: continue
		bombs_used += int(x.get("b0", 0)) - int(x.bombs)
		kills += int(x.kills)
		if x.si <= 0:
			if Eco.b(x.get("pdead")):
				lines.append("%s muere y se pierde el %s." % [a.pil.name, AFT()[a.key].n])
			else:
				var roll: int = Rng.r2()
				if roll >= 6:
					var p: Dictionary = a.pil
					p.w = mini(2, int(x.w) + 1); p.k += x.kills
					S.apool.append(p)
					lines.append("Se pierde el %s; %s se eyecta y sobrevive%s. Queda en la reserva de pilotos." % [AFT()[a.key].n, p.name, (" (%d herida(s))" % p.w) if p.w != 0 else ""])
				else:
					lines.append("%s muere y se pierde el %s." % [a.pil.name, AFT()[a.key].n])
			S.aero.erase(a)
		else:
			var wk := []; var am := []
			for w in x.wp:
				wk.append(w.ok); am.append(w.ammo)
			a.st = {"ar": x.ar.duplicate(), "si": x.si, "eng": x.eng, "fc": x.fc, "av": x.av, "wk": wk, "am": am}
			a.m = int(a.get("m", 0)) + 1
			var p2: Dictionary = a.pil
			p2.m = int(p2.get("m", 0)) + 1
			p2.k = int(p2.get("k", 0)) + int(x.kills)
			p2.w = x.w
			if p2.k >= 3 and p2.g > 2 and not Eco.b(p2.get("t1")):
				p2.g -= 1; p2["t1"] = 1
				lines.append("%s mejora su artillería (%d)." % [p2.name, int(p2.g)])
			if p2.m >= 5 and p2.p > 2 and not Eco.b(p2.get("t2")):
				p2.p -= 1; p2["t2"] = 1
				lines.append("%s mejora su pilotaje (%d)." % [p2.name, int(p2.p)])
			if x.fled: lines.append("%s se retira del combate." % p2.name)
	var pay := 0; var salv := 0
	if res == "win" or res == "draw":
		var frac: float = 1.0 if res == "win" else 0.4
		pay = Eco.jround(float(j.rew) * frac / 500.0) * 500
		if res == "win":
			for x in foes():
				if x.kind == "ftr" and x.si <= 0: salv += Eco.jround(float(AFT()[x.key].c) * 0.12 / 1000.0) * 1000
		S.cb += pay + salv
		lines.push_front(("Misión cumplida. Cobras %s C%s." % [U.fmt(pay), (" y recuperas material de cazas enemigos por %s C" % U.fmt(salv)) if salv != 0 else ""]) if res == "win" else ("Misión a medias. El cliente paga solo el 40 %%: %s C." % U.fmt(pay)))
	else:
		lines.push_front("Retirada. Sin pago." if res == "retreat" else "Misión fracasada. Sin pago.")
	var bc: int = maxi(0, bombs_used) * 4000
	if bc != 0:
		S.cb -= bc
		lines.append("Bombas gastadas: %s C." % U.fmt(bc))
	Company.add_days(int(j.days))
	S.ajobs.list = S.ajobs.list.filter(func(x): return x.id != j.id)
	var word: String = "cumplida" if res == "win" else ("parcial" if res == "draw" else ("retirada" if res == "retreat" else "fracasada"))
	Company.jlog("Misión aérea «%s»: %s%s." % [AK()[j.k].n, word, (" (+%s C)" % U.fmt(pay + salv)) if pay != 0 else ""])
	Eco.save()
	at = null
	return lines

# --- órdenes de la interfaz sobre las declaraciones (ACT.atdecl)
static func declare(me_id, tgt_id, asg: Array) -> void:
	## asg: índices de arma (int) o 'b1','b2'... (String) para las bombas
	var me = ent(me_id); var t = ent(tgt_id)
	if me == null or t == null: return
	at.decl = at.decl.filter(func(d): return not (d.a == me.id and d.t == t.id))
	for k in asg:
		if k is String:
			var b := int(k.substr(1))
			at.decl = at.decl.filter(func(d): return not (d.a == me.id and d.get("bomb") == b))
			at.decl.append({"a": me.id, "bomb": b, "t": t.id})
		else:
			at.decl = at.decl.filter(func(d): return not (d.a == me.id and d.get("w") == k and not d.has("bomb")))
			at.decl.append({"a": me.id, "w": k, "t": t.id})
