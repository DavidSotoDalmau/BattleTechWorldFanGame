class_name LocalJobs
extends RefCounted
## Trabajos locales, combate a pie por turnos y armería. Traducción de src/js/ui/30-trabajos-locales.js SIN interfaz.
## Estado del combate a pie: `LocalJobs.fc` (equivale a FC; null si no hay). Unidades: Dictionary con los mismos campos que en la web
## (id, side p/e/c, ch, wr, n, x, y, ap, st ok/down/dead/cap/fled, aim, cv, mvd, sn, wi, carry, hp, hp0, mhp, av, slow, wa, kit, ob, al, bound, fx).
## Las fases enemigas se resuelven de forma síncrona (equivale a window.FCFAST de la web); la UI puede animar leyendo `fc.log`.
## Los textos del registro usan BBCode ([b]..[/b]) en lugar de HTML.

static var fc: Variant = null
static var last_result: Dictionary = {}   ## resultado del último fc_finish (la UI lo lee cuando el motor cierra el combate)

const FDIRS := [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]

static func D() -> Dictionary: return CityDeps.jload("jobs")
static func FW() -> Dictionary: return D()["FW"]
static func FA() -> Dictionary: return D()["FA"]
static func JK() -> Dictionary: return D()["JK"]
static func KITC() -> int: return int(D()["KITC"])
static func BASEKIT() -> String: return D()["BASEKIT"]
static func st() -> Dictionary: return GameState.s
static func STL(k: String) -> bool: return k == "inf" or k == "sab"

# ---------- equipo ----------
static func eq_of(w: Dictionary) -> Dictionary:
	if not (w.get("eq") is Dictionary):
		w["eq"] = {"a": "pist", "s": "stun", "ar": "vest", "kit": 1}
	return w["eq"]

static func fc_mig() -> void:
	var S := st()
	if not S.has("inv") or S["inv"] == null: S["inv"] = {}
	for w in S.get("warriors", []): eq_of(w)
	for w in S.get("recruits", []): eq_of(w)

static func eq_line(w: Dictionary) -> String:
	var e := eq_of(w)
	return "%s · %s · %s · %d botiquín(es)" % [FW()[e["a"]]["n"], FW()[e["s"]]["n"], FA()[e["ar"]]["n"], int(e["kit"])]

# ---------- tablón ----------
static func job_make(k: String, df: int = -1, bonus: float = 1.0, cl: String = "") -> Dictionary:
	var id := CityDeps.new_id()
	if df < 0:
		var r := Rng.r.randf()
		df = 0 if r < 0.35 else (1 if r < 0.7 else (2 if r < 0.9 else 3))
	var jm: Array = D()["JM"]
	var rew := CityDeps.jround(float(JK()[k]["b"]) * float(jm[df]) * (0.85 + Rng.r.randf() * 0.3) * (bonus if bonus != 0.0 else 1.0) / 500.0) * 500
	var days := int(JK()[k]["d"])
	var client := cl if cl != "" else str(Rng.pick(D()["CLIENTS"]))
	var tg: Variant = null
	if k == "bnt": tg = str(Rng.pick(Fichas.D()["FIRST"])) + " " + str(Rng.pick(Fichas.D()["LAST"]))
	return {"id": id, "k": k, "df": df, "rew": rew, "days": days, "cl": client, "tg": tg}

static func job_gen() -> void:
	var S := st()
	var n := (4 + Rng.rnd(3)) if CityDeps.inhab(str(S["loc"])) else (2 + Rng.rnd(2))
	var L: Array = []
	var ks: Array = JK().keys()
	for i in n: L.append(job_make(Rng.pick(ks)))
	S["jobs"] = {"sys": S["loc"], "day": S["day"], "list": L}

static func jobs_ensure() -> Array:
	var S := st()
	if not S.has("jobs") or S["jobs"] == null or S["jobs"].get("sys") != S["loc"] or int(S["day"]) - int(S["jobs"]["day"]) >= 7:
		job_gen()
	return S["jobs"]["list"]

static func job_desc(j: Dictionary) -> String:
	var cl := str(j["cl"])
	match j["k"]:
		"bnt": return "%s ofrece recompensa por [b]%s[/b]. Vivo paga el 100 %%; muerto, solo el 55 %%. Usa el aturdidor." % [cl, j["tg"]]
		"ban": return "Una banda se ha atrincherado cerca de %s. Acaba con todos (o hazles rendirse)." % cl
		"esc": return "Lleva a un representante de %s hasta la salida del otro lado de la zona. Habrá emboscadas y refuerzos." % cl
		"crg": return "Bandidos robaron un cargamento de %s. Recógelo y llévalo hasta tu punto de extracción." % cl
		"inf": return "%s quiere los datos de un terminal protegido. Entra sin ser visto, hackéalo y sal por donde has venido. Si saltas la alarma, llegarán refuerzos. Sin alarma, +25 %%." % cl
		"sab": return "%s paga por inutilizar dos generadores de un rival. Sigilo, cargas y salida limpia. Sin alarma, +25 %%." % cl
		"def": return "Protege una instalación de %s durante 9 rondas frente a oleadas de asaltantes. Si cae, el trabajo fracasa." % cl
	return "Rehenes de %s están retenidos. Libéralos y escóltalos hasta la salida." % cl

static func job_new_search() -> void:
	## ACT.jobnew: «Buscar más (1 día)»
	CityDeps.add_days(1)
	job_gen()

static func squad_new(jid: Variant) -> Dictionary:
	var pc: Variant = Fichas.pc_w()
	return {"jid": jid, "ids": [pc["id"]] if pc != null else []}

static func squad_toggle(sq: Dictionary, id: Variant) -> void:
	var i: int = (sq["ids"] as Array).find(id)
	if i >= 0: sq["ids"].remove_at(i)
	elif (sq["ids"] as Array).size() < 3: sq["ids"].append(id)

static func squad_recommended(j: Dictionary) -> int:
	return [2, 3, 3, 3][int(j["df"])]

static func can_work() -> bool:
	var pc: Variant = Fichas.pc_w()
	return pc != null and int(pc["w"]) <= 3

# ---------- motor táctico ----------
static func fd(a: Dictionary, b: Dictionary) -> int:
	return maxi(absi(int(a["x"]) - int(b["x"])), absi(int(a["y"]) - int(b["y"])))

static func fc_map(C: int, R: int) -> Array:
	for tr in 40:
		var g: Array = []
		for y in R:
			var row: Array = []
			row.resize(C); row.fill(0)
			g.append(row)
		var nw := 3 + Rng.rnd(3)
		for i in nw:
			var hz := Rng.r.randf() < 0.5
			var length := 2 + Rng.rnd(3)
			var x := 2 + Rng.rnd(C - 4)
			var y := 1 + Rng.rnd(R - 2)
			for k in length:
				var xx := (x + k) if hz else x
				var yy := y if hz else (y + k)
				if xx >= 2 and xx <= C - 3 and yy >= 0 and yy < R: g[yy][xx] = 1
		var nc := 5 + Rng.rnd(5)
		for i in nc:
			var x := 2 + Rng.rnd(C - 4)
			var y := Rng.rnd(R)
			if g[y][x] == 0: g[y][x] = 2
		# conectividad
		var seen := {"0,%d" % (R >> 1): true}
		var q: Array = [[0, R >> 1]]
		var qi := 0
		while qi < q.size():
			var cur: Array = q[qi]; qi += 1
			for d in FDIRS:
				var nx: int = cur[0] + d[0]
				var ny: int = cur[1] + d[1]
				var key := "%d,%d" % [nx, ny]
				if nx < 0 or ny < 0 or nx >= C or ny >= R or g[ny][nx] != 0 or seen.has(key): continue
				seen[key] = true
				q.append([nx, ny])
		var fl := 0
		for r in g:
			for v in r:
				if v == 0: fl += 1
		if seen.size() >= fl * 0.97 and seen.has("%d,%d" % [C - 1, R >> 1]): return g
	var g2: Array = []
	for y in R:
		var row2: Array = []
		row2.resize(C); row2.fill(0)
		g2.append(row2)
	return g2

static func fc_at(x: int, y: int) -> Variant:
	for u in fc["units"]:
		if int(u["x"]) == x and int(u["y"]) == y and u["st"] == "ok": return u
	return null

static func fc_line(a: Dictionary, b: Dictionary) -> Dictionary:
	var x0 := int(a["x"]); var y0 := int(a["y"])
	var x1 := int(b["x"]); var y1 := int(b["y"])
	var dx := absi(x1 - x0); var dy := absi(y1 - y0)
	var sx := 1 if x0 < x1 else -1
	var sy := 1 if y0 < y1 else -1
	var e := dx - dy
	var wall := false; var crate := false
	for n in 40:
		if x0 == x1 and y0 == y1: break
		var e2 := 2 * e
		if e2 > -dy:
			e -= dy; x0 += sx
		if e2 < dx:
			e += dx; y0 += sy
		if x0 == x1 and y0 == y1: break
		var v: int = fc["g"][y0][x0]
		if v == 1: wall = true
		elif v == 2: crate = true
	return {"wall": wall, "crate": crate}

static func fc_mv(u: Dictionary) -> int:
	return maxi(1, 3 - (1 if CityDeps.truthy(u.get("slow")) else 0) - (1 if CityDeps.truthy(u.get("carry")) else 0) - (1 if CityDeps.truthy(u.get("sn")) else 0))

static func fc_reach(u: Dictionary) -> Dictionary:
	var F: Dictionary = fc
	var start := "%d,%d" % [u["x"], u["y"]]
	var m := {start: 0}
	var q: Array = [[int(u["x"]), int(u["y"]), 0]]
	var qi := 0
	var mv := fc_mv(u)
	while qi < q.size():
		var cur: Array = q[qi]; qi += 1
		if cur[2] >= mv: continue
		for d in FDIRS:
			var nx: int = cur[0] + d[0]
			var ny: int = cur[1] + d[1]
			var k := "%d,%d" % [nx, ny]
			if nx < 0 or ny < 0 or nx >= F["C"] or ny >= F["R"] or F["g"][ny][nx] != 0 or m.has(k) or fc_at(nx, ny) != null: continue
			m[k] = cur[2] + 1
			q.append([nx, ny, cur[2] + 1])
	m.erase(start)
	return m

static func log_add(e: Dictionary) -> void:
	var L: Array = fc["log"]
	L.push_front(e)
	if L.size() > 80: L.pop_back()

static func txt(m: String) -> void:
	log_add({"t": "txt", "m": m})

static func fc_th(a: Dictionary, t: Dictionary, wi: Variant = null) -> Dictionary:
	var wid: Variant = a["wa"][int(a["wi"]) if wi == null else int(wi)]
	var fw: Variant = FW().get(wid)
	if fw == null: return {"ok": false, "why": "Sin arma"}
	var d := fd(a, t)
	if d > int(fw["rg"]) * 2: return {"ok": false, "why": "Fuera de alcance"}
	var L := fc_line(a, t)
	if L["wall"]: return {"ok": false, "why": "Sin línea de visión"}
	var parts: Array = []
	var df := 0
	var half := int(ceilf(float(fw["rg"]) / 2.0))
	var adds: Array = [
		["" if d <= half else ("alcance medio" if d <= int(fw["rg"]) else "alcance largo"), 0 if d <= half else (2 if d <= int(fw["rg"]) else 4)],
		["cobertura", 2 if (L["crate"] or CityDeps.truthy(t.get("cv"))) else 0],
		["objetivo en movimiento", 1 if CityDeps.truthy(t.get("mvd")) else 0],
		["apuntar", -2 if CityDeps.truthy(a.get("aim")) else 0],
		["heridas", int(floorf(float(a["ch"].get("w", 0)) / 2.0)) if CityDeps.truthy(a["ch"].get("w")) else 0]]
	for ad in adds:
		if ad[1] != 0:
			parts.append("%s %s%d" % [ad[0], "+" if ad[1] > 0 else "", ad[1]])
			df += ad[1]
	var c := Fichas.rpg_check(a["ch"], "arm", df)
	return {"ok": true, "need": c["need"], "p": U.p2(int(c["need"])), "parts": ", ".join(parts) if not parts.is_empty() else "sin modificadores", "fw": fw, "wid": wid, "d": d, "far": d > half, "mods": c["parts"]}

static func fc_hurt(t: Dictionary, dmg: int, nl: bool) -> void:
	t["hp"] = maxi(0, int(t["hp"]) - dmg)
	if int(t["hp"]) <= 0 and t["st"] == "ok":
		if t["side"] == "p" or t["side"] == "c":
			t["st"] = "dead" if (t["side"] == "c" and not nl) else "down"
		else:
			t["st"] = "cap" if nl else "dead"
		if CityDeps.truthy(t.get("carry")):
			fc["cargo"] = {"x": t["x"], "y": t["y"]}
			t["carry"] = 0
			txt("[b]%s[/b] suelta el cargamento." % t["n"])
		txt("[b]%s[/b] %s." % [t["n"], "cae muerto" if t["st"] == "dead" else ("queda inconsciente (capturado)" if t["st"] == "cap" else "cae herido de gravedad")])

static func fc_shoot(a: Dictionary, t: Dictionary) -> bool:
	var th := fc_th(a, t)
	if not th["ok"] or int(a["ap"]) < 1: return false
	a["ap"] = int(a["ap"]) - 1
	var fw: Dictionary = th["fw"]
	var n := int(fw.get("sh", 1)) if CityDeps.truthy(fw.get("sh")) else 1
	var s := 0
	while s < n and t["st"] == "ok":
		var need := clampi(int(th["need"]) + s, 2, 13)
		var roll := Rng.r2()
		var dice: Array = Rng.last_dice.duplicate()
		var ok := roll >= need
		var raw := 0; var dmg := 0
		if ok:
			raw = int(fw["dm"]) + Rng.rnd(3) - (2 if (CityDeps.truthy(fw.get("sc")) and th["far"]) else 0)
			raw = maxi(0, raw)
			dmg = maxi(0, raw - int(t["av"]))
		log_add({"t": "atk", "sd": a["side"], "n": a["n"], "tn": t["n"], "wp": str(fw["n"]) + ((" (disparo %d)" % (s + 1)) if n > 1 else ""), "parts": str(th["parts"]) + ((", ráfaga +%d" % s) if s > 0 else ""), "need": need, "dice": dice, "roll": roll, "ok": ok, "raw": raw, "av": t["av"], "dmg": dmg})
		if ok and dmg > 0: fc_hurt(t, dmg, CityDeps.truthy(fw.get("nl")))
		s += 1
	a["sn"] = 0
	fc_noise(a, CityDeps.truthy(fw.get("nl")))
	a["aim"] = 0
	return true

static func fc_melee(a: Dictionary, t: Dictionary) -> bool:
	if int(a["ap"]) < 1 or fd(a, t) != 1: return false
	a["ap"] = int(a["ap"]) - 1
	var sneak: bool = t.get("al") != null and int(t["al"]) == 0
	var wnd: int = int(floorf(float(a["ch"].get("w", 0)) / 2.0)) if CityDeps.truthy(a["ch"].get("w")) else 0
	var df := (1 if CityDeps.truthy(t.get("cv")) else 0) + wnd - (3 if sneak else 0)
	var c := Fichas.rpg_check(a["ch"], "arm", df)
	var roll := Rng.r2()
	var dice: Array = Rng.last_dice.duplicate()
	var ok := roll >= int(c["need"])
	var raw := 0; var dmg := 0
	if ok:
		raw = 2 + Rng.rnd(3) + maxi(0, Fichas.attr_bonus(a["ch"], "BOD")) + (99 if sneak else 0)
		dmg = maxi(0, raw - int(floorf(float(t["av"]) / 2.0)))
	log_add({"t": "atk", "sd": a["side"], "n": a["n"], "tn": t["n"], "wp": "Cuerpo a cuerpo (no letal)", "parts": ("+%d" % df) if df != 0 else "sin modificadores", "need": c["need"], "dice": dice, "roll": roll, "ok": ok, "raw": raw, "av": int(floorf(float(t["av"]) / 2.0)), "dmg": dmg})
	if ok and dmg > 0: fc_hurt(t, dmg, true)
	if sneak and t["st"] == "ok": fc_alert(t, "Un guardia ha notado el ataque.")
	a["sn"] = 0
	a["aim"] = 0
	return true

static func fc_move(u: Dictionary, x: int, y: int) -> bool:
	var r := fc_reach(u)
	if int(u["ap"]) < 1 or not r.has("%d,%d" % [x, y]): return false
	u["x"] = x; u["y"] = y; u["ap"] = int(u["ap"]) - 1; u["mvd"] = 1; u["cv"] = 0; u["aim"] = 0
	var cg: Variant = fc.get("cargo")
	if cg != null and u["side"] == "p" and not CityDeps.truthy(u.get("carry")) and int(cg["x"]) == x and int(cg["y"]) == y:
		u["carry"] = 1
		fc["cargo"] = null
		txt("[b]%s[/b] recoge el cargamento. ¡Llévalo al borde izquierdo!" % u["n"])
	return true

static func fc_heal(u: Dictionary) -> Variant:
	## devuelve null si se curó o el mensaje de error
	if int(u["ap"]) < 1 or int(u["kit"]) < 1: return "Sin botiquín"
	var cand: Array = []
	for t in fc["units"]:
		if t["side"] == "p" and t["st"] == "ok" and int(t["hp"]) < int(t["mhp"]) and fd(u, t) <= 1: cand.append(t)
	cand.sort_custom(func(a, b): return float(a["hp"]) / float(a["mhp"]) < float(b["hp"]) / float(b["mhp"]))
	if cand.is_empty(): return "Nadie herido a tu lado"
	var t: Dictionary = cand[0]
	u["ap"] = int(u["ap"]) - 1
	u["kit"] = int(u["kit"]) - 1
	var c := Fichas.rpg_check(u["ch"], "med", 0)
	var roll := Rng.r2()
	var dice: Array = Rng.last_dice.duplicate()
	var ok := roll >= int(c["need"])
	var h := (4 + Rng.rnd(3)) if ok else 2
	t["hp"] = mini(int(t["mhp"]), int(t["hp"]) + h)
	log_add({"t": "chk", "n": u["n"], "lbl": "Primeros auxilios sobre " + str(t["n"]), "need": c["need"], "dice": dice, "roll": roll, "ok": ok, "res": "recupera %d PG" % h})
	return null

# ---------- IA ----------
static func fc_ai(u: Dictionary) -> void:
	if u.get("al") != null and int(u["al"]) == 0:
		fc_guard(u)
		return
	if int(u["hp"]) <= float(u["mhp"]) * 0.4:
		var need := 8 if CityDeps.truthy(u.get("ob")) else 7
		var roll := Rng.r2()
		var dice: Array = Rng.last_dice.duplicate()
		var ok := roll >= need
		var res := "sigue luchando"
		if ok: res = "se rinde" if (CityDeps.truthy(u.get("ob")) or Rng.r.randf() < 0.5) else "huye"
		log_add({"t": "chk", "n": u["n"], "lbl": "Moral (herido)", "need": need, "dice": dice, "roll": roll, "ok": ok, "res": res})
		if ok:
			if CityDeps.truthy(u.get("ob")) or Rng.r.randf() < 0.5:
				u["st"] = "cap"
				txt("[b]%s[/b] tira el arma y se rinde." % u["n"])
			else:
				u["st"] = "fled"
				txt("[b]%s[/b] huye del lugar." % u["n"])
			return
	var i := 0
	while i < 2 and fc != null and u["st"] == "ok" and int(u["ap"]) > 0 and not fc["over"]:
		var tg: Array = []
		for t in fc["units"]:
			if (t["side"] == "p" or (t["side"] == "c" and not CityDeps.truthy(t.get("bound")))) and t["st"] == "ok": tg.append(t)
		if tg.is_empty(): return
		var best: Variant = null
		var bs := 0.0
		for t in tg:
			var th := fc_th(u, t)
			if not th["ok"]: continue
			var s: float = float(th["p"]) * (1.0 + (0.4 if t["side"] == "c" else 0.0) + (1.0 - float(t["hp"]) / float(t["mhp"])) * 0.5) * (float(th["fw"]["dm"]) + 1.0)
			if s > bs:
				bs = s; best = t
		if best != null and bs > 0.35:
			fc_shoot(u, best)
			i += 1
			continue
		# moverse
		var r := fc_reach(u)
		var tgt: Dictionary = tg[0]
		for k in range(1, tg.size()):
			if not (fd(u, tgt) <= fd(u, tg[k])): tgt = tg[k]
		var bt: Variant = null
		var bsc := fd(u, tgt) * 2.0 + (0.0 if CityDeps.truthy(u.get("cv")) else 0.1)
		var rg := int(FW()[u["wa"][0]]["rg"])
		for key in r.keys():
			var xy: PackedStringArray = (key as String).split(",")
			var x := int(xy[0]); var y := int(xy[1])
			var p := {"x": x, "y": y}
			var los: bool = not fc_line(p, tgt)["wall"]
			var d := fd(p, tgt)
			var sc: float = d * 2.0 - (3.0 if (los and d <= rg) else 0.0) - (0.5 if los else 0.0)
			for dd in FDIRS:
				var gx: int = x + dd[0]
				var gy: int = y + dd[1]
				if gx >= 0 and gy >= 0 and gx < fc["C"] and gy < fc["R"] and fc["g"][gy][gx] == 2: sc -= 0.4
			if sc < bsc:
				bsc = sc; bt = [x, y]
		if bt != null: fc_move(u, bt[0], bt[1])
		else:
			u["ap"] = int(u["ap"]) - 1
			u["cv"] = 1
		i += 1

static func fc_client(c: Dictionary) -> void:
	if c["st"] != "ok" or CityDeps.truthy(c.get("bound")) or CityDeps.truthy(c.get("fx")): return
	var F: Dictionary = fc
	var r := fc_reach(c)
	var ex: int = (int(F["C"]) - 1) if F["k"] == "esc" else 0
	var ey: int = int(F["R"]) >> 1
	var foes: Array = []
	for u in F["units"]:
		if u["side"] == "e" and u["st"] == "ok": foes.append(u)
	var bt: Variant = null
	var bs := 1e9
	for key in r.keys():
		var xy: PackedStringArray = (key as String).split(",")
		var x := int(xy[0]); var y := int(xy[1])
		var sc := absi(x - ex) * 2.0 + absi(y - ey) * 0.4
		for f in foes:
			var d := fd(f, {"x": x, "y": y})
			if d <= 2: sc += 3.0
			elif d <= 4: sc += 1.0
		for dd in FDIRS:
			var gx: int = x + dd[0]
			var gy: int = y + dd[1]
			if gx >= 0 and gy >= 0 and gx < F["C"] and gy < F["R"] and F["g"][gy][gx] == 2: sc -= 0.5
		if sc < bs:
			bs = sc; bt = [x, y]
	var here := absi(int(c["x"]) - ex) * 2.0 + absi(int(c["y"]) - ey) * 0.4
	if bt != null and bs < here:
		c["x"] = bt[0]; c["y"] = bt[1]; c["mvd"] = 1

# ---------- flujo de turnos ----------
static func fc_round() -> void:
	var F: Dictionary = fc
	F["round"] = int(F["round"]) + 1
	if int(F["round"]) > int(F["max"]):
		if F["k"] == "def": fc_finish("win")
		else: fc_finish("time")
		return
	if F["k"] == "def" and int(F["round"]) % 2 == 1:
		fc_spawn(1 + (1 if int(F["df"]) > 1 else 0) + (1 if int(F["round"]) >= 5 else 0), "¡Una oleada de asaltantes llega por el borde derecho!")
	if int(F["rein"]) != 0 and int(F["round"]) == int(F["rein"]):
		F["rein"] = 0
		fc_spawn(2 + (1 if int(F["df"]) > 1 else 0), "[b]¡Refuerzos de seguridad por el borde derecho![/b]")
	if (F["k"] == "esc" and (int(F["round"]) == 2 or int(F["round"]) == 4)) or (F["k"] == "hos" and int(F["round"]) == 3):
		var n: int = (1 + (1 if int(F["df"]) > 1 else 0)) if F["k"] == "esc" else 1
		var fs := 0
		var C: int = F["C"]; var R: int = F["R"]
		for i in n:
			var y: int = Rng.pick([0, R - 1, 1, R - 2])
			var spots: Array = []
			for sp in [[C - 1, y], [C - 2, y], [C - 1, 1 if y == 0 else y - 1]]:
				if F["g"][sp[1]][sp[0]] == 0 and fc_at(sp[0], sp[1]) == null: spots.append(sp)
			if not spots.is_empty():
				F["units"].append(fc_foe(spots[0][0], spots[0][1], false))
				fs += 1
		if fs > 0: txt("[b]¡Llegan refuerzos enemigos por el borde derecho![/b]")
	var pa := Rng.r2()
	var pd: Array = Rng.last_dice.duplicate()
	var ea := Rng.r2()
	var ed: Array = Rng.last_dice.duplicate()
	F["first"] = "p" if pa >= ea else "e"
	F["second"] = false
	log_add({"t": "init", "pa": pa, "pd": pd, "ea": ea, "ed": ed, "first": F["first"], "round": F["round"]})
	fc_phase(F["first"])

static func fc_spawn(n: int, msg: String) -> void:
	var F: Dictionary = fc
	var c := 0
	var C: int = F["C"]; var R: int = F["R"]
	for i in n:
		var y: int = Rng.pick([0, R - 1, 1, R - 2, R >> 1])
		var spots: Array = []
		for sp in [[C - 1, y], [C - 2, y], [C - 1, 1 if y == 0 else y - 1]]:
			if F["g"][sp[1]][sp[0]] == 0 and fc_at(sp[0], sp[1]) == null: spots.append(sp)
		if not spots.is_empty():
			F["units"].append(fc_foe(spots[0][0], spots[0][1], false))
			c += 1
	if c > 0: txt(msg if msg.begins_with("[") else "[b]" + msg + "[/b]")

# ---------- sigilo ----------
static func fc_alert(g: Dictionary, why: String) -> void:
	if g.get("al") == null or int(g["al"]) != 0: return
	g["al"] = 1
	var F: Dictionary = fc
	if not F["alarm"]:
		F["alarm"] = true
		F["rein"] = int(F["round"]) + 3
		txt("[b]¡ALARMA![/b] %s Llegarán refuerzos en 3 rondas." % why)
	else:
		txt("[b]%s[/b] da la voz de alarma." % g["n"])
	for o in F["units"]:
		if o["side"] == "e" and o["st"] == "ok" and o.get("al") != null and int(o["al"]) == 0 and fd(o, g) <= 5: o["al"] = 1

static func fc_noise(a: Dictionary, nl: bool) -> void:
	if not fc["stealth"] or nl: return
	var gs: Array = []
	for o in fc["units"]:
		if o["side"] == "e" and o["st"] == "ok" and o.get("al") != null and int(o["al"]) == 0 and fd(o, a) <= 7: gs.append(o)
	if not gs.is_empty(): fc_alert(gs[0], "El disparo ha alertado a los guardias.")

static func fc_detect() -> void:
	var F: Dictionary = fc
	if not F["stealth"] or int(F["round"]) < 2: return
	var ps: Array = []
	for u in F["units"]:
		if u["side"] == "p" and u["st"] == "ok": ps.append(u)
	var guards: Array = []
	for g in F["units"]:
		if g["side"] == "e" and g["st"] == "ok" and g.get("al") != null and int(g["al"]) == 0: guards.append(g)
	for g in guards:
		if int(g["al"]) != 0: continue
		var vis: Variant = null
		var bd := 99
		for p in ps:
			var d := fd(g, p)
			if d <= 5 and d < bd and not fc_line(g, p)["wall"]:
				bd = d; vis = p
		if vis == null: continue
		var df := (1 if bd <= 2 else (0 if bd <= 3 else (-1 if bd <= 4 else -2))) + (-2 if CityDeps.truthy(vis.get("sn")) else 0) + (1 if (CityDeps.truthy(vis.get("mvd")) and not CityDeps.truthy(vis.get("sn"))) else 0) + (-1 if CityDeps.truthy(vis.get("cv")) else 0) + (1 if int(vis["av"]) >= 3 else 0)
		var c := Fichas.rpg_check(vis["ch"], "sig", df)
		var roll := Rng.r2()
		var dice: Array = Rng.last_dice.duplicate()
		var ok := roll >= int(c["need"])
		log_add({"t": "chk", "n": vis["n"], "lbl": "Sigilo ante " + str(g["n"]), "need": c["need"], "dice": dice, "roll": roll, "ok": ok, "res": "pasa inadvertido" if ok else "¡le han visto!"})
		if not ok: fc_alert(g, "%s ha sido descubierto." % vis["n"])

static func fc_guard(u: Dictionary) -> void:
	var r := fc_reach(u)
	if Rng.r.randf() < 0.5 and r.size() > 0:
		var cand: Array = []
		for q in r.keys():
			var xy: PackedStringArray = (q as String).split(",")
			if absi(int(xy[0]) - int(u["x"])) <= 1 and absi(int(xy[1]) - int(u["y"])) <= 1: cand.append(q)
		var k: Variant = Rng.pick(cand)
		if k != null:
			var xy2: PackedStringArray = (k as String).split(",")
			u["x"] = int(xy2[0]); u["y"] = int(xy2[1])

static func fc_hack(u: Dictionary) -> Variant:
	var tm: Variant = null
	for t in fc["terms"]:
		if not t["done"] and maxi(absi(int(t["x"]) - int(u["x"])), absi(int(t["y"]) - int(u["y"]))) <= 1:
			tm = t; break
	if tm == null or int(u["ap"]) < 1: return "Sin objetivo a tu lado"
	u["ap"] = int(u["ap"]) - 1
	var sab: bool = fc["k"] == "sab"
	var c := Fichas.rpg_check(u["ch"], "arm" if sab else "tec", 0 if sab else (1 if int(fc["df"]) > 1 else 0))
	var roll := Rng.r2()
	var dice: Array = Rng.last_dice.duplicate()
	var ok := roll >= int(c["need"])
	log_add({"t": "chk", "n": u["n"], "lbl": "Colocar la carga" if sab else "Hackear el terminal", "need": c["need"], "dice": dice, "roll": roll, "ok": ok, "res": (("carga colocada" if sab else "datos copiados") if ok else "falla y hace ruido")})
	if ok:
		tm["done"] = true
		var all_done := true
		for t in fc["terms"]:
			if not t["done"]: all_done = false
		txt("[b]%s[/b] %s." % [u["n"], "coloca la carga en un generador" if sab else "copia los datos del terminal"] + (" [b]¡Objetivo completo! Sal por el borde izquierdo.[/b]" if all_done else ""))
	else:
		var g: Variant = null
		for o in fc["units"]:
			if o["side"] == "e" and o["st"] == "ok" and o.get("al") != null and int(o["al"]) == 0 and fd(o, u) <= 6:
				g = o; break
		if g != null: fc_alert(g, "Un ruido ha delatado a %s." % u["n"])
	return null

static func fc_phase(side: String) -> void:
	var F: Dictionary = fc
	if F["over"]: return
	if side == "p":
		F["phase"] = "p"
		F["busy"] = false
		var first: Variant = null
		for u in F["units"]:
			if u["side"] == "p" and u["st"] == "ok":
				u["ap"] = 2; u["aim"] = 0; u["cv"] = 0; u["mvd"] = 0
				if first == null: first = u
		var s: Variant = null
		for u in F["units"]:
			if u["id"] == F["sel"] and u["st"] == "ok": s = u
		if s == null: s = first
		F["sel"] = s["id"] if s != null else null
		F["mode"] = null
	else:
		fc_enemy_phase()

static func fc_phase_done(side: String) -> void:
	var F: Dictionary = fc
	if F["over"]: return
	if F["second"]: fc_round()
	else:
		F["second"] = true
		fc_phase("e" if side == "p" else "p")

static func fc_enemy_phase() -> void:
	var F: Dictionary = fc
	F["phase"] = "e"
	F["busy"] = true
	fc_detect()
	var q: Array = []
	for u in F["units"]:
		if u["side"] == "e" and u["st"] == "ok": q.append(u)
	for u in q:
		u["ap"] = 2; u["aim"] = 0; u["cv"] = 0; u["mvd"] = 0
	for u in q:
		if u["st"] == "ok": fc_ai(u)
		if fc == null or fc_check(): return
	F["busy"] = false
	fc_phase_done("e")

static func player_has_ap() -> bool:
	for u in fc["units"]:
		if u["side"] == "p" and u["st"] == "ok" and int(u["ap"]) > 0: return true
	return false

static func fc_after(auto_end: bool = true) -> bool:
	## tras una acción del jugador: comprueba el final y, si no quedan PA, termina el turno (si auto_end). Devuelve true si el turno acabó.
	if fc_check(): return true
	if not player_has_ap():
		if auto_end:
			fx_end()
			return true
		return true
	return false

static func fx_end() -> void:
	## ACT.fxend: termina el turno del jugador
	var F: Variant = fc
	if F == null or F["over"] or F["phase"] != "p": return
	F["busy"] = false
	for c in F["units"]:
		if c["side"] == "c": fc_client(c)
	F["sel"] = null
	F["mode"] = null
	if fc_check(): return
	fc_phase_done("p")

static func fc_check() -> bool:
	var F: Variant = fc
	if F == null or F["over"]: return true
	var ps: Array = []
	var cl: Variant = null
	for u in F["units"]:
		if u["side"] == "p": ps.append(u)
		if cl == null and u["side"] == "c": cl = u
	var any_ok := false
	for u in ps:
		if u["st"] == "ok": any_ok = true
	if not any_ok:
		fc_finish("lose"); return true
	var k: String = F["k"]
	if k == "def" and cl["st"] != "ok":
		fc_finish("lose", "client"); return true
	if STL(k):
		var all_done := true
		for t in F["terms"]:
			if not t["done"]: all_done = false
		if all_done:
			for u in ps:
				if u["st"] == "ok" and int(u["x"]) <= 0:
					fc_finish("win"); return true
	if k == "esc" or k == "hos":
		if cl["st"] != "ok":
			fc_finish("lose", "client"); return true
		if not CityDeps.truthy(cl.get("bound")) and ((int(cl["x"]) >= int(F["C"]) - 1) if k == "esc" else (int(cl["x"]) <= 0)):
			fc_finish("win"); return true
	if k == "bnt" and F["obj"]["st"] != "ok":
		fc_finish("win"); return true
	if k == "ban":
		var any_e := false
		for u in F["units"]:
			if u["side"] == "e" and u["st"] == "ok": any_e = true
		if not any_e:
			fc_finish("win"); return true
	if k == "crg":
		for u in ps:
			if CityDeps.truthy(u.get("carry")) and u["st"] == "ok":
				if int(u["x"]) <= 0:
					fc_finish("win"); return true
				break
	return false

# ---------- creación de unidades y escenario ----------
static func fc_foe(x: int, y: int, ob: bool) -> Dictionary:
	var F: Dictionary = fc
	var df: int = F["df"]
	var pool: Array = ["pist", "pist", "smg"] if df == 0 else (["pist", "smg", "rif", "sho"] if df == 1 else ["smg", "rif", "sho", "snp", "rif"])
	var L := df + (1 if ob else 0)
	var ne := 0
	for u in F["units"]:
		if u["side"] == "e": ne += 1
	var nm: String = str(Rng.pick(["Matón", "Bandido", "Saqueador", "Pistolero", "Mercenario renegado", "Contrabandista"])) + " " + str(ne + 1)
	var chname: String = str(F["job"]["tg"]) if ob else nm
	var ch := {"name": chname, "at": {"DEX": 5 + (1 if ob else 0) + (1 if df > 2 else 0), "BOD": 5}, "sk": {"arm": L}, "tr": [], "w": 0}
	var hp := 4 + df + Rng.rnd(3) + (3 if ob else 0)
	F["uid"] = int(F["uid"]) + 1
	var av := 0
	if df >= 2:
		var b := 1 if (ob or (df > 2 and Rng.r.randf() < 0.4)) else 0
		av = b + (1 if df > 2 else 0)
	return {"id": F["uid"], "side": "e", "ch": ch, "n": chname, "x": x, "y": y, "ap": 0, "st": "ok", "aim": 0, "cv": 0, "mvd": 0, "wi": 0, "carry": 0, "hp": hp, "mhp": hp, "av": av, "wa": [Rng.pick(pool)], "ob": ob}

static func _unit(F: Dictionary, side: String, ch: Dictionary, n: String, x: int, y: int, hp: int, extra: Dictionary) -> Dictionary:
	F["uid"] = int(F["uid"]) + 1
	var u := {"id": F["uid"], "side": side, "ch": ch, "n": n, "x": x, "y": y, "ap": 0, "st": "ok", "aim": 0, "cv": 0, "mvd": 0, "wi": 0, "carry": 0, "hp": hp, "mhp": hp, "av": 0, "wa": ["pist"], "bound": false}
	for k in extra: u[k] = extra[k]
	return u

static func fc_objective() -> String:
	var F: Dictionary = fc
	match F["k"]:
		"bnt": return "Objetivo: reducir o capturar a [b]%s[/b] (marcado con anillo)." % (str(F["job"]["tg"]) if F["job"].get("tg") != null else "")
		"ban": return "Objetivo: neutralizar a todos los bandidos."
		"esc": return "Objetivo: que el VIP (amarillo) llegue vivo al borde derecho."
		"crg": return "Objetivo: recoger el cargamento (▣) y llevarlo al borde izquierdo."
		"hos": return "Objetivo: libera al rehén (amarillo, adyacente) y escóltalo al borde izquierdo."
		"inf": return "Objetivo: llega sin ser visto al terminal (◈), hackéalo y vuelve al borde izquierdo. Los guardias duermen (z) hasta que te detecten."
		"sab": return "Objetivo: coloca cargas en los dos generadores (◈) y vuelve al borde izquierdo. Evita la alarma."
	return "Objetivo: resiste 9 rondas y que la instalación (⚙) siga en pie."

static func fc_start(job: Dictionary, ids: Array) -> Dictionary:
	var S := st()
	var C := 11; var R := 9
	var k: String = job["k"]
	var df: int = int(job["df"])
	var mx := 14 if (k == "esc" or k == "hos") else (9 if k == "def" else (22 if STL(k) else 20))
	var F := {"job": job, "k": k, "df": df, "C": C, "R": R, "g": fc_map(C, R), "round": 0, "log": [], "uid": 0, "units": [], "phase": null, "sel": null, "mode": null, "over": false, "cargo": null, "max": mx, "busy": false, "stealth": STL(k), "alarm": false, "terms": [], "rein": 0, "second": false, "first": "p", "obj": null, "confAb": false}
	fc = F
	var ws: Array = []
	for id in ids:
		var w: Variant = Fichas.warrior_by_id(id)
		if w != null: ws.append(w)
	var ys := [R >> 1, (R >> 1) - 2, (R >> 1) + 2, 1, R - 2]
	for i in ws.size():
		var w: Dictionary = ws[i]
		var e := eq_of(w)
		var mhp := 6 + (int(w["at"]["BOD"]) if CityDeps.truthy(w["at"].get("BOD")) else 5)
		var hp := maxi(3, mhp - int(w["w"]))
		F["uid"] = int(F["uid"]) + 1
		F["units"].append({"id": F["uid"], "side": "p", "ch": w, "wr": w, "n": str(w["name"]).split(" ")[0], "x": 1 if i % 2 == 1 else 0, "y": ys[i], "ap": 0, "st": "ok", "aim": 0, "cv": 0, "mvd": 0, "wi": 0, "carry": 0, "hp": hp, "hp0": hp, "mhp": mhp, "av": int(FA()[e["ar"]]["av"]), "slow": int(FA()[e["ar"]].get("slow", 0)), "wa": [e["a"], e["s"]], "kit": e["kit"]})
	var take := func(x0: int, x1: int) -> Array:
		var Lf: Array = []
		for x in range(x0, x1 + 1):
			for y in R:
				if F["g"][y][x] == 0 and fc_at(x, y) == null: Lf.append([x, y])
		if Lf.is_empty(): return [x1, R >> 1]
		return Rng.pick(Lf)
	if k == "bnt":
		var p: Array = take.call(C - 3, C - 1)
		F["obj"] = fc_foe(p[0], p[1], true)
		F["units"].append(F["obj"])
		for i in 1 + int(floorf(df * 0.7)):
			var q: Array = take.call(C - 5, C - 1)
			F["units"].append(fc_foe(q[0], q[1], false))
	elif k == "ban":
		for i in 2 + df:
			var q: Array = take.call(C - 5, C - 1)
			F["units"].append(fc_foe(q[0], q[1], false))
	elif k == "esc" or k == "hos":
		var n := (2 + (1 if df > 1 else 0)) if k == "esc" else (2 + int(floorf(df * 0.7)))
		for i in n:
			var q: Array = take.call(5 if k == "esc" else C - 4, C - 2)
			F["units"].append(fc_foe(q[0], q[1], false))
		var ch := {"name": ("VIP de " + str(job["cl"])) if k == "esc" else "Rehén", "at": {"DEX": 5, "BOD": 4}, "sk": {}, "tr": [], "w": 0}
		if k == "esc":
			var c := _unit(F, "c", ch, "VIP", 0, R >> 1, 8, {"bound": false})
			F["units"].append(c)
			var at0: Variant = fc_at(0, R >> 1)
			if at0 == null or at0["id"] != c["id"]:
				c["x"] = 1; c["y"] = (R >> 1) + 1
		else:
			var y := R >> 1
			F["g"][y][C - 2] = 0
			F["units"].append(_unit(F, "c", ch, "Rehén", C - 2, y, 8, {"bound": true}))
	elif k == "crg":
		for i in 2 + int(floorf(df * 0.7)):
			var q: Array = take.call(C - 5, C - 1)
			F["units"].append(fc_foe(q[0], q[1], false))
		var cp: Variant = null
		var t := 0
		while t < 30 and cp == null:
			var q2: Array = take.call(C - 4, C - 2)
			if fc_at(q2[0], q2[1]) == null: cp = q2
			t += 1
		if cp == null: cp = [C - 2, R >> 1]
		F["g"][cp[1]][cp[0]] = 0
		F["cargo"] = {"x": cp[0], "y": cp[1]}
	elif STL(k):
		for i in 3 + int(floorf(df * 0.7)):
			var q: Array = take.call(6, C - 1)
			var e := fc_foe(q[0], q[1], false)
			e["al"] = 0
			F["units"].append(e)
		var nt := 2 if k == "sab" else 1
		for i in nt:
			var tp: Variant = null
			var t := 0
			while t < 40 and tp == null:
				var q3: Array = take.call(C - 4, C - 2)
				var clash := false
				for tq in F["terms"]:
					if tq["x"] == q3[0] and tq["y"] == q3[1]: clash = true
				if fc_at(q3[0], q3[1]) == null and not clash: tp = q3
				t += 1
			if tp == null: tp = [C - 2, (R >> 1) + i]
			F["g"][tp[1]][tp[0]] = 0
			F["terms"].append({"x": tp[0], "y": tp[1], "done": false})
	elif k == "def":
		var y := R >> 1
		F["g"][y][1] = 0; F["g"][y][2] = 0
		F["units"].append(_unit(F, "c", {"name": "Instalación de " + str(job["cl"]), "at": {"DEX": 5, "BOD": 4}, "sk": {}, "tr": [], "w": 0}, "Instalación", 1, y, 14 + df * 2, {"ic": "⚙", "fx": 1, "av": 1}))
		var pi := 0
		for u in F["units"]:
			if u["side"] == "p":
				var yy: int = [y, y - 1, y + 1][pi] if pi < 3 else y
				u["x"] = 3; u["y"] = yy
				F["g"][yy][3] = 0
				pi += 1
		for i in 2 + int(floorf(df * 0.7)):
			var q: Array = take.call(C - 4, C - 1)
			F["units"].append(fc_foe(q[0], q[1], false))
	# las posiciones de unidades no pueden solaparse
	var occ := {}
	for u in F["units"]:
		var key := "%d,%d" % [u["x"], u["y"]]
		while occ.has(key):
			u["y"] = (int(u["y"]) + 1) % R
			key = "%d,%d" % [u["x"], u["y"]]
		occ[key] = true
	txt("[b]%s[/b] — %s. %s" % [JK()[k]["n"], job["cl"], fc_objective()])
	fc_round()
	return F

# ---------- final ----------
static func fc_finish(res: String, why: String = "") -> Dictionary:
	## Cierra el trabajo: cobra, reparte heridas/XP, avanza los días. Devuelve {lines, pay, days, result}.
	var F: Variant = fc
	if F != null and Hooks.first("fc:finish", [res, why, F]): return {"intercepted": true}
	if F == null or F["over"]: return {}
	F["over"] = true
	var S := st()
	var job: Dictionary = F["job"]
	var k: String = F["k"]
	var lines: Array = []
	var pay := 0
	var ps: Array = []
	for u in F["units"]:
		if u["side"] == "p": ps.append(u)
	if res == "win":
		if k == "bnt":
			var alive: bool = F["obj"]["st"] == "cap"
			pay = CityDeps.jround(float(job["rew"]) * (1.0 if alive else 0.55) / 500.0) * 500
			lines.append("%s %s." % [job["tg"], "entregado [b]vivo[/b]: cobras la recompensa completa" if alive else "abatido: cobras el 55 % de la recompensa"])
		else:
			pay = int(job["rew"])
		if STL(k) and not F["alarm"]:
			pay = CityDeps.jround(pay * 1.25 / 500.0) * 500
			lines.append("Sin dar la alarma: +25 % de bonificación.")
			for u in ps:
				if u.get("wr") != null and u["st"] == "ok": u["wr"]["xp"] = int(u["wr"].get("xp", 0)) + 2
		S["cb"] = S["cb"] + pay
		lines.push_front("Trabajo cumplido. %s te paga [b]%s C[/b]." % [job["cl"], U.fmt(pay)])
		if Rng.r.randf() < 0.5:
			var pool: Array = []
			for x in FW():
				if int(FW()[x].get("c", 0)) > 0: pool.append(["w", x])
			for x in FA():
				if int(FA()[x].get("c", 0)) > 0: pool.append(["a", x])
			var p: Array = Rng.pick(pool)
			if not S.has("inv") or S["inv"] == null: S["inv"] = {}
			S["inv"][p[1]] = int(S["inv"].get(p[1], 0)) + 1
			lines.append("Botín: [b]%s[/b] (a la Armería)." % (FW() if p[0] == "w" else FA())[p[1]]["n"])
	elif res == "lose":
		var lost := mini(int(S["cb"]), (3 + Rng.rnd(6)) * 1000)
		S["cb"] = S["cb"] - lost
		lines.append("El cliente ha muerto. El trabajo fracasa y no cobras." if why == "client" else "Tu equipo ha caído. Os dan por muertos y os despojan de %s C." % U.fmt(lost))
	elif res == "time":
		lines.append("Se agota el tiempo. El cliente da el trabajo por fracasado.")
	else:
		lines.append("Abandonas el trabajo sin cobrar.")
	# heridas y bajas
	var dead: Array = []
	for u in ps:
		var w: Variant = u.get("wr")
		if w == null: continue
		var e := eq_of(w)
		e["kit"] = u["kit"]
		if u["st"] == "down":
			if CityDeps.truthy(w.get("pc")):
				w["w"] = mini(5, maxi(int(w["w"]) + 2, 4))
				lines.append("%s queda gravemente herido pero sobrevive." % w["name"])
			elif Rng.r2() <= 4:
				w["w"] = 6
				dead.append(w)
				lines.append("%s ha muerto." % w["name"])
			else:
				w["w"] = mini(5, maxi(int(w["w"]) + 2, 4))
				lines.append("%s queda gravemente herido." % w["name"])
		else:
			var add := mini(2, int(floorf(float(int(u["hp0"]) - int(u["hp"])) * 3.0 / maxf(1.0, float(u["mhp"])))))
			if add > 0:
				w["w"] = mini(5, int(w["w"]) + add)
				lines.append("%s: +%d herida(s)." % [w["name"], add])
		if res == "win" and u["st"] == "ok": w["xp"] = int(w.get("xp", 0)) + 2
		elif u["st"] == "ok": w["xp"] = int(w.get("xp", 0)) + 1
	if not dead.is_empty():
		for w in dead:
			for mm in S["mechs"]:
				if mm.get("pilot") == w["id"]: mm["pilot"] = null
		var keep: Array = []
		for w in S["warriors"]:
			if int(w["w"]) < 6: keep.append(w)
		S["warriors"] = keep
		Fichas.auto_roles(false)
	var jl: Array = []
	for j in S["jobs"]["list"]:
		if j["id"] != job["id"]: jl.append(j)
	S["jobs"]["list"] = jl
	GameState.jlog("Trabajo local (%s): %s." % [JK()[k]["n"], ("cumplido, +%s C" % U.fmt(pay)) if res == "win" else ("fracaso" if res == "lose" else ("tiempo agotado" if res == "time" else "abandonado"))])
	fc = null
	CityDeps.add_days(int(job["days"]))
	last_result = {"lines": lines, "pay": pay, "days": job["days"], "result": res, "title": JK()[k]["n"]}
	return last_result

# ---------- acciones del jugador (ACT.fx*) ----------
static func sel_unit() -> Variant:
	if fc == null: return null
	for u in fc["units"]:
		if u["id"] == fc["sel"] and u["st"] == "ok": return u
	return null

static func act_tile(x: int, y: int) -> bool:
	## ACT.fxt: pulsar una casilla (seleccionar, mover, disparar, cuerpo a cuerpo, liberar). Devuelve true si se hizo algo.
	var F: Variant = fc
	if F == null or F["over"] or F["phase"] != "p" or F["busy"]: return false
	var at: Variant = fc_at(x, y)
	var sel: Variant = sel_unit()
	if at != null and at["side"] == "p":
		F["sel"] = at["id"]; F["mode"] = null
		return true
	if sel == null or int(sel["ap"]) < 1: return false
	if at != null and at["side"] == "e":
		var ok: bool = fc_melee(sel, at) if F["mode"] == "melee" else fc_shoot(sel, at)
		if ok:
			F["mode"] = null
			fc_after()
		return ok
	if at != null and CityDeps.truthy(at.get("bound")) and fd(sel, at) <= 1:
		return act_free()
	if at == null and fc_move(sel, x, y):
		fc_after()
		return true
	return false

static func act_select(id: Variant) -> void:
	if fc == null or fc["busy"]: return
	fc["sel"] = id; fc["mode"] = null

static func act_weapon(i: int) -> void:
	var u: Variant = sel_unit()
	if u != null: u["wi"] = i

static func act_aim() -> bool:
	var u: Variant = sel_unit()
	if u != null and int(u["ap"]) > 0:
		u["ap"] = int(u["ap"]) - 1; u["aim"] = 1
		txt("[b]%s[/b] apunta con cuidado (−2 a la dificultad del siguiente disparo)." % u["n"])
		fc_after()
		return true
	return false

static func act_cover() -> bool:
	var u: Variant = sel_unit()
	if u != null and int(u["ap"]) > 0:
		u["ap"] = int(u["ap"]) - 1; u["cv"] = 1
		txt("[b]%s[/b] se pone a cubierto (+2 para quien le dispare)." % u["n"])
		fc_after()
		return true
	return false

static func act_melee_toggle() -> void:
	if fc != null: fc["mode"] = null if fc["mode"] == "melee" else "melee"

static func act_kit() -> Variant:
	var u: Variant = sel_unit()
	if u == null: return "Sin unidad"
	var m: Variant = fc_heal(u)
	if m != null: txt(str(m) + ".")
	else: fc_after()
	return m

static func act_sneak() -> void:
	var u: Variant = sel_unit()
	if u != null and fc["stealth"]: u["sn"] = not CityDeps.truthy(u.get("sn"))

static func act_hack() -> Variant:
	var u: Variant = sel_unit()
	if u == null: return "Sin unidad"
	var m: Variant = fc_hack(u)
	if m != null: txt(str(m) + ".")
	else: fc_after()
	return m

static func act_free() -> bool:
	var u: Variant = sel_unit()
	if u == null: return false
	var c: Variant = null
	for q in fc["units"]:
		if CityDeps.truthy(q.get("bound")) and fd(u, q) <= 1:
			c = q; break
	if c != null and int(u["ap"]) > 0:
		u["ap"] = int(u["ap"]) - 1
		c["bound"] = false
		txt("[b]%s[/b] libera al rehén. ¡Que llegue al borde izquierdo!" % u["n"])
		fc_after()
		return true
	return false

static func act_skip() -> void:
	var u: Variant = sel_unit()
	if u != null:
		u["ap"] = 0
		fc_after()

static func act_abort() -> Dictionary:
	## ACT.fxab: pide confirmación; la segunda llamada abandona el trabajo (devuelve el resultado de fc_finish)
	if fc == null: return {}
	if fc["confAb"]: return fc_finish("abort")
	fc["confAb"] = true
	return {"confirm": true}

# ---------- armería ----------
static func arm_buy(it: String) -> bool:
	var S := st()
	var f: Variant = FW().get(it)
	if f == null: f = FA().get(it)
	if f == null or float(S["cb"]) < float(f["c"]): return false
	if not S.has("inv") or S["inv"] == null: S["inv"] = {}
	S["cb"] = S["cb"] - f["c"]
	S["inv"][it] = int(S["inv"].get(it, 0)) + 1
	return true

static func arm_kit(w: Dictionary) -> bool:
	var S := st()
	var e := eq_of(w)
	if float(S["cb"]) < KITC() or int(e["kit"]) >= 4: return false
	S["cb"] = S["cb"] - KITC()
	e["kit"] = int(e["kit"]) + 1
	return true

static func arm_equip(w: Dictionary, it: String, slot: String) -> bool:
	var S := st()
	var e := eq_of(w)
	if not S.has("inv") or int(S["inv"].get(it, 0)) <= 0: return false
	S["inv"][it] = int(S["inv"][it]) - 1
	var old: Variant = e.get(slot)
	if old != null and old != "": S["inv"][old] = int(S["inv"].get(old, 0)) + 1
	e[slot] = it
	return true
