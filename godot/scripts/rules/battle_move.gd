class_name BattleMove
extends BattleVis
## Movimiento (09-movimiento.js): alcance con coste y orientación, saltos, aplicar movimiento, levantarse, retirada.

func face_pref(u: Dictionary, s: Dictionary) -> float:
	var best = null; var bd := 99
	for t in units:
		if t.side == u.side or not is_alive(t): continue
		var d := HexRules.hdist(s, t)
		if d < bd:
			bd = d; best = t
	return absf(HexRules.rel_ang(s, s.f, best)) if best != null else 0.0

## Devuelve Dictionary "q,r" -> estado {q, r, f, c, hx, prev}
func reach(u: Dictionary, mp: int) -> Dictionary:
	var best := {}; var res := {}; var buckets: Array = []
	for i in mp + 1: buckets.append([])
	var start := {"q": u.q, "r": u.r, "f": u.f, "c": 0, "hx": 0, "prev": null}
	best["%d,%d,%d" % [u.q, u.r, u.f]] = 0
	buckets[0].append(start)
	for c in mp + 1:
		var bk: Array = buckets[c]
		var i := 0
		while i < bk.size():
			var s: Dictionary = bk[i]
			i += 1
			if best["%d,%d,%d" % [s.q, s.r, s.f]] < s.c: continue
			var key := HexRules.hk(s.q, s.r)
			var cur = res.get(key)
			if cur == null or (cur.c == s.c and cur.f != s.f and face_pref(u, s) < face_pref(u, cur)): res[key] = s
			for nf in [(s.f + 1) % 6, (s.f + 5) % 6]:
				var k2 := "%d,%d,%d" % [s.q, s.r, nf]
				if s.c + 1 <= mp and (not best.has(k2) or best[k2] > s.c + 1):
					best[k2] = s.c + 1
					buckets[s.c + 1].append({"q": s.q, "r": s.r, "f": nf, "c": s.c + 1, "hx": s.hx, "prev": s})
			for dr in [s.f, (s.f + 3) % 6]:
				var nq: int = s.q + Hex.DIRS[dr].x; var nr: int = s.r + Hex.DIRS[dr].y
				if not HexRules.in_map(map, nq, nr): continue
				var o = unit_at(nq, nr)
				if o != null and not is_same(o, u): continue
				var cost := move_cost(u, map.t.get(HexRules.hk(nq, nr), "c"))
				if cost >= 99: continue
				var nc: int = s.c + cost
				if nc > mp: continue
				var k3 := "%d,%d,%d" % [nq, nr, s.f]
				if not best.has(k3) or best[k3] > nc:
					best[k3] = nc
					buckets[nc].append({"q": nq, "r": nr, "f": s.f, "c": nc, "hx": s.hx + 1, "prev": s})
	return res

func jump_reach(u: Dictionary) -> Dictionary:
	var mp := jump_mp(u); var res := {}
	for x in map.W:
		for y in map.H:
			var h := HexRules.from_off(x, y)
			var d := HexRules.hdist(u, h)
			if d > mp or d == 0: continue
			if unit_at(h.q, h.r) != null: continue
			res[HexRules.hk(h.q, h.r)] = {"q": h.q, "r": h.r, "f": u.f, "c": d, "hx": d}
	return res

func reach_for(u: Dictionary, mode: String) -> Dictionary:
	if mode == "jump": return jump_reach(u)
	return reach(u, walk_mp(u) if mode == "walk" else run_mp(u))

func apply_move(u: Dictionary, mode: String, st: Dictionary) -> void:
	u.q = st.q; u.r = st.r; u.f = st.f; u.moved = mode; u.hexes = st.hx; u.done = true
	u.mpLeft = 99 if mode == "jump" else maxi(0, (walk_mp(u) if mode == "walk" else run_mp(u)) - st.c)
	if kind_of(u) == "":
		u.turnHeat += 1 if mode == "walk" else (2 if mode == "run" else maxi(3, st.hx))
	bld_enter(u)
	if kind_of(u) == "" and mode == "run" and map.t.get(HexRules.hk(u.q, u.r), "") == "ic":
		blog("%s corre sobre hielo." % ln(u)); psr(u, 0, "hielo")

func stand_still(u: Dictionary) -> void:
	u.moved = "stand"; u.hexes = 0; u.done = true; u.mpLeft = walk_mp(u)

func rotate(u: Dictionary, dir: int) -> void:
	if u.mpLeft <= 0: return
	u.f = (u.f + dir + 6) % 6
	if u.moved != "jump": u.mpLeft -= 1

func stand_up(u: Dictionary) -> void:
	u.done = true; u.moved = "stand"; u.hexes = 0; u.mpLeft = 0
	if immobile(u):
		blog("%s no puede levantarse." % ln(u))
		return
	var need: int = u.pilot.p + psr_mod(u); var roll := Rng.r2()
	chk(u, "Levantarse", need, last_dice(), roll, "se levanta", "sigue en el suelo")
	if roll >= need:
		u.prone = false; blogl("%s se levanta (%d/%d)." % [ln(u), roll, need])
	else: blogl("%s falla al levantarse (%d/%d)." % [ln(u), roll, need])

func retire(u: Dictionary) -> void:
	u.retired = true; u.done = true
	blog("%s abandona el mapa." % ln(u))
