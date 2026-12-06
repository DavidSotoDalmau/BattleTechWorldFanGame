class_name RulesMaps
extends RefCounted
## Generación de mapas, biomas y fuerzas enemigas: 05b-biomas.js, genCity/urbanForce de 05-citytech-datos.js, enemyList/mechForce de 15.
## Todo el azar pasa por Rng (semilla reproducible con Rng.seed_with).

static func _rf() -> float:
	return Rng.r.randf()

static func lvl_at(M: Dictionary, q: int, r: int) -> int:
	return RulesData.LV.get(M.t.get(HexRules.hk(q, r), ""), 0)

static func bio_for(sys, mt = null) -> String:
	var keys := ["tem", "des", "arc", "vol", "pan", "alt"]
	var h := RulesData.hash_s(str(sys if sys != null and sys != "" else "x"))
	var a: String = RulesData.BIOFIX.get(str(sys), keys[h % 6])
	var b: String = keys[(h >> 8) % 6]
	var bio: String = a if _rf() < 0.7 else b
	if mt != null and mt.get("id", "") == "amb" and _rf() < 0.5: bio = "alt"
	return bio

static func _pick_dir() -> Vector2i:
	return Rng.pick(Array(Hex.DIRS))

static func gen_map(W: int = 15, H: int = 17, bio: String = "tem") -> Dictionary:
	RulesData.ensure()
	var M := {"W": W, "H": H, "t": {}, "bd": {}, "biome": bio}
	var all: Array = []
	for x in W:
		for y in H:
			var h := HexRules.from_off(x, y)
			all.append([h.q, h.r]); M.t[HexRules.hk(h.q, h.r)] = "c"
	var blob := func(type: String, cnt: int, sz: int) -> void:
		for i in cnt:
			var p: Array = Rng.pick(all)
			var q: int = p[0]; var r: int = p[1]
			var n := sz + Rng.rnd(sz)
			for j in n:
				if HexRules.in_map(M, q, r) and M.t[HexRules.hk(q, r)] == "c": M.t[HexRules.hk(q, r)] = type
				var d := _pick_dir()
				q += d.x; r += d.y
	var skirt := func(from: String, to: String, p: float) -> void:
		for c in all:
			if M.t[HexRules.hk(c[0], c[1])] == from:
				for d in Hex.DIRS:
					var k := HexRules.hk(c[0] + d.x, c[1] + d.y)
					if M.t.get(k, "") == "c" and _rf() < p: M.t[k] = to
	var river := func(type: String) -> void:
		var x := 3 + Rng.rnd(W - 6); var y := 2
		var cells: Array = []
		while y < H - 2:
			var h := HexRules.from_off(x, y)
			cells.append(HexRules.hk(h.q, h.r))
			var rr := _rf()
			if rr < 0.35 and x > 2: x -= 1
			elif rr < 0.7 and x < W - 3: x += 1
			y += 1
			if _rf() < 0.4:
				var h2 := HexRules.from_off(x, y - 1)
				cells.append(HexRules.hk(h2.q, h2.r))
		for k in cells: M.t[k] = type
		for i in 2:
			var k2: String = Rng.pick(cells)
			M.t[k2] = "ro" if type == "la" else "c"
	match bio:
		"des":
			blob.call("dp", 7, 8); blob.call("ro", 5, 5); blob.call("hl", 3, 5); blob.call("lw", 2, 4); blob.call("wa", 1, 3)
		"arc":
			blob.call("dp", 5, 7); blob.call("ic", 2, 7); blob.call("hw", 4, 5); blob.call("lw", 3, 6); blob.call("ro", 3, 5); blob.call("hl", 2, 5); blob.call("mt", 1, 3); skirt.call("mt", "hl", 0.7)
		"vol":
			river.call("la")
			if _rf() < 0.5: river.call("la")
			blob.call("ro", 6, 5); blob.call("hl", 3, 5); blob.call("mt", 2, 4); blob.call("dp", 3, 6); skirt.call("mt", "hl", 0.7)
		"pan":
			blob.call("sw", 8, 8); blob.call("wa", 3, 5); blob.call("hw", 4, 6); blob.call("lw", 4, 6)
		"alt":
			blob.call("mt", 3, 5); skirt.call("mt", "hl", 0.8); blob.call("hl", 5, 7); blob.call("lw", 4, 6); blob.call("hw", 2, 5); blob.call("ro", 3, 5); blob.call("wa", 1, 4)
		_:
			blob.call("lw", 6, 8); blob.call("hw", 3, 5); blob.call("ro", 4, 5); blob.call("wa", 2, 5); blob.call("hl", 2, 5)
	for c in all:
		var o := HexRules.to_off(c[0], c[1])
		if o.y <= 1 or o.y >= H - 2: M.t[HexRules.hk(c[0], c[1])] = "c"
	## poblado con carretera
	if _rf() < (0.3 if bio == "pan" else 0.5):
		var cx := 3 + Rng.rnd(W - 6); var cy := 5 + Rng.rnd(H - 10)
		var c0 := HexRules.from_off(cx, cy)
		for y in H:
			var h := HexRules.from_off(cx, y)
			var k := HexRules.hk(h.q, h.r)
			var cur: String = M.t.get(k, "")
			if cur != "la" and not (cur.begins_with("b")): M.t[k] = "rd"
		var spots: Array = [[c0.q, c0.r]]
		for d in Hex.DIRS:
			if _rf() < 0.55: spots.append([c0.q + d.x, c0.r + d.y])
		for s in spots:
			if not HexRules.in_map(M, s[0], s[1]): continue
			var t := "bh" if _rf() < 0.2 else ("bm" if _rf() < 0.5 else "bl")
			M.t[HexRules.hk(s[0], s[1])] = t
			M.bd[HexRules.hk(s[0], s[1])] = {"cf": RulesData.bld[t].cf, "max": RulesData.bld[t].cf}
	return M

static func gen_city(W: int = 15, H: int = 17) -> Dictionary:
	RulesData.ensure()
	var M := {"W": W, "H": H, "t": {}, "bd": {}}
	var all: Array = []; var blk := {}
	for x in W:
		for y in H:
			var h := HexRules.from_off(x, y)
			all.append([h.q, h.r]); M.t[HexRules.hk(h.q, h.r)] = "c"
	for c in all:
		var o := HexRules.to_off(c[0], c[1])
		var x: int = o.x; var y: int = o.y; var k := HexRules.hk(c[0], c[1])
		if x % 5 == 2 or y % 5 == 2 or y <= 1 or y >= H - 2 or x == 0 or x == W - 1:
			M.t[k] = "ru" if (_rf() < 0.04 and y > 2 and y < H - 3) else "rd"
			continue
		var bk := "%d,%d" % [x / 5, y / 5]
		if not blk.has(bk):
			var rr := _rf()
			blk[bk] = "park" if rr < 0.14 else "bl" if rr < 0.5 else "bm" if rr < 0.8 else "bh" if rr < 0.94 else "bx"
		var ty: String = blk[bk]
		if ty == "park":
			M.t[k] = "lw" if _rf() < 0.5 else "c"
			continue
		if _rf() < 0.12:
			M.t[k] = "c"
			continue
		var t2: String = ty
		if _rf() < 0.2: t2 = ("bm" if ty == "bl" else "bh" if ty == "bx" else ty)
		M.t[k] = t2
		M.bd[k] = {"cf": RulesData.bld[t2].cf, "max": RulesData.bld[t2].cf}
	return M

## ================= fuerzas enemigas =================
static func form_of(ef) -> Dictionary:
	if ef != null and RulesData.FORM.has(ef): return RulesData.FORM[ef]
	if ef != null and ef != "" and RulesData.is_clan(ef): return RulesData.FORM["_clan"]
	return RulesData.FORM["_def"]

static func _min_rating(pool: Array) -> String:
	var best: String = pool[0]
	for k in pool:
		if RulesData.rating(k) < RulesData.rating(best): best = k
	return best

static func mech_force(target: float, clan: bool, cl, ef) -> Array:
	RulesData.ensure()
	var f := form_of(ef)
	var keys: Array = []
	for k in RulesData.mechs:
		if not RulesData.mechs[k].get("custom", false) and bool(RulesData.mechs[k].get("clan", 0)) == clan: keys.append(k)
	var pool: Array = keys
	if clan and cl != null and RulesData.clanpref.has(cl): pool = RulesData.clanpref[cl].filter(func(k): return RulesData.mechs.has(k))
	var avg := 0.0
	for k in pool: avg += RulesData.rating(k)
	avg /= pool.size()
	var nf := clampi(HexRules.jround(target / (avg * f.size * 0.8)), 1, 2)
	var pts: int = f.size * nf
	var share := target / pts
	var out: Array = []
	for i in pts:
		var c: Array = pool.filter(func(k): return RulesData.rating(k) <= share * 1.3)
		if c.is_empty(): c = [_min_rating(pool)]
		out.append(Rng.pick(c))
	return out

static func clan_force(target: float, cl, ef) -> Array:
	RulesData.ensure()
	var f := form_of(ef)
	var out: Array = []
	var pool: Array
	if cl != null and RulesData.clanpref.has(cl): pool = RulesData.clanpref[cl].filter(func(k): return RulesData.mechs.has(k))
	else: pool = RulesData.mechs.keys().filter(func(k): return RulesData.mechs[k].get("clan", 0))
	var er := RulesData.k_rating(RulesData.infs["ELEM"], "inf")
	var avg := 0.0
	for k in pool: avg += RulesData.rating(k)
	avg /= pool.size()
	var m := clampi(HexRules.jround(target * 0.7 / avg), 1, f.size - 1)
	var e := clampi(HexRules.jround((target - m * avg * 0.9) / er) + 1, 1, f.size - m)
	var share := maxf(target / (m + e * 0.35), 1.0)
	for i in m:
		var c: Array = pool.filter(func(k): return RulesData.rating(k) <= share * 1.3)
		if c.is_empty(): c = [_min_rating(pool)]
		out.append({"k": Rng.pick(c), "kind": "mech"})
	for i in e: out.append({"k": "ELEM", "kind": "inf"})
	return out

static func _mech_entries(keys: Array) -> Array:
	return keys.map(func(k): return {"k": k, "kind": "mech"})

static func bio_force(target: float, bio: String, cln: bool, cl, ef) -> Array:
	RulesData.ensure()
	var cf = RulesData.BIOFORCE.get(bio)
	if cln: return clan_force(target, cl, ef)
	if cf == null: return _mech_entries(mech_force(target, false, cl, ef))
	var out := _mech_entries(mech_force(target * cf.mech, false, cl, ef))
	var rest: float = target * (1 - cf.mech); var g := 0
	var vk: Array = RulesData.vehs.keys().filter(func(k): return cf.mv.has(RulesData.vehs[k].mv))
	var ik: Array = RulesData.infs.keys().filter(func(k): return not RulesData.infs[k].get("clan", 0))
	while rest > 25 and g < 40 and out.size() < 12:
		g += 1
		var inf: bool = _rf() < cf.inf
		var k: String = Rng.pick(ik if inf else vk)
		var r := RulesData.k_rating(RulesData.infs[k] if inf else RulesData.vehs[k], "inf" if inf else "veh")
		if r > rest * 1.4 and out.size() >= 3: continue
		out.append({"k": k, "kind": "inf" if inf else "veh"}); rest -= r
	return out

static func urban_force(target: float, ef) -> Array:
	RulesData.ensure()
	var out := _mech_entries(mech_force(target * 0.55, false, null, ef))
	var rest := target * 0.5; var g := 0
	var vk: Array = RulesData.vehs.keys().filter(func(k): return not RulesData.vehs[k].get("fix", 0))
	var ik: Array = RulesData.infs.keys().filter(func(k): return not RulesData.infs[k].get("clan", 0))
	while rest > 25 and g < 40 and out.size() < 12:
		g += 1
		var inf: bool = _rf() < 0.45
		var k: String = Rng.pick(ik if inf else vk)
		var r := RulesData.k_rating(RulesData.infs[k] if inf else RulesData.vehs[k], "inf" if inf else "veh")
		if r > rest * 1.4 and out.size() >= 3: continue
		out.append({"k": k, "kind": "inf" if inf else "veh"}); rest -= r
	return out

static func enemy_list(target: float, clan: bool, cl = null) -> Array:
	RulesData.ensure()
	var keys: Array = RulesData.mechs.keys().filter(func(k): return not RulesData.mechs[k].get("custom", false) and bool(RulesData.mechs[k].get("clan", 0)) == clan)
	if clan and cl != null and RulesData.clanpref.has(cl): keys = RulesData.clanpref[cl].filter(func(k): return RulesData.mechs.has(k))
	var list: Array = []; var tot := 0.0; var g := 0
	while g < 200 and list.size() < 8:
		g += 1
		var k: String = Rng.pick(keys); var r := RulesData.rating(k)
		if tot >= target * 0.9 and list.size() >= (1 if clan else 2): break
		if tot + r <= target * 1.2 or list.size() < (1 if clan else 2):
			list.append(k); tot += r
	return list
