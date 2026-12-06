class_name CityLogic
extends RefCounted
## Ciudad: lugares (POIS) con franjas de horario, ciclo mañana/tarde/noche, plano de ciudad procedural (cityGen), caminos, lugares
## singulares de las capitales (CAPS), encuentros callejeros. Traducción de 36-ciudad.js, 44-ciudad-mapa.js y los metadatos de
## 45-lugares-arte.js, sin dibujo. Estado: S.out = {day, slot, live, vis[], node, sys, enc}.

const CVW := 480
const CVH := 330

static var cw: Variant = null   ## ciudad caminable actual (equivale a CW): {id, m, tok}

static func D() -> Dictionary: return CityDeps.jload("scenes")
static func st() -> Dictionary: return GameState.s
static func pois() -> Array: return D()["POIS"]
static func slot_names() -> Array: return D()["SLOTN"]
static func caps() -> Dictionary: return D()["CAPS"]
static func themes() -> Dictionary: return D()["THEMES"]
static func lm_art_ids() -> Array: return D()["LMART"]   ## metadatos de 45-lugares-arte: ids con ilustración

# ---------- RNG determinista (GFX.rng = mulberry32 y GFX.hashStr = FNV-1a) ----------
class CityRng extends RefCounted:
	var a: int = 1
	func _init(seed_v: int) -> void:
		a = seed_v & 0xffffffff
		if a == 0: a = 1
	func next() -> float:
		a = (a + 0x6D2B79F5) & 0xffffffff
		var t: int = a
		t = ((t ^ (t >> 15)) * (t | 1)) & 0xffffffff
		t = (t ^ ((t + (((t ^ (t >> 7)) * (t | 61)) & 0xffffffff)) & 0xffffffff)) & 0xffffffff
		return float((t ^ (t >> 14)) & 0xffffffff) / 4294967296.0

static func hash_str(s: String) -> int:
	var h: int = 2166136261
	for i in s.length():
		h = ((h ^ s.unicode_at(i)) * 16777619) & 0xffffffff
	return h

static func make_rng(seed_str: String) -> CityRng:
	return CityRng.new(hash_str(seed_str))

# ---------- reputación ----------
static func eff_rep() -> int:
	var S := st()
	var sol: Variant = S.get("sol")
	var r: int = int(S.get("rep", 0))
	if sol is Dictionary:
		r += (20 if CityDeps.truthy(sol.get("champ")) else 0) + int(floorf(float(sol.get("fame", 0)) / 10.0))
	return r

# ---------- lugares ----------
static func pois_here() -> Array:
	var L: Array = []
	for p in pois():
		if not p.has("only") or p["only"] == st().get("loc"): L.append(p)
	return L

static func poi_by_id(id: String) -> Variant:
	for p in pois():
		if p["id"] == id: return p
	return null

static func poi_open(p: Dictionary, slot: int) -> bool:
	return (p["s"] as Array).has(slot)

static func poi_scene(p: Dictionary) -> Dictionary:
	## Escena de un lugar: con 30 % un rumor de historia; si no, una de las escenas propias del lugar.
	if Rng.r.randf() < 0.3:
		var r: Variant = Stories.rumor_scene()
		if r != null: return r
	var L: Array = []
	var C: Dictionary = Scenes.csc()
	for i in p["sc"]:
		var s: Variant = null
		if C.has(i):
			s = C[i].duplicate(true); s["id"] = i
		else:
			s = Scenes.find(i)
			if s != null and not Scenes.scene_ok(s): s = null
		if s != null: L.append(s)
	if not L.is_empty(): return Scenes.deep_lt(Rng.pick(L))
	var x: Dictionary = C["pq1"].duplicate(true)
	x["id"] = "x"
	return Scenes.deep_lt(x)

static func out_live() -> bool:
	var o: Variant = st().get("out")
	return o is Dictionary and CityDeps.truthy(o.get("live")) and int(o.get("day", -1)) == int(st().get("day", 0)) and int(o.get("slot", 3)) < 3

static func city_start() -> Dictionary:
	## ACT.city: sale a la ciudad. {ok:false,msg} | {ok:true,resume:true} | {ok:true,resume:false} (consume el día)
	var S := st()
	if S.get("warriors", []).is_empty(): return {"ok": false, "msg": ""}
	if out_live(): return {"ok": true, "resume": true}
	if int(S.get("cityDay", -1)) == int(S["day"]): return {"ok": false, "msg": "Ya has salido hoy; descansa un día."}
	CityDeps.add_days(1)
	S["cityDay"] = S["day"]
	S["out"] = {"day": S["day"], "slot": 0, "live": true, "vis": []}
	return {"ok": true, "resume": false}

static func poi_visit(id: String) -> Dictionary:
	## ACT.poi: visita un lugar (gasta una franja y abre su escena).
	if not out_live(): return {"ok": false, "msg": ""}
	var o: Dictionary = st()["out"]
	var p: Variant = null
	for q in pois_here():
		if q["id"] == id: p = q
	if p == null: return {"ok": false, "msg": ""}
	if not poi_open(p, int(o["slot"])): return {"ok": false, "msg": "Ese lugar está cerrado a esta hora."}
	o["slot"] = int(o["slot"]) + 1
	o["vis"].append(id)
	var sc: Dictionary = poi_scene(p)
	Scenes.start_scene(sc)
	return {"ok": true, "scene": sc}

static func city_exit() -> void:
	## ACT.cityx
	var o: Variant = st().get("out")
	if o is Dictionary: o["live"] = false

static func city_back() -> bool:
	## Tras una escena: true = volver al mapa de la ciudad, false = volver a la nave (y cierra la salida).
	if out_live(): return true
	var o: Variant = st().get("out")
	if o is Dictionary: o["live"] = false
	return false

static func slots_left() -> int:
	return 3 - int(st()["out"]["slot"])

# ---------- generación del plano ----------
static func city_gen(id: String) -> Dictionary:
	var C: Dictionary = caps()
	var cap: Variant = C.get(id)
	var pop := CityDeps.pop(id)
	var rng := make_rng("city2" + id)
	var NC := 4; var NR := 3
	if cap != null: NC = 8; NR = 6
	elif pop >= 1e8: NC = 7; NR = 5
	elif pop >= 1e7: NC = 6; NR = 4
	elif pop >= 1e6: NC = 5; NR = 4
	var has_r: bool = pop >= 1e7 or cap != null or (pop >= 2e6 and rng.next() < 0.4)
	var row_r: bool = has_r and rng.next() < 0.35
	var M := 16.0
	var sx := (CVW - 2 * M) / (NC - 1)
	var sy := (CVH - 2 * M) / (NR - 1)
	var river := -1
	if has_r:
		if row_r: river = 1 + int(floorf(rng.next() * maxi(1, NR - 3)))
		else: river = 2 + int(floorf(rng.next() * maxi(1, NC - 4)))
	var wig := 0.12 + rng.next() * 0.3
	var ph := rng.next() * 6.28
	var fr := 0.9 + rng.next() * 0.9
	var nodes: Array = []
	for j in NR:
		for i in NC:
			var edge: bool = i == 0 or j == 0 or i == NC - 1 or j == NR - 1
			var jx := (rng.next() - 0.5) * sx * (0.12 if edge else 0.42)
			var jy := (rng.next() - 0.5) * sy * (0.12 if edge else 0.42)
			var x := M + i * sx + (0.0 if (i == 0 or i == NC - 1) else jx)
			var y := M + j * sy + (0.0 if (j == 0 or j == NR - 1) else jy)
			if has_r and not row_r and (i == river or i == river + 1):
				x += sin(j * fr + ph) * sx * wig * (0.4 if (j == 0 or j == NR - 1) else 1.0)
			if has_r and row_r and (j == river or j == river + 1):
				y += sin(i * fr + ph) * sy * wig * (0.4 if (i == 0 or i == NC - 1) else 1.0)
			nodes.append({"x": x, "y": y})
	# aristas
	var E := {}
	for j in NR:
		for i in NC - 1:
			E["H%d,%d" % [i, j]] = {"pts": [j * NC + i, j * NC + i + 1], "k": "H", "i": i, "j": j, "alive": true}
	for j in NR - 1:
		for i in NC:
			E["V%d,%d" % [i, j]] = {"pts": [j * NC + i, (j + 1) * NC + i], "k": "V", "i": i, "j": j, "alive": true}
	var bridges: Array = []
	if river >= 0:
		var N: int = NC if row_r else NR
		var rows: Array = []
		for j in N: rows.append(j)
		var k := rows.size() - 1
		while k > 0:
			var r := int(floorf(rng.next() * (k + 1)))
			var tmp = rows[k]; rows[k] = rows[r]; rows[r] = tmp
			k -= 1
		var keep: Array = rows.slice(0, 3 if N >= 6 else 2)
		for j in N:
			var e: Dictionary = E["V%d,%d" % [j, river]] if row_r else E["H%d,%d" % [river, j]]
			if keep.has(j): bridges.append(e)
			else: e["alive"] = false
	var cells: Array = []
	for j in NR - 1:
		for i in NC - 1:
			var p: Array = [nodes[j * NC + i], nodes[j * NC + i + 1], nodes[(j + 1) * NC + i + 1], nodes[(j + 1) * NC + i]]
			cells.append({"i": i, "j": j, "p": p, "t": "water" if ((not row_r and i == river) or (row_r and j == river)) else "res",
				"cx": (p[0]["x"] + p[1]["x"] + p[2]["x"] + p[3]["x"]) / 4.0, "cy": (p[0]["y"] + p[1]["y"] + p[2]["y"] + p[3]["y"]) / 4.0,
				"edges": [E["H%d,%d" % [i, j]], E["V%d,%d" % [i + 1, j]], E["H%d,%d" % [i, j + 1]], E["V%d,%d" % [i, j]]]})
	var first_res := func() -> Variant:
		for q in cells:
			if q["t"] == "res": return q
		return null
	var take := func(i: int, j: int) -> Variant:
		for c in cells:
			if c["i"] == i and c["j"] == j: return c if c["t"] == "res" else null
		return null
	if cap != null:
		var c: Variant = take.call(3, int(floorf((NR - 1) / 2.0)))
		if c == null: c = first_res.call()
		if c != null: c["t"] = "plaza"
		for l in cap["lm"]:
			var c2: Variant = take.call(int(l["bp"][0]), int(l["bp"][1]))
			if c2 == null: c2 = first_res.call()
			if c2 != null:
				c2["t"] = "lm"; c2["id"] = l["id"]; c2["lm"] = l
	var avail: Array = []
	for k2 in D()["PRI"]:
		var q: Variant = poi_by_id(k2)
		if q != null and (not q.has("only") or q["only"] == id): avail.append(k2)
	var free: Array = []
	for c in cells:
		if c["t"] == "res": free.append(c)
	var kk := free.size() - 1
	while kk > 0:
		var r2 := int(floorf(rng.next() * (kk + 1)))
		var t2 = free[kk]; free[kk] = free[r2]; free[r2] = t2
		kk -= 1
	var n := maxi(3, mini(avail.size(), free.size() - (2 if cap != null else 1)))
	for k3 in n:
		free[k3]["t"] = "poi"; free[k3]["id"] = avail[k3]
	for k4 in range(n, free.size()):
		if (k4 - n) % 2 == 0: free[k4]["t"] = "park"
	# puertas
	for c in cells:
		if c["t"] != "poi" and c["t"] != "lm": continue
		var e2: Variant = null
		var side := 0
		for s2 in [2, 0, 3, 1]:
			if c["edges"][s2]["alive"]:
				e2 = c["edges"][s2]; side = s2
				break
		if (e2["pts"] as Array).size() == 2:
			var a: Dictionary = nodes[e2["pts"][0]]
			var b: Dictionary = nodes[e2["pts"][1]]
			nodes.append({"x": (a["x"] + b["x"]) / 2.0, "y": (a["y"] + b["y"]) / 2.0, "door": true})
			e2["pts"] = [e2["pts"][0], nodes.size() - 1, e2["pts"][1]]
		c["door"] = e2["pts"][1]
		c["side"] = side
	var adj: Array = []
	for i in nodes.size(): adj.append([])
	for e3 in E.values():
		if not e3["alive"]: continue
		for k5 in (e3["pts"] as Array).size() - 1:
			var a2: int = e3["pts"][k5]
			var b2: int = e3["pts"][k5 + 1]
			var d := Vector2(nodes[a2]["x"], nodes[a2]["y"]).distance_to(Vector2(nodes[b2]["x"], nodes[b2]["y"]))
			adj[a2].append([b2, d]); adj[b2].append([a2, d])
	var pb: Variant = null
	for c in cells:
		if c.get("id") == "puerto": pb = c; break
	if pb == null:
		for c in cells:
			if c.has("door"): pb = c; break
	var th: Variant = cap["th"] if cap != null else CityDeps.own(id)
	return {"id": id, "NC": NC, "NR": NR, "river": river, "rowR": row_r, "nodes": nodes, "E": E, "adj": adj, "cells": cells, "blocks": cells, "bridges": bridges, "cap": cap, "start": pb["door"], "th": th, "W": CVW, "H": CVH}

static func city_path(m: Dictionary, a: int, b: int) -> Variant:
	if a == b: return [a]
	var dist := {a: 0.0}
	var prev := {}
	var open: Array = [a]
	var done := {}
	while not open.is_empty():
		var bi := 0
		for i in range(1, open.size()):
			if dist[open[i]] < dist[open[bi]]: bi = i
		var u: int = open[bi]
		open.remove_at(bi)
		if done.has(u): continue
		done[u] = true
		if u == b: break
		for e in m["adj"][u]:
			var v: int = e[0]
			var nd: float = dist[u] + e[1]
			if not dist.has(v) or nd < dist[v]:
				dist[v] = nd; prev[v] = u
				open.append(v)
	if not dist.has(b): return null
	var path: Array = []
	var c: Variant = b
	while c != null:
		path.push_front(c)
		c = prev.get(c)
	return path

static func path_length(m: Dictionary, path: Array) -> float:
	var l := 0.0
	for i in path.size() - 1:
		var a: Dictionary = m["nodes"][path[i]]; var b: Dictionary = m["nodes"][path[i + 1]]
		l += Vector2(a["x"], a["y"]).distance_to(Vector2(b["x"], b["y"]))
	return l

## punto interior de la manzana (bl) y pertenencia a un cuadrilátero
static func bl(c: Dictionary, u: float, v: float) -> Vector2:
	var p: Array = c["p"]
	var x1: float = p[0]["x"] + (p[1]["x"] - p[0]["x"]) * u
	var y1: float = p[0]["y"] + (p[1]["y"] - p[0]["y"]) * u
	var x2: float = p[3]["x"] + (p[2]["x"] - p[3]["x"]) * u
	var y2: float = p[3]["y"] + (p[2]["y"] - p[3]["y"]) * u
	return Vector2(x1 + (x2 - x1) * v, y1 + (y2 - y1) * v)

static func in_quad(p: Array, x: float, y: float) -> bool:
	var ins := false
	var j := 3
	for i in 4:
		var a: Dictionary = p[i]; var b: Dictionary = p[j]
		if (a["y"] > y) != (b["y"] > y) and x < (b["x"] - a["x"]) * (y - a["y"]) / (b["y"] - a["y"]) + a["x"]: ins = not ins
		j = i
	return ins

static func cell_at(m: Dictionary, x: float, y: float) -> Variant:
	for c in m["cells"]:
		if in_quad(c["p"], x, y): return c
	return null

static func block_by_id(m: Dictionary, id: String) -> Variant:
	for b in m["blocks"]:
		if b.get("id") == id: return b
	return null

# ---------- ciudad caminable ----------
static func walk_map() -> Dictionary:
	## cityWalkMap: asegura el plano de la ciudad actual y la posición del personaje (S.out.node)
	var S := st()
	if cw == null or cw["id"] != S["loc"]:
		cw = {"id": S["loc"], "m": city_gen(str(S["loc"])), "tok": 0}
	var o: Dictionary = S["out"]
	if o.get("node") == null or o.get("sys") != S["loc"] or int(o["node"]) >= (cw["m"]["nodes"] as Array).size():
		o["node"] = cw["m"]["start"]; o["sys"] = S["loc"]
	return cw["m"]

static func walk_to(node: int) -> Dictionary:
	## cityGoto, parte lógica: ruta y longitud desde la posición actual. La UI anima y al llegar llama a walk_arrive().
	if cw == null or not out_live(): return {}
	var path: Variant = city_path(cw["m"], int(st()["out"]["node"]), node)
	if path == null or (path as Array).size() < 2: return {"path": path if path != null else [], "length": 0.0, "stay": true}
	return {"path": path, "length": path_length(cw["m"], path), "stay": false}

static func walk_arrive(node: int, length: float, fast: bool = true) -> Dictionary:
	## Fin del paseo: fija la posición y, salvo en modo rápido, puede surgir un encuentro callejero.
	st()["out"]["node"] = node
	if not fast and city_enc(length): return {"enc": true, "scene": Scenes.sc["sc"]}
	return {"enc": false}

static func tap(x: float, y: float) -> Dictionary:
	## cityTap: interpreta un toque en el plano. kind: poi|lm (ir a la puerta `node` y luego poi_visit / lm_enter), info (msg), goto (node), none.
	var m: Dictionary = cw["m"]
	if x < 0 or y < 0 or x > CVW or y > CVH: return {"kind": "none"}
	var c: Variant = cell_at(m, x, y)
	if c != null and (c["t"] == "poi" or c["t"] == "lm"):
		var name: String = Scenes.lt(c["lm"]["n"]) if c["t"] == "lm" else str(poi_by_id(c["id"])["n"])
		return {"kind": c["t"], "node": c["door"], "block": c, "msg": "%s: %s" % [I18n.tx("Hacia", "Heading to", "Auf dem Weg zu"), name]}
	if c != null and c["t"] == "res": return {"kind": "info", "msg": I18n.tx("Viviendas y comercios particulares.", "Private homes and shops.", "Privatwohnungen und Läden.")}
	if c != null and c["t"] == "water": return {"kind": "info", "msg": I18n.tx("El río: cruza por un puente.", "The river: cross by a bridge.", "Der Fluss: Überquere ihn auf einer Brücke.")}
	var best := -1
	var bd := 1e9
	for i in (m["nodes"] as Array).size():
		var n: Dictionary = m["nodes"][i]
		var d := Vector2(n["x"], n["y"]).distance_to(Vector2(x, y))
		if d < bd:
			bd = d; best = i
	if best >= 0 and bd < 40: return {"kind": "goto", "node": best}
	return {"kind": "none"}

# ---------- lugares singulares ----------
static func lm_enter(b: Dictionary) -> Dictionary:
	## lmEnter: {state:'locked',lm,need,have} | {state:'scene',scene} | {state:'none'}
	var lm: Dictionary = b["lm"]
	var o: Dictionary = st()["out"]
	if eff_rep() < int(lm["rep"]): return {"state": "locked", "lm": lm, "need": lm["rep"], "have": eff_rep()}
	if int(o["slot"]) >= 3: return {"state": "none"}
	o["slot"] = int(o["slot"]) + 1
	o["vis"].append(b["id"])
	var sc := lm_scene(lm)
	Scenes.start_scene(sc)
	return {"state": "scene", "scene": sc}

static func lm_scene(lm: Dictionary) -> Dictionary:
	var s: Dictionary = Scenes.deep_lt(D()["LMS"][lm["id"]])
	s["ok"] = true
	s["art"] = lm["id"]
	return s

static func lm_sneak(id: String) -> Dictionary:
	## ACT.lmsneak: prueba de Calle (+2) para colarse; si falla, -1 de reputación.
	var b: Variant = block_by_id(cw["m"], id)
	if b == null: return {}
	var a: Variant = Stories.st_actor("cal", 2)
	if a == null: a = st()["warriors"][0]
	var ev := Fichas.rpg_roll(a, Fichas.rpg_check(a, "cal", 2))
	if ev["ok"]: return {"ok": true, "ev": ev}
	st()["rep"] = maxi(0, int(st()["rep"]) - 1)
	return {"ok": false, "ev": ev}

static func lm_force(id: String) -> Dictionary:
	## ACT.lmforce: entra tras colarse con éxito
	var b: Variant = block_by_id(cw["m"], id)
	var o: Dictionary = st()["out"]
	if b == null: return {}
	if int(o["slot"]) >= 3: return {"back": true}
	o["slot"] = int(o["slot"]) + 1
	o["vis"].append(b["id"])
	var sc := lm_scene(b["lm"])
	Scenes.start_scene(sc)
	return {"back": false, "scene": sc}

# ---------- encuentros callejeros (no gastan franja) ----------
static func city_enc_scene() -> Dictionary:
	var famous := eff_rep() >= 30
	var pool: Array = []
	for e in D()["ENC"]:
		if e["id"] == "enc_fan" and not famous: continue
		pool.append(e)
	if Rng.r.randf() < 0.35:
		var r: Variant = Stories.rumor_scene()
		if r != null: return r
	var s: Dictionary = Scenes.deep_lt(Rng.pick(pool))
	s["ok"] = true
	return s

static func city_enc(length: float, force: bool = false) -> bool:
	var o: Variant = st().get("out")
	if not (o is Dictionary) or not out_live() or st().get("warriors", []).is_empty() or Scenes.sc != null or CityDeps.battle_active(): return false
	if not force:
		if int(o.get("enc", 0)) >= 2 or Rng.r.randf() > minf(0.3, length / 700.0): return false
	o["enc"] = int(o.get("enc", 0)) + 1
	var sc := city_enc_scene()
	if sc.is_empty(): return false
	Scenes.start_scene(sc)
	return true
