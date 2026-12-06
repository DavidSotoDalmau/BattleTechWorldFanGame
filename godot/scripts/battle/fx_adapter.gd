class_name BattleFx
extends RefCounted
## Adaptador de efectos del combate. Usa `scripts/art/vfx.gd` (clase Vfx del módulo art) si existe y tiene la función con la aridad adecuada;
## si no, usa efectos sencillos propios (trazadores, destellos, esferas de explosión y chispas) para que el combate funcione siempre.
## Todas las funciones reciben el nodo `parent` (Node3D) donde colgar el efecto, y posiciones globales.

const VFX_PATH := "res://scripts/art/vfx.gd"
static var _vfx: Variant = null
static var _checked := false
static var enabled := true       ## false en pruebas sin ventana (no crea nodos de efecto)

static func vfx() -> Variant:
	if not _checked:
		_checked = true
		if ResourceLoader.exists(VFX_PATH): _vfx = load(VFX_PATH)
	return _vfx

## llama a Vfx.<name>(args...) si existe con esa aridad; devuelve true si lo hizo
static func _call(name: String, args: Array) -> bool:
	var v: Variant = vfx()
	if v == null: return false
	for m in v.get_script_method_list():
		if m.name == name:
			var total: int = m.args.size(); var opt: int = m.default_args.size()
			if args.size() <= total and args.size() >= total - opt:
				v.callv(name, args)
				return true
	return false

static func _col(kind: String) -> Color:
	match kind:
		"ppc": return Color("#58b8ff")
		"laser": return Color("#ff4a3a")
		"gauss": return Color("#c8d4ff")
		"cannon", "mg": return Color("#ffd27a")
		"lrm", "srm": return Color("#ffb347")
	return Color("#ffd27a")

static func _unshaded(c: Color, a := 1.0) -> StandardMaterial3D:
	var m := StandardMaterial3D.new(); m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; m.albedo_color = Color(c, a)
	if a < 1.0: m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.emission_enabled = true; m.emission = c; m.emission_energy_multiplier = 2.0
	return m

static func _tmp(parent: Node3D, n: Node3D, life: float) -> void:
	parent.add_child(n)
	var t := parent.get_tree().create_timer(life)
	t.timeout.connect(func(): if is_instance_valid(n): n.queue_free())

static func muzzle(parent: Node3D, pos: Vector3, dir: Vector3, kind: String) -> void:
	if not enabled or parent == null or not parent.is_inside_tree(): return
	if _call("muzzle", [parent, pos, dir, kind]): return
	var l := OmniLight3D.new(); l.light_color = _col(kind); l.light_energy = 3.0; l.omni_range = 3.0; l.position = pos
	var s := MeshInstance3D.new(); var sm := SphereMesh.new(); sm.radius = 0.12; sm.height = 0.24; s.mesh = sm; s.material_override = _unshaded(_col(kind)); s.position = pos
	_tmp(parent, l, 0.12); _tmp(parent, s, 0.12)

## trazador de un arma desde `from` hasta `to` (hit=false: pasa de largo). Dura `dur` segundos
static func beam(parent: Node3D, from: Vector3, to: Vector3, kind: String, hit: bool, dur := 0.25) -> void:
	if not enabled or parent == null or not parent.is_inside_tree(): return
	if not hit:
		var side := (to - from).cross(Vector3.UP).normalized()
		to += side * (0.8 + randf() * 0.8) + Vector3(0, randf() * 0.8 - 0.2, 0)
	if kind in ["mg", "cannon", "gauss"] and _call("tracer", [parent, from, to, "mg" if kind == "mg" else kind, 5 if kind == "mg" else 2, dur]): return
	if kind in ["lrm", "srm"] and _call("missile", [parent, from, to, 1.0, 14.0]): return
	if kind in ["laser", "ppc"] and _call("beam", [parent, from, to, kind, dur]): return
	var len := from.distance_to(to)
	if len < 0.01: return
	if kind in ["lrm", "srm", "cannon", "mg", "gauss"]:
		# proyectil: esfera que viaja
		var s := MeshInstance3D.new(); var sm := SphereMesh.new(); sm.radius = 0.09 if kind != "lrm" else 0.07; sm.height = sm.radius * 2.0; s.mesh = sm; s.material_override = _unshaded(_col(kind))
		s.position = from; parent.add_child(s)
		var tw := parent.create_tween(); tw.tween_property(s, "position", to, dur); tw.tween_callback(s.queue_free)
		return
	var cm := CylinderMesh.new(); cm.top_radius = 0.035 if kind == "laser" else 0.06; cm.bottom_radius = cm.top_radius; cm.height = len; cm.radial_segments = 6
	var mi := MeshInstance3D.new(); mi.mesh = cm; mi.material_override = _unshaded(_col(kind), 0.9); mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	parent.add_child(mi)
	mi.global_position = (from + to) / 2.0
	var d := (to - from).normalized()
	var ax := Vector3.UP.cross(d)
	if ax.length() > 0.001: mi.global_transform.basis = Basis(ax.normalized(), Vector3.UP.angle_to(d))
	var tw2 := parent.create_tween(); tw2.tween_property(mi, "transparency", 1.0, dur); tw2.tween_callback(mi.queue_free)

static func impact(parent: Node3D, pos: Vector3, big := false) -> void:
	if not enabled or parent == null or not parent.is_inside_tree(): return
	if not big and _call("impact", [parent, pos, Vector3.UP, "armor"]): return
	if _call("explosion", [parent, pos, 0.5 if not big else 1.0]): return
	_blast(parent, pos, 0.35 if not big else 0.8, Color("#ffb040"))

static func explosion(parent: Node3D, pos: Vector3, scale := 1.0) -> void:
	if not enabled or parent == null or not parent.is_inside_tree(): return
	if _call("explosion", [parent, pos, scale]): return
	_blast(parent, pos, scale, Color("#ff7a2a"))

static func _blast(parent: Node3D, pos: Vector3, scale: float, col: Color) -> void:
	var s := MeshInstance3D.new(); var sm := SphereMesh.new(); sm.radius = 0.5; sm.height = 1.0; s.mesh = sm; s.material_override = _unshaded(col, 0.85)
	s.position = pos; s.scale = Vector3.ONE * 0.1 * scale; s.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	parent.add_child(s)
	var l := OmniLight3D.new(); l.light_color = col; l.light_energy = 4.0 * scale; l.omni_range = 4.0 * scale; l.position = pos; parent.add_child(l)
	var tw := parent.create_tween().set_parallel(true)
	tw.tween_property(s, "scale", Vector3.ONE * 1.4 * scale, 0.35).set_ease(Tween.EASE_OUT)
	tw.tween_property(s, "transparency", 1.0, 0.45)
	tw.tween_property(l, "light_energy", 0.0, 0.4)
	tw.chain().tween_callback(func(): if is_instance_valid(s): s.queue_free(); if is_instance_valid(l): l.queue_free())
	var p := CPUParticles3D.new(); p.emitting = true; p.one_shot = true; p.amount = int(14 * scale) + 6; p.lifetime = 0.6; p.explosiveness = 1.0
	p.direction = Vector3.UP; p.spread = 70.0; p.initial_velocity_min = 1.5; p.initial_velocity_max = 3.5 * maxf(0.6, scale); p.gravity = Vector3(0, -6, 0)
	var pm := SphereMesh.new(); pm.radius = 0.04; pm.height = 0.08; p.mesh = pm; p.material_override = _unshaded(Color("#ffd27a")); p.position = pos
	_tmp(parent, p, 1.0)

static func bomb(parent: Node3D, pos: Vector3) -> void:
	if not enabled or parent == null or not parent.is_inside_tree(): return
	if _call("explosion", [parent, pos, 1.8]): return
	_blast(parent, pos, 1.3, Color("#ff5a2a"))

## humo/fuego persistente de un pecio (se cuelga del nodo del pecio)
static func wreck_fire(node: Node3D) -> void:
	if not enabled or node == null or not node.is_inside_tree(): return
	if _call("smoke_on", [node]):
		_call("fire_on", [node])
		return
	var p := CPUParticles3D.new(); p.emitting = true; p.amount = 18; p.lifetime = 1.6; p.direction = Vector3.UP; p.spread = 14.0
	p.initial_velocity_min = 0.5; p.initial_velocity_max = 1.1; p.gravity = Vector3(0, 0.4, 0)
	var sm := SphereMesh.new(); sm.radius = 0.16; sm.height = 0.32; p.mesh = sm; p.material_override = _unshaded(Color("#2a2a2a"), 0.55)
	p.position = Vector3(0, 0.9, 0); node.add_child(p)
	var l := OmniLight3D.new(); l.light_color = Color("#ff7a2a"); l.light_energy = 1.2; l.omni_range = 2.5; l.position = Vector3(0, 0.6, 0); node.add_child(l)

## estela y sonido de un caza en pasada: cuerpo sencillo que cruza el mapa de `from` a `to`
static func jet(parent: Node3D, from: Vector3, to: Vector3, dur := 1.1) -> Node3D:
	if not enabled or parent == null or not parent.is_inside_tree(): return null
	var n := Node3D.new(); parent.add_child(n)
	var body := MeshInstance3D.new(); var bm := BoxMesh.new(); bm.size = Vector3(0.5, 0.12, 1.5); body.mesh = bm
	var mat := StandardMaterial3D.new(); mat.albedo_color = Color("#5b636d"); mat.metallic = 0.7; mat.roughness = 0.4; body.material_override = mat; n.add_child(body)
	var wing := MeshInstance3D.new(); var wm := BoxMesh.new(); wm.size = Vector3(2.0, 0.05, 0.6); wing.mesh = wm; wing.material_override = mat; wing.position = Vector3(0, 0, 0.2); n.add_child(wing)
	var fl := MeshInstance3D.new(); var fm := SphereMesh.new(); fm.radius = 0.12; fm.height = 0.5; fl.mesh = fm; fl.material_override = _unshaded(Color("#7cc2ff")); fl.position = Vector3(0, 0, 0.9); n.add_child(fl)
	n.position = from
	var d := to - from; d.y = 0
	if d.length() > 0.01: n.rotation.y = atan2(-d.x, -d.z)
	var tw := parent.create_tween(); tw.tween_property(n, "position", to, dur); tw.tween_callback(n.queue_free)
	return n
