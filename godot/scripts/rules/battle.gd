class_name Battle
extends BattleRes
## Combate completo (equivale a B + 12-turno.js + 15-batalla-montaje.js + 16-batalla-resultado.js + 14b battlePrep).
## API principal (ver godot/docs/rules-api.md):
##   Battle.start(ids, quick)            montaje con GameState.s (contrato activo), como startBattle()
##   Battle.create(map, units, mission)  montaje a mano (escaramuzas, pruebas, incursiones...)
##   b.new_turn() · b.end_move() · b.resolve_fire() · b.after_fire() · b.resolve_phys() · b.after_phys() · b.check_end() · b.end_battle(res)
##   b.ai_move_side(side) · b.ai_move_unit(u) · b.set_decl / b.add_decl · b.auto_turn() (turno completo sin jugador)
##   b.apply_result(res) -> Array de líneas (informe de misión, pagos, salvamento) y aplica los cambios a GameState.s
## Puntos de extensión (Hooks): ver godot/docs/needs-rules.md.

static var zell_enabled := true   ## equivale a window.ZELL !== false

## ================= montaje =================
static func create(p_map: Dictionary, p_units: Array, p_mission: Dictionary, p_quick: bool = false) -> Battle:
	RulesData.ensure()
	var b := Battle.new()
	b.map = p_map; b.units = p_units; b.mission = p_mission; b.quick = p_quick
	var mx := 0
	for u in p_units: mx = maxi(mx, int(u.id))
	b.uid = mx
	return b

static func _mtype(id) -> Dictionary:
	RulesData.ensure()
	for t in RulesData.mtypes:
		if t.id == id: return t
	return {}

func _place(list: Array, rows: Array, f: int) -> void:
	var taken := {}
	for u in list:
		var tries := 0; var x: int; var y: int; var k: String
		while true:
			x = 1 + Rng.rnd(map.W - 2); y = rows[Rng.rnd(rows.size())]; k = "%d,%d" % [x, y]
			tries += 1
			var h := HexRules.from_off(x, y)
			if not ((taken.has(k) or RulesData.bld.has(map.t.get(HexRules.hk(h.q, h.r), ""))) and tries < 80): break
		taken[k] = true
		var h2 := HexRules.from_off(x, y)
		u.q = h2.q; u.r = h2.r; u.f = f

## Escaramuza sin campaña (pruebas, simulaciones, modo libre). p_list/e_list: claves de mech ("AS7D") o {"k": clave, "kind": "mech"|"veh"|"inf"}.
## opts: biome ("tem"), mission ("raid"; id de MTYPES), g/p (puntería y pilotaje, por defecto 4/5), quick (true), ai_p (true: el bando p lo juega la IA),
##       clan_foe (false), zell (según clan_foe), map (mapa ya hecho)
static func skirmish(p_list: Array, e_list: Array, opts: Dictionary = {}) -> Battle:
	RulesData.ensure()
	var mt := _mtype(opts.get("mission", "raid"))
	if mt.is_empty(): mt = {"id": "raid", "obj": "destroy"}
	var m: Dictionary
	if opts.has("map"): m = opts.map
	elif mt.get("urban", false): m = RulesMaps.gen_city(15, 17)
	else: m = RulesMaps.gen_map(15, 17, opts.get("biome", "tem"))
	var units_: Array = []; var ctr := [0]   ## (las lambdas capturan por valor: contador en Array)
	var mk := func(side: String, e: Variant) -> void:
		var ent: Dictionary = e if e is Dictionary else {"k": e, "kind": "mech"}
		ctr[0] += 1
		var id: int = ctr[0]
		var crew := {"name": "Piloto %d" % id, "g": opts.get("g", 4), "p": opts.get("p", 5), "w": 0}
		match ent.get("kind", "mech"):
			"veh": units_.append(mk_veh(id, side, ent.k, crew))
			"inf": units_.append(mk_inf(id, side, ent.k, crew))
			_: units_.append(mk_unit(id, side, null, crew, ent.k, RulesData.fresh_state(ent.k)))
	for e in p_list: mk.call("p", e)
	for e in e_list: mk.call("e", e)
	var b := Battle.create(m, units_, mt.duplicate(true), opts.get("quick", true))
	var e_rows: Array = [3, 4, 5] if (["amb", "def", "cdef", "dem"].has(mt.get("id", "")) or mt.get("gar", false)) else [0, 1]
	b._place(units_.filter(func(u): return u.side == "p"), [m.H - 1, m.H - 2], 0)
	b._place(units_.filter(func(u): return u.side == "e"), e_rows, 3)
	b.clan_foe = opts.get("clan_foe", false); b.zell = b.clan_foe and opts.get("zell", zell_enabled)
	if opts.get("ai_p", false): b.all_ai()
	b.new_turn()
	GameState.battle = b
	return b

## startBattle(ids, quick): monta el combate del contrato activo con los mechs `ids` de GameState.s
static func start(ids: Array, p_quick: bool = false) -> Battle:
	RulesData.ensure()
	var S: Dictionary = GameState.s
	var c: Dictionary = {}
	for x in S.contracts:
		if x.id == S.active: c = x
	var mt := _mtype(c.types[c.get("done", 0)])
	var m: Dictionary
	if mt.get("urban", false): m = RulesMaps.gen_city(15, 17)
	elif mt.get("big", false): m = RulesMaps.gen_map(25, 29, RulesMaps.bio_for(S.get("loc"), mt))
	else: m = RulesMaps.gen_map(15, 17, RulesMaps.bio_for(S.get("loc"), mt))
	var units_: Array = []; var uid_ := 0
	var mine: Array = S.mechs.filter(func(x): return ids.has(x.id))
	for mm in mine:
		var pilot: Dictionary = {}
		for w in S.warriors:
			if w.id == mm.pilot: pilot = w
		uid_ += 1
		units_.append(mk_unit(uid_, "p", mm, pilot, mm.key, mm.st))
	var sup: Array = Hooks.filter("battle:sup_units", [])
	for u in sup:
		uid_ += 1; u.id = uid_; units_.append(u)
	var mine_rating := 0
	for mm in mine: mine_rating += RulesData.rating(mm.key)
	for u in sup: mine_rating += RulesData.k_rating(u.d, u.kind)
	var df: Dictionary = RulesData.diff[int(c.df)]
	var cln: bool = c.get("foe", "") == "clan"
	var target: float = mine_rating * df.f * ((0.5 * (1.0 if not zell_enabled else 0.8)) if cln else 1.0)
	var skill: Array = [[5, 6], [4, 5], [4, 5], [3, 4]][mini(3, maxi(0, int(c.df) + Rng.rnd(2)))]
	var crew_of := func() -> Dictionary:
		return {"name": "Guerrero Clan" if cln else "Enemigo", "g": (3 + (0 if c.df >= 2 else Rng.rnd(2))) if cln else clampi(skill[0] + Rng.rnd(2), 2, 6),
			"p": 4 if cln else clampi(skill[1] + Rng.rnd(2), 3, 6), "w": 0}
	var ef = c.get("ef", c.get("cl") if cln else "IS")
	var force: Array
	if mt.get("urban", false) and not cln: force = RulesMaps.urban_force(target, ef)
	else: force = RulesMaps.bio_force(target, m.get("biome", "tem"), cln, c.get("cl"), ef)
	for e in force:
		uid_ += 1
		match e.kind:
			"veh": units_.append(mk_veh(uid_, "e", e.k, crew_of.call()))
			"inf": units_.append(mk_inf(uid_, "e", e.k, crew_of.call()))
			_: units_.append(mk_unit(uid_, "e", null, crew_of.call(), e.k, RulesData.fresh_state(e.k)))
	var mission_ := mt.duplicate(true); mission_["contract"] = c.id
	var b := Battle.create(m, units_, mission_, p_quick)
	b.uid = uid_
	var e_rows: Array = [3, 4, 5] if (["amb", "def", "cdef", "dem"].has(mt.get("id", "")) or mt.get("gar", false)) else [0, 1]
	b._place(units_.filter(func(u): return u.side == "p"), [m.H - 1, m.H - 2], 0)
	b._place(units_.filter(func(u): return u.side == "e"), e_rows, 3)
	b.blog("Misión: %s para %s. %s" % [mt.get("n", ""), c.get("emp", ""), mt.get("d", "")])
	if m.get("biome", "") != "" and RulesData.biomes.has(m.biome) and not mt.get("urban", false):
		b.blog("[b]Escenario: %s.[/b] %s" % [RulesData.biomes[m.biome].n, RulesData.biomes[m.biome].d])
	var fm := RulesMaps.form_of(c.get("ef", c.get("cl") if cln else "IS"))
	b.blog("Formación enemiga: %s (%d de %d unidades)." % [fm.n, units_.filter(func(x): return x.side == "e").size(), fm.size])
	if not mt.get("urban", false) and RulesData.BIOFORCE.has(m.get("biome", "")) and not cln: b.blog("El enemigo adapta su fuerza al terreno.")
	if mt.get("urban", false):
		b.blog("Combate urbano: los edificios (con su factor de construcción, FC) bloquean la línea de visión y pueden destruirse a disparos; un mech que entra en un edificio lo daña y, si pesa más que su FC, lo derrumba sobre sí mismo. Toca un edificio en la fase de fuego para dispararle.")
		if mt.get("obj", "") == "dem":
			var ks: Array = m.bd.keys().filter(func(k):
				var p := HexRules.hex_of(k); var o := HexRules.to_off(p.x, p.y)
				return o.y >= 3 and o.y <= 8 and o.x >= 3 and o.x <= 11)
			var cand: Array = (ks if not ks.is_empty() else m.bd.keys())
			cand.sort_custom(func(a, bb): return m.bd[a].cf > m.bd[bb].cf)
			if not cand.is_empty():
				var tk: String = cand[Rng.rnd(mini(4, cand.size()))]
				m.bd[tk]["obj"] = true; b.mission["tgt"] = tk
				b.blog("Objetivo: derriba el edificio marcado con ★.")
	b.clan_foe = cln; b.zell = cln and zell_enabled; b.dezgra = false; b.clan_code = str(c.get("cl", ""))
	if cln:
		var ne := units_.filter(func(u): return u.side == "e").size(); var st := ne / 5; var rest := ne % 5
		var cn: String = Hooks.filter("battle:clan_name", "Clan", [c.get("cl")])
		b.blog("%s: %s%s%s%s" % [cn, ("%d Estrella%s" % [st, "s" if st > 1 else ""]) if st else "", " y " if (st and rest) else "", ("%d punto%s de refuerzo" % [rest, "s" if rest > 1 else ""]) if rest else "",
			". Aceptas el zellbrigen: duelos uno a uno." if b.zell else ". Sin honor: atacarán todos a la vez."])
	b.apply_standing_orders()
	b.battle_prep(mt, m)
	b.new_turn()
	GameState.battle = b
	Hooks.emit("battle:started", [b])
	return b

## ================= órdenes de las unidades autónomas (51-ordenes.js, 53-ordenes-previas.js) =================
static func pc_mech() -> Variant:
	var S: Dictionary = GameState.s
	for w in S.get("warriors", []):
		if w.get("pc", false):
			for mm in S.get("mechs", []):
				if mm.get("pilot") == w.id: return mm
	return null

func ord_pc(u: Dictionary) -> bool:
	var pm = pc_mech()
	return u.mech != null and pm != null and is_same(u.mech, pm)

## orden permanente (mech.sord) de cada mech del jugador que no es el protagonista; se aplica al empezar la batalla
func apply_standing_orders() -> void:
	if Hooks.first("battle:ord_cadet"): return
	for u in units:
		if u.side != "p" or u.mech == null or ord_pc(u) or not u.mech.get("sord") or u.mech.sord == "man": continue
		var other := false
		for x in units:
			if not is_same(x, u) and x.side == "p" and not x.ai and is_alive(x): other = true
		if not other: continue
		u.ai = true; u.ord = u.mech.sord

## bsetord: "man" devuelve el mando al jugador; "agg"|"def"|"sup"|"ret" pone la unidad en autónomo con esa orden
func set_order(u: Dictionary, v: String) -> bool:
	if u.side != "p": return false
	if v == "man":
		if Hooks.first("battle:ord_locked", [u]) : return false
		u.ai = false; u.ord = ""
	else:
		if not u.ai:
			var other := false
			for x in units:
				if not is_same(x, u) and x.side == "p" and not x.ai and is_alive(x): other = true
			if not other: return false
		u.ai = true; u.ord = v
		if ui.sel == u.id: ui.sel = null
		ui.reach = null; ui.mode = null
	blog("%s: %s." % [uname(u), {"man": "Manual (tú)", "agg": "Agresivo", "def": "Defensivo", "sup": "Apoyo", "ret": "Retirada"}.get(v, v)])
	return true

## ================= pruebas previas (14b-pruebas.js battlePrep) =================
func skill_test(sk: String, dif: int) -> Variant:
	var r = Hooks.first("battle:skill_test", [sk, dif])
	return r if r is Dictionary else null

static func _test_line(t: Dictionary) -> String:
	if t.has("line"): return t.line
	return "[b]%s[/b] · %s: %d [i](necesita %d)[/i] → %s" % [t.w.get("name", ""), t.sk, t.r.roll, t.r.need, b_ok("éxito") if t.ok else b_bad("fallo")]

func battle_prep(mt: Dictionary, m: Dictionary) -> void:
	var rows: Array = []
	var mechs_: Array = units.filter(func(u): return u.side == "p" and kind_of(u) == "")
	var harsh: bool = not mt.get("urban", false) and ["vol", "arc", "des", "pan"].has(m.get("biome", ""))
	prep_init = 0
	var pr = skill_test("prc", 1 if mt.get("id", "") == "amb" else 0)
	if pr != null:
		if pr.ok:
			prep_init = 3 if pr.margin >= 3 else 2
			rows.append({"t": pr, "x": "Detectas al enemigo antes de que te vea: +%d a la iniciativa del primer turno." % prep_init})
		else:
			prep_init = -3 if mt.get("id", "") == "amb" else -2
			rows.append({"t": pr, "x": "Te pillan desprevenido: %d a la iniciativa del primer turno." % prep_init})
	if harsh or mt.get("id", "") == "sur":
		var sv = skill_test("sur", 1 if mt.get("id", "") == "sur" else 0)
		if sv != null:
			if sv.ok: rows.append({"t": sv, "x": "Conoces el terreno y mantienes a la compañía a salvo."})
			else:
				var n := mini(mechs_.size(), 1 + (1 if sv.margin <= -3 else 0) + (1 if sv.margin <= -6 else 0))
				var hit: Array = Rng.shuffle(mechs_).slice(0, n)
				var heat: bool = m.get("biome", "") == "vol" or m.get("biome", "") == "des"
				for u in hit:
					if heat: u.heat = maxi(u.heat, 6)
					else:
						var ls: Array = u.ar.keys().filter(func(l): return u.ar[l] > 0)
						if not ls.is_empty():
							var l: String = Rng.pick(ls)
							u.ar[l] = maxi(0, u.ar[l] - 6)
				var names := ", ".join(hit.map(func(u): return uname(u)))
				rows.append({"t": sv, "x": ("El ambiente os castiga: %s empieza con 6 de calor." % names) if heat else ("El terreno os castiga: %s empieza con daños en el blindaje." % names)})
	prep = rows
	for r in rows: blog(_test_line(r.t) + " — " + r.x)

## ================= bucle de turno (12-turno.js) =================
func init_bonus() -> int:
	return int(Hooks.filter("battle:init_bonus", 0, [self])) + (prep_init if turn == 1 else 0)

func new_turn() -> void:
	turn += 1; decl = []; pdecl = []
	for u in units:
		u.tw = 0; u.done = false; u.moved = "stand"; u.hexes = 0; u.mpLeft = 0; u.turnHeat = 0; u.dmgPhase = 0
	var tries: Array = []; var ib := init_bonus(); var pa: int; var pb: int
	while true:
		var a := [Rng.d6(), Rng.d6()]; var b := [Rng.d6(), Rng.d6()]
		tries.append([a, b]); pa = a[0] + a[1] + ib; pb = b[0] + b[1]
		if pa != pb: break
	init = {"p": pa, "e": pb}; first = "p" if pa < pb else "e"; phase = "move"
	ui.sel = null; ui.reach = null; ui.mode = null; ui.tgt = null
	evt({"k": "init", "turn": turn, "tries": tries, "first": first, "bonus": ib})
	blogl("[i]— Turno %d: iniciativa %d (tú) / %d (enemigo). %s[/i]" % [turn, pa, pb, "Mueves primero." if first == "p" else "El enemigo mueve primero."])
	if first == "e":
		if quick: ai_move_side("e")
		else: pending_ai = true

func end_move() -> void:
	for u in units.filter(func(x): return x.side == "p" and x.ai and is_alive(x) and not x.done): ai_move_unit(u)
	for u in units.filter(func(x): return x.side == "p" and is_alive(x) and not x.done): u.moved = "stand"
	if first == "p": ai_move_side("e")
	phase = "fire"; ui.sel = null; ui.reach = null; ui.mode = null; ui.tgt = null
	blogl("[i]— Fase de fuego —[/i]")
	Hooks.emit("battle:end_move", [self])   ## p. ej. world/misiones de rutina: patCheck() + check_end()

func after_fire() -> void:
	var r := check_end()
	if r != "":
		end_battle(r)
		return
	var any := false
	for a in units:
		if not (is_alive(a) and kind_of(a) == ""): continue
		for t in units:
			if t.side != a.side and is_alive(t) and kind_of(t) == "" and HexRules.hdist(a, t) == 1: any = true
	phase = "phys"; ui.sel = null; ui.tgt = null
	if not any: after_phys()

func after_phys() -> void:
	var r := check_end()
	if r != "":
		end_battle(r)
		return
	heat_phase()
	var r2_ := check_end()
	if r2_ != "":
		end_battle(r2_)
		return
	var obj: String = mission.get("obj", "")
	if obj == "survive" and turn >= mission.turns: return end_battle("win")
	if obj == "dem" and turn >= mission.turns: return end_battle("timeout")
	if (obj == "pat" or obj == "base") and turn >= mission.turns: return end_battle("timeout")
	if turn >= (40 if mission.get("big", false) else 30): return end_battle("timeout")
	new_turn()

## devuelve "" mientras el combate continúa; 'win'|'lose'|'retreat'|'timeout' al terminar
func check_end() -> String:
	var pm := false; var pa := false; var e := false; var p_ret := false
	for u in units:
		var al := is_alive(u)
		if u.side == "p":
			if al:
				pa = true
				if not u.ai: pm = true
			if not u.ai and u.retired and not u.dead: p_ret = true
		elif u.side == "e" and al: e = true
	var p := pm or pa
	if mission.get("obj", "") == "dem" and mission.get("tgt") and not (map.get("bd") != null and map.bd.has(mission.tgt)): return "win"
	var wps = mission.get("wps")
	if wps != null and wps.all(func(w): return w.get("done", false)): return "win"
	if mission.get("objs") != null:
		var r = Hooks.first("battle:base_check", [self])
		if r is String and r != "": return r
	if not e and wps == null: return "win"
	if not pm and p_ret: return "retreat"
	if not pm and pa and not auto_note:
		auto_note = true
		blog(b_warn("Tu mech ha caído.") + " Las unidades que siguen en pie continúan el combate por su cuenta; pulsa los botones de fase para avanzar.")
	if not p:
		for u in units:
			if u.side == "p" and u.retired and not u.dead: return "retreat"
		return "lose"
	return ""

## Cierra el combate (GameState.battle = null). Llamar tras apply_result.
func close() -> void:
	if GameState.battle == self: GameState.battle = null

func end_battle(res: String) -> void:
	over = res; phase = "over"
	Hooks.emit("battle:over", [self, res])

## Turno completo sin intervención del jugador (todas las unidades 'p' deben ser ai=true para jugar solas):
## movimiento -> fuego -> cuerpo a cuerpo -> calor -> nuevo turno. Devuelve true si el combate sigue.
func auto_turn() -> bool:
	if over != "": return false
	end_move()
	resolve_fire()
	after_fire()
	if over != "": return false
	if phase == "phys":
		resolve_phys()
		after_phys()
	return over == ""

## Pone todas las unidades del jugador en modo autónomo (para simulaciones IA contra IA)
func all_ai(ord_: String = "agg") -> void:
	for u in units:
		if u.side == "p":
			u.ai = true; u.ord = ord_

## ================= resultado de la misión (16-batalla-resultado.js showResult, solo lógica) =================
static func rep_mul() -> float:
	return 0.85 + float(GameState.s.get("rep", 0)) / 250.0

static func _parts_nonempty(p: Dictionary) -> bool:
	return p.get("ieq", 0) > 0 or p.get("arm", 0) > 0 or p.get("isp", 0) > 0 or p.get("loc", 0) > 0 or not p.wep.is_empty() or not p.cmp.is_empty()

func _parts_text(p: Dictionary) -> String:
	var t: Array = []
	if p.get("ieq", 0): t.append("%d juegos de equipo de infantería" % p.ieq)
	if p.get("arm", 0): t.append("%d pts de blindaje" % p.arm)
	if p.get("isp", 0): t.append("%d de estructura" % p.isp)
	if p.get("loc", 0): t.append("%d sección(es) de chasis" % p.loc)
	for k in p.wep: t.append("%d × %s" % [p.wep[k], RulesData.wpn[k].n])
	for k in p.cmp: t.append("%d × %s" % [p.cmp[k], k])
	return ", ".join(t)

func _salvage(kind: String, u: Dictionary, pct: float, lines: Array) -> Variant:
	var r = Hooks.first("battle:salvage", [kind, u, pct, lines])
	return r if r is Dictionary else null

## Aplica el resultado al estado de campaña (GameState.s) y devuelve las líneas del informe (BBCode). Equivale a showResult(res) sin el modal.
func apply_result(res: String) -> Array:
	var S: Dictionary = GameState.s
	var lines: Array = []
	if Hooks.first("battle:result", [res]): return lines
	var c: Dictionary = {}
	for x in S.get("contracts", []):
		if x.id == mission.get("contract"): c = x
	var ps: Array = units.filter(func(u): return u.side == "p")
	var es: Array = units.filter(func(u): return u.side == "e")
	var e_rating := 0
	for u in es: e_rating += RulesData.u_rating(u)
	var xp0 := {}
	for w in S.get("warriors", []): xp0[w.id] = w.get("xp", 0)
	var mt := _mtype(mission.get("id"))
	var pay := 0
	Hooks.emit("battle:air_after", [self, lines])
	for u in ps:
		if u.get("tmp", false): continue
		if kind_of(u) != "":
			Hooks.emit("battle:sup_after", [u, lines])
			continue
		var w: Dictionary = u.pilot; var mech = u.mech
		if u.dead:
			if mech != null: S.mechs = S.mechs.filter(func(m): return not is_same(m, mech))
			lines.append(b_bad("Perdido:") + " %s." % uname(u))
			if w.get("pc", false):
				w.w = 5
				lines.append("%s sobrevive al derribo, gravemente herido%s." % [w.name, (" («%s»)" % w.call) if w.get("call", "") != "" else ""])
			elif w.w < 6:
				if Rng.r2() >= 7:
					w.w = mini(5, w.w + 1); lines.append("%s logró eyectarse." % w.name)
				else:
					w.w = 6; lines.append("%s murió con su mech." % w.name)
		elif mech != null:
			mech.st = {"ar": u.ar, "is": u["is"], "gone": u.gone, "crit": u.crit, "ammo": u.ammo}
		w["m"] = w.get("m", 0) + 1
		w["xp"] = w.get("xp", 0) + (10 if res == "win" else 3)
	var pcw = null
	for w in S.get("warriors", []):
		if w.get("pc", false): pcw = w
	if pcw != null and pcw.w >= 6:
		pcw.w = 5; lines.append("%s es evacuado con vida in extremis." % pcw.name)
	var dead: Array = S.get("warriors", []).filter(func(w): return w.w >= 6)
	for w in dead:
		GameState.jlog("%s ha muerto en combate." % w.name)
		for mm in S.mechs:
			if mm.get("pilot") == w.id:
				mm.pilot = null
				break
	S["warriors"] = S.get("warriors", []).filter(func(w): return w.w < 6)
	if c.is_empty():
		return lines
	if res == "win":
		var df: Dictionary = RulesData.diff[int(c.df)]
		pay = maxi(int(mission.get("minPay", 0)), HexRules.jround(e_rating * 1200 * df.p * rep_mul() * (1.25 if c.get("foe", "") == "clan" else 1.0) / 1000.0) * 1000)
		var car = S.get("career")
		if car != null and not car.get("indep", false): pay = HexRules.jround(pay * car.share / 1000.0) * 1000
		S.cb = S.get("cb", 0) + pay
		lines.push_front(b_ok("Victoria.") + " Cobras %s C." % U.fmt(pay))
		if mission.get("note", "") != "": lines.insert(1, mission.note)
		if clan_foe and zell:
			if not dezgra:
				var hb := HexRules.jround(pay * 0.1)
				S.cb += hb; S.rep = mini(100, S.get("rep", 0) + 2)
				lines.append(b_ok("Honor:") + " el Clan reconoce que venciste según el zellbrigen. Premio de honor: %s C." % U.fmt(hb))
			else: lines.append(b_bad("Rompiste el zellbrigen:") + " los Clanes te declararon [i]dezgra[/i] y no hay premio de honor.")
		var tk = skill_test("tec", 0 if mt.get("id", "") == "rec" else 1)
		var tk_ok: bool = tk != null and tk.ok
		if tk != null:
			lines.append(_test_line(tk))
			if tk.ok:
				var dm = null; var dbest := -1
				for u in ps:
					if kind_of(u) == "" and not u.dead and u.mech != null:
						var s := 0
						for l in u.fresh.ar: s += u.fresh.ar[l] - u.ar[l]
						if s > dbest:
							dbest = s; dm = u
				if dm != null:
					var dmg_any := false
					for l in dm.fresh.ar:
						if dm.ar[l] < dm.fresh.ar[l]: dmg_any = true
					if dmg_any:
						dm.mech.st.ar = dm.fresh.ar.duplicate()
						lines.append("Reparación de campaña: %s recupera todo el blindaje." % uname(dm))
		var salv_b := 25 if tk_ok else 0
		if mt.get("id", "") == "rec":
			var rb := HexRules.jround(pay * (0.35 if tk_ok else 0.1))
			S.cb += rb
			lines.append(("Tecnología recuperada intacta: %s C extra." if tk_ok else "Solo rescatas chatarra tecnológica: %s C extra.") % U.fmt(rb))
		var scrap := es.filter(func(u): return u.dead and not u.d.get("fix", 0)).size()
		var sp: float = c.get("salv", 0) + salv_b
		var tot := {"arm": 0, "isp": 0, "loc": 0, "wep": {}, "cmp": {}, "ieq": 0}
		var add_p := func(pr: Variant) -> void:
			if pr == null: return
			tot.arm += pr.get("arm", 0); tot.isp += pr.get("isp", 0); tot.loc += pr.get("loc", 0); tot.ieq += pr.get("ieq", 0)
			for k in pr.get("wep", {}): tot.wep[k] = tot.wep.get(k, 0) + pr.wep[k]
			for k in pr.get("cmp", {}): tot.cmp[k] = tot.cmp.get(k, 0) + pr.cmp[k]
		for u in es.filter(func(x): return x.dead and kind_of(x) == ""): add_p.call(_salvage("mech", u, sp, lines))
		for u in es.filter(func(x): return x.dead and kind_of(x) == "veh"): add_p.call(_salvage("veh", u, sp, lines))
		for u in es.filter(func(x): return kind_of(x) == "inf" and (x.dead or x.n <= 0)): add_p.call(_salvage("inf", u, sp, lines))
		for u in ps.filter(func(x): return x.dead and kind_of(x) == ""):
			var k0 := lines.size()
			add_p.call(_salvage("own", u, sp + 10, lines))
			if lines.size() > k0:
				lines[lines.size() - 1] = lines[lines.size() - 1].replace("Recuperado:", "Recuperas el pecio de tu").replace("Chasis recuperado:", "Chasis propio recuperado:")
		if _parts_nonempty(tot):
			var sold = Hooks.first("battle:wh_add", [tot])
			lines.append("Piezas recuperadas al almacén: %s." % Hooks.filter("battle:parts_text", _parts_text(tot), [tot]))
			if (sold is int or sold is float) and sold > 0: lines.append("El almacén está lleno: vendes el excedente por %s C." % U.fmt(sold))
		else: Hooks.emit("battle:wh_trim")
		var sc := 0.0
		for u in es:
			if u.dead: sc += (u.d.get("c", 0) if kind_of(u) != "" else RulesData.mechs[u.key].c) * 0.05 * (c.get("salv", 0) / 100.0 + 0.3)
		S.cb += HexRules.jround(sc)
		if scrap: lines.append("Chatarra vendida: %s C." % U.fmt(sc))
		c["done"] = c.get("done", 0) + 1; S.rep = mini(100, S.get("rep", 0) + 3)
		for u in ps:
			if kind_of(u) == "": u.pilot.xp = u.pilot.get("xp", 0) + 3 * u.get("k", 0)
		if c.done >= c.types.size():
			var bonus := HexRules.jround(pay * 0.25)
			S.cb += bonus; S.rep = mini(100, S.rep + 5); S.active = null
			S.contracts = S.contracts.filter(func(x): return not is_same(x, c))
			lines.append(b_ok("Contrato completado.") + " Bonificación: %s C." % U.fmt(bonus))
			var rt := HexRules.jround(c.get("tcost", 0) * c.get("trans", 0) / 100.0)
			if rt > 0:
				S.cb += rt; lines.append("Gastos de transporte de regreso abonados: %s C." % U.fmt(rt))
			if c.get("bond", 0):
				S.cb += c.bond; lines.append("Fianza devuelta por la Junta: %s C." % U.fmt(c.bond))
			var mrb = S.get("mrb")
			if mrb != null: mrb["ok"] = mrb.get("ok", 0) + 1
			GameState.jlog("Contrato con %s completado." % c.get("emp", ""))
		else: lines.append("Misión %d/%d completada." % [c.done, c.types.size()])
	else:
		S.rep = maxi(0, S.get("rep", 0) - (8 if res == "lose" else 5)); S.active = null
		S.contracts = S.contracts.filter(func(x): return not is_same(x, c))
		var mrb2 = S.get("mrb")
		if mrb2 != null: mrb2["bad"] = mrb2.get("bad", 0) + 1
		lines.push_front(b_bad("Derrota." if res == "lose" else ("Retirada." if res == "retreat" else "Tiempo agotado.")) + " El contrato con %s queda anulado%s y pierdes reputación." % [c.get("emp", ""), (", la Junta retiene tu fianza de %s C" % U.fmt(c.bond)) if c.get("bond", 0) else ""])
	if c.get("special", false) and not S.contracts.any(func(x): return is_same(x, c)): c["gone"] = true
	var gains: Array = []
	for w in S.get("warriors", []):
		var g: int = w.get("xp", 0) - xp0.get(w.id, 0)
		if g > 0: gains.append("%s +%d" % [w.name, g])
	if not gains.is_empty(): lines.append("Experiencia: %s." % ", ".join(gains))
	Hooks.emit("battle:career_after", [res, c, lines, ps])
	Hooks.emit("battle:mrb_sync")
	Hooks.emit("rules:add_days", [5])
	GameState.jlog("Misión %s para %s." % ["ganada" if res == "win" else "fallida", c.get("emp", "")])
	Hooks.emit("battle:result_done", [self, res, lines])
	return lines
