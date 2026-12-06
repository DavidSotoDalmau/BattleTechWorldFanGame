class_name BattleVis
extends BattleDamage
## Visibilidad y puntería (08-visibilidad.js): línea de visión, modificadores de movimiento, impactar con armas y ataques físicos.

func los_info(a, b) -> Dictionary:
	var c := 0; var m := 0; var bl := false
	var low: bool = (a.get("kind", "") != "") or (b.get("kind", "") != "")
	var top := maxi(RulesMaps.lvl_at(map, a.q, a.r), RulesMaps.lvl_at(map, b.q, b.r))
	for h in HexRules.hex_line(a, b):
		var t: String = map.t.get(HexRules.hk(h.q, h.r), "")
		if RulesData.LV.get(t, 0) > top: bl = true
		if t == "lw":
			c += 1; m += 1
		elif t == "hw":
			c += 1; m += 2
		elif RulesData.bld.has(t):
			if RulesData.bld[t].h >= (1 if low else 2): bl = true
			else: m += 1
	return {"block": c >= 3 or bl, "mod": m}

func move_mods(a: Dictionary, t: Dictionary) -> Array:
	var parts: Array = []
	var am: int = {"stand": 0, "walk": 1, "run": 2, "jump": 3}.get(a.get("moved", "stand"), 0)
	if am: parts.append(["Atacante " + {"walk": "caminó", "run": "corrió", "jump": "saltó"}[a.moved], am])
	if immobile(t): parts.append(["Objetivo inmóvil", -4])
	else:
		var tm := RulesData.tmm(t.get("hexes", 0)) + (1 if t.get("moved", "") == "jump" else 0)
		if tm: parts.append(["Movimiento del objetivo", tm])
	if t.prone:
		var d := HexRules.hdist(a, t)
		parts.append(["Objetivo caído (cuerpo a cuerpo)" if d == 1 else "Objetivo caído", -2 if d == 1 else 1])
	var hm := RulesData.heat_mod(a.heat)
	if hm: parts.append(["Calor", hm])
	return parts

func side_of(att, tgt) -> String:
	return HexRules.arc_of(HexRules.rel_ang(tgt, HexRules.torso(tgt), att))

func to_hit_w(a: Dictionary, t: Dictionary, wi: int, los: Variant = null) -> Dictionary:
	var kp: Array = a.d.wp[wi]
	var k: String = kp[0]; var loc: String = kp[1]
	var w: Dictionary = RulesData.wpn[k]
	var R := HexRules.hdist(a, t)
	if not weapon_ok(a, wi): return {"ok": false, "why": "Destruida"}
	if w.get("am", 0) and ammo_idx(a, k) < 0: return {"ok": false, "why": "Sin munición"}
	if R > w.r[2]: return {"ok": false, "why": "Fuera de alcance"}
	var arc := HexRules.arc_of(HexRules.rel_ang(a, HexRules.torso(a), t))
	var okarc: bool
	var ak := kind_of(a)
	if ak != "":
		okarc = ak == "inf" or loc == "T" or (loc == "F" and arc == "front") or (loc == "L" and arc == "left") or (loc == "R" and arc == "right") or (loc == "B" and arc == "rear")
	else:
		okarc = arc == "front" or (arc == "left" and loc == "LA") or (arc == "right" and loc == "RA")
	if not okarc: return {"ok": false, "why": "Fuera de arco"}
	if los == null: los = los_info(a, t)
	if los.block: return {"ok": false, "why": "Sin línea de visión"}
	if crit_any(a, "sens") >= 2: return {"ok": false, "why": "Sensores destruidos"}
	var parts: Array = [["Artillero", a.pilot.g]]
	parts.append_array(move_mods(a, t))
	if a.prone: parts.append(["Atacante caído", 2])
	parts.append(["Alcance", 0 if R <= w.r[0] else (2 if R <= w.r[1] else 4)])
	for dd in decl:
		if dd.a == a.id:
			if dd.t != t.id: parts.append(["Objetivo secundario", 1 if arc == "front" else 2])
			break
	if w.get("min", 0) and R <= w.min: parts.append(["Alcance mínimo", w.min - R + 1])
	if los.mod: parts.append(["Bosque / edificios", los.mod])
	var la := RulesMaps.lvl_at(map, a.q, a.r); var lt := RulesMaps.lvl_at(map, t.q, t.r)
	if lt > la: parts.append(["Objetivo en altura", 1])
	elif la > lt: parts.append(["Atacante en altura", -1])
	if a.get("sens", 0): parts.append(["Sensores dañados", 1])
	if kind_of(t) == "inf":
		var tt: String = map.t.get(HexRules.hk(t.q, t.r), "")
		if RulesData.bld.has(tt) or tt == "hw" or tt == "lw": parts.append(["Infantería a cubierto", 1])
	if w.get("pl", 0): parts.append(["Láser de pulsos", -2])
	if crit_any(a, "sens") == 1: parts.append(["Sensores", 2])
	if loc == "LA" or loc == "RA":
		var ac := crit_items(a, loc, "act")
		var sh := ac.filter(func(x): return x.k == "shoulder").size()
		var o := ac.filter(func(x): return x.k == "upper" or x.k == "lower").size()
		if sh: parts.append(["Hombro dañado", 4])
		if o: parts.append(["Actuador de brazo", o])
	var need := 0
	for p in parts: need += p[1]
	return {"ok": need <= 12, "need": need, "parts": parts, "why": "Imposible" if need > 12 else ""}

func to_hit_phys(a: Dictionary, t: Dictionary, type: String) -> Dictionary:
	var tk := kind_of(t)
	if kind_of(a) != "" or tk == "inf" or tk == "bld" or (tk != "" and type == "push"): return {"ok": false, "why": "No aplicable"}
	if HexRules.hdist(a, t) != 1: return {"ok": false, "why": "No adyacente"}
	if a.prone: return {"ok": false, "why": "Atacante caído"}
	var la: bool = a.gone.get("LA", false); var ra: bool = a.gone.get("RA", false)
	if (type == "punch" or type == "push") and (la or ra) and (type == "push" or (la and ra)): return {"ok": false, "why": "Sin brazos"}
	if type == "kick" and (a.gone.get("LL", false) or a.gone.get("RL", false)): return {"ok": false, "why": "Pierna destruida"}
	if type == "charge" and not (a.moved == "run" and a.get("hexes", 0) >= 1): return {"ok": false, "why": "Debe haber corrido"}
	if type == "dfa" and a.moved != "jump": return {"ok": false, "why": "Debe haber saltado"}
	if type == "dfa" and (a.gone.get("LL", false) or a.gone.get("RL", false)): return {"ok": false, "why": "Pierna destruida"}
	if type == "push" and a.moved != "stand": return {"ok": false, "why": "No debe haberse movido"}
	if HexRules.arc_of(HexRules.rel_ang(a, a.f if type == "kick" else HexRules.torso(a), t)) != "front": return {"ok": false, "why": "Fuera de arco"}
	if (type == "charge" or type == "dfa") and t.prone: return {"ok": false, "why": "Objetivo caído"}
	var parts: Array = [["Piloto", a.pilot.p]]
	parts.append_array(move_mods(a, t))
	if type == "kick": parts.append(["Patada", -2])
	if type == "push": parts.append(["Empujón", -1])
	var need := 0
	for p in parts: need += p[1]
	return {"ok": need <= 12, "need": need, "parts": parts, "why": "Imposible" if need > 12 else ""}
