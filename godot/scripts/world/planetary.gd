class_name Planetary
extends RefCounted
## Lanzas, BattleForce y campaña planetaria (ui/48-planetaria.js, sin interfaz).
## S.lances = [{id,n,mechs:[id],cmd,mode:'auto'|'manual',order:{t,node?},at,prev}]
## S.plan = {cid,turn,max,nodes:[{id,x,y,t,n,own,adj,def}],forces:[{id,at,gar,els:[elemento BF]}],fid,cap,port,sel,spawns,capt,log,clashes,back?,cur?}
## Flujo de un turno: turn() -> clash_next() (repetir hasta que devuelva kind "turn_end"/"win"/"fail"/"conq_win"/"conq_fail") .
## Cada llamada a clash_next()/turn() devuelve un Dictionary con "kind": "report" (lines BBCode; tras mostrarlo, llamar clash_next de nuevo),
## "choose" (hay una lanza manual: el jugador elige auto-resolver con resolve_clash() o jugar el combate con play()), "turn_end", "win", "fail"...

const NM := ["Alba", "Brea", "Cinder", "Dunmore", "Elm", "Falcón", "Garra", "Hollow", "Iris", "Jade", "Kestrel", "Lorna", "Mira", "Nova", "Orion"]
const MID := ["city", "fact", "mine", "pass", "plain", "city", "plain", "pass", "mine", "fact", "city", "plain"]

static func C() -> Dictionary:
	WorldData.ensure()
	return WorldData.C

static func S_() -> Dictionary:
	return GameState.s

static func _t(d: Dictionary, k: String) -> bool:
	return Universe.truthy(d.get(k))

# ---------------------------------------------------------------- lanzas
static func lc_new(ids: Array = []) -> Dictionary:
	var s := S_()
	var ix: int = (s["lances"] as Array).size() if s.get("lances") is Array else 0
	var LN: Array = C()["LNAME"]
	return {"id": Universe.nid(), "n": LN[ix % LN.size()] + ((" " + str(1 + ix / LN.size())) if ix >= LN.size() else ""), "mechs": ids, "cmd": null, "mode": "auto", "order": {"t": "hold"}, "at": null, "prev": null}

static func lc_init() -> void:
	var s := S_()
	s["lances"] = []
	var ms: Array = s["mechs"]
	var i := 0
	while i < ms.size() and (s["lances"] as Array).size() < int(C()["LMAX"]):
		var ids: Array = []
		for m in ms.slice(i, i + 4): ids.append(m["id"])
		(s["lances"] as Array).append(lc_new(ids))
		i += 4

static func find_mech(id: Variant) -> Variant:
	for m in S_()["mechs"]:
		if Universe.id_eq(m["id"], id): return m
	return null

static func find_warrior(id: Variant) -> Variant:
	for w in S_()["warriors"]:
		if Universe.id_eq(w["id"], id): return w
	return null

static func p_score(id: Variant) -> float:
	var w = find_warrior(id)
	return float(w.get("xp", 0)) + 10.0 - float(w["g"]) - float(w["p"]) if w != null else 0.0

static func lc_mechs(l: Dictionary) -> Array:
	var out: Array = []
	for id in l["mechs"]:
		var m = find_mech(id)
		if m != null: out.append(m)
	return out

static func lc_get() -> Array:
	var s := S_()
	if not (s.get("lances") is Array): lc_init()
	var seen := {}
	for l in s["lances"]:
		var keep: Array = []
		for id in l["mechs"]:
			if find_mech(id) != null and not seen.has(id): keep.append(id)
		l["mechs"] = keep
		for id in keep: seen[id] = true
		var ps: Array = []
		for m in lc_mechs(l):
			if Universe.truthy(m.get("pilot")): ps.append(m["pilot"])
		if not (l.get("cmd") in ps):
			if ps.is_empty(): l["cmd"] = null
			else:
				var idx: Array = range(ps.size())
				idx.sort_custom(func(a, b):
					var sa := p_score(ps[a]); var sb := p_score(ps[b])
					if sa != sb: return sa > sb
					return a < b)
				l["cmd"] = ps[idx[0]]
	return s["lances"]

static func lc_live() -> Array:
	return lc_get().filter(func(l): return lc_mechs(l).size() > 0)

static func lc_ready() -> bool:
	var n := 0
	for l in lc_get():
		if lc_mechs(l).size() >= 2: n += 1
	return n >= 2

static func _sum_o(o: Dictionary) -> float:
	var t := 0.0
	for k in o: t += float(o[k])
	return t

static func lc_hp(l: Dictionary) -> float:
	var a := 0.0; var b := 0.0
	for m in lc_mechs(l):
		var f := WorldDeps.fresh_state(m["key"])
		var st: Dictionary = m["st"] if Universe.truthy(m.get("st")) else f
		a += _sum_o(st["ar"]) + _sum_o(st["is"])
		b += _sum_o(f["ar"]) + _sum_o(f["is"])
	return a / b if b != 0.0 else 0.0

static func lc_rating(l: Dictionary) -> int:
	var t := 0
	for m in lc_mechs(l): t += WorldDeps.rating(m["key"])
	return t

## Acciones sobre lanzas (ACT.lcset, lcnew, lcdel, lccmd, lcmode)
static func lc_assign(mech_id: Variant, lance_id: Variant) -> void:
	var L := lc_get()
	for l in L: l["mechs"] = (l["mechs"] as Array).filter(func(x): return x != mech_id)
	if lance_id != null and str(lance_id) != "":
		for l in L:
			if str(l["id"]) == str(lance_id): l["mechs"].append(mech_id)

static func lc_add() -> void:
	var L := lc_get()
	if L.size() < int(C()["LMAX"]): L.append(lc_new([]))

static func lc_disband(lance_id: Variant) -> void:
	var L := lc_get()
	for l in L:
		if l["id"] == lance_id and lc_mechs(l).is_empty():
			GameState.s["lances"] = L.filter(func(x): return x != l)
			return

static func lc_set_cmd(lance_id: Variant, warrior_id: Variant) -> void:
	for l in lc_get():
		if l["id"] == lance_id and warrior_id != null: l["cmd"] = warrior_id

static func lc_set_mode(lance_id: Variant, mode: String) -> void:
	for l in lc_get():
		if l["id"] == lance_id:
			l["mode"] = mode
			if mode == "manual" and l["order"]["t"] == "seek": l["order"] = {"t": "hold"}

# ---------------------------------------------------------------- BattleForce
static func bf_dmg(wp: Array) -> Array:
	var s_ := 0.0; var m := 0.0; var l := 0.0
	for e in wp:
		if not GameData.weapons.has(e[0]): continue
		var W: Dictionary = GameData.weapons[e[0]]
		var cl := float(W.get("cl", 0))
		var dm: float = cl * float(W["dmg"]) * .6 if cl != 0.0 else float(W["dmg"])
		var r3 := float(W["r"][2])
		s_ += dm
		if r3 >= 9: m += dm * clampf((r3 - 6) / 6.0, 0, 1)
		if r3 >= 15: l += dm * clampf((r3 - 12) / 9.0, 0, 1)
	var f := func(x: float) -> int: return maxi(1, Universe.jround(x / 10.0)) if x > 0 else 0
	return [f.call(s_), f.call(m), f.call(l)]

static func bf_tmm(w: float) -> int:
	return 0 if w <= 2 else (1 if w <= 4 else (2 if w <= 6 else (3 if w <= 9 else 4)))

static func bf_from_key(key: String, st: Variant, sk: int, mid: Variant = null) -> Dictionary:
	var d: Dictionary = GameData.mechs[key]
	var fs := WorldDeps.fresh_state(key)
	var cur: Dictionary = st if st != null else fs
	var A := int(ceilf(_sum_o(cur["ar"]) / 10.0))
	var Sx := int(ceilf(_sum_o(cur["is"]) / 10.0))
	return {"k": key, "mid": mid, "n": d["n"] + " " + d["v"], "A": A, "S": Sx, "A0": A, "S0": Sx, "mA": int(ceilf(_sum_o(fs["ar"]) / 10.0)), "mS": int(ceilf(_sum_o(fs["is"]) / 10.0)),
		"d": bf_dmg(d["wp"]), "tmm": bf_tmm(float(d["w"])), "sk": sk}

static func bf_lance(l: Dictionary) -> Array:
	var out: Array = []
	for m in lc_mechs(l):
		if not Universe.truthy(m.get("pilot")): continue
		var w = find_warrior(m["pilot"])
		out.append(bf_from_key(m["key"], m.get("st"), int(w["g"]) if w != null else 5, m["id"]))
	return out

static func bf_alive(a: Array) -> Array:
	return a.filter(func(e): return int(e["A"]) + int(e["S"]) > 0)

static func bf_tot(a: Array) -> int:
	var t := 0
	for e in a: t += maxi(0, int(e["A"])) + maxi(0, int(e["S"]))
	return t

## bfFight: combate BattleForce abstracto. Modifica los elementos. Devuelve {win:'p'|'e', rounds}.
static func bf_fight(P: Array, E: Array, p_tn: int, e_tn: int) -> Dictionary:
	var t0P := maxi(1, bf_tot(P)); var t0E := maxi(1, bf_tot(E))
	var round_ := 0
	var ret := ""
	while round_ < 12 and not bf_alive(P).is_empty() and not bf_alive(E).is_empty():
		var b := 2 if round_ == 0 else (1 if round_ == 1 else 0)
		var hits: Array = []
		for pair in [[P, E, p_tn], [E, P, e_tn]]:
			var att: Array = pair[0]; var def: Array = pair[1]; var mod: int = pair[2]
			var foes := bf_alive(def)
			if foes.is_empty(): continue
			for e in bf_alive(att):
				var dm: int = e["d"][b]
				if dm == 0: continue
				var t: Dictionary = Rng.pick(foes)
				if Rng.d6() + Rng.d6() >= 4 + int(e["sk"]) + int(t["tmm"]) + b * 2 + mod: hits.append([t, dm])
		for h in hits:
			var t: Dictionary = h[0]; var dm: int = h[1]
			var a := mini(maxi(0, int(t["A"])), dm)
			t["A"] = int(t["A"]) - a
			t["S"] = int(t["S"]) - (dm - a)
		round_ += 1
		if round_ >= 3:
			if float(bf_tot(P)) / t0P < .25 and not bf_alive(E).is_empty(): ret = "p"; break
			if float(bf_tot(E)) / t0E < .25 and not bf_alive(P).is_empty(): ret = "e"; break
	var win := ""
	if bf_alive(P).is_empty() or ret == "p": win = "e"
	elif bf_alive(E).is_empty() or ret == "e": win = "p"
	else: win = "p" if float(bf_tot(P)) / t0P >= float(bf_tot(E)) / t0E else "e"
	return {"win": win, "rounds": round_}

# ---------------------------------------------------------------- aplicar resultados a la compañía
static func pilot_loss(m: Dictionary, lines: Array) -> void:
	var s := S_()
	var w = find_warrior(m.get("pilot"))
	s["mechs"] = (s["mechs"] as Array).filter(func(x): return x != m)
	var md: Dictionary = GameData.mechs[m["key"]]
	lines.append(Universe.bad(Universe.tx("Perdido:", "Lost:", "Verloren:")) + " " + md["n"] + " " + md["v"] + ".")
	if w == null: return
	var nm: String = w["name"]
	if Universe.truthy(w.get("pc")):
		w["w"] = 5
		lines.append(Universe.tx(nm + " sobrevive gravemente herido.", nm + " survives badly wounded.", nm + " überlebt schwer verwundet."))
	elif int(w["w"]) < 6:
		if Rng.r2() >= 7:
			w["w"] = mini(5, int(w["w"]) + 1)
			lines.append(Universe.tx(nm + " logró eyectarse.", nm + " ejected.", nm + " hat sich katapultiert."))
		else:
			w["w"] = 6
			lines.append(Universe.tx(nm + " murió con su mech.", nm + " died with the mech.", nm + " starb mit dem Mech."))

static func cleanup() -> void:
	var s := S_()
	for w in s["warriors"]:
		if Universe.truthy(w.get("pc")) and int(w["w"]) >= 6: w["w"] = 5
	for w in s["warriors"]:
		if int(w["w"]) >= 6:
			Universe.jlog("%s ha muerto en combate." % w["name"])
			for mm in s["mechs"]:
				if mm.get("pilot") == w["id"]: mm["pilot"] = null; break
	s["warriors"] = (s["warriors"] as Array).filter(func(w): return int(w["w"]) < 6)

static func apply_els(els: Array, win: bool, lines: Array) -> void:
	for e in els:
		var m = find_mech(e["mid"])
		if m == null: continue
		var w = find_warrior(m.get("pilot"))
		if w != null:
			w["m"] = int(w.get("m", 0)) + 1
			w["xp"] = int(w.get("xp", 0)) + (6 if win else 2)
		if int(e["A"]) + int(e["S"]) <= 0:
			pilot_loss(m, lines)
			continue
		var rA := clampf(float(e["A"]) / e["A0"], 0, 1) if int(e["A0"]) > 0 else 1.0
		var rS := clampf(float(e["S"]) / e["S0"], 0, 1) if int(e["S0"]) > 0 else 1.0
		if rA < 1 or rS < 1:
			if not Universe.truthy(m.get("st")): m["st"] = WorldDeps.fresh_state(m["key"])
			var st: Dictionary = m["st"]
			for l in st["ar"].keys(): st["ar"][l] = floori(float(st["ar"][l]) * rA)
			if rS < 1:
				for l in st["is"].keys(): st["is"][l] = maxi(1, int(ceilf(float(st["is"][l]) * rS)))
			var mn: String = GameData.mechs[m["key"]]["n"]
			var pc := Universe.jround((1 - rA) * 100)
			lines.append(Universe.tx("%s sufre daños (%d %% del blindaje)." % [mn, pc], "%s is damaged (%d %% of armour)." % [mn, pc], "%s ist beschädigt (%d %% der Panzerung)." % [mn, pc]))
	cleanup()

# ---------------------------------------------------------------- mapa planetario
static func pl_gen(seed_: int) -> Array:
	var st := [((seed_ * 2654435761) & 0xFFFFFFFF)]
	if st[0] == 0: st[0] = 1
	var R := func() -> float:
		st[0] = (st[0] * 1664525 + 1013904223) & 0xFFFFFFFF
		return st[0] / 4294967296.0
	var N := 14
	var pts: Array = [{"x": 10.0, "y": 52.0}, {"x": 90.0, "y": 12.0}]
	var t := 0
	while t < 600 and pts.size() < N:
		var p := {"x": 8 + R.call() * 84, "y": 7 + R.call() * 50}
		var okk := true
		for q in pts:
			if Universe.hypot(q["x"] - p["x"], q["y"] - p["y"]) < 14: okk = false; break
		if okk: pts.append(p)
		t += 1
	var types: Array = ["port", "cap"]
	for i in range(2, pts.size()):
		types.append(MID[(i * 7 + floori(R.call() * 3)) % MID.size()])
	var nodes: Array = []
	for i in pts.size():
		nodes.append({"id": i, "x": Universe.jround(pts[i]["x"]), "y": Universe.jround(pts[i]["y"]), "t": types[i], "n": "", "own": "p" if i == 0 else "e", "adj": [], "def": 1 if (types[i] == "pass" or types[i] == "cap") else 0})
	for i in nodes.size():
		nodes[i]["n"] = NM[(i + floori(R.call() * 5)) % NM.size()] + (" II" if i > NM.size() - 1 else "")
	var E: Array = []
	for i in nodes.size():
		for j in range(i + 1, nodes.size()):
			E.append([i, j, Universe.hypot(nodes[i]["x"] - nodes[j]["x"], nodes[i]["y"] - nodes[j]["y"]), E.size()])
	E.sort_custom(func(a, b): return a[2] < b[2] if a[2] != b[2] else a[3] < b[3])
	var par: Array = []
	for i in nodes.size(): par.append(i)
	var f := func(x: int) -> int:
		var r: int = x
		while par[r] != r: r = par[r]
		var c: int = x
		while par[c] != r:
			var nx: int = par[c]; par[c] = r; c = nx
		return r
	var link := func(a: int, b: int) -> void:
		if not (b in nodes[a]["adj"]):
			nodes[a]["adj"].append(b); nodes[b]["adj"].append(a)
	for e in E:
		var fa: int = f.call(e[0]); var fb: int = f.call(e[1])
		if fa != fb:
			par[fa] = fb
			link.call(e[0], e[1])
	var extra := 0
	for e in E:
		if extra >= 7: break
		if e[2] < 28 and R.call() < .45 and not (e[1] in nodes[e[0]]["adj"]):
			link.call(e[0], e[1]); extra += 1
	for n in nodes:
		if n["t"] != "cap" and n["t"] != "port" and (n["id"] in nodes[0]["adj"]): n["own"] = "n"
	return nodes

static func pl_path(from: int, to: int) -> Array:
	var N: Array = S_()["plan"]["nodes"]
	var prev := {}
	prev[from] = null
	var q: Array = [from]
	while not q.is_empty():
		var a: int = q.pop_front()
		if a == to: break
		for b in N[a]["adj"]:
			if not prev.has(b):
				prev[b] = a; q.append(b)
	if not prev.has(to): return []
	var p: Array = []
	var x: Variant = to
	while x != null:
		p.push_front(x); x = prev[x]
	return p

static func force_els(target: float, df: int, c: Dictionary) -> Array:
	var cl: bool = c.get("foe") == "clan"
	var ef: String = str(c["ef"]) if Universe.truthy(c.get("ef")) else (str(c.get("cl")) if cl else "IS")
	var keys := WorldDeps.mech_force(target, cl, c.get("cl"), ef)
	var SK := [[5, 6], [4, 5], [4, 5], [3, 4]]
	var out: Array = []
	for k in keys:
		var sk: Array = SK[clampi(df, 0, 3)]
		out.append(bf_from_key(k, null, clampi(sk[0] + Rng.rnd(2), 2, 6)))
	return out

static func _digits(v: Variant) -> int:
	var re := RegEx.create_from_string("\\D")
	var t := re.sub(str(v), "", true)
	return int(t) if t != "" else 0

static func start(c: Dictionary) -> void:
	var s := S_()
	var L := lc_live()
	var tot := 0.0
	for l in L: tot += lc_rating(l)
	var ref := tot / L.size() * sqrt(L.size() / 2.0)
	var f := float(Contracts.diff()[int(c["df"])]["f"])
	var sd := _digits(c["id"])
	var nodes := pl_gen(sd if sd != 0 else 7)
	var forces: Array = []
	var fid := [1]
	var add := func(at: int, mult: float, gar: bool) -> void:
		forces.append({"id": fid[0], "at": at, "gar": gar, "els": force_els(ref * mult * f, int(c["df"]), c)})
		fid[0] += 1
	for n in nodes:
		if n["own"] != "e" or n["t"] == "port": continue
		if n["t"] == "cap":
			add.call(n["id"], 1.5, true)
			continue
		if Rng.r.randf() < .6:
			var mult := .5 + Rng.r.randf() * .35
			add.call(n["id"], mult, true)
	var far: Array = nodes.filter(func(n): return n["own"] == "e" and n["t"] != "cap")
	var idx: Array = range(far.size())
	idx.sort_custom(func(a, b): return far[a]["x"] > far[b]["x"] if far[a]["x"] != far[b]["x"] else a < b)
	for i in mini(idx.size(), 2 + L.size() / 6): add.call(far[idx[i]]["id"], .8, false)
	s["plan"] = {"cid": c["id"], "turn": 1, "max": 18, "nodes": nodes, "forces": forces, "fid": fid[0], "cap": 1, "port": 0, "sel": 1, "spawns": 0, "capt": 0,
		"log": [Universe.tx("La DropShip aterriza en %s. Objetivo: tomar %s." % [nodes[0]["n"], nodes[1]["n"]], "The DropShip lands at %s. Objective: take %s." % [nodes[0]["n"], nodes[1]["n"]], "Das Landungsschiff landet in %s. Ziel: %s einnehmen." % [nodes[0]["n"], nodes[1]["n"]])], "clashes": []}
	for l in L:
		l["at"] = 0; l["prev"] = 0; l["order"] = {"t": "hold"}
	Universe.save()

## Despliegue de un contrato de campaña planetaria (la rama pl de ACT.deploy). Devuelve {ok,msg}; si ok, S.plan está listo.
static func deploy(c: Dictionary) -> Dictionary:
	var s := S_()
	if not lc_ready():
		return {"ok": false, "msg": Universe.tx("Necesitas dos lanzas de al menos dos mechs (Compañía > Gestionar lanzas).", "You need two lances of at least two mechs (Company > Manage lances).", "Du brauchst zwei Lanzen mit je mindestens zwei Mechs (Kompanie > Lanzen verwalten).")}
	if not (s.get("plan") is Dictionary) or not Universe.id_eq(s["plan"]["cid"], c["id"]): start(c)
	return {"ok": true, "msg": ""}

static func plog(m: String) -> void:
	var P: Dictionary = S_()["plan"]
	(P["log"] as Array).push_front(m)
	if P["log"].size() > 14: P["log"].resize(14)

static func lance_at(n: int) -> Array:
	return lc_live().filter(func(l): return l["at"] != null and int(l["at"]) == n)

static func forces_at(n: int) -> Array:
	return S_()["plan"]["forces"].filter(func(f): return int(f["at"]) == n and (f["els"] as Array).any(func(e): return int(e["A"]) + int(e["S"]) > 0))

static func visible() -> Dictionary:
	var P: Dictionary = S_()["plan"]
	var v := {}
	var mark := func(n: int) -> void:
		v[n] = true
		for a in P["nodes"][n]["adj"]: v[a] = true
	for n in P["nodes"]:
		if n["own"] == "p": mark.call(n["id"])
	for l in lc_live(): mark.call(int(l["at"]))
	return v

# ---------------------------------------------------------------- órdenes
static func sel_node(id: int) -> void:
	S_()["plan"]["sel"] = id

static func set_mode(lance_id: Variant, mode: String) -> void:
	lc_set_mode(lance_id, mode)

static func set_order(lance_id: Variant, t: String) -> void:
	for l in lc_live():
		if l["id"] == lance_id and t != "go": l["order"] = {"t": t}

static func go_to(lance_id: Variant, node: int) -> void:
	for l in lc_live():
		if l["id"] == lance_id: l["order"] = {"t": "go", "node": node}

# ---------------------------------------------------------------- turno
static func move_lance(l: Dictionary) -> void:
	var P: Dictionary = S_()["plan"]
	var o: Dictionary = l.get("order", {"t": "hold"})
	var auto: bool = l["mode"] == "auto"
	if auto and lc_hp(l) < .35 and int(l["at"]) != int(P["port"]):
		o = {"t": "retreat"}; l["order"] = o
	var target: Variant = null
	if o["t"] == "seek":
		var cand: Array = []
		for n in P["nodes"]:
			if n["own"] != "p" or not forces_at(n["id"]).is_empty():
				var p := pl_path(int(l["at"]), n["id"])
				if p.size() > 1: cand.append({"n": n, "p": p})
		var idx: Array = range(cand.size())
		idx.sort_custom(func(a, b): return cand[a]["p"].size() < cand[b]["p"].size() if cand[a]["p"].size() != cand[b]["p"].size() else a < b)
		if not idx.is_empty(): target = cand[idx[0]]["n"]["id"]
	elif o["t"] == "go": target = o["node"]
	elif o["t"] == "retreat": target = P["port"]
	if target == null or int(target) == int(l["at"]):
		if o["t"] == "go": l["order"] = {"t": "defend"}
		elif o["t"] == "retreat": l["order"] = {"t": "defend"}
		return
	var path := pl_path(int(l["at"]), int(target))
	if path.size() < 2: return
	l["prev"] = l["at"]; l["at"] = path[1]; l["moved"] = true
	var n: Dictionary = P["nodes"][int(l["at"])]
	plog(Universe.tx("%s avanza a %s." % [l["n"], n["n"]], "%s advances to %s." % [l["n"], n["n"]], "%s rückt nach %s vor." % [l["n"], n["n"]]))
	if int(l["at"]) == int(target) and o["t"] == "go": l["order"] = {"t": "defend"}

static func enemy_move() -> void:
	var s := S_()
	var P: Dictionary = s["plan"]
	for f in P["forces"]:
		if _t(f, "gar") or bf_alive(f["els"]).is_empty(): continue
		var T: Array = []
		for l in lc_live():
			var p := pl_path(int(f["at"]), int(l["at"]))
			if p.size() > 1: T.append({"n": l["at"], "p": p})
		var idx: Array = range(T.size())
		idx.sort_custom(func(a, b): return T[a]["p"].size() < T[b]["p"].size() if T[a]["p"].size() != T[b]["p"].size() else a < b)
		var tg: Variant = T[idx[0]] if not idx.is_empty() else null
		if tg == null:
			var pn: Array = []
			for n in P["nodes"]:
				if n["own"] == "p" and int(n["id"]) != int(f["at"]):
					var p2 := pl_path(int(f["at"]), n["id"])
					if p2.size() > 1: pn.append({"n": n["id"], "p": p2})
			var i2: Array = range(pn.size())
			i2.sort_custom(func(a, b): return pn[a]["p"].size() < pn[b]["p"].size() if pn[a]["p"].size() != pn[b]["p"].size() else a < b)
			tg = pn[i2[0]] if not i2.is_empty() else null
		if tg == null or Rng.r.randf() < .2: continue
		f["at"] = tg["p"][1]; f["moved"] = true
		var n2: Dictionary = P["nodes"][int(f["at"])]
		if lance_at(int(f["at"])).is_empty() and n2["own"] == "p":
			n2["own"] = "e"
			plog(Universe.tx("El enemigo recupera %s." % n2["n"], "The enemy retakes %s." % n2["n"], "Der Feind erobert %s zurück." % n2["n"]))
	if int(P["turn"]) % 5 == 0 and int(P["spawns"]) < 3 and P["nodes"][int(P["cap"])]["own"] == "e":
		P["spawns"] = int(P["spawns"]) + 1
		var L := lc_live()
		var tot := 0.0
		for l in L: tot += lc_rating(l)
		var ref := tot / maxi(1, L.size()) * sqrt(L.size() / 2.0)
		var c = Universe.find_by_id(s["contracts"], P["cid"])
		if c == null: c = {"df": 1, "foe": "is", "ef": "IS"}
		P["fid"] = int(P["fid"]) + 1
		P["forces"].append({"id": P["fid"], "at": P["cap"], "gar": false, "els": force_els(ref * .6 * float(Contracts.diff()[int(c["df"])]["f"]), int(c["df"]), c)})
		plog(Universe.tx("Llegan refuerzos enemigos a la capital.", "Enemy reinforcements reach the capital.", "Feindliche Verstärkung erreicht die Hauptstadt."))

## plTurn: mueve lanzas y enemigos, detecta choques y los empieza a resolver. Devuelve el resultado de clash_next().
static func turn() -> Dictionary:
	var P: Dictionary = S_()["plan"]
	for f in P["forces"]: f["moved"] = false
	for l in lc_live(): l["moved"] = false
	for l in lc_live(): move_lance(l)
	enemy_move()
	var cl: Array = []
	for n in P["nodes"]:
		var ls := lance_at(n["id"]); var fs := forces_at(n["id"])
		if not ls.is_empty() and not fs.is_empty():
			cl.append({"node": n["id"], "pl": ls.map(func(l): return l["id"]), "atk": "p" if ls.any(func(l): return _t(l, "moved")) else "e"})
		elif not ls.is_empty() and n["own"] != "p":
			n["own"] = "p"; P["capt"] = int(P["capt"]) + 1
			plog(Universe.tx("%s pasa a tu control." % n["n"], "%s is now under your control." % n["n"], "%s steht nun unter deiner Kontrolle." % n["n"]))
	P["clashes"] = cl
	Universe.save()
	return clash_next()

static func _lances_of(c: Dictionary) -> Array:
	var out: Array = []
	var live := lc_live()
	for id in c["pl"]:
		for l in live:
			if Universe.id_eq(l["id"], id): out.append(l)
	return out

## plClashNext: siguiente choque pendiente.
static func clash_next() -> Dictionary:
	var P: Dictionary = S_()["plan"]
	while true:
		if (P["clashes"] as Array).is_empty(): return end_turn()
		var c: Dictionary = P["clashes"][0]
		var ls := _lances_of(c)
		var n: Dictionary = P["nodes"][int(c["node"])]
		var fs := forces_at(int(c["node"]))
		if ls.is_empty() or fs.is_empty():
			(P["clashes"] as Array).pop_front()
			continue
		if not ls.any(func(l): return l["mode"] == "manual"): return resolve_clash(c)
		var ne := 0
		for f in fs: ne += bf_alive(f["els"]).size()
		var nm := 0
		for l in ls: nm += lc_mechs(l).size()
		return {"kind": "choose", "clash": c, "node": n, "lances": ls, "enemy_mechs": ne, "visible": visible().has(int(c["node"])), "can_play": nm <= 16, "attacker": c["atk"]}
	return {}

static func salvage(els: Array, lines: Array) -> void:
	var s := S_()
	var c = Universe.find_by_id(s["contracts"], s["plan"]["cid"])
	if c == null: c = {"salv": 30}
	var v := 0.0
	for e in els:
		if int(e["A"]) + int(e["S"]) <= 0: v += float(GameData.mechs[e["k"]]["c"]) * .05
	v *= float(c["salv"]) / 100.0 + .3
	if v > 0:
		s["cb"] = int(s["cb"]) + Universe.jround(v)
		lines.append(Universe.tx("Chatarra vendida: %s C." % Universe.fmt(v), "Scrap sold: %s C." % Universe.fmt(v), "Schrott verkauft: %s C." % Universe.fmt(v)))

static func after_clash(c: Dictionary, pw: String, lines: Array) -> void:
	var P: Dictionary = S_()["plan"]
	var n: Dictionary = P["nodes"][int(c["node"])]
	var ls := _lances_of(c)
	var nf: Array = []
	for f in P["forces"]:
		if int(f["at"]) != int(c["node"]): nf.append(f); continue
		f["els"] = (f["els"] as Array).filter(func(e): return int(e["A"]) + int(e["S"]) > 0)
		if not (f["els"] as Array).is_empty(): nf.append(f)
	P["forces"] = nf
	if pw == "p":
		P["forces"] = (P["forces"] as Array).filter(func(f): return int(f["at"]) != int(c["node"]))
		if n["own"] != "p":
			n["own"] = "p"; P["capt"] = int(P["capt"]) + 1
		lines.append(Universe.ok_(Universe.tx("%s es tuya." % n["n"], "%s is yours." % n["n"], "%s gehört dir." % n["n"])))
		plog(Universe.tx("Victoria en %s." % n["n"], "Victory at %s." % n["n"], "Sieg bei %s." % n["n"]))
	else:
		for l in ls:
			l["at"] = l["prev"] if (l["prev"] != null and l["prev"] != l["at"]) else P["port"]
			l["order"] = {"t": "hold"}
		if n["own"] == "p" and lance_at(int(c["node"])).is_empty(): n["own"] = "e"
		lines.append(Universe.bad(Universe.tx("Tus lanzas se retiran de %s." % n["n"], "Your lances fall back from %s." % n["n"], "Deine Lanzen ziehen sich aus %s zurück." % n["n"])))
		plog(Universe.tx("Derrota en %s." % n["n"], "Defeat at %s." % n["n"], "Niederlage bei %s." % n["n"]))
	(P["clashes"] as Array).pop_front()

## plResolve: autoresuelve el choque con BattleForce. Devuelve {kind:"report", lines}.
static func resolve_clash(c: Dictionary = {}) -> Dictionary:
	var P: Dictionary = S_()["plan"]
	if c.is_empty(): c = P["clashes"][0]
	var n: Dictionary = P["nodes"][int(c["node"])]
	var ls := _lances_of(c)
	var fs := forces_at(int(c["node"]))
	var Pe: Array = []
	for l in ls: Pe.append_array(bf_lance(l))
	var Ee: Array = []
	for f in fs: Ee.append_array(f["els"])
	var def_e := int(n.get("def", 0))
	var def_p := 1 if ls.any(func(l): return l.get("order") != null and l["order"]["t"] == "defend") else 0
	var r := bf_fight(Pe, Ee, def_e if c["atk"] == "p" else 0, (def_p + def_e) if c["atk"] == "e" else 0)
	var lines: Array = []
	lines.append("[b]%s %s[/b] · %d %s · %s" % [Universe.tx("BattleForce en", "BattleForce at", "BattleForce bei"), n["n"], r["rounds"], Universe.tx("rondas", "rounds", "Runden"),
		Universe.ok_(Universe.tx("Victoria", "Victory", "Sieg")) if r["win"] == "p" else Universe.bad(Universe.tx("Derrota", "Defeat", "Niederlage"))])
	apply_els(Pe, r["win"] == "p", lines)
	salvage(Ee, lines)
	after_clash(c, r["win"], lines)
	Universe.save()
	return {"kind": "report", "lines": lines}

## plEndTurn: ¿victoria, derrota o siguiente turno?
static func end_turn() -> Dictionary:
	var P: Dictionary = S_()["plan"]
	if P["nodes"][int(P["cap"])]["own"] == "p" and forces_at(int(P["cap"])).is_empty(): return win()
	if lc_live().is_empty(): return fail(Universe.tx("Todas tus lanzas han sido destruidas.", "All your lances were destroyed.", "Alle deine Lanzen wurden zerstört."))
	P["turn"] = int(P["turn"]) + 1
	if int(P["turn"]) > int(P["max"]): return fail(Universe.tx("Se agotó el tiempo de la campaña.", "The campaign ran out of time.", "Die Kampagnenzeit ist abgelaufen."))
	Universe.save()
	return {"kind": "turn_end", "turn": P["turn"]}

static func close() -> void:
	GameState.s["plan"] = null
	for l in lc_live():
		l["at"] = null; l["order"] = {"t": "hold"}

## plWin (con las capas de política y equilibrio). Devuelve {kind:"win"|"conq_win", lines, ...}.
static func win() -> Dictionary:
	var s := S_()
	var P: Dictionary = s["plan"]
	var c = Universe.find_by_id(s["contracts"], P["cid"])
	if c != null and _t(c, "conq"):
		var r := Politics.conq_win(c)
		r["kind"] = "conq_win"
		return r
	var pol_info: Variant = {"code": Politics.code_of(c), "c": {"df": c.get("df", 0), "types": c.get("types"), "ef": c.get("ef"), "pl": 1}} if c != null else null
	var bal_info: Variant = Balance.info(c) if c != null else null
	if c == null:
		close()
		return {"kind": "win", "lines": []}
	var lines: Array = [Universe.ok_(Universe.tx("Campaña planetaria ganada: %s ha caído." % P["nodes"][int(P["cap"])]["n"], "Planetary campaign won: %s has fallen." % P["nodes"][int(P["cap"])]["n"], "Planetenkampagne gewonnen: %s ist gefallen." % P["nodes"][int(P["cap"])]["n"]))]
	var pay := Universe.jround(float(c["est"]) * (1 + .1 * int(P["capt"])) / 1000.0) * 1000
	s["cb"] = int(s["cb"]) + pay
	var bonus := Universe.jround(pay * .25)
	s["cb"] = int(s["cb"]) + bonus
	lines.append(Universe.tx("Cobras %s C y una bonificación de %s C." % [Universe.fmt(pay), Universe.fmt(bonus)], "You collect %s C plus a %s C bonus." % [Universe.fmt(pay), Universe.fmt(bonus)], "Du erhältst %s C plus %s C Bonus." % [Universe.fmt(pay), Universe.fmt(bonus)]))
	s["rep"] = mini(100, int(s["rep"]) + 8)
	var rt := Universe.jround(float(c.get("tcost", 0)) * float(c.get("trans", 0)) / 100.0)
	if rt > 0:
		s["cb"] = int(s["cb"]) + rt
		lines.append(Universe.tx("Transporte de regreso abonado: %s C." % Universe.fmt(rt), "Return transport paid: %s C." % Universe.fmt(rt), "Rücktransport bezahlt: %s C." % Universe.fmt(rt)))
	if Universe.truthy(c.get("bond")):
		s["cb"] = int(s["cb"]) + int(c["bond"])
		lines.append(Universe.tx("Fianza devuelta: %s C." % Universe.fmt(c["bond"]), "Bond returned: %s C." % Universe.fmt(c["bond"]), "Kaution zurück: %s C." % Universe.fmt(c["bond"])))
	s["mrb"]["ok"] = int(s["mrb"]["ok"]) + 1
	for w in s["warriors"]: w["xp"] = int(w.get("xp", 0)) + 8
	Universe.jlog("Campaña planetaria para %s ganada." % c["emp"])
	s["active"] = null
	s["contracts"] = (s["contracts"] as Array).filter(func(x): return x != c)
	var days := int(P["turn"])
	close()
	Universe.mrb_sync()
	Universe.add_days(days)
	Universe.save()
	if pol_info != null: lines.append_array(Politics.finish(pol_info["code"], "win", pol_info["c"]))
	if bal_info != null: lines.append_array(Balance.apply(bal_info, true))
	return {"kind": "win", "lines": lines}

## plFail (con las capas de política y equilibrio).
static func fail(why: String) -> Dictionary:
	var s := S_()
	var P: Dictionary = s["plan"]
	var c = Universe.find_by_id(s["contracts"], P["cid"])
	if c != null and _t(c, "conq"):
		var r := Politics.conq_fail(c, why)
		r["kind"] = "conq_fail"
		return r
	var pol_info: Variant = {"code": Politics.code_of(c), "c": {"df": c.get("df", 0)}} if c != null else null
	var bal_info: Variant = Balance.info(c) if c != null else null
	s["rep"] = maxi(0, int(s["rep"]) - 8)
	s["active"] = null
	var bond := 0
	if c != null:
		s["contracts"] = (s["contracts"] as Array).filter(func(x): return x != c)
		s["mrb"]["bad"] = int(s["mrb"]["bad"]) + 1
		bond = int(c.get("bond", 0))
	var days := int(P["turn"])
	close()
	Universe.add_days(days)
	Universe.jlog("Campaña planetaria fallida.")
	Universe.save()
	var lines: Array = []
	if pol_info != null: lines.append_array(Politics.finish(pol_info["code"], "fail", pol_info["c"]))
	if bal_info != null: lines.append_array(Balance.apply(bal_info, false))
	return {"kind": "fail", "why": why, "bond": bond, "lines": lines}

# ---------------------------------------------------------------- choque táctico
## plPlay: prepara el combate táctico de un choque. Devuelve {contract_id, mech_ids, enemy_keys, auto_mech_ids}; el módulo battle monta el combate
## (con enemy_keys como fuerza enemiga) y después llama a mark_battle(). Al terminar el combate: on_battle_result(res).
static func play(c: Dictionary = {}) -> Dictionary:
	var s := S_()
	var P: Dictionary = s["plan"]
	if c.is_empty(): c = P["clashes"][0]
	var ls := _lances_of(c)
	var fs := forces_at(int(c["node"]))
	var orig = Universe.find_by_id(s["contracts"], P["cid"])
	var els: Array = []
	for f in fs:
		for i in (f["els"] as Array).size():
			var e: Dictionary = f["els"][i]
			if int(e["A"]) + int(e["S"]) > 0: els.append({"e": e, "fid": f["id"], "i": i})
	var pc := {"id": "plc" + str(Universe.nid()), "sys": s["loc"], "emp": orig["emp"], "df": orig["df"], "types": ["raid" if c["atk"] == "p" else "amb"], "done": 0, "salv": orig["salv"], "foe": orig["foe"], "cl": orig.get("cl"), "ef": orig.get("ef"),
		"trans": 0, "tcost": 0, "est": 0, "due": int(s["day"]) + 99, "plc": 1, "tv2": 1}
	s["contracts"].append(pc)
	P["back"] = s["active"]
	s["active"] = pc["id"]
	var keys: Array = els.map(func(x): return x["e"]["k"])
	P["cur"] = {"c": c, "els": els.map(func(x): return {"fid": x["fid"], "i": x["i"]}), "ls": ls.map(func(l): return l["id"]), "keys": keys}
	var ids: Array = []
	var auto: Array = []
	for l in ls:
		for m in lc_mechs(l):
			if Universe.truthy(m.get("pilot")): ids.append(m["id"])
		if l["mode"] == "auto":
			for id in l["mechs"]: auto.append(id)
	return {"contract_id": pc["id"], "mech_ids": ids, "enemy_keys": keys, "auto_mech_ids": auto}

## Tras montar el combate táctico: marca la misión como choque planetario, pone la IA en las lanzas automáticas y numera enemigos.
static func mark_battle(B: Dictionary, auto_mech_ids: Array) -> void:
	B["mission"]["plc"] = true
	for u in B["units"]:
		if u["side"] == "p" and u.get("mech") != null and (u["mech"]["id"] in auto_mech_ids): u["ai"] = true
	var k := 0
	for u in B["units"]:
		if u["side"] == "e":
			u["plk"] = k; k += 1

## HOOK 'battle:result': aplica el resultado del combate táctico al mapa planetario. Devuelve {kind:"report", lines} o null si no procede.
static func on_battle_result(res: String) -> Variant:
	var s := S_()
	var B = GameState.battle
	if B == null or not (B["mission"] as Dictionary).get("plc", false) or not (s.get("plan") is Dictionary): return null
	var P: Dictionary = s["plan"]
	var cur: Dictionary = P["cur"]
	var c: Dictionary = cur["c"]
	var lines: Array = []
	var win := res == "win"
	for u in B["units"]:
		if u["side"] != "p" or Universe.truthy(u.get("kind")) or u.get("mech") == null or Universe.truthy(u.get("tmp")): continue
		var w = u.get("pilot"); var m: Dictionary = u["mech"]
		if Universe.truthy(u.get("dead")): pilot_loss(m, lines)
		else: m["st"] = {"ar": u["ar"], "is": u["is"], "gone": u["gone"], "crit": u["crit"], "ammo": u["ammo"]}
		if w != null:
			w["m"] = int(w.get("m", 0)) + 1
			w["xp"] = int(w.get("xp", 0)) + (10 if win else 3)
	cleanup()
	var dead: Array = []
	for u in B["units"]:
		if u["side"] != "e": continue
		var plk = u.get("plk")
		if plk == null or int(plk) >= (cur["els"] as Array).size(): continue
		var ref: Dictionary = cur["els"][int(plk)]
		var f = Universe.find_by_id(P["forces"], ref["fid"])
		var e = (f["els"] as Array)[int(ref["i"])] if f != null and int(ref["i"]) < (f["els"] as Array).size() else null
		if e == null: continue
		if Universe.truthy(u.get("dead")) or Universe.truthy(u.get("retired")):
			e["A"] = 0; e["S"] = 0; dead.append(e)
		else:
			var fs := WorldDeps.fresh_state(u["key"])
			var tot := _sum_o(fs["ar"]) + _sum_o(fs["is"])
			var now := _sum_o(u["ar"]) + _sum_o(u["is"])
			var r := clampf(now / tot, .05, 1.0) if tot != 0.0 else 1.0
			e["A"] = maxi(1, Universe.jround(float(e["A"]) * r))
			e["S"] = maxi(1, Universe.jround(float(e["S"]) * r))
	if win:
		for f in P["forces"]:
			if int(f["at"]) == int(c["node"]):
				for e in f["els"]:
					if int(e["A"]) + int(e["S"]) > 0:
						e["A"] = 0; e["S"] = 0; dead.append(e)
	salvage(dead, lines)
	var nn: String = P["nodes"][int(c["node"])]["n"]
	if not lines.is_empty():
		lines.push_front("[b]%s %s[/b] · %s" % [Universe.tx("Combate táctico en", "Tactical clash at", "Taktisches Gefecht bei"), nn, Universe.ok_(Universe.tx("Victoria", "Victory", "Sieg")) if win else Universe.bad(Universe.tx("Derrota", "Defeat", "Niederlage"))])
	else:
		lines.append("[b]%s[/b]" % (Universe.tx("Victoria", "Victory", "Sieg") if win else Universe.tx("Derrota", "Defeat", "Niederlage")))
	s["contracts"] = (s["contracts"] as Array).filter(func(x): return not _t(x, "plc"))
	s["active"] = P.get("back")
	P["cur"] = null
	GameState.battle = null
	after_clash(c, "p" if win else "e", lines)
	Universe.save()
	return {"kind": "report", "lines": lines}
