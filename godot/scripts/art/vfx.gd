class_name Vfx
extends RefCounted
## Biblioteca de efectos (sin autoload): todas las funciones son static y reciben el nodo raíz donde se crean.
## Ver godot/docs/art-api.md. Todo se libera solo. Devuelven el nodo creado (o null si root no está en el árbol).
const COL := {"laser": Color("#ff3b2f"), "claser": Color("#58dcff"), "ppc": Color("#4aa8ff"), "gauss": Color("#9fd8ff"), "cannon": Color("#ffc46b"), "ac": Color("#ffc46b"), "mg": Color("#ffd98a"), "lrm": Color("#ffb060"), "srm": Color("#ffb060")}

static func _ok(root: Node) -> bool:
	return root != null and is_instance_valid(root) and root.is_inside_tree()

static func kind_color(kind: String) -> Color:
	return COL.get(kind, COL["laser"])

static func _mat(tex: String, add := true, col := Color.WHITE) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD if add else BaseMaterial3D.BLEND_MODE_MIX
	m.vertex_color_use_as_albedo = true; m.albedo_color = col
	m.albedo_texture = TexGen.particle(tex); m.billboard_mode = BaseMaterial3D.BILLBOARD_PARTICLES
	m.billboard_keep_scale = true; m.disable_receive_shadows = true
	return m

static func _ramp(cols: Array) -> Gradient:
	var g := Gradient.new()
	g.colors = PackedColorArray(cols)
	var offs := PackedFloat32Array()
	for i in cols.size(): offs.append(float(i) / maxf(1.0, cols.size() - 1))
	g.offsets = offs
	return g

## Emisor genérico de CPUParticles3D.
static func burst(root: Node, pos: Vector3, tex: String, count: int, life: float, speed: Vector2, size: Vector2, ramp: Array, dir := Vector3.UP, spread := 180.0, gravity := Vector3.ZERO, add := true, one_shot := true, damping := 0.0) -> CPUParticles3D:
	if not _ok(root): return null
	var p := CPUParticles3D.new()
	p.amount = count; p.lifetime = life; p.one_shot = one_shot; p.explosiveness = 0.95 if one_shot else 0.0
	p.emitting = false; p.direction = dir; p.spread = spread
	p.initial_velocity_min = speed.x; p.initial_velocity_max = speed.y
	p.gravity = gravity; p.damping_min = damping; p.damping_max = damping
	p.scale_amount_min = size.x; p.scale_amount_max = size.y
	p.color_ramp = _ramp(ramp)
	var q := QuadMesh.new(); q.size = Vector2(1, 1); q.material = _mat(tex, add)
	p.mesh = q; p.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	root.add_child(p); p.global_position = pos
	p.restart(); p.emitting = true
	if one_shot:
		p.finished.connect(p.queue_free)
	return p

static func light(root: Node, pos: Vector3, col: Color, energy: float, rng_m: float, life: float) -> OmniLight3D:
	if not _ok(root): return null
	var l := OmniLight3D.new(); l.light_color = col; l.light_energy = energy; l.omni_range = rng_m; l.shadow_enabled = false
	root.add_child(l); l.global_position = pos
	var tw := l.create_tween()
	tw.tween_property(l, "light_energy", 0.0, life).set_ease(Tween.EASE_OUT)
	tw.tween_callback(l.queue_free)
	return l

static func _free_after(n: Node, secs: float) -> void:
	if n == null or not n.is_inside_tree(): return
	var tw := n.create_tween(); tw.tween_interval(secs); tw.tween_callback(n.queue_free)

# ------------------------------------------------------------------ disparos
## Fogonazo de boca. kind: laser|ppc|cannon|ac|mg|gauss|lrm|srm (o clave de arma: "AC10", "CERML").
static func muzzle(root: Node, pos: Vector3, dir: Vector3, kind := "laser") -> Node3D:
	if not _ok(root): return null
	var k := _norm_kind(kind)
	var col := kind_color(k if not kind.begins_with("C") or k != "laser" else "claser")
	var d := dir.normalized() if dir.length() > 0.001 else Vector3.FORWARD
	var holder := Node3D.new(); root.add_child(holder); holder.global_position = pos
	var sz: float = {"laser": 0.12, "ppc": 0.25, "cannon": 0.3, "mg": 0.1, "gauss": 0.3, "lrm": 0.2, "srm": 0.16}.get(k, 0.15)
	burst(holder, pos, "flare", 1, 0.12, Vector2(0, 0), Vector2(sz * 3.0, sz * 3.5), [Color(col.r, col.g, col.b, 1.0), Color(col.r, col.g, col.b, 0.0)], Vector3.UP, 0.0)
	if k == "cannon" or k == "gauss" or k == "lrm" or k == "srm":
		burst(holder, pos, "puff", 6, 0.6, Vector2(0.3, 1.2), Vector2(sz * 1.5, sz * 3.0), [Color(0.9, 0.85, 0.7, 0.55), Color(0.4, 0.4, 0.4, 0.0)], d, 25.0, Vector3(0, 0.3, 0), false)
		burst(holder, pos, "spark", 8, 0.25, Vector2(2.0, 5.0), Vector2(sz * 0.4, sz * 0.8), [Color(1, 0.8, 0.4, 1), Color(1, 0.3, 0.1, 0)], d, 20.0)
	light(root, pos, col, 2.2 if k != "mg" else 1.2, 2.5, 0.12)
	_free_after(holder, 1.0)
	return holder

static func _norm_kind(kind: String) -> String:
	match kind:
		"laser", "ppc", "cannon", "mg", "gauss", "lrm", "srm": return kind
		"ac": return "cannon"
		"claser": return "laser"
	if GameData.weapons.has(kind) or kind.length() > 0:
		return MechBuilder.weapon_kind(kind)
	return "laser"

## Rayo láser/PPC con núcleo brillante, halo y luz. Dura `life` segundos. Devuelve el nodo.
static func beam(root: Node, from: Vector3, to: Vector3, kind := "laser", life := 0.22, width := 0.05) -> Node3D:
	if not _ok(root): return null
	var k := _norm_kind(kind)
	var col := kind_color("claser" if (kind.begins_with("CER") or kind.begins_with("CMP")) else k)
	var holder := Node3D.new(); holder.name = "Beam"; root.add_child(holder)
	var len := from.distance_to(to)
	if len < 0.001: holder.queue_free(); return null
	var mid := (from + to) * 0.5
	holder.global_transform = Geo.xf_look(mid, to).orthonormalized()
	var w := width * (2.0 if k == "ppc" else 1.0)
	var core := MeshInstance3D.new(); var cm := CylinderMesh.new(); cm.top_radius = w * 0.35; cm.bottom_radius = w * 0.35; cm.height = len; cm.radial_segments = 6
	core.mesh = cm; core.rotation_degrees = Vector3(90, 0, 0)
	core.material_override = ArtMats.glow(Color(1, 1, 1, 1).lerp(col, 0.4), null, 1.0)
	var halo := MeshInstance3D.new(); var hm := CylinderMesh.new(); hm.top_radius = w; hm.bottom_radius = w; hm.height = len; hm.radial_segments = 8
	halo.mesh = hm; halo.rotation_degrees = Vector3(90, 0, 0); halo.material_override = ArtMats.glow(Color(col.r, col.g, col.b, 0.7), null, 2.0)
	for n in [core, halo]: (n as GeometryInstance3D).cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; holder.add_child(n)
	if k == "ppc":
		var arc := MeshInstance3D.new(); var am := CylinderMesh.new(); am.top_radius = w * 2.2; am.bottom_radius = w * 2.2; am.height = len; am.radial_segments = 6
		arc.mesh = am; arc.rotation_degrees = Vector3(90, 0, 0); arc.material_override = ArtMats.glow(Color(col.r, col.g, col.b, 0.18), null, 1.4); arc.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		holder.add_child(arc)
	light(root, to, col, 1.8, 2.0, life)
	impact(root, to, (from - to).normalized(), "energy")
	var tw := holder.create_tween()
	tw.tween_property(holder, "scale", Vector3(0.15, 0.15, 1.0), life).set_ease(Tween.EASE_IN)
	tw.tween_callback(holder.queue_free)
	return holder

## Trazador de AC/ametralladora: ráfaga de balas luminosas de a hasta b. shots = nº de balas.
static func tracer(root: Node, from: Vector3, to: Vector3, kind := "mg", shots := 6, dur := 0.3) -> Node3D:
	if not _ok(root): return null
	var holder := Node3D.new(); holder.name = "Tracer"; root.add_child(holder)
	var col := kind_color(_norm_kind(kind))
	var d := (to - from)
	var len := d.length()
	if len < 0.001: holder.queue_free(); return null
	var step_t := dur / maxi(1, shots)
	var fly := minf(0.18, len / 30.0 + 0.04)
	for i in shots:
		var m := MeshInstance3D.new(); var cm := CylinderMesh.new(); cm.top_radius = 0.012; cm.bottom_radius = 0.012; cm.height = 0.22; cm.radial_segments = 4
		m.mesh = cm; m.material_override = ArtMats.glow(col, null, 3.0); m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; m.visible = false
		holder.add_child(m)
		m.global_transform = Geo.xf_look(from, to)
		m.rotation_degrees.x += 90.0 * 0.0
		var jitter := Vector3(randf_range(-1, 1), randf_range(-1, 1), randf_range(-1, 1)) * 0.04
		var tw := m.create_tween(); tw.tween_interval(i * step_t); tw.tween_callback(func(): m.visible = true; m.global_position = from)
		tw.tween_property(m, "global_position", to + jitter, fly)
		tw.tween_callback(func(): impact(root, to + jitter, -d.normalized(), "armor" if kind != "mg" else "mg"); m.queue_free())
	holder.global_transform = Transform3D()
	_free_after(holder, dur + fly + 0.5)
	return holder

## Misil con estela de humo, siguiendo una curva de a a b. Llama a on_hit() al impactar (opcional).
static func missile(root: Node, from: Vector3, to: Vector3, arc := 1.0, speed := 14.0, on_hit := Callable()) -> Node3D:
	if not _ok(root): return null
	var m := Node3D.new(); m.name = "Missile"; root.add_child(m); m.global_position = from
	var body := MeshInstance3D.new(); var cm := CylinderMesh.new(); cm.top_radius = 0.0; cm.bottom_radius = 0.025; cm.height = 0.14; cm.radial_segments = 6
	body.mesh = cm; body.rotation_degrees = Vector3(-90, 0, 0); body.material_override = ArtMats.plain(Color(0.7, 0.68, 0.6), 0.5, 0.6); m.add_child(body)
	var flame := burst(m, from, "dot", 24, 0.3, Vector2(0.0, 0.1), Vector2(0.12, 0.2), [Color(1, 0.8, 0.4, 1), Color(1, 0.3, 0.1, 0.4), Color(0.5, 0.5, 0.5, 0.0)], Vector3.UP, 5.0, Vector3.ZERO, true, false)
	var smoke := burst(m, from, "smoke", 30, 1.2, Vector2(0.0, 0.1), Vector2(0.18, 0.38), [Color(0.8, 0.8, 0.8, 0.5), Color(0.5, 0.5, 0.5, 0.0)], Vector3.UP, 10.0, Vector3(0, 0.1, 0), false, false)
	for pp in [flame, smoke]:
		if pp != null: (pp as CPUParticles3D).local_coords = false
	var dur := maxf(0.25, from.distance_to(to) / speed)
	var tw := m.create_tween()
	var ctrl := (from + to) * 0.5 + Vector3(0, from.distance_to(to) * 0.25 * arc + 0.3, 0) + Vector3(randf_range(-1, 1), 0, randf_range(-1, 1)) * 0.2
	var step := func(t: float) -> void:
		var a := from.lerp(ctrl, t); var b := ctrl.lerp(to, t); var p := a.lerp(b, t)
		var prev := m.global_position
		m.global_position = p
		if prev.distance_to(p) > 0.001: m.global_transform = Geo.xf_look(p, p + (p - prev)).orthonormalized()
	tw.tween_method(step, 0.0, 1.0, dur)
	tw.tween_callback(func():
		explosion(root, to, 0.5)
		if on_hit.is_valid(): on_hit.call()
		smoke.emitting = false; flame.emitting = false; body.visible = false)
	tw.tween_interval(1.4); tw.tween_callback(m.queue_free)
	return m

# ------------------------------------------------------------------ impactos y explosiones
## kind: armor|energy|mg|ground|structure. normal = hacia fuera de la superficie.
static func impact(root: Node, pos: Vector3, normal := Vector3.UP, kind := "armor") -> Node3D:
	if not _ok(root): return null
	var n := normal.normalized() if normal.length() > 0.001 else Vector3.UP
	var h := Node3D.new(); root.add_child(h); h.global_position = pos
	match kind:
		"energy":
			burst(h, pos, "dot", 5, 0.25, Vector2(0.5, 1.6), Vector2(0.06, 0.12), [Color(1, 0.9, 0.7, 1), Color(1, 0.4, 0.1, 0)], n, 50.0, Vector3(0, -2, 0))
			burst(h, pos, "flare", 1, 0.15, Vector2(0, 0), Vector2(0.35, 0.4), [Color(1, 0.8, 0.6, 0.9), Color(1, 0.3, 0.1, 0)], n, 0.0)
		"mg":
			burst(h, pos, "spark", 3, 0.2, Vector2(1.0, 2.5), Vector2(0.05, 0.1), [Color(1, 0.85, 0.5, 1), Color(1, 0.3, 0.1, 0)], n, 40.0, Vector3(0, -4, 0))
		"ground":
			burst(h, pos, "puff", 6, 0.8, Vector2(0.5, 1.4), Vector2(0.25, 0.5), [Color(0.55, 0.5, 0.42, 0.6), Color(0.5, 0.45, 0.4, 0)], n, 40.0, Vector3(0, 0.2, 0), false)
		_:
			burst(h, pos, "spark", 10, 0.45, Vector2(2.0, 5.5), Vector2(0.06, 0.14), [Color(1, 0.9, 0.5, 1), Color(1, 0.4, 0.1, 0.8), Color(0.3, 0.1, 0.0, 0)], n, 55.0, Vector3(0, -7, 0))
			burst(h, pos, "flare", 1, 0.18, Vector2(0, 0), Vector2(0.5, 0.6), [Color(1, 0.85, 0.5, 1), Color(1, 0.4, 0.1, 0)], n, 0.0)
			burst(h, pos, "puff", 3, 0.7, Vector2(0.2, 0.7), Vector2(0.2, 0.35), [Color(0.3, 0.3, 0.3, 0.5), Color(0.2, 0.2, 0.2, 0)], n, 30.0, Vector3(0, 0.4, 0), false)
			light(root, pos, Color(1, 0.6, 0.3), 1.4, 1.8, 0.15)
	_free_after(h, 1.5)
	return h

static func sparks(root: Node, pos: Vector3, size := 1.0) -> Node3D:
	if not _ok(root): return null
	return burst(root, pos, "spark", int(14 * size), 0.7, Vector2(1.5, 5.0) * size, Vector2(0.06, 0.14) * size, [Color(1, 0.95, 0.6, 1), Color(1, 0.5, 0.15, 0.9), Color(0.4, 0.1, 0, 0)], Vector3.UP, 180.0, Vector3(0, -6, 0))

static func smoke_puff(root: Node, pos: Vector3, size := 1.0) -> Node3D:
	return burst(root, pos, "smoke", int(8 * size) + 2, 2.2, Vector2(0.3, 0.9), Vector2(0.4, 0.9) * size, [Color(0.25, 0.25, 0.25, 0.6), Color(0.35, 0.35, 0.35, 0.35), Color(0.4, 0.4, 0.4, 0)], Vector3.UP, 30.0, Vector3(0, 0.5, 0), false)

## Explosión: bola de fuego, onda, chispas, humo y luz. size ~ 1 (mech) .. 3 (DropShip).
static func explosion(root: Node, pos: Vector3, size := 1.0) -> Node3D:
	if not _ok(root): return null
	var h := Node3D.new(); h.name = "Explosion"; root.add_child(h); h.global_position = pos
	burst(h, pos, "puff", int(14 * size) + 4, 0.8 + 0.2 * size, Vector2(0.5, 2.5) * size, Vector2(0.5, 1.2) * size, [Color(1, 0.95, 0.7, 1), Color(1, 0.55, 0.15, 0.9), Color(0.25, 0.1, 0.05, 0.5), Color(0.1, 0.1, 0.1, 0)], Vector3.UP, 180.0, Vector3(0, 1.2, 0))
	burst(h, pos, "flare", 1, 0.25, Vector2(0, 0), Vector2(2.5, 3.0) * size, [Color(1, 0.9, 0.6, 1), Color(1, 0.4, 0.1, 0)], Vector3.UP, 0.0)
	burst(h, pos, "ring", 1, 0.5, Vector2(0, 0), Vector2(1.5, 2.0) * size, [Color(1, 0.8, 0.5, 0.8), Color(1, 0.4, 0.1, 0)], Vector3.UP, 0.0)
	burst(h, pos, "spark", int(24 * size) + 6, 1.0, Vector2(2.0, 8.0) * size, Vector2(0.06, 0.16), [Color(1, 0.95, 0.6, 1), Color(1, 0.5, 0.1, 0.9), Color(0.3, 0.1, 0, 0)], Vector3.UP, 180.0, Vector3(0, -7, 0))
	burst(h, pos, "smoke", int(10 * size) + 3, 3.0, Vector2(0.5, 1.8) * size, Vector2(0.8, 1.6) * size, [Color(0.2, 0.2, 0.2, 0.65), Color(0.28, 0.28, 0.28, 0.4), Color(0.3, 0.3, 0.3, 0)], Vector3.UP, 60.0, Vector3(0, 0.8, 0), false)
	light(root, pos, Color(1, 0.6, 0.25), 6.0 * minf(size, 3.0), 5.0 * size, 0.6)
	_free_after(h, 4.0)
	return h

## Cráter y quemadura en el suelo (decal en forma de disco).
static func crater(root: Node, pos: Vector3, size := 1.0) -> Node3D:
	if not _ok(root): return null
	var m := MeshInstance3D.new(); var c := CylinderMesh.new(); c.top_radius = 0.45 * size; c.bottom_radius = 0.55 * size; c.height = 0.01; c.radial_segments = 16
	m.mesh = c; m.material_override = ArtMats.plain(Color(0.04, 0.035, 0.03), 1.0)
	m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	root.add_child(m); m.global_position = pos + Vector3(0, 0.012, 0)
	var rim := MeshInstance3D.new(); var t := TorusMesh.new(); t.inner_radius = 0.42 * size; t.outer_radius = 0.58 * size; t.rings = 12; t.ring_segments = 6
	rim.mesh = t; rim.scale = Vector3(1, 0.18, 1); rim.material_override = ArtMats.plain(Color(0.18, 0.15, 0.12), 1.0); m.add_child(rim)
	return m

# ------------------------------------------------------------------ persistentes (se cuelgan de un nodo)
static func smoke_on(node: Node3D) -> CPUParticles3D:
	if node == null or not node.is_inside_tree(): return null
	var p := burst(node, node.global_position + Vector3(0, 0.15, 0), "smoke", 40, 3.0, Vector2(0.25, 0.5), Vector2(0.25, 0.6), [Color(0.12, 0.12, 0.12, 0.7), Color(0.3, 0.3, 0.3, 0.4), Color(0.4, 0.4, 0.4, 0)], Vector3.UP, 12.0, Vector3(0.15, 0.4, 0), false, false)
	if p != null: p.local_coords = false; p.name = "SmokeFx"
	return p

static func fire_on(node: Node3D) -> CPUParticles3D:
	if node == null or not node.is_inside_tree(): return null
	var p := burst(node, node.global_position + Vector3(0, 0.1, 0), "puff", 22, 0.9, Vector2(0.2, 0.5), Vector2(0.2, 0.4), [Color(1, 0.9, 0.5, 0.9), Color(1, 0.45, 0.1, 0.8), Color(0.3, 0.1, 0.05, 0)], Vector3.UP, 15.0, Vector3(0, 0.9, 0), true, false)
	if p != null:
		p.local_coords = false; p.name = "FireFx"
		var l := OmniLight3D.new(); l.light_color = Color(1, 0.55, 0.2); l.light_energy = 1.2; l.omni_range = 2.5; l.position = Vector3(0, 0.1, 0); p.add_child(l)
	return p

## Polvo de paso. mass en toneladas.
static func footstep(root: Node, pos: Vector3, mass := 50.0) -> Node3D:
	var s := clampf(mass / 60.0, 0.4, 1.8)
	return burst(root, pos + Vector3(0, 0.03, 0), "puff", 5, 0.9, Vector2(0.2, 0.7) * s, Vector2(0.15, 0.3) * s, [Color(0.6, 0.55, 0.45, 0.45), Color(0.55, 0.5, 0.42, 0)], Vector3.UP, 70.0, Vector3(0, 0.1, 0), false)

static func landing(root: Node, pos: Vector3, mass := 50.0) -> Node3D:
	var s := clampf(mass / 50.0, 0.5, 2.5)
	burst(root, pos + Vector3(0, 0.03, 0), "ring", 1, 0.6, Vector2(0, 0), Vector2(1.2, 1.6) * s, [Color(0.8, 0.75, 0.6, 0.5), Color(0.8, 0.75, 0.6, 0)], Vector3.UP, 0.0)
	return burst(root, pos + Vector3(0, 0.05, 0), "puff", int(12 * s), 1.3, Vector2(0.6, 1.8) * s, Vector2(0.3, 0.7) * s, [Color(0.6, 0.55, 0.45, 0.55), Color(0.55, 0.5, 0.42, 0)], Vector3.UP, 85.0, Vector3(0, 0.1, 0), false)

## Bombardeo aéreo: n bombas sobre un área; cada una cae y explota con retraso escalonado.
static func airstrike(root: Node, center: Vector3, radius := 2.0, n := 6, size := 1.2) -> Node3D:
	if not _ok(root): return null
	var holder := Node3D.new(); holder.name = "Airstrike"; root.add_child(holder)
	for i in n:
		var off := Vector3(randf_range(-1, 1), 0, randf_range(-1, 1)).limit_length(1.0) * radius
		var pos := center + off
		var b := MeshInstance3D.new(); var cm := CapsuleMesh.new(); cm.radius = 0.05; cm.height = 0.25; b.mesh = cm
		b.material_override = ArtMats.plain(Color(0.25, 0.27, 0.22), 0.5, 0.6); holder.add_child(b); b.global_position = pos + Vector3(0, 6, 0)
		var tw := b.create_tween(); tw.tween_interval(0.15 * i + randf() * 0.1)
		tw.tween_property(b, "global_position", pos, 0.45).set_ease(Tween.EASE_IN)
		tw.tween_callback(func(): explosion(root, pos + Vector3(0, 0.1, 0), size); crater(root, pos, size * 0.6); b.queue_free())
	_free_after(holder, 0.15 * n + 1.5)
	return holder
