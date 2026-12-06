extends Node
## Pruebas del módulo battle. Ejecutar: godot/tools/gtest.sh battle res://tests/battle/run.tscn
var fails := 0
var total := 0

func ok(c: bool, l: String) -> void:
	total += 1
	print(("  ✓ " if c else "  ✗ ") + l)
	if not c: fails += 1

func sec(t: String) -> void:
	print(t)

## ---------- ayudas ----------
func flat_map(biome := "tem") -> Dictionary:
	var m := {"W": 15, "H": 17, "t": {}, "bd": {}, "biome": biome}
	for x in 15:
		for y in 17:
			var h := HexRules.from_off(x, y)
			m.t[HexRules.hk(h.q, h.r)] = "c"
	return m

func arena(mission := {"id": "raid", "obj": "destroy"}, quick := false) -> Battle:
	return Battle.create(flat_map(), [], mission, quick)

func add(b: Battle, side: String, key: String, q: int, r: int, f := 0) -> Dictionary:
	b.uid += 1
	var u := BattleCore.mk_unit(b.uid, side, null, {"name": "P%d" % b.uid, "g": 4, "p": 5, "w": 0}, key, RulesData.fresh_state(key))
	u.q = q; u.r = r; u.f = f
	b.units.append(u)
	return u

func ctl(b: Battle) -> BattleController:
	var c := BattleController.new()
	add_child(c)
	c.setup(b)
	c.go_hub = false
	return c

func _ready() -> void:
	RulesData.ensure()
	Hooks.clear_all()
	BattleRegister.install()
	Rng.seed_with(12345)
	await run_all()
	print("\n== %d pruebas, %d fallos ==" % [total, fails])
	get_tree().quit(fails)

func run_all() -> void:
	test_air_logic()
	test_controller_basic()
	test_fire_flow()
	test_orders()
	test_air_flow()
	test_reports()
	await test_view()
	test_report_builder()
	test_register()

func fresh_hangar(n := 3) -> void:
	GameState.new_empty()
	var S := GameState.s
	S["cb"] = 5000000; S["rep"] = 50; S["loc"] = "solaris"
	var keys := ["CSR", "LTN", "SL21", "SL15"]
	var arr: Array = []
	for i in n:
		arr.append({"id": 100 + i, "key": keys[i % keys.size()], "pil": {"name": "As %d" % i, "g": 3, "p": 4, "w": 0, "k": 0, "m": 0}, "st": null, "m": 0})
	S["aero"] = arr

func test_air_logic() -> void:
	sec("-- apoyo aéreo: lógica --")
	fresh_hangar(4)
	var b := arena()
	var h := HexRules.from_off(7, 8)
	var seen := {}
	for d in 6:
		var s := AirSupport.strip(b, h, d)
		ok(s.size() == 3, "pasada dir %d cubre 3 hexágonos" % d)
		ok(s[1].q == h.q and s[1].r == h.r, "el hexágono central es el objetivo (dir %d)" % d)
		ok(HexRules.hdist(s[0], s[1]) == 1 and HexRules.hdist(s[1], s[2]) == 1 and HexRules.hdist(s[0], s[2]) == 2, "los tres están alineados (dir %d)" % d)
		seen[str(s[0].q) + "," + str(s[0].r)] = true
	ok(seen.size() == 6, "las 6 direcciones dan 6 pasadas distintas")
	ok(AirSupport.strip(b, h, 6).hash() == AirSupport.strip(b, h, 0).hash(), "dirección 6 equivale a 0 (módulo)")
	var edge := HexRules.from_off(0, 0)
	var se := AirSupport.strip(b, edge, 1)
	ok(se.size() >= 1 and se.size() <= 3, "en el borde se recortan los hexágonos fuera del mapa (%d)" % se.size())
	# deploy
	ok(AirSupport.toggle_deploy(100) and AirSupport.deployed == [100], "se elige un caza para el despliegue")
	ok(AirSupport.toggle_deploy(100) and AirSupport.deployed.is_empty(), "se descarta al repetir")
	for id in [100, 101, 102]: AirSupport.toggle_deploy(id)
	ok(not AirSupport.toggle_deploy(103) and AirSupport.deployed.size() == AirSupport.AIRMAX, "máximo %d cazas" % AirSupport.AIRMAX)
	AirSupport.deployed = []
	GameState.s.aero[0].pil.w = 3
	ok(not AirSupport.toggle_deploy(100), "un caza con piloto herido no es operativo")
	GameState.s.aero[0].pil.w = 0
	# hit
	var f := AirSupport.make_flyer(GameState.s.aero[0])
	var n0: int = f.ar.N
	AirSupport.hit(f, 5)
	ok(f.ar.N == n0 - 5, "el daño va primero al blindaje del morro")
	AirSupport.hit(f, n0)
	ok(f.ar.N == 0 and f.ar.L < 18, "el exceso pasa al arco siguiente (%d)" % f.ar.L)
	var f2 := AirSupport.make_flyer(GameState.s.aero[0])
	AirSupport.hit(f2, 24 + 18 + 18 + 12 + 5 * int(f2.si))
	ok(f2.gone and f2.si <= 0, "sin blindaje, la estructura se agota y el caza cae")
	# aa_cap
	var m := add(b, "e", "AS7D", 3, 3)
	ok(AirSupport.aa_cap(m), "un mech con armas pesadas dispara al caza")
	b.uid += 1
	var inf := BattleCore.mk_inf(b.uid, "e", RulesData.infs.keys()[0], {"name": "I", "g": 4, "p": 5, "w": 0})
	ok(not AirSupport.aa_cap(inf), "la infantería no")
	ok(AirSupport.air_cost(GameState.s.aero[0]) == int(AirSupport.aft()["CSR"].t) * 300, "coste de salida = 300 C por tonelada")

func test_controller_basic() -> void:
	sec("-- controlador: selección y movimiento --")
	Rng.seed_with(777)
	var b := Battle.skirmish(["AS7D", "WHM6R"], ["TDR5S", "HBK4G"], {"quick": false, "ai_p": false})
	var c := ctl(b)
	# en nuestras pruebas la IA no mueve sola al principio
	ok(b.phase == "move", "empieza en la fase de movimiento")
	var me: Dictionary = b.units[0]
	ok(c.pick(me.id) and b.ui.sel == me.id, "pick selecciona la unidad")
	ok(not c.pick(b.units[2].id), "no se selecciona una unidad enemiga")
	ok(c.set_mode("walk") and b.ui.reach.size() > 1, "caminar resalta el alcance (%d casillas)" % b.ui.reach.size())
	var dest: Dictionary = {}
	for k in b.ui.reach:
		var s: Dictionary = b.ui.reach[k]
		if s.c >= 2 and b.unit_at(s.q, s.r) == null: dest = s
	ok(not dest.is_empty(), "hay un destino a 2+ PM")
	var cost: int = dest.c
	var q0: int = me.q; var r0: int = me.r
	ok(c.move_to(dest), "mover a un hexágono alcanzable")
	ok(me.q == dest.q and me.r == dest.r and me.done and me.moved == "walk", "la unidad se ha movido y queda hecha")
	ok(me.mpLeft == Battle.walk_mp(me) - cost, "PM restantes = caminar - coste (%d)" % me.mpLeft)
	ok(b.ui.reach == null and b.ui.mode == null, "se limpia el alcance")
	var f0: int = me.f
	if me.mpLeft > 0:
		ok(c.rot(1) and me.f == (f0 + 1) % 6, "girar cuesta PM y cambia la orientación")
	ok(not c.move_to({"q": 99, "r": 99}), "mover fuera del alcance falla")
	# torso
	var u2: Dictionary = b.units[1]
	c.pick(u2.id)
	ok(c.torso(1) and u2.tw == 1, "giro de torso a la derecha")
	ok(c.torso(1) and u2.tw == 1, "el torso está limitado a un lado")
	ok(c.torso(-1) and u2.tw == 0 and c.torso(-1) and u2.tw == -1, "torso a la izquierda")
	ok(c.torso(0) and u2.tw == 0, "centrar el torso")
	# Quieto
	ok(c.set_mode("run") and c.still() and u2.done and u2.moved == "stand", "quedarse quieto")
	c.free()

func put(b: Battle, u: Dictionary, q: int, r: int, f := 0) -> void:
	u.q = q; u.r = r; u.f = f

func test_fire_flow() -> void:
	sec("-- controlador: fuego, multiobjetivo, físicos --")
	Rng.seed_with(4242)
	var b := arena()
	var a := add(b, "p", "AS7D", 7, 8, 0)
	var t1 := add(b, "e", "WHM6R", 7, 5, 3)
	var t2 := add(b, "e", "HBK4G", 8, 5, 3)
	b.new_turn()
	var c := ctl(b)
	ok(c.pick(a.id), "selecciona su mech")
	c.end_move()
	ok(b.phase == "fire", "fin de movimiento pasa a fuego")
	c.pick(a.id)
	ok(c.set_target(t1.id), "elegir objetivo")
	ok(b.ui.ws.size() > 0, "se preseleccionan armas con buena razón daño/calor (%d)" % b.ui.ws.size())
	var info := c.fire_info(a, t1)
	ok(info.rows.size() == a.d.wp.size(), "el panel lista todas las armas")
	var any_parts := false
	for r in info.rows:
		if r.th.ok and r.th.parts.size() >= 2: any_parts = true
	ok(any_parts, "los modificadores vienen desglosados")
	ok(info.heat >= 0 and info.exp >= 0.0, "calor previsto %d y daño esperado %.1f" % [info.heat, info.exp])
	# multiobjetivo: reparte armas
	var ws1: Array = []
	var wsok: Array = []
	for r in info.rows:
		if r.th.ok: wsok.append(r.i)
	ok(wsok.size() >= 2, "al menos 2 armas pueden disparar (%d)" % wsok.size())
	ws1 = [wsok[0]]
	b.ui.ws = ws1.duplicate()
	ok(c.declare() and b.decl.size() == 1 and b.decl[0].t == t1.id, "declarar fuego al principal")
	c.set_target(t2.id)
	ok(not b.ui.ws.has(wsok[0]), "las armas ya asignadas no se reusan en otro objetivo")
	var info2 := c.fire_info(a, t2)
	ok(info2.secondary and info2.decls.size() == 1 and info2.decls[0].primary, "t2 es objetivo secundario")
	var th2: Dictionary = {}
	for r in info2.rows:
		if r.th.ok and r.i != wsok[0]: th2 = r.th
	var has_sec := false
	for p in th2.get("parts", []):
		if p[0] == "Objetivo secundario": has_sec = true
	ok(has_sec, "penalizador de objetivo secundario en el desglose")
	b.ui.ws = [wsok[1]]
	ok(c.declare() and b.decl.size() == 2 and b.decl[1].t == t2.id, "declarar el secundario")
	c.undeclare_target(t2.id)
	ok(b.decl.size() == 1, "quitar un objetivo concreto")
	c.pick(a.id); c.set_target(t2.id); b.ui.ws = [wsok[1]]; c.declare()
	await c.resolve_fire()
	ok(b.decl.is_empty(), "las declaraciones se consumen")
	ok(c.last_ev.size() > 0 or b.phase != "fire", "se generaron tiradas (informe)")
	ok(b.phase == "phys" or b.turn == 2 or b.phase == "over", "tras el fuego: físico, nuevo turno o fin (fase %s)" % b.phase)
	# físicos
	var b2 := arena()
	var p := add(b2, "p", "AS7D", 7, 8, 0)
	var e := add(b2, "e", "HBK4G", 7, 7, 3)
	b2.new_turn()
	var c2 := ctl(b2)
	c2.end_move()
	await c2.resolve_fire()
	ok(b2.phase == "phys", "mechs adyacentes: fase física")
	c2.pick(p.id); c2.set_target(e.id) if b2.phase == "phys" else null
	var opts := c2.phys_options(p, e)
	ok(opts.size() >= 2, "opciones físicas (%d)" % opts.size())
	ok(c2.phys_declare("punch") and b2.pdecl.size() == 1 and b2.pdecl[0].type == "punch", "declara puñetazo")
	await c2.resolve_phys()
	ok(b2.pdecl.is_empty() and (b2.turn == 2 or b2.phase == "over"), "resuelve el físico y avanza (turno %d)" % b2.turn)
	c.free(); c2.free()

func test_orders() -> void:
	sec("-- órdenes de unidades --")
	Rng.seed_with(99)
	GameState.new_empty()
	var b := arena()
	var a := add(b, "p", "AS7D", 7, 12, 0)
	var w := add(b, "p", "WHM6R", 8, 12, 0)
	var e := add(b, "e", "HBK4G", 7, 3, 3)
	b.new_turn()
	var c := ctl(b)
	ok(c.orderable_units().size() == 2, "dos unidades admiten órdenes (sin protagonista)")
	ok(c.order_of(w) == "man", "por defecto manual")
	ok(c.set_order(w.id, "def") and w.ai and w.ord == "def", "orden Defensivo")
	ok(c.order_of(w) == "def", "order_of refleja la orden")
	ok(not c.set_order(a.id, "agg"), "no se puede dejar sin unidades bajo tu mando")
	ok(c.set_order(w.id, "man") and not w.ai, "volver a manual")
	for o in ["agg", "sup", "ret"]:
		ok(c.set_order(w.id, o) and w.ord == o, "orden " + o)
	var pre: int = w.q
	c.end_move()
	ok(b.phase == "fire" and w.done, "la unidad autónoma mueve sola en end_move")
	ok(not c.pick(w.id), "una unidad autónoma no se puede seleccionar a mano")
	# orden permanente
	var mech := {"id": 500, "key": "WHM6R", "pilot": 1, "st": RulesData.fresh_state("WHM6R")}
	w.mech = mech
	c.set_order(w.id, "sup")
	ok(mech.sord == "sup", "se guarda la orden permanente del mech (sord)")
	c.set_order(w.id, "man")
	ok(mech.sord == "man", "orden permanente vuelve a manual")
	# hook de cadete
	Hooks.on("battle:ord_cadet", func(): return true)
	ok(not c.orders_enabled(), "un cadete no tiene órdenes")
	Hooks.clear_all(); BattleRegister.install()
	ok(c.orders_enabled(), "sin cadete se habilitan")
	c.free()

func test_air_flow() -> void:
	sec("-- apoyo aéreo: pasada y victoria --")
	for seed_v in [1, 2, 3]:
		Rng.seed_with(seed_v)
		fresh_hangar(2)
		var b := arena()
		var a := add(b, "p", "AS7D", 7, 14, 0)
		var e := add(b, "e", "WHM6R", 7, 8, 3)
		# enemigo muy dañado: cualquier impacto lo destruye
		for l in e.ar: e.ar[l] = 0
		for l in e["is"]: e["is"][l] = 1
		b.new_turn()
		AirSupport.setup(b, GameState.s.aero)
		ok(b.air.size() == 2, "dos cazas en b.air (semilla %d)" % seed_v)
		var c := ctl(b)
		c.end_move()
		var f: Dictionary = b.air[0]
		ok(c.air_select(f.id) and b.ui.air == f.id, "selecciona el caza")
		ok(not c.air_select(9999), "caza inexistente")
		var tgt := {"q": e.q, "r": e.r}
		ok(c.air_target(tgt) and b.extra.airFx.size() >= 2, "vista previa de la pasada (%d hexágonos)" % b.extra.airFx.size())
		var dir_a: Array = b.extra.airFx.duplicate()
		c.air_set_dir(2)
		ok(b.extra.airFx != dir_a, "cambiar la dirección cambia la vista previa")
		var lines_seen := []
		c.air_report.connect(func(l): lines_seen.append(l))
		var res_seen := []
		c.result_ready.connect(func(r, l): res_seen.append(r))
		c.auto_continue = true
		var r := await c.air_go()
		ok(r.ok and f.passes == 1 and f.used == b.turn, "la pasada se ejecuta y consume la salida")
		ok(lines_seen.size() == 1 and lines_seen[0].size() >= 3, "informe de la pasada con líneas")
		if f.gone:
			ok(true, "(el caza fue derribado por el antiaéreo con la semilla %d)" % seed_v)
			c.free()
			continue
		ok(not e.dead == false or not Battle.is_alive(e), "el enemigo queda destruido")
		ok(b.over == "win", "victoria por la pasada (over=%s)" % b.over)
		ok(res_seen.size() == 1 and res_seen[0] == "win" and b.reported, "se abre el informe final")
		ok(c.air_open == false, "informe aéreo cerrado")
		ok(AirSupport.can_strike(b, f) == false, "el mismo caza no repite en el turno")
		c.free()
		break
	# desgaste/coste al terminar
	fresh_hangar(2)
	var cb0: int = GameState.s.cb
	var b2 := arena()
	add(b2, "p", "AS7D", 7, 14, 0)
	add(b2, "e", "WHM6R", 7, 8, 3)
	AirSupport.setup(b2, GameState.s.aero)
	b2.air[0].kills = 2; b2.air[0].si = b2.air[0].si - 1
	b2.air[1].gone = true
	var lines: Array = []
	AirSupport.after(b2, lines)
	ok(GameState.s.cb < cb0, "las salidas cuestan dinero (%d)" % (cb0 - GameState.s.cb))
	ok(GameState.s.aero.size() <= 2 and lines.size() >= 3, "informe de desgaste y pérdidas")
	ok(GameState.s.aero.size() == 1, "el caza derribado sale del hangar")
	# Hook battle:started
	fresh_hangar(2)
	AirSupport.deployed = []
	AirSupport.toggle_deploy(100)
	var b3 := arena()
	AirSupport.on_started(b3)
	ok(b3.air.size() == 1 and AirSupport.deployed.is_empty(), "battle:started recoge los cazas elegidos")

func test_reports() -> void:
	sec("-- informe de tiradas y resultado --")
	Rng.seed_with(31)
	GameState.new_empty()
	var b := arena()
	var a := add(b, "p", "AS7D", 7, 8, 0)
	var e := add(b, "e", "WHM6R", 7, 5, 3)
	b.new_turn()
	var c := ctl(b)
	c.auto_continue = false
	var rep_n := [0]
	c.report_ready.connect(func(ev, over): rep_n[0] += 1)
	c.begin()
	ok(c.report_open and rep_n[0] == 1, "al empezar se muestra la iniciativa")
	ok(c.last_ev.any(func(x): return x.k == "init"), "el informe contiene la tirada de iniciativa")
	ok(not c.pick(a.id), "con el informe abierto se ignora la entrada")
	c.continue_report()
	ok(not c.report_open and c.pick(a.id), "tras continuar se puede jugar")
	c.end_move()
	c.pick(a.id); c.set_target(e.id); c.declare()
	await c.resolve_fire()
	ok(c.report_open, "resolver fuego abre el informe de tiradas")
	ok(c.last_ev.any(func(x): return x.k == "atk"), "hay eventos de ataque con dados")
	c.continue_report()
	# fin de combate: abandono
	var over_seen := []
	c.result_ready.connect(func(r, l): over_seen.append(r))
	c.abandon()
	if c.report_open: c.continue_report()
	ok(b.over == "retreat" and over_seen == ["retreat"] and b.reported, "abandonar da el informe de retirada")
	var fin := []
	c.finished.connect(func(): fin.append(1))
	c.finish()
	ok(c.closed and fin.size() == 1 and GameState.battle == null, "finish() cierra el combate")
	c.free()

func test_view() -> void:
	sec("-- vista 3D, HUD y animaciones --")
	Rng.seed_with(2024)
	GameState.new_empty()
	var b := Battle.skirmish(["AS7D", "WHM6R"], ["TDR5S", {"k": "SCRP", "kind": "veh"}, {"k": RulesData.infs.keys()[0], "kind": "inf"}], {"quick": false, "biome": "des"})
	var scr := BattleScreen.create(b, {"fast": true, "go_hub": false})
	add_child(scr)
	await get_tree().process_frame
	await get_tree().process_frame
	ok(scr.view != null and scr.hud != null and scr.ctl != null, "pantalla de combate montada (vista, HUD, controlador)")
	var v: BattleView = scr.view
	ok(v.map3d != null and v.map3d.heights.size() == b.map.W * b.map.H, "terreno 3D con una casilla por hexágono (%d)" % v.map3d.heights.size())
	ok(v.nodes.size() == b.units.size(), "un nodo 3D por unidad (%d)" % v.nodes.size())
	var all_ok := true
	for u in b.units:
		var n: BattleUnit3D = v.nodes[u.id]
		var want := Hex.to_world(Vector2i(u.q, u.r))
		if absf(n.position.x - want.x) > 0.01 or absf(n.position.z - want.z) > 0.01: all_ok = false
	ok(all_ok, "las unidades están sobre su hexágono")
	ok(v.nodes[b.units[0].id].rig is MechRig and v.nodes[b.units[2].id].rig != null, "mech con MechRig y vehículo con modelo propio")
	var rep_open: bool = scr.ctl.report_open
	ok(rep_open and scr.hud.modals.size() >= 1, "informe de iniciativa abierto como modal")
	scr.ctl.continue_report()
	var g0 := 0
	while scr.ctl.busy and g0 < 400:
		await get_tree().process_frame; g0 += 1
	for m in scr.hud.modals.duplicate(): m.queue_free()
	scr.hud.modals.clear()
	await get_tree().process_frame
	var txt := UIK.all_text(scr.hud)
	ok(txt.contains("Tu lanza") and txt.contains("Enemigos"), "lista de unidades en el HUD")
	ok(txt.contains("MOVIMIENTO") and txt.contains("Terminar movimiento"), "botón de fase de movimiento")
	# selección con clic: proyectar la posición de la unidad a pantalla y usar pick_hex
	var me: Dictionary = b.units[0]
	scr.ctl.pick(me.id)
	await get_tree().process_frame
	txt = UIK.all_text(scr.hud)
	ok(txt.contains("Caminar") and txt.contains("Correr") and txt.contains("Torso"), "controles de movimiento y torso")
	ok(txt.contains("Blindaje") and txt.contains("Estructura") and txt.contains("Calor"), "hoja del mech: blindaje, estructura, calor")
	# pick_hex devuelve la casilla de una unidad
	var sp := v.world_to_screen(v.nodes[me.id].global_position + Vector3(0, 1, 0))
	var vp := v.get_viewport().get_visible_rect().size
	if sp.x >= 0 and sp.y >= 0 and sp.x < vp.x and sp.y < vp.y:
		var hh := v.pick_hex(sp)
		ok(hh.get("q") == me.q and hh.get("r") == me.r, "pick_hex por clic encuentra la casilla de la unidad")
	else:
		ok(true, "(unidad fuera del encuadre en modo sin ventana: pick_hex omitido)")
	scr.ctl.set_mode("walk")
	await get_tree().process_frame
	ok(v.overlay.get_child_count() > b.ui.reach.size(), "alcance resaltado con flechas y costes (%d nodos)" % v.overlay.get_child_count())
	var dest: Dictionary = {}
	for k in b.ui.reach:
		if b.ui.reach[k].c >= 2 and b.unit_at(b.ui.reach[k].q, b.ui.reach[k].r) == null: dest = b.ui.reach[k]
	var q0: int = me.q
	scr.ctl.tap_hex({"q": dest.q, "r": dest.r})
	ok(scr.ctl.busy, "animación de movimiento en curso")
	var guard := 0
	while scr.ctl.busy and guard < 400:
		await get_tree().process_frame; guard += 1
	ok(not scr.ctl.busy and v.nodes[me.id].position.distance_to(Hex.to_world(Vector2i(dest.q, dest.r), v.map3d.top(dest.q, dest.r))) < 0.05, "la unidad acaba sobre el destino tras la animación")
	# fuego con animación
	scr.ctl.end_move()
	guard = 0
	while scr.ctl.busy and guard < 400:
		await get_tree().process_frame; guard += 1
	ok(b.phase == "fire", "fase de fuego")
	var enemy: Dictionary = b.units.filter(func(u): return u.side == "e")[0]
	# acercar al enemigo para tener solución de tiro
	enemy.q = me.q; enemy.r = me.r - 4
	scr.ctl.pick(me.id)
	scr.ctl.set_target(enemy.id)
	await get_tree().process_frame
	txt = UIK.all_text(scr.hud)
	ok(txt.contains("Fijar fuego") and txt.contains("Calor previsto"), "panel de fuego con calor previsto")
	ok(txt.contains("Artillero"), "modificadores desglosados visibles (Artillero)")
	scr.ctl.declare()
	scr.ctl.resolve_fire()
	guard = 0
	while scr.ctl.busy and guard < 600:
		await get_tree().process_frame; guard += 1
	ok(not scr.ctl.busy, "animación de disparos terminada")
	ok(scr.ctl.report_open and not scr.hud.modals.is_empty(), "informe de tiradas del fuego como modal")
	scr.ctl.continue_report()
	await get_tree().process_frame
	# apoyo aéreo en la vista
	scr.queue_free()
	await get_tree().process_frame

func test_report_builder() -> void:
	sec("-- informe de tiradas: tarjetas --")
	var ev := [
		{"k": "sec", "t": "Fase de fuego · turno 1"},
		{"k": "init", "turn": 1, "tries": [[[3, 4], [3, 4]], [[2, 3], [5, 6]]], "first": "p", "bonus": 1},
		{"k": "atk", "a": "Atlas", "as": "p", "t": "Thunderbolt", "ts": "e", "w": "Láser mediano", "wl": "RA", "need": 7, "parts": [["Artillero", 4], ["Alcance", 2], ["Calor", 1]], "dice": [4, 3], "roll": 7, "hit": true},
		{"k": "cl", "w": "LRM 10", "size": 10, "dice": [3, 4], "roll": 7, "n": 6},
		{"k": "loc", "side": "front", "dice": [3, 4], "roll": 7, "loc": "CT", "rear": false, "dmg": 5, "u": "Thunderbolt", "us": "e", "note": "blindaje 10→5 · estructura 8→8"},
		{"k": "crit", "n": "Thunderbolt", "side": "e", "loc": "LA", "dice": [5, 5], "roll": 10},
		{"k": "chk", "n": "Atlas", "side": "p", "title": "Pilotaje", "need": 6, "dice": [4, 5], "roll": 9, "ok": true, "okT": "se mantiene en pie", "failT": "cae"},
		{"k": "loc1", "table": "Patada", "die": 3, "loc": "RL", "dmg": 8, "u": "Wolverine", "us": "e"},
		{"k": "vloc", "side": "front", "dice": [4, 4], "roll": 8, "loc": "F", "dmg": 5, "u": "Scorpion", "us": "e", "note": "blindaje 20→15"},
		{"k": "iloc", "u": "Pelotón", "us": "e", "kills": 3, "dmg": 5, "ap": true, "cover": false, "left": 20, "n0": 23},
		{"k": "bloc", "n": "Edificio", "dmg": 20, "c0": 20, "c1": 0, "max": 20},
		{"k": "bcol", "dmg": 5},
		{"k": "heat", "rows": [{"side": "p", "n": "Atlas", "h0": 3, "gen": 12, "dis": 10, "h1": 5}]},
		{"k": "txt", "t": "Atlas dispara."}]
	var c := BattleReport.build(ev, false)
	add_child(c)
	var t := UIK.all_text(c)
	ok(t.contains("Iniciativa · turno 1") and t.contains("Tú") and t.contains("empate"), "tarjeta de iniciativa con dados de ambos bandos")
	ok(t.contains("IMPACTO"), "ataque con insignia IMPACTO")
	var dice := c.find_children("*", "Control", true, false).filter(func(n): return n.get_script() != null and n.has_method("setup") and n is Control and "shown" in n)
	ok(dice.size() >= 10, "dados dibujados (%d)" % dice.size())
	ok(t.contains("Tabla de misiles") and t.contains("Tabla de impactos") and t.contains("Tabla de críticos"), "tablas de misiles, impactos y críticos")
	ok(t.contains("patada") and t.contains("DERRUMBE") and t.contains("baja"), "patada, edificio e infantería")
	ok(t.contains("Calor") and t.contains("Atlas dispara."), "calor y texto")
	var rt: Array = c.find_children("*", "RichTextLabel", true, false)
	var has_table := false
	for r in rt:
		if (r as RichTextLabel).text.begins_with("[table"): has_table = true
	ok(has_table, "tablas 2d6 con la casilla de la tirada resaltada")
	c.queue_free()

func test_register() -> void:
	sec("-- registro del módulo --")
	Hooks.clear_all()
	BattleRegister.install(); BattleRegister.install()
	ok(Hooks._h.get("ui:start_battle", []).size() == 1 and Hooks._h.get("battle:air_after", []).size() == 1 and Hooks._h.get("battle:started", []).size() == 1, "install() es idempotente y enlaza 3 hooks")
