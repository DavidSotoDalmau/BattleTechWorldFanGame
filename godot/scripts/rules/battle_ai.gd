class_name BattleAI
extends BattleMove
## IA de movimiento y fuego (10-ia.js): ai_move_unit, plan_fire, ai_fire_side, ai_split, declaraciones de fuego y órdenes de las unidades autónomas del jugador.
## Órdenes (u.ord, con u.ai = true): "agg" agresivo, "def" defensivo (cerca del ancla), "sup" apoyo, "ret" retirada.

func foes_of(u: Dictionary) -> Array:
	return units.filter(func(x): return x.side != u.side and is_alive(x))

func ideal_range(u: Dictionary) -> int:
	var s := 0.0; var w := 0.0
	for i in u.d.wp.size():
		if not weapon_ok(u, i): continue
		var W: Dictionary = RulesData.wpn[u.d.wp[i][0]]
		var e: float = W.dmg * W.get("cl", 1) * 0.7 + 1
		s += W.r[1] * e; w += e
	return clampi(HexRules.jround(s / w) - 1, 2, 8) if w else 1

func ord_anchor(u: Dictionary) -> Variant:
	var b = null; var bd := 99
	for x in units:
		if x.side != "p" or x.ai or not is_alive(x) or is_same(x, u): continue
		var d := HexRules.hdist(u, x)
		if d < bd:
			bd = d; b = x
	return b

func should_retreat(u: Dictionary) -> bool:
	return hp_of(u) < 0.33 or not _any_weapon_ok(u)

func _any_weapon_ok(u: Dictionary) -> bool:
	for i in u.d.wp.size():
		if weapon_ok(u, i): return true
	return false

func _nearest(u, list: Array) -> Dictionary:
	var best: Dictionary = list[0]
	for b in list:
		if HexRules.hdist(u, best) > HexRules.hdist(u, b): best = b
	return best

func _max_range(u: Dictionary, only_ok: bool) -> int:
	var m := 0
	for i in u.d.wp.size():
		if only_ok and not weapon_ok(u, i): continue
		m = maxi(m, RulesData.wpn[u.d.wp[i][0]].r[1])
	return m

func ai_move_unit(u: Dictionary) -> void:
	if not can_act(u): return
	if u.prone:
		stand_up(u)
		return
	var foes := foes_of(u)
	if foes.is_empty(): return
	var ord = null
	if u.side == "p" and u.ai: ord = u.ord if u.ord != "" else "agg"
	var anc = ord_anchor(u) if ord != null else null
	var anc_foe = _nearest(anc, foes) if (anc != null and not foes.is_empty()) else null
	var any_ok := _any_weapon_ok(u)
	var retreat: bool = (u.side == "e" and should_retreat(u)) or (ord == "ret") or (ord != null and ord != "agg" and should_retreat(u)) or (ord == "agg" and not any_ok)
	if retreat and HexRules.is_edge(map, u.q, u.r):
		retire(u)
		return
	var ideal := 99 if retreat else ideal_range(u)
	var modes := ["walk"]
	if run_mp(u) > walk_mp(u): modes.append("run")
	if jump_mp(u): modes.append("jump")
	var best = null
	var tgt_f := _nearest(u, foes)
	var max_r := _max_range(u, true)
	var in_range0 := HexRules.hdist(u, tgt_f) <= max_r
	var max_all := _max_range(u, false)
	for mode in modes:
		var cells := reach_for(u, mode)
		cells[HexRules.hk(u.q, u.r)] = {"q": u.q, "r": u.r, "f": u.f, "c": 0, "hx": 0, "prev": null}
		for k in cells:
			var s: Dictionary = cells[k]
			var sc: float
			if retreat:
				sc = -HexRules.edge_dist(map, s.q, s.r) * 3 + _near(s, foes) * 0.3
			else:
				var d := _near(s, foes)
				sc = -absf(d - ideal) * 2
				if d <= 1 and ideal > 2: sc -= 3
				var t: String = map.t.get(k, "c")
				sc += 1.0 if t == "lw" else 1.5 if t == "hw" else -1.0 if t == "wa" else 1.0 if t == "hl" else 1.5 if t == "mt" else -4.0 if t == "la" else -0.5 if (t == "ic" or t == "sw") else ((2.5 if kind_of(u) == "inf" else 0.4) if RulesData.bld.has(t) else 0.0)
				if d <= max_all and not los_info({"q": s.q, "r": s.r}, tgt_f).block: sc += 1.5
				sc += 0.1 * RulesData.tmm(s.get("hx", 0))
				if s.c == 0 and s.hx == 0 and mode == "walk" and d <= max_r: sc += 1.2
				if ord == "def" and anc != null: sc = sc * 0.5 - maxi(0, HexRules.hdist(s, anc) - 3) * 2.5
				elif ord == "sup" and anc != null and anc_foe != null: sc = sc * 0.5 - absf(HexRules.hdist(s, anc_foe) - ideal) * 1.2 - maxi(0, HexRules.hdist(s, anc) - 4) * 2.5
			if mode == "run": sc -= ((2.4 if in_range0 else 0.4) + (1 if u.heat >= 5 else 0)) * (0.6 if ord == "agg" else 1.0)
			if mode == "jump": sc -= 1.6 if in_range0 else 0.8
			if best == null or sc > best.sc: best = {"sc": sc, "mode": mode, "s": s}
	if best == null: return
	if best.s.c == 0 and best.s.hx == 0 and best.mode != "jump": stand_still(u)
	else: apply_move(u, best.mode, best.s)
	## orientar hacia el enemigo más cercano
	var tf := _nearest(u, foes)
	var guard := 0
	while not retreat and guard < 6 and u.mpLeft > 0:
		guard += 1
		var rel := HexRules.rel_ang(u, u.f, tf)
		if absf(rel) <= 120.01: break
		rotate(u, 1 if rel > 0 else -1)
	if retreat and HexRules.is_edge(map, u.q, u.r): retire(u)

func _near(s, foes: Array) -> int:
	var m := 999
	for f in foes: m = mini(m, HexRules.hdist(s, f))
	return m

func ai_move_side(side: String) -> void:
	for u in units.filter(func(x): return x.side == side and is_alive(x) and not x.done):
		ai_move_unit(u)

## ex: Dictionary-conjunto {i: true} de armas ya asignadas; h0: calor ya comprometido
func plan_fire(u: Dictionary, t: Dictionary, budget: int, ex: Variant = null, h0: int = 0) -> Dictionary:
	if kind_of(u) != "": budget = 99
	var los := los_info(u, t); var opts: Array = []
	for i in u.d.wp.size():
		if ex != null and ex.has(i): continue
		var k: String = u.d.wp[i][0]
		var th := to_hit_w(u, t, i, los)
		if th.ok:
			var p := U.p2(th.need)
			var W: Dictionary = RulesData.wpn[k]
			opts.append({"i": i, "heat": W.heat * (2 if W.get("ultra", 0) else 1), "e": RulesData.exp_dmg(k, p, u), "p": p})
	opts.sort_custom(func(a, b):
		var ra: float = a.e / (a.heat + 0.6); var rb: float = b.e / (b.heat + 0.6)
		return ra > rb if ra != rb else a.i < b.i)
	var sel: Array = []; var heat: int = u.heat + u.turnHeat - dissip(u) + h0; var tot := 0.0
	for o in opts:
		if o.heat == 0 or heat + o.heat <= budget or (o.e >= 8 and heat + o.heat <= budget + 4):
			sel.append(o.i); heat += o.heat; tot += o.e
	return {"sel": sel, "e": tot}

## f: Callable(unit)->bool opcional
func ai_fire_side(side: String, f: Variant = null) -> void:
	for u in units.filter(func(x): return x.side == side and can_act(x) and (f == null or f.call(x))):
		var best = null; var anc_f = null; var tw0: int = u.tw
		var tws := [0] if kind_of(u) != "" else [0, -1, 1]
		for tw in tws:
			u.tw = tw
			for t in foes_of(u):
				if HexRules.hdist(u, t) > 24: continue
				if zell and not dezgra and u.side == "e" and t.id != u.duel: continue
				var pl := plan_fire(u, t, 12)
				if pl.sel.is_empty(): continue
				var bonus := 0.0
				if u.side == "p" and u.ai and u.ord == "sup":
					if anc_f == null: anc_f = ord_anchor(u)
					if anc_f != null and HexRules.hdist(t, anc_f) <= 5: bonus = 1.2
				var sc: float = pl.e * (1 + (1 - hp_of(t)) * 0.6) + (1.0 if (t.prone or immobile(t)) else 0.0) - (0.01 if tw else 0.0) + bonus
				if best == null or sc > best.sc: best = {"sc": sc, "t": t, "sel": pl.sel, "tw": tw}
		u.tw = best.tw if best != null else tw0
		if best != null:
			set_decl(u, best.t, best.sel)
			ai_split(u, best)

## la IA también reparte armas sobrantes entre otros objetivos (los Clanes en zellbrigen y las unidades no mech no lo hacen)
func ai_split(u: Dictionary, best: Dictionary) -> void:
	if kind_of(u) != "" or (u.side == "e" and clan_foe) or u.d.get("clan", 0): return
	var used := {}
	for i in best.sel: used[i] = true
	var h0 := 0
	for i in best.sel:
		var W: Dictionary = RulesData.wpn[u.d.wp[i][0]]
		h0 += W.heat * (2 if W.get("ultra", 0) else 1)
	var alts: Array = []; var n := 0
	for t in foes_of(u):
		if t.id == best.t.id or HexRules.hdist(u, t) > 24: continue
		var pl := plan_fire(u, t, 12, used, h0)
		if pl.sel.size() > 0 and pl.e >= 1.5: alts.append({"t": t, "pl": pl, "n": n})
		n += 1
	alts.sort_custom(func(a, b): return a.pl.e > b.pl.e if a.pl.e != b.pl.e else a.n < b.n)
	for a in alts:
		var sel: Array = a.pl.sel.filter(func(i): return not used.has(i))
		if sel.is_empty(): continue
		for i in sel:
			used[i] = true
			var W: Dictionary = RulesData.wpn[u.d.wp[i][0]]
			h0 += W.heat * (2 if W.get("ultra", 0) else 1)
		add_decl(u, a.t, sel)

func set_decl(u: Dictionary, t: Dictionary, ws: Array) -> void:
	decl = decl.filter(func(d): return d.a != u.id)
	if not ws.is_empty(): decl.append({"a": u.id, "t": t.id, "ws": ws})

## fuego a varios objetivos: cada arma va a un solo objetivo; el primero declarado es el principal y los demás son secundarios
func add_decl(u: Dictionary, t: Dictionary, ws: Array) -> void:
	var keep: Array = []; var found := false
	for d in decl.filter(func(x): return x.a == u.id):
		if d.t == t.id:
			found = true
			if not ws.is_empty(): keep.append({"a": u.id, "t": t.id, "ws": ws.duplicate()})
		else:
			var rest: Array = d.ws.filter(func(i): return not ws.has(i))
			if not rest.is_empty(): keep.append({"a": u.id, "t": d.t, "ws": rest})
	if not found and not ws.is_empty(): keep.append({"a": u.id, "t": t.id, "ws": ws.duplicate()})
	decl = decl.filter(func(x): return x.a != u.id)
	decl.append_array(keep)

func ai_phys_side(side: String, f: Variant = null) -> void:
	for u in units.filter(func(x): return x.side == side and can_act(x) and not x.prone and (f == null or f.call(x))):
		var best = null
		for t in foes_of(u):
			for type in ["punch", "kick", "charge", "dfa"]:
				if u.side == "p" and u.ord == "def" and (type == "charge" or type == "dfa"): continue
				var th := to_hit_phys(u, t, type)
				if not th.ok: continue
				var dm: float
				match type:
					"kick": dm = ceili(u.d.t / 5.0)
					"charge": dm = ceili(u.d.t / 10.0) * maxi(1, u.hexes if u.hexes else 1) - ceili(t.d.t / 10.0) * 0.7
					"dfa": dm = ceili(u.d.t / 10.0) * 3 - ceili(u.d.t / 5.0) * 0.8
					_: dm = ceili(u.d.t / 10.0) * 2
				var sc := U.p2(th.need) * dm
				if sc >= 2 and (best == null or sc > best.sc): best = {"sc": sc, "t": t, "type": type}
		if best != null:
			pdecl = pdecl.filter(func(d): return d.a != u.id)
			pdecl.append({"a": u.id, "t": best.t.id, "type": best.type})
