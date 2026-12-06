class_name BattleController
extends Node
## Control del combate (equivale a las acciones ACT de 21-batalla-ui.js / 22-eventos.js / 24-dados.js / 39 / 51): mantiene el estado de interfaz en
## b.ui (sel, reach, mode, tgt, ws, info), llama a la lógica de `rules` (clase Battle) y prepara las animaciones para la vista.
## TODO el combate se puede conducir por código, sin ventana ni HUD (pruebas): `view` y `hud` son opcionales.
##
## Señales: changed (refrescar HUD/vista), report_ready(ev, over) (tiradas), result_ready(res, lines) (informe final), air_report(lines),
## prep_ready(rows), finished (combate cerrado).
## Si no hay HUD, `auto_continue = true` cierra solo los informes (por defecto); el HUD lo pone a false.

signal changed
signal report_ready(ev: Array, over: bool)
signal result_ready(res: String, lines: Array)
signal air_report(lines: Array)
signal prep_ready(rows: Array)
signal finished

const MODES := {"walk": "camina", "run": "corre", "jump": "salta"}

var b: Battle
var view = null                 ## BattleView (o null)
var auto_continue := true
var busy := false               ## animaciones en curso: se ignora la entrada
var report_open := false
var air_open := false
var last_ev: Array = []
var result_lines: Array = []
var closed := false
var go_hub := true              ## al cerrar, volver al hub con AppShell.instance.show_hub()

func setup(battle: Battle) -> BattleController:
	b = battle
	b.ui["ws"] = []
	b.ui["air"] = null; b.ui["airT"] = null; b.ui["airDir"] = 0
	return self

## Arranque del combate (tras montarlo): muestra la iniciativa y las pruebas previas
func begin() -> void:
	_changed()
	flush_report()
	if not b.quick and not b.prep.is_empty():
		prep_ready.emit(b.prep)

func _changed() -> void:
	if b != null and b.phase != "fire" and b.extra.has("airFx"): b.extra.erase("airFx")
	if view != null: view.refresh()
	changed.emit()

## ---------- consultas ----------
func sel_unit() -> Variant:
	var s: Variant = b.ui.get("sel")
	return b.unit_by_id(s) if s != null else null

func tgt_unit() -> Variant:
	var t: Variant = b.ui.get("tgt")
	return b.unit_by_id(t) if t != null else null

func my_units() -> Array:
	return b.units.filter(func(u): return u.side == "p" and not u.ai)

func can_input() -> bool:
	return b != null and b.phase != "over" and not busy and not report_open and not air_open and not closed

func is_air_mode() -> bool:
	return b.ui.get("air") != null and b.phase == "fire" and not b.air.is_empty()

## ---------- selección ----------
func pick(id: int) -> bool:
	if not can_input(): return false
	var u: Variant = b.unit_by_id(id)
	if u == null or u.side != "p" or u.ai or not Battle.is_alive(u): return false
	b.ui.sel = u.id; b.ui.reach = null; b.ui.mode = null; b.ui.tgt = null; b.ui.info = null; b.ui.ws = []
	if view != null: view.focus_unit(u)
	_changed()
	return true

func set_info(id: Variant) -> void:
	b.ui.info = id
	_changed()

## ---------- movimiento ----------
func set_mode(m: String) -> bool:
	if not can_input() or b.phase != "move": return false
	var u: Variant = sel_unit()
	if u == null or u.done or u.prone or not Battle.can_act(u): return false
	if (m == "walk" and Battle.walk_mp(u) <= 0) or (m == "run" and Battle.run_mp(u) <= 0) or (m == "jump" and Battle.jump_mp(u) <= 0): return false
	b.ui.mode = m
	b.ui.reach = b.reach_for(u, m)
	_changed()
	return true

## mueve la unidad seleccionada al hexágono h (debe estar en el alcance resaltado). Devuelve true si se movió
func move_to(h: Dictionary) -> bool:
	if not can_input() or b.phase != "move": return false
	var ui := b.ui
	if ui.reach == null or ui.sel == null: return false
	var k := HexRules.hk(h.q, h.r)
	if not ui.reach.has(k) or b.unit_at(h.q, h.r) != null: return false
	var me: Dictionary = sel_unit()
	var st: Dictionary = ui.reach[k]
	var path := _path_of(st)
	var from := {"q": me.q, "r": me.r, "f": me.f}
	var mode: String = ui.mode
	b.apply_move(me, mode, st)
	ui.reach = null; ui.mode = null
	b.blog("%s se mueve (%s)." % [BattleCore.ln(me), MODES.get(me.moved, "")])
	_after_move_anim(me, from, path, mode)
	return true

func _path_of(st: Dictionary) -> Array:
	var out: Array = []
	var s: Variant = st
	while s != null:
		out.push_front({"q": s.q, "r": s.r, "f": s.f})
		s = s.get("prev")
	return out

func _after_move_anim(me: Dictionary, from: Dictionary, path: Array, mode: String) -> void:
	if view != null:
		busy = true
		if mode == "jump": await view.play([{"type": "jump", "uid": me.id, "from": from, "to": {"q": me.q, "r": me.r, "f": me.f}}])
		else: await view.play([{"type": "move", "uid": me.id, "path": path}])
		busy = false
	_changed()

func still() -> bool:
	if not can_input() or b.phase != "move": return false
	var u: Variant = sel_unit()
	if u == null or u.done: return false
	b.stand_still(u); b.ui.reach = null; b.ui.mode = null
	_changed()
	return true

func stand() -> bool:
	if not can_input() or b.phase != "move": return false
	var u: Variant = sel_unit()
	if u == null or not u.prone or u.done: return false
	var was: bool = u.prone
	b.stand_up(u)
	if view != null and was and not u.prone: view.play_async([{"type": "stand", "uid": u.id}])
	_changed()
	flush_report_light()
	return true

func rot(d: int) -> bool:
	if not can_input() or b.phase != "move": return false
	var u: Variant = sel_unit()
	if u == null or u.mpLeft <= 0: return false
	b.rotate(u, d)
	_changed()
	return true

## giro de torso: d = -1 / +1 / 0 (centrar). Gratis, un lado
func torso(d: int) -> bool:
	if not can_input(): return false
	var u: Variant = sel_unit()
	if u == null or not Battle.can_act(u) or Battle.kind_of(u) != "": return false
	u.tw = 0 if d == 0 else clampi(int(u.get("tw", 0)) + d, -1, 1)
	if b.phase == "fire" and b.ui.tgt != null:
		var t: Variant = tgt_unit()
		if t != null: b.ui.ws = b.plan_fire(u, t, 12).sel
	_changed()
	return true

func retire_unit() -> bool:
	if not can_input(): return false
	var u: Variant = sel_unit()
	if u == null or not HexRules.is_edge(b.map, u.q, u.r): return false
	b.retire(u); b.ui.sel = null
	var r := b.check_end()
	if r != "": b.end_battle(r)
	_changed()
	flush_report()
	return true

func end_move() -> void:
	if not can_input() or b.phase != "move": return
	var snap := _snapshot()
	b.end_move()
	if view != null:
		busy = true
		await view.play(_diff_plan(snap, false))
		busy = false
	_changed()
	flush_report_light()

## ---------- fuego ----------
func set_target(id: Variant) -> bool:
	if not can_input() or b.phase == "move": return false
	var a: Variant = sel_unit()
	var t: Variant = b.unit_by_id(id)
	if a == null or t == null: return false
	b.ui.tgt = id
	b.ui.info = id if not (id is String) else null
	var ex: Variant = null
	for d in b.decl:
		if d.a == a.id and d.t == id: ex = d
	if ex != null: b.ui.ws = ex.ws.duplicate()
	else:
		var other := {}
		for d in b.decl:
			if d.a == a.id and d.t != id:
				for i in d.ws: other[i] = true
		b.ui.ws = b.plan_fire(a, t, 12).sel.filter(func(i): return not other.has(i))
	_changed()
	return true

func toggle_weapon(i: int, on: Variant = null) -> void:
	var ws: Array = b.ui.ws
	var want: bool = (not ws.has(i)) if on == null else bool(on)
	if want and not ws.has(i): ws.append(i)
	elif not want: ws.erase(i)
	b.ui.ws = ws
	_changed()

func declare() -> bool:
	if not can_input() or b.phase != "fire": return false
	var a: Variant = sel_unit(); var t: Variant = tgt_unit()
	if a == null or t == null: return false
	b.add_decl(a, t, b.ui.ws.duplicate())
	b.ui.tgt = null; b.ui.ws = []
	_changed()
	return true

func undeclare_target(id: Variant) -> void:
	var a: Variant = sel_unit()
	if a != null: b.decl = b.decl.filter(func(x): return not (x.a == a.id and x.t == id))
	b.ui.tgt = null
	_changed()

func undeclare() -> void:
	var s: Variant = b.ui.sel
	b.decl = b.decl.filter(func(d): return d.a != s)
	b.pdecl = b.pdecl.filter(func(d): return d.a != s)
	b.ui.tgt = null
	_changed()

func auto_fire() -> void:
	if not can_input() or b.phase != "fire": return
	b.ai_fire_side("p")
	_changed()

func resolve_fire() -> void:
	if not can_input() or b.phase != "fire": return
	var snap := _snapshot()
	b.resolve_fire()
	b.ui.sel = null; b.ui.tgt = null; b.ui.ws = []
	var ev_snapshot: Array = b.ev.duplicate()
	b.after_fire()
	await _animate_resolution(snap, ev_snapshot, "fire")
	_changed()
	flush_report()

func phys_declare(type: String) -> bool:
	if not can_input() or b.phase != "phys": return false
	var a: Variant = sel_unit(); var t: Variant = tgt_unit()
	if a == null or t == null: return false
	b.pdecl = b.pdecl.filter(func(x): return x.a != a.id)
	b.pdecl.append({"a": a.id, "t": t.id, "type": type})
	_changed()
	return true

func resolve_phys() -> void:
	if not can_input() or b.phase != "phys": return
	var snap := _snapshot()
	b.resolve_phys()
	b.ui.sel = null; b.ui.tgt = null; b.ui.ws = []
	var ev_snapshot: Array = b.ev.duplicate()
	b.after_phys()
	await _animate_resolution(snap, ev_snapshot, "phys")
	_changed()
	flush_report()

func abandon() -> void:
	if closed or b.phase == "over": return
	for u in b.units:
		if u.side == "p" and Battle.is_alive(u): u.retired = true
	b.end_battle("retreat")
	_changed()
	flush_report()

## ---------- órdenes (51-ordenes.js / 53-ordenes-previas.js) ----------
const ORDS := [["man", "Manual (tú)", "Manual (you)", "Manuell (du)"], ["agg", "Agresivo", "Aggressive", "Aggressiv"], ["def", "Defensivo", "Defensive", "Defensiv"],
	["sup", "Apoyo", "Support", "Unterstützung"], ["ret", "Retirada", "Retreat", "Rückzug"]]

static func order_name(k: String) -> String:
	for o in ORDS:
		if o[0] == k: return I18n.tx(o[1], o[2], o[3])
	return k

## unidades a las que se puede dar órdenes (todo lo que no es tu mech de protagonista)
func orderable_units() -> Array:
	return b.units.filter(func(u): return u.side == "p" and Battle.is_alive(u) and not b.ord_pc(u))

func order_of(u: Dictionary) -> String:
	return (u.ord if u.ord != "" else "agg") if u.ai else "man"

func order_locked(u: Dictionary) -> bool:
	return bool(Hooks.first("battle:ord_locked", [u]))

func orders_enabled() -> bool:
	return not b.over != "" and not bool(Hooks.first("battle:ord_cadet"))

## equivale a ACT.bsetord (+ guarda la orden permanente mech.sord). Devuelve true si se aplicó
func set_order(id: int, ord: String) -> bool:
	if b.over != "": return false
	var u: Variant = b.unit_by_id(id)
	if u == null or u.side != "p": return false
	var ok := b.set_order(u, ord)
	if u.mech != null:
		u.mech["sord"] = (u.ord if u.ord != "" else "agg") if u.ai else "man"
	_changed()
	return ok

## ---------- apoyo aéreo ----------
func air_select(fid: Variant) -> bool:
	if not can_input() or b.phase != "fire": return false
	var f: Variant = AirSupport.find_flyer(b, fid)
	if f == null or not AirSupport.can_strike(b, f): return false
	b.ui.air = null if b.ui.get("air") == f.id else f.id
	b.ui.airT = null
	if b.ui.get("airDir") == null: b.ui.airDir = 0
	if b.ui.air == null: b.extra.erase("airFx")
	_changed()
	return b.ui.air != null

func air_set_dir(d: int) -> void:
	if b.ui.get("air") == null: return
	b.ui.airDir = ((d % 6) + 6) % 6
	air_preview()
	_changed()

## vista previa de la pasada (los 3 hexágonos marcados)
func air_preview() -> Array:
	var t: Variant = b.ui.get("airT")
	if t == null:
		b.extra.erase("airFx"); return []
	var s := AirSupport.strip(b, t, int(b.ui.get("airDir", 0)))
	b.extra["airFx"] = s
	return s

func air_target(h: Dictionary) -> bool:
	if b.ui.get("air") == null or not HexRules.in_map(b.map, h.q, h.r): return false
	b.ui.airT = {"q": h.q, "r": h.r}
	air_preview()
	_changed()
	return true

func air_go() -> Dictionary:
	if not can_input() or b.ui.get("air") == null or b.ui.get("airT") == null: return {}
	var fid: Variant = b.ui.air
	var t: Dictionary = b.ui.airT
	var dir := int(b.ui.get("airDir", 0))
	var snap := _snapshot()
	var r := AirSupport.strike(b, fid, t, dir)
	if not r.ok: return r
	b.extra["airFx"] = r.hexes.duplicate()
	b.ui.air = null; b.ui.airT = null
	air_open = true
	if view != null:
		busy = true
		var plan: Array = [{"type": "air", "hexes": r.hexes, "dir": dir, "target": t}]
		plan.append_array(_diff_plan(snap, true))
		await view.play(plan)
		busy = false
	_changed()
	air_report.emit(r.lines)
	if auto_continue: air_continue()
	return r

func air_cancel() -> void:
	b.ui.air = null; b.ui.airT = null
	b.extra.erase("airFx")
	_changed()

## equivale a ACT.airok: cierra el informe de la pasada y comprueba el fin del combate
func air_continue() -> void:
	if not air_open: return
	air_open = false
	b.ui.air = null
	var r := b.check_end()
	if r != "":
		b.end_battle(r)
		_changed()
		flush_report()
		return
	_changed()

## ---------- informe de tiradas (24-dados.js flushReport / afterReport) ----------
func flush_report() -> void:
	if b.quick:
		b.ev = []
		if b.phase == "over" and not b.reported: show_result()
		return
	var ev: Array = b.ev
	b.ev = []
	var over: bool = b.phase == "over"
	var worth := false
	for e in ev:
		if e.k != "txt" and e.k != "sec" and not (e.k == "heat" and e.rows.is_empty()): worth = true
	if not worth:
		if over:
			if not b.reported: show_result()
		else: after_report()
		return
	last_ev = ev
	report_open = true
	report_ready.emit(ev, over)
	if auto_continue: continue_report()

## informe sin forzar fin de combate (movimiento): no hace nada especial salvo comprobar fin
func flush_report_light() -> void:
	if b.phase == "over": flush_report()

func continue_report() -> void:
	if not report_open: return
	report_open = false
	if b.phase == "over":
		if not b.reported: show_result()
		return
	after_report()

func after_report() -> void:
	if b.phase == "over": return
	if b.pending_ai:
		b.pending_ai = false
		var snap := _snapshot()
		b.ai_move_side("e")
		if view != null:
			busy = true
			await view.play(_diff_plan(snap, false))
			busy = false
	_changed()

## ---------- resultado de la misión ----------
func show_result() -> void:
	if b.reported: return
	b.reported = true
	result_lines = GameFlow.report_battle(b)   # integración: apply_result + arena/choque planetario/incursión + limpieza de lanza
	_changed()
	result_ready.emit(b.over, result_lines)

## Cierra el combate y vuelve al hub. Lo llama el botón del informe final.
func finish() -> void:
	if closed: return
	closed = true
	b.close()
	finished.emit()
	if go_hub and AppShell.instance != null:
		AppShell.refresh()
		AppShell.instance.show_hub()

## ---------- animaciones: instantáneas y diferencias ----------
func _snapshot() -> Dictionary:
	var s := {}
	for u in b.units:
		s[u.id] = {"q": u.q, "r": u.r, "f": u.f, "tw": int(u.get("tw", 0)), "prone": u.prone, "dead": u.dead, "retired": u.retired, "hp": b.hp_of(u), "heat": u.heat, "moved": u.moved}
	return s

## convierte las diferencias antes/después en pasos de animación (movimiento de la IA, caídas, muertes, impactos)
func _diff_plan(snap: Dictionary, impacts: bool) -> Array:
	var plan: Array = []
	for u in b.units:
		var o: Dictionary = snap.get(u.id, {})
		if o.is_empty(): continue
		if (o.q != u.q or o.r != u.r) and not u.retired and not u.dead:
			var path: Array = [{"q": o.q, "r": o.r, "f": o.f}]
			if u.moved == "jump": plan.append({"type": "jump", "uid": u.id, "from": path[0], "to": {"q": u.q, "r": u.r, "f": u.f}})
			else:
				for h in HexRules.hex_line({"q": o.q, "r": o.r}, {"q": u.q, "r": u.r}): path.append({"q": h.q, "r": h.r, "f": o.f})
				path.append({"q": u.q, "r": u.r, "f": u.f})
				plan.append({"type": "move", "uid": u.id, "path": path})
		elif o.f != u.f or o.tw != int(u.get("tw", 0)):
			plan.append({"type": "turn", "uid": u.id})
		if impacts and b.hp_of(u) < o.hp - 0.0001: plan.append({"type": "impact", "uid": u.id})
		if u.prone and not o.prone and not u.dead: plan.append({"type": "fall", "uid": u.id})
		if u.dead and not o.dead: plan.append({"type": "die", "uid": u.id})
		if u.retired and not o.retired: plan.append({"type": "retire", "uid": u.id})
	return plan

## animación del fuego/cuerpo a cuerpo: disparos (de las declaraciones del registro), impactos, caídas y muertes
func _animate_resolution(snap: Dictionary, ev: Array, kind: String) -> void:
	if view == null: return
	var plan: Array = []
	# disparos: uno por evento atk
	var by_name := {}
	for u in b.units: by_name["%s|%s" % [u.d.n, u.side]] = u
	var seq := 0
	for e in ev:
		if e.k != "atk": continue
		var a: Variant = by_name.get("%s|%s" % [e.a, e["as"]])
		var t: Variant = by_name.get("%s|%s" % [e.t, e.ts])
		if a == null or t == null: continue
		plan.append({"type": "shot" if kind == "fire" else "melee", "a": a.id, "t": t.id, "w": e.w, "wl": e.get("wl", ""), "hit": e.hit, "seq": seq})
		seq += 1
	plan.append_array(_diff_plan(snap, true))
	busy = true
	await view.play(plan)
	busy = false

## ---------- datos para el panel de fuego (probabilidades y desglose) ----------
## Devuelve {t, los, dist, side, rows: [{i, k, loc, th, on, used_by}], heat, exp, decls: [{t, name, n, primary}]}
func fire_info(a: Dictionary, t: Dictionary) -> Dictionary:
	var los := b.los_info(a, t)
	var heat: int = a.heat + a.turnHeat - b.dissip(a)
	var tot := 0.0
	var dl: Array = b.decl.filter(func(d): return d.a == a.id)
	var used_by := {}
	for d in dl:
		if d.t != t.id:
			for i in d.ws:
				used_by[i] = d.t
				var kk: String = a.d.wp[i][0]
				var W: Dictionary = RulesData.wpn[kk]
				heat += W.heat * (2 if W.get("ultra", 0) else 1)
	var rows: Array = []
	var ws: Array = b.ui.ws
	for i in a.d.wp.size():
		var k: String = a.d.wp[i][0]; var loc: String = a.d.wp[i][1]
		var W2: Dictionary = RulesData.wpn[k]
		var th := b.to_hit_w(a, t, i, los)
		var on := ws.has(i)
		if th.ok and on:
			heat += W2.heat * (2 if W2.get("ultra", 0) else 1)
			tot += RulesData.exp_dmg(k, U.p2(th.need), a)
		rows.append({"i": i, "k": k, "loc": loc, "th": th, "on": on, "used_by": used_by.get(i)})
	var decls: Array = []
	for ix in dl.size():
		var tt: Variant = b.unit_by_id(dl[ix].t)
		decls.append({"t": dl[ix].t, "name": BattleCore.uname(tt) if tt != null else "?", "n": dl[ix].ws.size(), "primary": ix == 0})
	return {"t": t, "los": los, "dist": HexRules.hdist(a, t), "side": b.side_of(a, t), "rows": rows, "heat": heat, "exp": tot, "decls": decls,
		"secondary": not dl.is_empty() and dl[0].t != t.id}

## opciones físicas válidas contra t: [{type, th}]
func phys_options(a: Dictionary, t: Dictionary) -> Array:
	var out: Array = []
	for type in ["punch", "kick", "push", "charge", "dfa"]:
		var th := b.to_hit_phys(a, t, type)
		if not th.ok and (th.why == "No aplicable" or ((type == "charge" or type == "dfa") and a.moved != ("jump" if type == "dfa" else "run"))): continue
		out.append({"type": type, "th": th, "declared": b.pdecl.any(func(d): return d.a == a.id and d.type == type)})
	return out

## ---------- clic en hexágono (equivale a tapHex) ----------
func tap_hex(h: Dictionary) -> void:
	if b == null or b.phase == "over" or not can_input(): return
	if is_air_mode():
		if not HexRules.in_map(b.map, h.q, h.r): return
		var t: Variant = b.ui.get("airT")
		if t != null and t.q == h.q and t.r == h.r:
			air_go(); return
		air_target(h); return
	if not HexRules.in_map(b.map, h.q, h.r): return
	var u: Variant = b.unit_at(h.q, h.r)
	var ui := b.ui
	if b.phase == "move":
		if ui.reach != null and ui.sel != null and ui.reach.has(HexRules.hk(h.q, h.r)) and u == null: move_to(h)
		elif u != null and u.side == "p" and not u.ai and (Battle.can_act(u) or u.prone): pick(u.id)
		elif u != null: set_info(u.id)
	elif b.phase == "fire" or b.phase == "phys":
		if u != null and u.side == "p" and not u.ai: pick(u.id)
		elif u != null and ui.sel != null and u.side != "p": set_target(u.id)
		elif u != null: set_info(u.id)
		elif u == null and ui.sel != null and b.phase == "fire" and RulesData.bld.has(b.map.t.get(HexRules.hk(h.q, h.r), "")):
			var px := b.bproxy("b:" + HexRules.hk(h.q, h.r))
			set_target(px.id)
