class_name BattleDamage
extends BattleCore
## Daño, críticos, caídas y tiradas de pilotaje (07-unidades.js) + edificios, vehículos e infantería (05-citytech-datos.js).

const _LOCN := RulesData.LOCN

func pilot_hit(u: Dictionary, n: int, why: String) -> void:
	u.pilot.w += n
	blog("%s: el piloto sufre %d herida(s) (%s)." % [ln(u), n, why])
	if u.pilot.w >= 6:
		blog("%s: el piloto ha muerto." % ln(u))
		return
	var need: int = [3, 5, 7, 10, 11][u.pilot.w - 1]
	var rr := Rng.r2(); var dd := last_dice()
	chk(u, "Tirada de consciencia", need, dd, rr, "conserva el conocimiento", "pierde el conocimiento")
	if rr < need and not u.unc:
		u.unc = true
		blogl("%s: el piloto pierde el conocimiento." % ln(u))

func fall(u: Dictionary, why: String) -> void:
	if u.prone or u.dead: return
	u.prone = true
	blog("%s cae (%s)." % [ln(u), why])
	var dmg := ceili(u.d.t / 10.0)
	var side: String = Rng.pick(["front", "left", "right", "rear"])
	while dmg > 0:
		var g := mini(5, dmg)
		hit_at(u, side, g, true)
		dmg -= g
	if is_alive(u): pilot_hit(u, 1, "caída")

func psr(u: Dictionary, extra_: int, why: String) -> bool:
	var need: int = u.pilot.p + psr_mod(u) + extra_
	var roll := Rng.r2()
	chk(u, "Tirada de pilotaje (" + why + ")", need, last_dice(), roll, "mantiene el equilibrio", "cae")
	blogl("%s: tirada de pilotaje %d (necesita %d)." % [ln(u), roll, need])
	if roll >= need: return true
	fall(u, why)
	return false

func destroy_loc(u: Dictionary, loc: String) -> void:
	if u.gone.get(loc, false): return
	u.gone[loc] = true; u["is"][loc] = 0
	blog("%s: ¡%s destruido!" % [ln(u), _LOCN[loc]])
	if loc == "LT" and not u.gone.get("LA", false):
		u.gone["LA"] = true; u["is"]["LA"] = 0
	if loc == "RT" and not u.gone.get("RA", false):
		u.gone["RA"] = true; u["is"]["RA"] = 0
	if loc == "CT":
		u.dead = true; blog("%s queda destruido." % ln(u))
	if loc == "H":
		u.pilot.w = 6; u.dead = true; blog("%s: piloto muerto, mech destruido." % ln(u))
	if loc == "LL" or loc == "RL":
		if is_alive(u) and not u.prone: fall(u, "pierna destruida")

func apply_dmg(u: Dictionary, loc: String, rear: bool, dmg: int, opt: Dictionary = {}) -> void:
	while dmg > 0 and not u.dead:
		if u.gone.get(loc, false):
			var t = RulesData.XFER.get(loc)
			if t == null: break
			loc = t
			continue
		var rr: bool = rear and (loc == "CT" or loc == "LT" or loc == "RT")
		var ak: String = loc + "r" if rr else loc
		if not opt.get("pierce", false):
			var a := mini(u.ar[ak], dmg)
			u.ar[ak] -= a; dmg -= a
		if dmg > 0:
			var s := mini(u["is"][loc], dmg)
			u["is"][loc] -= s; dmg -= s
			if s > 0 and u["is"][loc] > 0: crit_roll(u, loc)
			if u["is"][loc] <= 0:
				destroy_loc(u, loc)
				var t2 = RulesData.XFER.get(loc)
				if t2 == null: break
				loc = t2

func crit_roll(u: Dictionary, loc: String) -> void:
	var roll := Rng.r2(); var cd := last_dice(); var n := 0
	evt({"k": "crit", "side": u.side, "n": u.d.n, "loc": loc, "dice": cd, "roll": roll})
	if roll == 12:
		if loc == "H" or loc == "LA" or loc == "RA" or loc == "LL" or loc == "RL":
			blog("%s: ¡%s arrancado!" % [ln(u), _LOCN[loc]])
			destroy_loc(u, loc)
			return
		n = 3
	elif roll >= 10: n = 2
	elif roll >= 8: n = 1
	var i := 0
	while i < n and not u.dead:
		apply_crit(u, loc)
		i += 1

static func ammo_per(k: String) -> int:
	return RulesData.wpn[k].ad

func apply_crit(u: Dictionary, loc: String) -> void:
	var L: Array = RulesData.layout(u.key)[loc]
	if not u.crit.has(loc): u.crit[loc] = []
	var done: Array = u.crit[loc]
	var cand: Array = []
	for i in L.size():
		if L[i].t != "e" and not done.has(i): cand.append(i)
	if cand.is_empty(): return
	var s: int = Rng.pick(cand)
	var it: Dictionary = L[s]
	done.append(s)
	match it.t:
		"w": blog("%s: crítico, %s destruida." % [ln(u), RulesData.wpn[u.d.wp[it.i][0]].n])
		"a":
			var k: String = u.d.am[it.i][0]; var l2: String = u.d.am[it.i][1]; var sh: int = u.ammo[it.i]
			blog("%s: ¡crítico en munición de %s!" % [ln(u), RulesData.wpn[k].n])
			if sh > 0:
				u.ammo[it.i] = 0
				pilot_hit(u, 2, "explosión de munición")
				apply_dmg(u, l2, false, sh * ammo_per(k), {"pierce": true})
		"eng":
			var n := crit_any(u, "eng")
			blog("%s: impacto en el motor (%d/3)." % [ln(u), n])
			if n >= 3:
				u.dead = true; blog("%s: motor destruido." % ln(u))
		"gyro":
			var n2 := crit_any(u, "gyro")
			blog("%s: impacto en el giroscopio." % ln(u))
			if n2 >= 2: fall(u, "giroscopio destruido")
			else: psr(u, 0, "giroscopio")
		"cock":
			u.pilot.w = 6
			blog("%s: cabina destruida, piloto muerto." % ln(u))
		"sens": blog("%s: sensores dañados." % ln(u))
		"act": blog("%s: actuador dañado (%s)." % [ln(u), _LOCN[loc]])
		_: blog("%s: sistema de soporte vital dañado." % ln(u))

func roll_loc(side: String) -> Dictionary:
	var t: Dictionary = RulesData.LT_L if side == "left" else (RulesData.LT_R if side == "right" else RulesData.LT_F)
	var roll := Rng.r2()
	return {"loc": t[roll], "rear": side == "rear", "roll": roll, "dice": last_dice(), "side": side}

func hit_at(t: Dictionary, side: String, dmg: int, quiet: bool = false, w: Variant = null) -> String:
	var kd := kind_of(t)
	if kd == "bld": return bld_hit(t, dmg)
	var r: String
	if kd == "veh": r = veh_hit(t, side, dmg)
	elif kd == "inf": r = inf_hit(t, dmg, w)
	else: r = hit_mech(t, side, dmg, quiet)
	bld_collat(t, dmg)
	return r

func hit_mech(t: Dictionary, side: String, dmg: int, _quiet: bool = false) -> String:
	var R := roll_loc(side)
	var loc: String = R.loc; var rear: bool = R.rear
	var tors := loc == "CT" or loc == "LT" or loc == "RT"
	var ak: String = loc + "r" if (rear and tors) else loc
	var was: bool = t.gone.get(loc, false); var a0: int = t.ar[ak]; var i0: int = t["is"][loc]
	var e := {"k": "loc", "side": R.side, "dice": R.dice, "roll": R.roll, "loc": loc, "rear": rear and tors, "dmg": dmg, "u": t.d.n, "us": t.side, "note": ""}
	evt(e)
	apply_dmg_tracked(t, loc, rear, dmg)
	e.note = "ya destruido: el daño pasa al siguiente" if was else "blindaje %d→%d · estructura %d→%d" % [a0, t.ar[ak], i0, t["is"][loc]]
	if loc == "H" and is_alive(t): pilot_hit(t, 1, "impacto en la cabeza")
	return _LOCN[loc] + (" (atrás)" if (rear and tors) else "")

func apply_dmg_tracked(t: Dictionary, loc: String, rear: bool, dmg: int) -> void:
	t.dmgPhase += dmg
	apply_dmg(t, loc, rear, dmg)

## ================= edificios, vehículos e infantería (05-citytech-datos.js) =================
static func is_bld(t) -> bool:
	return RulesData.bld.has(t)

static func move_cost(u: Dictionary, t: String) -> int:
	if t == "c" or t == "rd": return 1
	var kd := kind_of(u)
	if kd == "veh":
		var m: String = u.d.mv
		match t:
			"lw": return 1 if m == "hv" else (3 if m == "wh" else 2)
			"hl", "dp": return 1 if m == "hv" else (2 if m == "tr" else 3)
			"ic": return 2 if m == "wh" else 1
			"sw": return 1 if m == "hv" else (3 if m == "tr" else 99)
			"la": return 1 if m == "hv" else 99
			"mt": return 99
			"ro": return 2 if m == "tr" else (1 if m == "hv" else 99)
			"ru": return 2 if (m == "tr" or m == "hv") else 99
		return 99
	if kd == "inf":
		if t == "la": return 99
		return 2 if (t == "hw" or t == "ro" or t == "wa" or t == "hl" or t == "dp" or t == "sw") else (3 if t == "mt" else 1)
	return RulesData.COST.get(t, 1)

func bproxy(id: String) -> Dictionary:
	var k := id.substr(2)
	var p: Dictionary
	if bpx.has(id): p = bpx[id]
	else:
		var qr := k.split(",")
		p = {"id": id, "side": "n", "kind": "bld", "q": int(qr[0]), "r": int(qr[1]), "f": 0, "tw": 0, "pilot": {"name": "", "g": 0, "p": 0, "w": 0},
			"d": {"n": "Edificio", "v": "", "t": 0, "w": 0, "j": 0, "hs": 0, "wp": [], "am": []}, "moved": "stand", "hexes": 0, "prone": false, "shut": true, "unc": false,
			"dead": false, "retired": false, "gone": {}, "is": {}, "ar": {}, "heat": 0, "turnHeat": 0, "dmgPhase": 0, "crit": {}, "ammo": [], "sens": 0, "done": false, "mot": 0, "wout": [], "ai": false}
		bpx[id] = p
	var bd = map.get("bd", {}).get(k)
	if bd == null or not is_bld(map.t.get(k, "")): p.dead = true
	else: p.d.n = "%s (FC %d)" % [RulesData.bld[map.t[k]].n, bd.cf]
	return p

func bld_collapse(k: String) -> void:
	var bd = map.get("bd", {}).get(k)
	if bd == null: return
	var dmg := maxi(5, ceili(bd.max / 5.0))
	var qr := k.split(",")
	var q := int(qr[0]); var r := int(qr[1])
	map.t[k] = "ru"; map.bd.erase(k)
	if bpx.has("b:" + k): bpx["b:" + k].dead = true
	evt({"k": "bcol", "dmg": dmg}); blog(b_bad("¡El edificio se derrumba!"))
	for u in units.filter(func(x): return is_alive(x) and x.q == q and x.r == r):
		blog("%s queda sepultado: %d de daño." % [ln(u), dmg])
		var rem := dmg
		while rem > 0 and is_alive(u):
			var g := mini(5, rem)
			hit_at(u, "front", g, true)
			rem -= g
		if is_alive(u) and kind_of(u) == "" and not u.prone: psr(u, 0, "derrumbe")

func bld_hit(t: Dictionary, dmg: int) -> String:
	var k := HexRules.hk(t.q, t.r)
	var bd = map.get("bd", {}).get(k)
	if bd == null:
		t.dead = true
		return "Edificio"
	var c0: int = bd.cf; var nm: String = RulesData.bld[map.t[k]].n
	bd.cf = maxi(0, bd.cf - dmg)
	evt({"k": "bloc", "n": nm, "dmg": dmg, "c0": c0, "c1": bd.cf, "max": bd.max})
	if bd.cf <= 0: bld_collapse(k)
	return "Edificio"

func bld_collat(t: Dictionary, dmg: int) -> void:
	if kind_of(t) == "bld": return
	var k := HexRules.hk(t.q, t.r)
	var bd = map.get("bd", {}).get(k)
	if bd == null or not is_bld(map.t.get(k, "")): return
	bd.cf = maxi(0, bd.cf - ceili(dmg / 2.0))
	if bd.cf <= 0: bld_collapse(k)

func bld_enter(u: Dictionary) -> void:
	if kind_of(u) == "inf": return
	var k := HexRules.hk(u.q, u.r)
	var bd = map.get("bd", {}).get(k)
	if bd == null or not is_bld(map.t.get(k, "")): return
	var wt: int = u.d.t; var use := ceili(wt / 10.0)
	if wt > bd.cf:
		blog("%s entra en un edificio que no soporta su peso (%d t, FC %d)." % [ln(u), wt, bd.cf])
		bld_collapse(k)
		return
	bd.cf = maxi(0, bd.cf - use)
	blogl("%s entra en el edificio: FC %d→%d." % [ln(u), bd.cf + use, bd.cf])
	if bd.cf <= 0: bld_collapse(k)

func veh_crit(t: Dictionary, e: Dictionary) -> void:
	var die := Rng.d6(); var res := ""
	if die == 1:
		t.sens = 1; res = "sensores dañados (+1 para impactar)"
	elif die == 2 or (die == 5 and t.d.am.is_empty()):
		var ok: Array = []
		for i in t.d.wp.size():
			if not t.wout.has(i): ok.append(i)
		if not ok.is_empty():
			var i: int = Rng.pick(ok)
			t.wout.append(i); res = "arma destruida: " + RulesData.wpn[t.d.wp[i][0]].n
		else: res = "sin efecto"
	elif die == 3:
		t.mot = mini(3, maxi(t.mot, 1) + (1 if t.mot >= 1 else 0)); res = "avería en el sistema de movimiento"
	elif die == 4:
		t.pilot.w += 1; res = "tripulación herida"
		if t.pilot.w >= 6:
			t.dead = true; res = "tripulación muerta: vehículo destruido"
	elif die == 5:
		t.dead = true; res = "¡explosión de munición!"
	else:
		if not t.d.am.is_empty():
			t.dead = true; res = "¡explosión de munición o combustible!"
		else:
			t.dead = true; res = "tripulación muerta"
	if res != "": blog("%s: %s." % [ln(t), res])
	e["crit"] = {"die": die, "res": res}
	if t.dead: blog("%s queda destruido." % ln(t))

func veh_hit(t: Dictionary, side: String, dmg: int) -> String:
	var roll := Rng.r2(); var dice := last_dice()
	var code: String = RulesData.VT[side][roll]
	var loc := code[0]
	var star := code.length() > 1
	if loc == "T" and (t.gone.get("T", false) or not t.d.ar.get("T", 0)): loc = "F"
	var a0: int = t.ar[loc]; var i0: int = t["is"][loc]
	t.dmgPhase += dmg
	var ab := mini(a0, dmg)
	t.ar[loc] -= ab
	var rem := dmg - ab; var pen := rem > 0
	var e := {"k": "vloc", "side": side, "dice": dice, "roll": roll, "loc": loc, "star": star, "dmg": dmg, "u": t.d.n, "us": t.side, "note": "", "crit": null, "mot": null}
	evt(e)
	if pen: t["is"][loc] = maxi(0, t["is"][loc] - rem)
	e.note = "blindaje %d→%d" % [a0, t.ar[loc]] + (" · estructura %d→%d" % [i0, t["is"][loc]] if pen else "")
	if t["is"][loc] <= 0:
		if loc == "T":
			t.gone["T"] = true
			for i in t.d.wp.size():
				if t.d.wp[i][1] == "T" and not t.wout.has(i): t.wout.append(i)
			blog("%s: ¡torreta destruida!" % ln(t))
		else:
			t.dead = true
			blog("%s queda destruido." % ln(t))
			return RulesData.LOCV[loc]
	if not t.dead and pen:
		var cd := Rng.r2(); var cdd := last_dice()
		e["crit"] = {"dice": cdd, "roll": cd, "die": 0, "res": ""}
		if cd >= (6 if star else 8):
			var e2 := {}
			veh_crit(t, e2)
			e.crit["die"] = e2.crit.die; e.crit["res"] = e2.crit.res
	if not t.dead and pen and (loc == "L" or loc == "R"):
		var mr := Rng.r2(); var md := last_dice(); var res := ""
		if mr >= 12:
			t.mot = 3; res = "inmovilizado"
		elif mr >= 10:
			t.mot = maxi(t.mot, 2); res = "daño motriz grave (movimiento a la mitad)"
		elif mr >= 8:
			t.mot = maxi(t.mot, 1); res = "daño motriz leve (−1 PM)"
		e["mot"] = {"dice": md, "roll": mr, "res": res}
		if res != "": blog("%s: %s." % [ln(t), res])
	return RulesData.LOCV[loc]

func inf_hit(t: Dictionary, dmg: int, w: Variant = null) -> String:
	var tt: String = map.t.get(HexRules.hk(t.q, t.r), "c")
	var cover := is_bld(tt) or tt == "hw"
	var ap: bool = w != null and bool(w.get("ap", 0))
	var kills: int = ceili(dmg * 1.5) if ap else ceili(dmg / 2.0)
	if cover: kills = ceili(kills / 2.0)
	if t.d.get("hard", 0): kills = ceili(kills / float(t.d.hard))
	kills = mini(kills, t.n)
	t.n -= kills; t.dmgPhase += dmg
	evt({"k": "iloc", "dmg": dmg, "ap": ap, "cover": cover, "kills": kills, "left": t.n, "n0": t.d.n0, "u": t.d.n, "us": t.side})
	if t.n <= 0:
		t.dead = true
		blog("%s queda aniquilado." % ln(t))
	return "Pelotón"

func hp_k(u: Dictionary) -> float:
	var kd := kind_of(u)
	if kd == "inf": return float(u.n) / u.d.n0
	if kd == "bld":
		var bd = map.get("bd", {}).get(HexRules.hk(u.q, u.r))
		return float(bd.cf) / bd.max if bd != null else 0.0
	var c := 0; var m := 0
	for l in u.fresh.ar:
		c += u.ar[l] + u["is"][l]; m += u.fresh.ar[l] + u.fresh["is"][l]
	return float(c) / m if m else 0.0

func hp_of(u: Dictionary) -> float:
	if kind_of(u) != "": return hp_k(u)
	var c := 0; var m := 0
	var f: Dictionary = u.fresh
	for l in RulesData.LOCS:
		c += u.ar[l] + u.ar.get(l + "r", 0) + u["is"][l]
		m += f.ar[l] + f.ar.get(l + "r", 0) + f["is"][l]
	return float(c) / m
