class_name BattleRes
extends BattleAI
## Resolución (11-resolucion.js): zellbrigen, fase de fuego, cuerpo a cuerpo, ataques físicos especiales y fase de calor.

func assign_duels() -> void:
	var es: Array = units.filter(func(u): return u.side == "e" and is_alive(u))
	var ps: Array = units.filter(func(u): return u.side == "p" and is_alive(u))
	var claimed := {}
	var ord_es := es.duplicate()
	ord_es.sort_custom(func(a, b): return a.id < b.id)
	for e in ord_es:
		var cur = unit_by_id(e.duel) if e.duel != null else null
		if cur != null and is_alive(cur) and not claimed.has(e.duel):
			claimed[e.duel] = true
			continue
		var best = null
		for p in ps:
			if claimed.has(p.id): continue
			var d := HexRules.hdist(e, p)
			if best == null or d < best.d: best = {"p": p, "d": d}
		if best == null:
			for p in ps:
				var d2 := HexRules.hdist(e, p)
				if best == null or d2 < best.d: best = {"p": p, "d": d2}
		e.duel = best.p.id if best != null else null
		if best != null: claimed[best.p.id] = true

func resolve_fire() -> void:
	if zell and not dezgra: assign_duels()
	ai_fire_side("e"); ai_fire_side("p", func(u): return u.ai)
	if zell and not dezgra:
		var cnt := {}
		for d in decl:
			var au = unit_by_id(d.a)
			if au.side == "p" and not au.ai: cnt[d.t] = cnt.get(d.t, 0) + 1
		for n in cnt.values():
			if n >= 2:
				dezgra = true
				blog(b_bad("¡Has roto el zellbrigen!") + " Concentraste el fuego sobre un mismo enemigo: los Clanes te declaran [i]dezgra[/i] y atacarán sin restricciones.")
				break
	ev = [{"k": "sec", "t": "Fase de fuego · turno %d" % turn}]
	var plan: Array = []
	for d in decl:
		var a = unit_by_id(d.a); var t = unit_by_id(d.t)
		var los := los_info(a, t)
		var items: Array = []
		for i in d.ws: items.append({"i": i, "th": to_hit_w(a, t, i, los)})
		plan.append({"a": a, "t": t, "side": side_of(a, t), "items": items})
	blogl("[i]— Fuego, turno %d —[/i]" % turn)
	for p in plan:
		for it in p.items:
			if not it.th.ok: continue
			var kp: Array = p.a.d.wp[it.i]
			var k: String = kp[0]; var wloc: String = kp[1]
			var w: Dictionary = RulesData.wpn[k]
			for sh in (2 if w.get("ultra", 0) else 1):
				if w.get("am", 0):
					var ix := ammo_idx(p.a, k)
					if ix < 0: continue
					p.a.ammo[ix] -= 1
				p.a.turnHeat += w.heat
				var roll := Rng.r2(); var dice := last_dice(); var hit: bool = roll >= it.th.need
				evt({"k": "atk", "a": p.a.d.n, "as": p.a.side, "t": p.t.d.n, "ts": p.t.side, "w": w.n + (" (disparo %d)" % (sh + 1) if w.get("ultra", 0) else ""), "wl": wloc, "need": it.th.need, "parts": it.th.parts, "dice": dice, "roll": roll, "hit": hit})
				if not hit:
					blogl("%s %s → %s: falla (%d/%d)." % [ln(p.a), w.n, ln(p.t), roll, it.th.need])
					continue
				var out := {}
				if w.get("cl", 0):
					var n: int
					if w.get("st", 0):
						n = w.cl
						evt({"k": "cl", "w": w.n, "size": w.cl, "st": 1, "n": n})
					else:
						var rr := Rng.r2()
						n = RulesData.CL[w.cl][rr - 2]
						evt({"k": "cl", "w": w.n, "size": w.cl, "dice": last_dice(), "roll": rr, "n": n})
					if w.get("grp", 0):
						var rem := n
						while rem > 0:
							var g := mini(w.grp, rem)
							_add(out, hit_at(p.t, p.side, g * w.dmg, false, w), g * w.dmg)
							rem -= g
					else:
						for m in n: _add(out, hit_at(p.t, p.side, w.dmg, false, w), w.dmg)
					var parts: Array = []
					for l in out: parts.append("%s %d" % [l, out[l]])
					blogl("%s %s → %s: %d misiles. %s." % [ln(p.a), w.n, ln(p.t), n, ", ".join(parts)])
				elif w.get("inf", 0):
					var dm := maxi(1, ceili(p.a.n * p.a.d.pd)); var gs: int = w.get("gs", 5); var rem2 := dm
					while rem2 > 0:
						var g2 := mini(gs, rem2)
						_add(out, hit_at(p.t, p.side, g2, false, w), g2)
						rem2 -= g2
					blogl("%s %s → %s: %d puntos de daño." % [ln(p.a), w.n, ln(p.t), dm])
				else:
					_add(out, hit_at(p.t, p.side, w.dmg, false, w), w.dmg)
					blogl("%s %s → %s: impacto en %s (%d)." % [ln(p.a), w.n, ln(p.t), out.keys()[0], w.dmg])
	for u in units:
		if is_alive(u) and kind_of(u) == "" and u.dmgPhase >= 20 and not u.prone:
			blog("%s recibió %d de daño en la fase." % [ln(u), u.dmgPhase])
			psr(u, 0, "daño 20+")
		u.dmgPhase = 0
	decl = []

static func _add(out: Dictionary, loc: String, d: int) -> void:
	out[loc] = out.get(loc, 0) + d

func resolve_phys() -> void:
	ai_phys_side("e"); ai_phys_side("p", func(u): return u.ai)
	ev = [{"k": "sec", "t": "Cuerpo a cuerpo · turno %d" % turn}]
	blogl("[i]— Cuerpo a cuerpo —[/i]")
	var plan: Array = []
	for d in pdecl: plan.append({"a": unit_by_id(d.a), "t": unit_by_id(d.t), "type": d.type})
	for p in plan: p["th"] = to_hit_phys(p.a, p.t, p.type)
	var atk := func(p: Dictionary, label: String) -> bool:
		var roll := Rng.r2(); var dice := last_dice(); var hit: bool = roll >= p.th.need
		evt({"k": "atk", "a": p.a.d.n, "as": p.a.side, "t": p.t.d.n, "ts": p.t.side, "w": label, "wl": "", "need": p.th.need, "parts": p.th.parts, "dice": dice, "roll": roll, "hit": hit})
		return hit
	for p in plan:
		if not p.th.ok: continue
		if p.type == "charge" or p.type == "dfa" or p.type == "push":
			phys_special(p, atk)
			continue
		if p.type == "kick":
			if not atk.call(p, "Patada"):
				blogl("%s patada → %s: falla." % [ln(p.a), ln(p.t)])
				if is_alive(p.a): psr(p.a, 0, "patada fallida")
				continue
			var d := ceili(p.a.d.t / 5.0); var die := Rng.d6(); var loc := "RL" if die <= 3 else "LL"
			evt({"k": "loc1", "table": "Patada", "die": die, "loc": loc, "dmg": d, "u": p.t.d.n, "us": p.t.side})
			if kind_of(p.t) == "veh":
				hit_at(p.t, side_of(p.a, p.t), d, true)
				blogl("%s patada → %s: impacto (%d)." % [ln(p.a), ln(p.t), d])
			else:
				apply_dmg_tracked(p.t, loc, false, d)
				blogl("%s patada → %s: %s (%d)." % [ln(p.a), ln(p.t), RulesData.LOCN[loc], d])
			if is_alive(p.t) and not p.t.prone and kind_of(p.t) == "": psr(p.t, 0, "patada")
		else:
			var d2 := ceili(p.a.d.t / 10.0)
			for arm in ["LA", "RA"]:
				if p.a.gone.get(arm, false) or crit_items(p.a, arm, "act").any(func(x): return x.k == "shoulder"): continue
				if not atk.call(p, "Puñetazo " + ("izq." if arm == "LA" else "der.")):
					blogl("%s puñetazo → %s: falla." % [ln(p.a), ln(p.t)])
					continue
				var die2 := Rng.d6(); var loc2: String = RulesData.PUNCH[die2]
				evt({"k": "loc1", "table": "Puñetazo", "die": die2, "loc": loc2, "dmg": d2, "u": p.t.d.n, "us": p.t.side})
				if kind_of(p.t) == "veh":
					hit_at(p.t, side_of(p.a, p.t), d2, true)
					blogl("%s puñetazo → %s: impacto (%d)." % [ln(p.a), ln(p.t), d2])
					continue
				apply_dmg_tracked(p.t, loc2, false, d2)
				if loc2 == "H" and is_alive(p.t): pilot_hit(p.t, 1, "puñetazo en la cabeza")
				blogl("%s puñetazo → %s: %s (%d)." % [ln(p.a), ln(p.t), RulesData.LOCN[loc2], d2])
	for u in units:
		if is_alive(u) and kind_of(u) == "" and u.dmgPhase >= 20 and not u.prone: psr(u, 0, "daño 20+")
		u.dmgPhase = 0
	pdecl = []

func clusters(t: Dictionary, sd: String, total: int) -> void:
	var rem := total
	while rem > 0 and is_alive(t):
		var c := mini(5, rem)
		hit_at(t, sd, c, true)
		rem -= c

func phys_special(p: Dictionary, atk: Callable) -> void:
	var a: Dictionary = p.a; var t: Dictionary = p.t; var sd := side_of(a, t)
	if p.type == "push":
		if not atk.call(p, "Empujón"):
			blogl("%s empujón → %s: falla." % [ln(a), ln(t)])
			return
		var p1 := HexRules.to_px(a.q, a.r); var p2 := HexRules.to_px(t.q, t.r)
		var ang := atan2(p2.y - p1.y, p2.x - p1.x)
		var best = null; var bd := 9.0
		for dd in Hex.DIRS:
			var px := HexRules.to_px(t.q + dd.x, t.r + dd.y)
			var a2 := atan2(px.y - p2.y, px.x - p2.x)
			var da := absf(atan2(sin(a2 - ang), cos(a2 - ang)))
			if da < bd:
				bd = da; best = {"q": t.q + dd.x, "r": t.r + dd.y}
		var ok: bool = best != null and HexRules.in_map(map, best.q, best.r) and unit_at(best.q, best.r) == null and not RulesData.bld.has(map.t.get(HexRules.hk(best.q, best.r), "")) and map.t.get(HexRules.hk(best.q, best.r), "") != "mt"
		if ok:
			t.q = best.q; t.r = best.r
			blogl("%s empuja a %s un hexágono." % [ln(a), ln(t)])
			if is_alive(t) and not t.prone: psr(t, 0, "empujón")
		else: blogl("%s empuja a %s, pero no tiene hueco para caer hacia atrás." % [ln(a), ln(t)])
		return
	if p.type == "charge":
		if not atk.call(p, "Carga"):
			blogl("%s carga → %s: falla." % [ln(a), ln(t)])
			return
		var d := ceili(a.d.t / 10.0) * maxi(1, a.hexes if a.hexes else 1); var back := ceili(t.d.t / 10.0)
		clusters(t, sd, d); blogl("%s carga → %s: %d puntos de daño." % [ln(a), ln(t), d])
		if is_alive(a):
			clusters(a, "front", back); blogl("%s sufre %d puntos por el choque." % [ln(a), back])
		if is_alive(a) and not a.prone: psr(a, 0, "carga")
		if is_alive(t) and not t.prone and kind_of(t) == "": psr(t, 0, "carga")
		return
	if not atk.call(p, "Muerte desde el cielo"):
		blogl("%s salta sobre %s y falla." % [ln(a), ln(t)])
		if is_alive(a): fall(a, "ataque fallido desde el aire")
		return
	var d3 := ceili(a.d.t / 10.0) * 3; var back2 := ceili(a.d.t / 5.0)
	clusters(t, sd, d3); blogl("%s cae sobre %s: %d puntos de daño." % [ln(a), ln(t), d3])
	var rem := back2
	while rem > 0 and is_alive(a):
		var c := mini(5, rem)
		apply_dmg_tracked(a, Rng.pick(["LL", "RL"]), false, c)
		rem -= c
	blogl("%s sufre %d puntos en las piernas." % [ln(a), back2])
	if is_alive(a) and not a.prone: psr(a, 0, "ataque desde el aire")
	if is_alive(t) and not t.prone and kind_of(t) == "": psr(t, 0, "muerte desde el cielo")

func heat_phase() -> void:
	var n0 := ev.size() if ev != null else 0
	evt({"k": "sec", "t": "Fase de calor · turno %d" % turn})
	var hev := {"k": "heat", "rows": []}
	evt(hev)
	for u in units:
		if not is_alive(u) or kind_of(u) != "": continue
		var in_lava: bool = map.t.get(HexRules.hk(u.q, u.r), "") == "la" and u.moved != "jump"
		if in_lava:
			u.turnHeat += 5
			blog("%s está en la lava: +5 de calor." % ln(u))
		var h0: int = u.heat; var gen: int = u.turnHeat + crit_any(u, "eng") * 5; var dis := dissip(u)
		u.heat = clampi(h0 + gen - dis, 0, 40); u.turnHeat = 0
		if gen > 0 or h0 > 0: hev.rows.append({"side": u.side, "n": u.d.n, "h0": h0, "gen": gen, "dis": dis, "h1": u.heat})
		if u.unc:
			var need: int = [3, 5, 7, 10, 11][maxi(0, u.pilot.w - 1)]; var rr := Rng.r2()
			chk(u, "Recuperar la consciencia", need, last_dice(), rr, "despierta", "sigue inconsciente")
			if rr >= need:
				u.unc = false
				blogl("%s: el piloto despierta." % ln(u))
		if u.shut:
			if u.heat < 14:
				u.shut = false; blog("%s se reinicia (calor bajo)." % ln(u))
			else:
				var need2 := RulesData.shut_need(u.heat); var rr2 := Rng.r2()
				chk(u, "Reinicio tras el apagado (calor %d)" % u.heat, need2, last_dice(), rr2, "se reinicia", "sigue apagado")
				if rr2 >= need2:
					u.shut = false
					blogl("%s se reinicia." % ln(u))
		elif u.heat >= 14:
			if u.heat >= 30:
				u.shut = true; blog("%s se apaga automáticamente (calor %d)." % [ln(u), u.heat])
			else:
				var need3 := RulesData.shut_need(u.heat); var rr3 := Rng.r2()
				chk(u, "Evitar el apagado (calor %d)" % u.heat, need3, last_dice(), rr3, "sigue operativo", "se apaga")
				if rr3 < need3:
					u.shut = true
					blogl("%s se apaga por sobrecalentamiento (calor %d)." % [ln(u), u.heat])
		if u.heat >= 19:
			var need4 := RulesData.ammo_need(u.heat); var rr4 := Rng.r2()
			chk(u, "Evitar explosión de munición (calor %d)" % u.heat, need4, last_dice(), rr4, "a salvo", "¡explota!")
			if rr4 < need4:
				var bins: Array = []
				for i in u.d.am.size():
					if u.ammo[i] > 0 and not u.gone.get(u.d.am[i][1], false): bins.append(i)
				if not bins.is_empty():
					var i: int = Rng.pick(bins)
					var k: String = u.d.am[i][0]; var loc: String = u.d.am[i][1]; var sh: int = u.ammo[i]
					u.ammo[i] = 0
					blog("%s: ¡explosión de munición por calor!" % ln(u))
					pilot_hit(u, 2, "explosión")
					apply_dmg(u, loc, false, sh * ammo_per(k), {"pierce": true})
	if ev != null:
		if hev.rows.is_empty():
			var i2 := ev.find(hev)
			if i2 >= 0: ev.remove_at(i2)
		if ev.size() == n0 + 1: ev.pop_back()
