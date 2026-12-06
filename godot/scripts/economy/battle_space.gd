class_name BattleSpace
extends RefCounted
## Combate espacial (BattleSpace simplificado) entre DropShips y WarShips: lógica sin interfaz. Traducción de ui/27-battlespace.js.
## El estado del combate vive en BattleSpace.sb (equivale a SB). Las tiradas se anotan en sb.ev (para el informe de la interfaz).
const SBW := 26
const SBH := 18
static var sb = null   ## null fuera de combate

static func space(cls: String) -> Dictionary: return EcoData.tab("SPACE")[cls]
static func arcmap(a: String) -> String: return EcoData.tab("ARCMAP")[a]

static func ship(id):
	for x in sb.ships:
		if x.id == id: return x
	return null

static func alive(x: Dictionary) -> bool:
	return x.si > 0 and not x.fled

static func is_in(q, r) -> bool:
	var o := EcoHex.to_off(int(q), int(r))
	return o.x >= 0 and o.x < SBW and o.y >= 0 and o.y < SBH

static func speed(vq, vr) -> int:
	return EcoHex.hdist({"q": 0, "r": 0}, {"q": vq, "r": vr})

static func make(side: String, cls: String, name: String, x: int, y: int, f: int, skill: int) -> Dictionary:
	var d := space(cls)
	var h := EcoHex.from_off(x, y)
	sb.uid += 1
	var bays := []
	for b in d.bays:
		var nb: Dictionary = b.duplicate(true)
		nb["ok"] = true
		bays.append(nb)
	return {"id": sb.uid, "side": side, "cls": cls, "name": name, "q": h.q, "r": h.r, "f": f, "vq": 0, "vr": 0, "ar": d.ar.duplicate(), "arMax": d.ar.duplicate(), "si": d.si, "siMax": d.si,
		"tpBase": d.tp, "tp": d.tp, "bays": bays, "skill": skill, "fled": false, "engHit": 0, "gunHit": 0, "plan": null}

static func new_sb() -> Dictionary:
	return {"uid": 0, "ships": [], "turn": 0, "phase": "move", "decl": [], "log": [], "ev": [], "over": null, "ui": {"sel": null, "tgt": null, "asg": []}, "v": {"x": 0, "y": 0, "s": 1}}

static func gunnery_skill() -> int:
	return Eco.cl(5 - EcoWorld.exp_level() - (1 if Company.role_lvl("nav", "spc") >= 3 else 0), 2, 5)

## sbStart: emboscada pirata (el jugador combate con su DropShip principal)
static func start() -> void:
	var S := GameState.s
	var r := Eco.rf()
	var cls: Array
	if S.ds == "LEO": cls = ["LEO"] if r < 0.6 else (["LEO", "LEO"] if r < 0.9 else ["UNI"])
	elif S.ds == "UNI": cls = ["LEO", "LEO"] if r < 0.5 else (["UNI"] if r < 0.85 else ["UNI", "LEO"])
	else: cls = ["UNI", "LEO"] if r < 0.5 else ["UNI", "UNI"]
	var names: Array = Eco.shuffled(["Cuervo Negro", "Tiburón Rojo", "Víbora", "Sable", "Garra", "Hiena"])
	sb = new_sb()
	var dr: Dictionary = GameData.dropships
	var me := make("p", S.ds, dr[S.ds].n + " (tu nave)", 3, 9, 2, gunnery_skill())
	me.f = 1
	sb.ships.append(me)
	var i := 0
	for c in cls:
		var e := make("e", c, "Pirata " + dr[c].n + " «" + names[i] + "»", 19 + Rng.rnd(3), 9 if cls.size() == 1 else 5 + i * 8, 4, 5)
		sb.ships.append(e)
		i += 1
	var o: Dictionary = sb.ships[0]
	for e in sb.ships:
		if e.side == "e":
			var rel := EcoHex.rel_ang(e, 0, o)
			e.f = Eco.jround(rel / 60.0 + 6) % 6
	Hooks.emit("sb:start", [])
	sb.ui.sel = me.id
	new_turn()

static func new_turn() -> void:
	sb.turn += 1
	sb.phase = "move"; sb.decl = []; sb.ev = []
	for x in sb.ships:
		x.tp = maxi(1, int(x.tpBase) - int(x.engHit))
		x.plan = {"f": x.f, "vq": x.vq, "vr": x.vr, "tp": x.tp}
	sb.ui.tgt = null; sb.ui.asg = []

static func player():
	for x in sb.ships:
		if x.side == "p": return x
	return null

static func plan_end(x: Dictionary) -> Dictionary:
	var pl: Dictionary = x.plan
	return {"q": x.q + pl.vq, "r": x.r + pl.vr}

static func turn(dir: int) -> void:
	var pl: Dictionary = player().plan
	if pl.tp < 1: return
	pl.f = (pl.f + dir + 6) % 6
	pl.tp -= 1

static func accel(k: int) -> void:
	var pl: Dictionary = player().plan
	if pl.tp < 1: return
	var D: Array = EcoHex.DIRS[pl.f]
	var nq: int = pl.vq + k * D[0]; var nr: int = pl.vr + k * D[1]
	if speed(nq, nr) > 10: return
	pl.vq = nq; pl.vr = nr; pl.tp -= 1

static func bay_attack(a: Dictionary, b: Dictionary, t: Dictionary) -> Dictionary:
	if not b.ok: return {"ok": false, "why": "Destruida"}
	var d := EcoHex.hdist(a, t)
	if d > b.r[2]: return {"ok": false, "why": "Fuera de alcance"}
	if arcmap(EcoHex.arc_of(EcoHex.rel_ang(a, a.f, t))) != b.arc: return {"ok": false, "why": "Fuera de arco"}
	var parts := [["Artillero", a.skill], ["Alcance", 0 if d <= b.r[0] else (2 if d <= b.r[1] else 4)]]
	if Eco.b(a.gunHit): parts.append(["Control de tiro dañado", a.gunHit])
	var sp := speed(t.vq, t.vr)
	if sp >= 6: parts.append(["Objetivo veloz", 1])
	var need := 0
	for p in parts: need += int(p[1])
	return {"ok": need <= 12, "need": need, "parts": parts, "d": d, "why": "Imposible" if need > 12 else ""}

static func ai_move(x: Dictionary) -> void:
	var foes := []
	for y in sb.ships:
		if y.side != x.side and alive(y): foes.append(y)
	if foes.is_empty(): return
	var flee: bool = Eco.b(x.get("runs")) or float(x.si) / float(x.siMax) < 0.35
	var best = null
	for df in [0, 1, -1, 2, -2, 3]:
		var c1: int = absi(df)
		if c1 > x.tp: continue
		var f: int = (x.f + df + 6) % 6
		var D: Array = EcoHex.DIRS[f]
		for k in range(-(x.tp - c1), x.tp - c1 + 1):
			var vq: int = x.vq + k * D[0]; var vr: int = x.vr + k * D[1]
			if speed(vq, vr) > 8: continue
			var q: int = x.q + vq; var r: int = x.r + vr
			var sc: float
			if not is_in(q, r):
				sc = 600.0 if flee else -600.0
			else:
				sc = 0.0
				for t in foes:
					var tp := {"q": t.q + t.vq, "r": t.r + t.vr}
					var d := EcoHex.hdist({"q": q, "r": r}, tp)
					var mine := 0.0; var theirs := 0.0
					for b in x.bays:
						if b.ok and d <= b.r[2] and arcmap(EcoHex.arc_of(EcoHex.rel_ang({"q": q, "r": r}, f, tp))) == b.arc:
							mine += b.ff * (1.0 if d <= b.r[1] else 0.6)
					for b in t.bays:
						if b.ok and d <= b.r[2] and arcmap(EcoHex.arc_of(EcoHex.rel_ang(tp, t.f, {"q": q, "r": r}))) == b.arc:
							theirs += b.ff * (1.0 if d <= b.r[1] else 0.6)
					if flee: sc += -theirs * 1.5 + d * 4
					else: sc += mine - theirs * 0.7 - absf(d - 8) * 0.8
				sc -= absi(k) * 0.1 + c1 * 0.1
			if best == null or sc > best.sc: best = {"sc": sc, "f": f, "vq": vq, "vr": vr}
	if best != null: x.plan = {"f": best.f, "vq": best.vq, "vr": best.vr, "tp": 0}

static func apply_move() -> void:
	for x in sb.ships:
		if alive(x) and (x.side == "e" or Eco.b(x.get("ai"))): ai_move(x)
	sb.ev = [{"k": "sec", "t": "Movimiento · turno %d" % sb.turn}]
	for x in sb.ships:
		if not alive(x): continue
		var pl: Dictionary = x.plan
		x.f = pl.f; x.vq = pl.vq; x.vr = pl.vr
		x.q += x.vq; x.r += x.vr
		if not is_in(x.q, x.r):
			x.fled = true
			sb.ev.append({"k": "txt", "t": "%s sale del mapa y abandona el combate." % x.name})
	sb.phase = "fire"; sb.decl = []; sb.ui.tgt = null; sb.ui.asg = []
	var lp := false; var le := false
	for x in sb.ships:
		if alive(x):
			if x.side == "p": lp = true
			if x.side == "e": le = true
	if not lp or not le:
		check()
		return
	ai_fire()

static func _best_target(x: Dictionary, b: Dictionary, foes_side_ne: bool) -> Variant:
	var best = null
	for t in sb.ships:
		var ok: bool = (t.side != x.side) if foes_side_ne else (t.side == "e")
		if not ok or not alive(t): continue
		var a := bay_attack(x, b, t)
		if a.ok:
			var sc: float = float(b.ff) * U.p2(a.need) * (2 - float(t.si) / float(t.siMax))
			if best == null or sc > best.sc: best = {"sc": sc, "t": t}
	return best

static func ai_fire() -> void:
	for x in sb.ships:
		if not ((x.side == "e" or Eco.b(x.get("ai"))) and alive(x)): continue
		var i := 0
		for b in x.bays:
			var best = _best_target(x, b, true)
			if best != null: sb.decl.append({"a": x.id, "bay": i, "t": best.t.id})
			i += 1

static func auto_player() -> void:
	var me: Dictionary = player()
	sb.decl = sb.decl.filter(func(d): return d.a != me.id)
	var i := 0
	for b in me.bays:
		var best = _best_target(me, b, false)
		if best != null: sb.decl.append({"a": me.id, "bay": i, "t": best.t.id})
		i += 1

static func damage(t: Dictionary, arc: String, dmg: float) -> void:
	var a0: int = int(t.ar[arc]); var s0: int = int(t.si)
	var take: int = mini(a0, int(dmg))
	var rem: int = int(dmg) - take
	t.ar[arc] = a0 - take
	if rem > 0: t.si = maxi(0, int(t.si) - rem)
	sb.ev.append({"k": "sdmg", "u": t.name, "us": t.side, "arc": arc, "dmg": dmg, "a0": a0, "a1": t.ar[arc], "s0": s0, "s1": t.si})
	if rem > 0 and t.si > 0:
		var roll: int = Rng.r2()
		var dice: Array = Rng.last_dice.duplicate()
		var res := ""
		if roll >= 9:
			var k: int = Rng.d6()
			if k <= 2:
				t.engHit += 1; res = "Motores dañados (−1 PT)"
			elif k <= 4:
				var okb := []
				for b in t.bays:
					if b.ok: okb.append(b)
				if not okb.is_empty():
					var b: Dictionary = Rng.pick(okb)
					b.ok = false
					res = "Bahía destruida: " + b.n
			elif k == 5:
				t.gunHit += 1; res = "Control de tiro dañado (+1)"
			else:
				t.si = maxi(0, int(t.si) - 2); res = "Incendio interno (−2 estructura)"
		sb.ev.append({"k": "scrit", "u": t.name, "us": t.side, "dice": dice, "roll": roll, "res": res})
	if t.si <= 0: sb.ev.append({"k": "txt", "t": "%s queda destruida." % t.name})

static func fire() -> void:
	sb.ev = [{"k": "sec", "t": "Fuego · turno %d" % sb.turn}]
	var plan := []
	for d in sb.decl:
		var a: Dictionary = ship(d.a); var t: Dictionary = ship(d.t); var b: Dictionary = a.bays[d.bay]
		plan.append({"a": a, "t": t, "b": b, "att": bay_attack(a, b, t)})
	for p in plan:
		if not p.att.ok: continue
		var roll: int = Rng.r2()
		var dice: Array = Rng.last_dice.duplicate()
		var hit: bool = roll >= p.att.need
		sb.ev.append({"k": "atk", "a": p.a.name, "as": p.a.side, "t": p.t.name, "ts": p.t.side, "w": "%s (FF %d)" % [p.b.n, int(p.b.ff)], "wl": "", "need": p.att.need, "parts": p.att.parts, "dice": dice, "roll": roll, "hit": hit})
		if hit: damage(p.t, arcmap(EcoHex.arc_of(EcoHex.rel_ang(p.t, p.t.f, p.a))), p.b.ff)
	sb.decl = []
	check()

static func check() -> void:
	var live := []
	for x in sb.ships:
		if alive(x): live.append(x)
	var me: Dictionary = player()
	var any_e := false
	for x in live:
		if x.side == "e": any_e = true
	if me.si <= 0: sb.over = "lose"
	elif me.fled: sb.over = "escape"
	elif not any_e: sb.over = "win"
	elif sb.turn >= int(sb.get("maxT", 12)): sb.over = "draw"
	Hooks.emit("sb:check", [])

## sbEnd: resultado y regreso al viaje. trv = el viaje en curso (TRV): {X:{cost,days}, ev:[], ids:[], enc}. Devuelve las líneas del informe.
## El llamante continúa el viaje (travelStep) tras esto. Si algún enganche "sb:end" lo gestiona (WarShips), devuelve null.
static func end(res: String, trv: Dictionary) -> Variant:
	var S := GameState.s
	Hooks.emit("sb:pre-end", [res])
	if Eco.b(Hooks.first("sb:end", [res])): return null
	var me: Dictionary = player()
	var T := trv
	var lines := []
	var rep := 0.0
	for k in me.arMax: rep += float(me.arMax[k]) - float(me.ar[k])
	rep = Eco.jround(rep * 400 + (float(me.siMax) - float(me.si)) * 3000)
	T.ev.append({"k": "sec", "t": "Combate espacial"})
	if res == "win":
		var dead := 0; var loot := 0
		for x in sb.ships:
			if x.side == "e" and x.si <= 0:
				dead += 1; loot += (80 + Rng.rnd(200)) * 1000
		T.X.cost -= loot
		lines.append("Victoria. %d nave(s) pirata(s) destruida(s); recuperas material por valor de %s C." % [dead, U.fmt(loot)])
	elif res == "escape" or res == "draw":
		T.X.days += 2
		lines.append("Escapas del combate saliendo del mapa. Pierdes 2 días." if res == "escape" else "Los piratas rompen el contacto. Pierdes 2 días.")
	elif res == "surrender":
		var c: int = mini(int(S.cb), (150 + Rng.rnd(250)) * 1000)
		T.X.cost += c; T.X.days += 2
		lines.append("Te rindes y pagas un rescate de %s C. Retraso de 2 días." % U.fmt(c))
	else:
		var c2: int = mini(int(S.cb), (300 + Rng.rnd(200)) * 1000)
		T.X.cost += c2; T.X.days += 3
		lines.append("Derrota. Los piratas abordan tu nave y se llevan un rescate de %s C." % U.fmt(c2))
		var boarded := []
		for m in S.mechs:
			if Eco.has_id(T.ids, m.id): boarded.append(m)
		if not boarded.is_empty():
			var m: Dictionary = Rng.pick(boarded)
			S.mechs.erase(m)
			T.ids = T.ids.filter(func(i): return i != m.id)
			lines.append("Se llevan un mech: %s." % EcoRules.mech_name(m))
	if rep > 0 and res != "surrender":
		T.X.cost += rep
		lines.append("Reparaciones de la nave: %s C." % U.fmt(rep))
	for t in lines: T.ev.append({"k": "txt", "t": t})
	sb = null
	T.enc = null
	return lines

## ACT.sbsurr (sin combate): rendirse en la emboscada
static func surrender_without_fight(trv: Dictionary) -> int:
	var c: int = mini(int(GameState.s.cb), (150 + Rng.rnd(250)) * 1000)
	trv.X.cost += c; trv.X.days += 2
	trv.ev.append({"k": "txt", "t": "Te rindes en %s y pagas un rescate de %s C. Retraso de 2 días." % [trv.enc.where, U.fmt(c)]})
	trv.enc = null
	return c
