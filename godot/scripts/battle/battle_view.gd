class_name BattleView
extends Node3D
## Vista 3D del combate: entorno, luz, cámara orbital, terreno (BattleMap3D), unidades (BattleUnit3D), superposiciones (alcance, arco de fuego, líneas de
## fuego, objetivo, pasadas aéreas) y animaciones (movimiento, disparos, impactos, caída, muerte, físicos, pasadas aéreas).
## Se conecta a un BattleController: `bind(ctl)`; el controlador llama a refresh() y a `await play(plan)`.
## Clic izquierdo = tap_hex del controlador (unidades o terreno); botón derecho gira, central desplaza, rueda acerca (OrbitCamera).

var ctl: BattleController
var b: Battle
var map3d: BattleMap3D
var cam: OrbitCamera
var sun: DirectionalLight3D
var units_root: Node3D
var overlay: Node3D
var fx_root: Node3D
var nodes := {}                  ## id -> BattleUnit3D
var playing := false
var fast := false                ## true: animaciones casi instantáneas (pruebas)
var interactive := true
var hover_ring: MeshInstance3D
var _hex_mesh_cache := {}
var _mats := {}
var _wname_to_key := {}
var _last_map_key := ""

signal clicked_hex(h: Dictionary)

func _ready() -> void:
	_setup_environment()
	units_root = Node3D.new(); units_root.name = "Units"; add_child(units_root)
	overlay = Node3D.new(); overlay.name = "Overlay"; add_child(overlay)
	fx_root = Node3D.new(); fx_root.name = "Fx"; add_child(fx_root)
	cam = OrbitCamera.new(); cam.name = "Camera"; add_child(cam); cam.current = true
	for k in RulesData.wpn: _wname_to_key[RulesData.wpn[k].n] = k
	set_process(true)

func _setup_environment() -> void:
	var env := Environment.new()
	env.background_mode = Environment.BG_SKY
	var sky := Sky.new(); var psm := ProceduralSkyMaterial.new()
	psm.sky_top_color = Color("#3d6ea8"); psm.sky_horizon_color = Color("#bcd0e4"); psm.ground_horizon_color = Color("#8e9aa4"); psm.ground_bottom_color = Color("#252b33")
	sky.sky_material = psm; env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_SKY; env.ambient_light_energy = 0.42
	env.tonemap_mode = Environment.TONE_MAPPER_ACES; env.tonemap_exposure = 0.9
	var compat := RenderingServer.get_current_rendering_method() == "gl_compatibility"
	if not compat:
		env.ssao_enabled = true; env.ssao_radius = 1.2; env.ssao_intensity = 1.8
		env.glow_enabled = true; env.glow_intensity = 0.5; env.glow_hdr_threshold = 1.1
	env.fog_enabled = true; env.fog_density = 0.004; env.fog_light_color = Color("#c3d3e2")
	env.adjustment_enabled = true; env.adjustment_saturation = 1.08; env.adjustment_contrast = 1.05
	var we := WorldEnvironment.new(); we.environment = env; we.name = "WorldEnvironment"; add_child(we)
	sun = DirectionalLight3D.new(); sun.name = "Sun"; sun.rotation_degrees = Vector3(-52, -32, 0)
	sun.light_energy = 0.85; sun.shadow_enabled = true; sun.directional_shadow_max_distance = 70.0
	if not compat:
		sun.directional_shadow_mode = DirectionalLight3D.SHADOW_PARALLEL_4_SPLITS; sun.shadow_blur = 1.2
	add_child(sun)

func bind(c: BattleController) -> void:
	ctl = c; b = c.b; c.view = self
	rebuild_map()
	for u in b.units: _ensure_node(u)
	fit_camera()
	sync_units()
	refresh_overlay()

func rebuild_map() -> void:
	if map3d != null: map3d.queue_free()
	map3d = BattleMap3D.new(); map3d.name = "Map"; add_child(map3d); move_child(map3d, 0)
	map3d.build(b.map)

func fit_camera() -> void:
	var ps: Array = b.units.filter(func(u): return u.side == "p")
	var c := map3d.center
	if not ps.is_empty():
		c = Vector3.ZERO
		for u in ps: c += Hex.to_world(Vector2i(u.q, u.r))
		c /= ps.size()
	cam.target = Vector3(c.x, 0.4, c.z)
	cam.dist = clampf(maxf(map3d.extent.x, map3d.extent.z) * 0.62, 12.0, 38.0)
	cam.pitch = deg_to_rad(54.0); cam.yaw = deg_to_rad(0.0)
	cam._apply()

func focus_unit(u: Dictionary) -> void:
	var p := Hex.to_world(Vector2i(u.q, u.r))
	focus_point(Vector3(p.x, 0.4, p.z))

func focus_point(p: Vector3) -> void:
	if not is_inside_tree(): cam.target = p; return
	var tw := create_tween(); tw.tween_property(cam, "target", p, 0.35).set_trans(Tween.TRANS_SINE)
	tw.parallel().tween_method(func(_v): cam._apply(), 0.0, 1.0, 0.35)

func zoom(f: float) -> void:
	cam.dist *= f; cam._apply()

func rotate_cam(rad: float) -> void:
	cam.yaw += rad; cam._apply()

func _process(delta: float) -> void:
	if cam == null or not interactive: return
	var mv := Vector2.ZERO
	if Input.is_key_pressed(KEY_A) or Input.is_key_pressed(KEY_LEFT): mv.x -= 1
	if Input.is_key_pressed(KEY_D) or Input.is_key_pressed(KEY_RIGHT): mv.x += 1
	if Input.is_key_pressed(KEY_W) or Input.is_key_pressed(KEY_UP): mv.y -= 1
	if Input.is_key_pressed(KEY_S) or Input.is_key_pressed(KEY_DOWN): mv.y += 1
	if mv != Vector2.ZERO:
		var right := cam.global_transform.basis.x; right.y = 0
		var fwd := -cam.global_transform.basis.z; fwd.y = 0
		cam.target += (right.normalized() * mv.x + fwd.normalized() * -mv.y) * delta * cam.dist * 0.7
		cam._apply()

## ---------- unidades ----------
func _ensure_node(u: Dictionary) -> BattleUnit3D:
	if nodes.has(u.id): return nodes[u.id]
	var n := BattleUnit3D.new(); n.name = "U%s" % str(u.id)
	units_root.add_child(n)
	n.setup(u, b)
	nodes[u.id] = n
	return n

func unit_pos(u: Dictionary) -> Vector3:
	return map3d.hex_pos(u.q, u.r)

## coloca todas las unidades en su estado lógico (sin animar)
func sync_units() -> void:
	var sel: Variant = b.ui.get("sel"); var tgt: Variant = b.ui.get("tgt")
	for u in b.units:
		var n := _ensure_node(u)
		if u.retired and not u.dead:
			n.visible = false
			continue
		n.visible = true
		n.place(unit_pos(u), u.f, int(u.get("tw", 0)), 0.55 if (u.moved == "jump" and not u.dead and Battle.kind_of(u) == "" and false) else 0.0)
		if n.rig is MechRig:
			var r := n.rig as MechRig
			if u.dead: n.set_wreck()
			elif u.prone and r.state == "stand": r.fall(true)
			elif not u.prone and r.state == "fallen": r.stand_up()
		elif u.dead: n.set_wreck()
		n.apply_status(u, b, sel == u.id, tgt == u.id, b.phase == "move" and u.side == "p")
		if Battle.kind_of(u) == "veh" and n.turret != null: _aim_veh(u, n)

func _aim_veh(u: Dictionary, n: BattleUnit3D) -> void:
	for d in b.decl:
		if d.a == u.id:
			var t: Variant = b.unit_by_id(d.t)
			if t != null: n.aim_turret(Hex.to_world(Vector2i(t.q, t.r))); return

func refresh() -> void:
	if b == null: return
	for u in b.units: _ensure_node(u)
	if not playing: sync_units()
	else:
		var sel: Variant = b.ui.get("sel"); var tgt: Variant = b.ui.get("tgt")
		for u in b.units:
			if nodes.has(u.id): nodes[u.id].apply_status(u, b, sel == u.id, tgt == u.id, false)
	refresh_overlay()

## ---------- superposiciones ----------
func _hex_mesh(r: float) -> ArrayMesh:
	var key := int(r * 1000.0)
	if _hex_mesh_cache.has(key): return _hex_mesh_cache[key]
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for i in 6:
		var a := Hex.corner(i, r); var c := Hex.corner((i + 1) % 6, r)
		for v in [Vector3(0, 0, 0), Vector3(c.x, 0, c.y), Vector3(a.x, 0, a.y)]:
			st.set_normal(Vector3.UP); st.add_vertex(v)
	var m := st.commit()
	_hex_mesh_cache[key] = m
	return m

func _ring_hex_mesh(r0: float, r1: float) -> ArrayMesh:
	var key := 100000 + int(r0 * 1000.0) * 7 + int(r1 * 1000.0)
	if _hex_mesh_cache.has(key): return _hex_mesh_cache[key]
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for i in 6:
		var a0 := Hex.corner(i, r0); var a1 := Hex.corner((i + 1) % 6, r0); var b0 := Hex.corner(i, r1); var b1 := Hex.corner((i + 1) % 6, r1)
		for v in [Vector3(a0.x, 0, a0.y), Vector3(b1.x, 0, b1.y), Vector3(b0.x, 0, b0.y), Vector3(a0.x, 0, a0.y), Vector3(a1.x, 0, a1.y), Vector3(b1.x, 0, b1.y)]:
			st.set_normal(Vector3.UP); st.add_vertex(v)
	var m := st.commit()
	_hex_mesh_cache[key] = m
	return m

func _umat(c: Color) -> StandardMaterial3D:
	var k := c.to_html()
	if _mats.has(k): return _mats[k]
	var m := StandardMaterial3D.new(); m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; m.albedo_color = c; m.cull_mode = BaseMaterial3D.CULL_DISABLED
	if c.a < 1.0: m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.no_depth_test = false
	_mats[k] = m
	return m

func _flat(mesh: Mesh, c: Color, pos: Vector3, rot_y := 0.0, sc := 1.0) -> MeshInstance3D:
	var mi := MeshInstance3D.new(); mi.mesh = mesh; mi.material_override = _umat(c); mi.position = pos; mi.rotation.y = rot_y; mi.scale = Vector3(sc, 1, sc)
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	overlay.add_child(mi)
	return mi

func _line(p1: Vector3, p2: Vector3, c: Color, w := 0.045) -> void:
	var len := p1.distance_to(p2)
	if len < 0.01: return
	var cm := CylinderMesh.new(); cm.top_radius = w; cm.bottom_radius = w; cm.height = len; cm.radial_segments = 5
	var mi := MeshInstance3D.new(); mi.mesh = cm; mi.material_override = _umat(c); mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	overlay.add_child(mi)
	mi.global_position = (p1 + p2) / 2.0
	var d := (p2 - p1).normalized(); var ax := Vector3.UP.cross(d)
	if ax.length() > 0.001: mi.global_transform.basis = Basis(ax.normalized(), Vector3.UP.angle_to(d))

func _tri_arrow(pos: Vector3, f: float, c: Color, sc := 0.8) -> void:
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for v in [Vector3(0, 0, -0.5), Vector3(0.3, 0, 0.3), Vector3(-0.3, 0, 0.3)]: st.set_normal(Vector3.UP); st.add_vertex(v)
	var mi := MeshInstance3D.new(); mi.mesh = st.commit(); mi.material_override = _umat(c); mi.position = pos; mi.rotation.y = BattleUnit3D.yaw_of_f(f); mi.scale = Vector3(sc, 1, sc)
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	overlay.add_child(mi)

func _cost_label(pos: Vector3, text: String) -> void:
	var l := Label3D.new(); l.text = text; l.font_size = 64; l.outline_size = 12; l.pixel_size = 0.0042; l.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	l.no_depth_test = true; l.position = pos + Vector3(0, 0.25, 0.42); l.modulate = Color("#e4f0ff"); l.render_priority = 3
	overlay.add_child(l)

func clear_overlay() -> void:
	for c in overlay.get_children():
		overlay.remove_child(c); c.queue_free()

func refresh_overlay() -> void:
	if b == null or map3d == null: return
	clear_overlay()
	var ui := b.ui
	var hexm := _hex_mesh(0.93)
	# alcance de movimiento con costes
	if ui.get("reach") != null:
		var jump: bool = ui.get("mode") == "jump"
		for k in ui.reach:
			var s: Dictionary = ui.reach[k]
			var p := map3d.hex_pos(s.q, s.r) + Vector3(0, 0.035, 0)
			_flat(hexm, Color(0.36, 0.61, 0.88, 0.40), p)
			if not jump: _tri_arrow(p + Vector3(0, 0.01, 0), s.f, Color(1, 1, 1, 0.9), 0.55)
			if s.c > 0: _cost_label(p, str(s.c))
	# arco de fuego y anillo de la unidad seleccionada
	var su: Variant = ctl.sel_unit() if ctl != null else null
	if su != null and Battle.is_alive(su):
		var p2 := map3d.hex_pos(su.q, su.r) + Vector3(0, 0.05, 0)
		_flat(_ring_hex_mesh(0.9, 1.0), Color("#d2b25f"), p2)
		if Battle.kind_of(su) == "": _fire_arc(p2, HexRules.torso(su))
	# objetivo
	var tg: Variant = ctl.tgt_unit() if ctl != null else null
	if tg != null and not tg.dead:
		var p3 := map3d.hex_pos(tg.q, tg.r) + Vector3(0, 0.06, 0)
		_flat(_ring_hex_mesh(0.88, 1.0), Color("#ff6b5b"), p3)
		for i in 4:
			var g := i * PI / 2.0 + PI / 4.0
			var tk := _flat(_hex_mesh(0.1), Color("#ff6b5b"), p3 + Vector3(cos(g) * 1.12, 0.01, sin(g) * 1.12))
			tk.scale = Vector3(1.6, 1, 1.6)
	# líneas de fuego declaradas
	var lines: Array = b.decl if b.phase == "fire" else (b.pdecl if b.phase == "phys" else [])
	var seen := {}
	for d in lines:
		var a: Variant = b.unit_by_id(d.a); var t: Variant = b.unit_by_id(d.t)
		if a == null or t == null: continue
		var primary: bool = not seen.has(d.a); seen[d.a] = true
		var y1 := map3d.top(a.q, a.r) + 1.3; var y2 := map3d.top(t.q, t.r) + 1.2
		var p1 := Hex.to_world(Vector2i(a.q, a.r), y1); var pe := Hex.to_world(Vector2i(t.q, t.r), y2)
		_line(p1, pe, Color("#ffc857") if primary else Color("#ff8a3a"), 0.04 if primary else 0.03)
		_flat(_ring_hex_mesh(0.8, 0.9), Color("#ffc857") if primary else Color("#ff8a3a"), Hex.to_world(Vector2i(t.q, t.r), map3d.top(t.q, t.r) + 0.055))
	# pasada aérea (vista previa o resultado): hexágonos marcados + flecha de dirección
	var afx: Array = b.extra.get("airFx", [])
	for h in afx:
		if not HexRules.in_map(b.map, h.q, h.r): continue
		var p4 := map3d.hex_pos(h.q, h.r) + Vector3(0, 0.05, 0)
		_flat(hexm, Color(1.0, 0.35, 0.16, 0.45), p4)
		_flat(_ring_hex_mesh(0.88, 0.96), Color("#ff8a3a"), p4 + Vector3(0, 0.01, 0))
	var at: Variant = ui.get("airT")
	if at != null and ui.get("air") != null:
		var dir := int(ui.get("airDir", 0))
		var pc := map3d.hex_pos(at.q, at.r) + Vector3(0, 0.3, 0)
		var D: Vector2i = Hex.DIRS[dir]
		var wd := Hex.to_world(Vector2i(D.x, D.y))
		var f_dir := atan2(wd.x, wd.z)   # ángulo de guiñada del vector de vuelo
		var mi := _flat(_hex_mesh(0.4), Color("#ffffff"), pc)
		mi.rotation.y = f_dir + PI; mi.scale = Vector3(1.5, 1, 1.5)
		_line(pc - Vector3(wd.x, 0, wd.z) * 1.2, pc + Vector3(wd.x, 0, wd.z) * 1.2, Color("#ffffff"), 0.035)
	# hexágono bajo el cursor
	if hover_ring != null: pass

## ---------- entrada ----------
func _unhandled_input(e: InputEvent) -> void:
	if not interactive or b == null: return
	if e is InputEventMouseButton and e.pressed and e.button_index == MOUSE_BUTTON_LEFT:
		var h := pick_hex(e.position)
		if not h.is_empty():
			clicked_hex.emit(h)
			if ctl != null: ctl.tap_hex(h)

## hexágono (o unidad) bajo una posición de pantalla
func pick_hex(screen: Vector2) -> Dictionary:
	var from := cam.project_ray_origin(screen); var dir := cam.project_ray_normal(screen)
	var best_d := 1e9; var best: Dictionary = {}
	for u in b.units:
		if u.dead or u.retired: continue
		var n: BattleUnit3D = nodes.get(u.id)
		if n == null or not n.visible: continue
		var c := n.global_position + Vector3(0, n.height * 0.5, 0)
		var t := (c - from).dot(dir)
		if t < 0: continue
		var d := (from + dir * t).distance_to(c)
		if d < 0.85 and t < best_d:
			best_d = t; best = {"q": u.q, "r": u.r}
	if not best.is_empty(): return best
	if absf(dir.y) < 0.0001: return {}
	# intersección con el plano medio del terreno, refinada con la altura del hexágono
	var p := from + dir * ((0.15 - from.y) / dir.y)
	var hx := Hex.from_world(p)
	for i in 3:
		var y := map3d.top(hx.x, hx.y)
		p = from + dir * ((y - from.y) / dir.y)
		hx = Hex.from_world(p)
	if not HexRules.in_map(b.map, hx.x, hx.y): return {}
	return {"q": hx.x, "r": hx.y}

func world_to_screen(p: Vector3) -> Vector2:
	return cam.unproject_position(p)

func _fire_arc(pos: Vector3, tf: int) -> void:
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var a0 := deg_to_rad(-90.0 + 60.0 * tf - 60.0); var R := 9.0; var seg := 16
	for i in seg:
		var x0 := a0 + deg_to_rad(120.0) * float(i) / seg; var x1 := a0 + deg_to_rad(120.0) * float(i + 1) / seg
		for v in [Vector3.ZERO, Vector3(cos(x1) * R, 0, sin(x1) * R), Vector3(cos(x0) * R, 0, sin(x0) * R)]: st.set_normal(Vector3.UP); st.add_vertex(v)
	var mi := MeshInstance3D.new(); mi.mesh = st.commit(); mi.material_override = _umat(Color(0.82, 0.70, 0.37, 0.10)); mi.position = pos + Vector3(0, 0.01, 0)
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; overlay.add_child(mi)

## ---------- animación ----------
func _dur(t: float) -> float:
	return t * (0.03 if fast else 1.0)

func _wait(t: float) -> void:
	if not is_inside_tree(): return
	await get_tree().create_timer(_dur(t)).timeout

func _weapon_kind(wname: String) -> String:
	var base := wname.split(" (disparo")[0]
	var key: String = _wname_to_key.get(base, "")
	return MechBuilder.weapon_kind(key) if key != "" else "laser"

## ejecuta una lista de pasos de animación en orden: move, jump, turn, shot, melee, impact, fall, stand, die, retire, air
func play(plan: Array) -> void:
	if plan.is_empty() or not is_inside_tree():
		sync_units(); refresh_overlay(); return
	playing = true
	var i := 0
	while i < plan.size():
		var s: Dictionary = plan[i]
		if s.type == "shot" or s.type == "melee":
			var batch: Array = []
			while i < plan.size() and plan[i].type == s.type:
				batch.append(plan[i]); i += 1
			await _run_shots(batch, s.type == "melee")
			continue
		await _run_step(s)
		i += 1
	playing = false
	sync_units()
	refresh_overlay()

## lanza la animación sin esperar a que termine
func play_async(plan: Array) -> void:
	play(plan)

func _run_step(s: Dictionary) -> void:
	var n: BattleUnit3D = nodes.get(s.get("uid"))
	match s.type:
		"move":
			if n == null: return
			await _anim_move(n, s.path)
		"jump":
			if n == null: return
			await _anim_jump(n, s.from, s.to)
		"turn":
			if n == null: return
			var u: Variant = b.unit_by_id(s.uid)
			if u != null:
				var tw := create_tween(); tw.tween_property(n.yaw_node, "rotation:y", n.yaw_node.rotation.y + angle_difference(n.yaw_node.rotation.y, BattleUnit3D.yaw_of_f(u.f)), _dur(0.3))
				n.apply_torso(u.f, int(u.get("tw", 0)))
				await tw.finished
		"impact":
			if n == null: return
			if n.rig is MechRig: (n.rig as MechRig).hit(Vector3(randf() - 0.5, 0, randf() - 0.5).normalized(), 1.0)
			BattleFx.impact(fx_root, n.get_aim_point() + Vector3(randf() - 0.5, 0, randf() - 0.5) * 0.5, false)
			await _wait(0.18)
		"fall":
			if n == null: return
			if n.rig is MechRig: (n.rig as MechRig).fall(true)
			await _wait(0.8)
		"stand":
			if n == null: return
			if n.rig is MechRig: (n.rig as MechRig).stand_up()
			await _wait(0.8)
		"die":
			if n == null: return
			n.set_wreck()
			await _wait(0.9)
		"retire":
			if n == null: return
			var tw2 := create_tween(); tw2.tween_property(n, "scale", Vector3(0.01, 0.01, 0.01), _dur(0.5))
			await tw2.finished
			n.visible = false; n.scale = Vector3.ONE
		"air":
			await _anim_air(s)

func _anim_move(n: BattleUnit3D, path: Array) -> void:
	if path.size() < 2: return
	var r: MechRig = n.rig as MechRig
	if r != null: r.walking = true
	var rate := 0.34
	for i in range(1, path.size()):
		var a: Dictionary = path[i - 1]; var c: Dictionary = path[i]
		var p0 := map3d.hex_pos(a.q, a.r); var p1 := map3d.hex_pos(c.q, c.r)
		var tgt_yaw := BattleUnit3D.yaw_of_f(c.f)
		var tw := create_tween().set_parallel(true)
		tw.tween_property(n, "position", p1, _dur(rate)).set_trans(Tween.TRANS_LINEAR)
		tw.tween_property(n.yaw_node, "rotation:y", n.yaw_node.rotation.y + angle_difference(n.yaw_node.rotation.y, tgt_yaw), _dur(rate * 0.8))
		await tw.finished
	if r != null: r.walking = false
	var last: Dictionary = path[path.size() - 1]
	n.yaw = BattleUnit3D.yaw_of_f(last.f)

func _anim_jump(n: BattleUnit3D, from: Dictionary, to: Dictionary) -> void:
	var r: MechRig = n.rig as MechRig
	var p0 := map3d.hex_pos(from.q, from.r); var p1 := map3d.hex_pos(to.q, to.r)
	var dist := float(HexRules.hdist(from, to))
	var T := 0.5 + 0.12 * dist
	if r != null: r.set_jumping(true)
	var tw := create_tween()
	tw.tween_method(func(t: float):
		var p := p0.lerp(p1, t)
		p.y += sin(t * PI) * (1.2 + dist * 0.35)
		n.position = p, 0.0, 1.0, _dur(T)).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)
	await tw.finished
	n.position = p1
	if r != null: r.set_jumping(false)
	n.yaw_node.rotation.y += angle_difference(n.yaw_node.rotation.y, BattleUnit3D.yaw_of_f(to.f))
	await _wait(0.15)

func _run_shots(batch: Array, melee: bool) -> void:
	var gap := minf(0.2, 3.2 / maxf(1.0, batch.size()))
	var last_target: Variant = null
	for s in batch:
		var na: BattleUnit3D = nodes.get(s.a); var nt: BattleUnit3D = nodes.get(s.t)
		if na == null or nt == null: continue
		if melee:
			_melee_lunge(na, nt)
		else:
			var kind := _weapon_kind(str(s.w))
			var from := na.get_muzzle(str(s.get("wl", "")), 0)
			if na.rig is MechRig: (na.rig as MechRig).fire(str(s.get("wl", "")), kind)
			elif na.turret != null: na.aim_turret(nt.global_position)
			var to := nt.get_aim_point()
			if not s.hit: to += Vector3(0.6, 0.3, 0.3)
			BattleFx.muzzle(fx_root, from, (to - from).normalized(), kind)
			BattleFx.beam(fx_root, from, to, kind, bool(s.hit), 0.22)
			if s.hit:
				var timer := get_tree().create_timer(_dur(0.22))
				timer.timeout.connect(func():
					if is_instance_valid(nt): BattleFx.impact(fx_root, nt.get_aim_point() + Vector3(0, randf() * 0.4, 0), false)
					if is_instance_valid(nt) and nt.rig is MechRig: (nt.rig as MechRig).hit((nt.global_position - na.global_position).normalized(), 0.8))
		last_target = nt
		await _wait(gap)
	await _wait(0.35)

func _melee_lunge(na: BattleUnit3D, nt: BattleUnit3D) -> void:
	var p0 := na.position
	var dv := (nt.position - na.position); dv.y = 0
	var tw := create_tween()
	tw.tween_property(na, "position", p0 + dv * 0.35, _dur(0.12))
	tw.tween_callback(func():
		BattleFx.impact(fx_root, nt.get_aim_point(), true)
		if nt.rig is MechRig: (nt.rig as MechRig).hit(dv.normalized(), 1.6))
	tw.tween_property(na, "position", p0, _dur(0.2))

func _anim_air(s: Dictionary) -> void:
	var tp: Dictionary = s.target
	var c := map3d.hex_pos(tp.q, tp.r)
	var D: Vector2i = Hex.DIRS[((int(s.dir) % 6) + 6) % 6]
	var wd := Hex.to_world(Vector2i(D.x, D.y)).normalized()
	var from := c - wd * 16.0 + Vector3(0, 7, 0); var to := c + wd * 16.0 + Vector3(0, 7, 0)
	BattleFx.jet(fx_root, from, to, _dur(1.5))
	await _wait(0.65)
	for h in s.hexes:
		if not HexRules.in_map(b.map, h.q, h.r): continue
		BattleFx.bomb(fx_root, map3d.hex_pos(h.q, h.r) + Vector3(0, 0.2, 0))
		await _wait(0.18)
	await _wait(0.6)
