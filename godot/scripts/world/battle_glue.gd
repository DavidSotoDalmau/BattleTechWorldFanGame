class_name BattleGlue
extends RefCounted
## Utilidades de combate que usan Bases y Routine (hex axial en Dictionary {q,r}, fábricas de unidades con fallback).
## Las funciones de unidades (mk_veh, mk_unit, mk_inf, hit_at, u_rating, blog, is_alive) se sustituyen registrando WorldDeps.set_fn(...) desde rules.

static func hk(q: int, r: int) -> String:
	return "%d,%d" % [q, r]

static func hdist(a: Dictionary, b: Dictionary) -> int:
	var dq := int(a["q"]) - int(b["q"]); var dr := int(a["r"]) - int(b["r"])
	return maxi(maxi(absi(dq), absi(dr)), absi(dq + dr))

static func from_off(x: int, y: int) -> Dictionary:
	return {"q": x, "r": y - ((x - (x & 1)) >> 1)}

static func to_off(q: int, r: int) -> Dictionary:
	return {"x": q, "y": r + ((q - (q & 1)) >> 1)}

static func in_map(M: Dictionary, q: int, r: int) -> bool:
	var o := to_off(q, r)
	return o["x"] >= 0 and o["x"] < int(M["W"]) and o["y"] >= 0 and o["y"] < int(M["H"])

static func blog(text: String) -> void:
	if WorldDeps.has_fn("blog"):
		WorldDeps.call_fn("blog", [text]); return
	var B = GameState.battle
	if B == null: return
	if not ("log" in B): B["log"] = []
	(B["log"] as Array).push_front(text)
	if not ("ev" in B): B["ev"] = []
	(B["ev"] as Array).append({"k": "txt", "t": text})

static func is_alive(u: Dictionary) -> bool:
	if WorldDeps.has_fn("is_alive"): return bool(WorldDeps.call_fn("is_alive", [u]))
	return not Universe.truthy(u.get("dead")) and int(u["pilot"]["w"]) < 6 and not Universe.truthy(u.get("retired"))

static func k_rating(d: Dictionary, kind: String) -> int:
	if kind == "inf": return Universe.jround(float(d["n0"]) * (float(d["pd"]) * 5 + .8) * (2 if Universe.truthy(d.get("hard")) else 1))
	var f := 0.0
	for e in d["wp"]:
		var W: Dictionary = GameData.weapons[e[0]]
		var cl := float(W.get("cl", 0))
		f += (cl * float(W["dmg"]) * .6 if cl != 0.0 else float(W["dmg"])) * (1.15 if float(W["r"][1]) >= 10 else 1.0)
	var ar := 0.0
	for k in d["ar"]: ar += float(d["ar"][k])
	return Universe.jround(float(d["t"]) * 1.2 + f * 5 + ar / 10 + float(d["w"]) * 4)

static func u_rating(u: Dictionary) -> int:
	if WorldDeps.has_fn("u_rating"): return int(WorldDeps.call_fn("u_rating", [u]))
	if Universe.truthy(u.get("kind")): return k_rating(u["d"], u["kind"])
	return WorldDeps.rating(u["key"])

static func mk_veh(id: int, side: String, key: String, crew: Dictionary) -> Dictionary:
	if WorldDeps.has_fn("mk_veh"): return WorldDeps.call_fn("mk_veh", [id, side, key, crew])
	var d: Dictionary = GameData.vehicles[key]
	return {"id": id, "side": side, "kind": "veh", "key": key, "d": d, "pilot": crew, "ar": (d["ar"] as Dictionary).duplicate(), "is": (d["is"] as Dictionary).duplicate(), "q": 0, "r": 0, "f": 0, "dead": false}

static func hit_at(t: Dictionary, loc: String, dmg: int, quiet: bool) -> void:
	if WorldDeps.has_fn("hit_at"):
		WorldDeps.call_fn("hit_at", [t, loc, dmg, quiet]); return
	if t.has("ar") and (t["ar"] as Dictionary).has(loc):
		t["ar"][loc] = maxi(0, float(t["ar"][loc]) - dmg)
		if float(t["ar"][loc]) <= 0 and t.has("is"): t["is"][loc] = maxf(0.0, float(t["is"].get(loc, 0)) + float(t["ar"][loc]) - 0.0)
