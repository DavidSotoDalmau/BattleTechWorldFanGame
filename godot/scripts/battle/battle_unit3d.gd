class_name BattleUnit3D
extends Node3D
## Nodo 3D de una unidad de combate: modelo (MechRig de MechBuilder, vehículo o infantería procedurales), disco de bando con flecha de orientación,
## etiqueta con nombre y barra de estado. Convención de ángulos de la web: f = 0 mira al "norte" (-Z); yaw = -60·f grados; el torso gira ±60° por paso (tw).

var uid: Variant = 0
var kind := ""
var rig: Node3D = null            ## MechRig (mechs) o modelo propio
var yaw_node: Node3D
var marker: Node3D
var ring_mat: StandardMaterial3D
var disc_mat: StandardMaterial3D
var label: Label3D
var bar_fg: MeshInstance3D
var bar_bg: MeshInstance3D
var bar_w := 1.1
var height := 2.0
var side := "p"
var is_wreck := false
var turret: Node3D = null         ## torreta de vehículo
var yaw := 0.0                    ## guiñada actual (rad), puede estar a mitad de giro
var lost := {}                    ## secciones destruidas ya aplicadas al modelo
var _flag_text := ""

static func yaw_of_f(f: float) -> float:
	return -deg_to_rad(60.0 * f)

static func palette_for(u: Dictionary, b: Battle) -> String:
	if u.side == "p": return "steiner"
	if b != null and b.clan_foe: return "clan_jf"
	return "kurita"

func setup(u: Dictionary, b: Battle) -> void:
	uid = u.id; kind = Battle.kind_of(u); side = u.side
	yaw_node = Node3D.new(); yaw_node.name = "Yaw"; add_child(yaw_node)
	match kind:
		"veh": rig = _build_vehicle(u)
		"inf": rig = _build_infantry(u)
		_:
			rig = MechBuilder.build(u.key, palette_for(u, b), int(u.id))
	yaw_node.add_child(rig)
	height = float(rig.get("height")) if (rig is MechRig) else (1.0 if kind == "veh" else 0.8)
	if rig is MechRig: (rig as MechRig).auto_fx = true
	_build_marker(u)
	_build_label(u)

## ---------- modelos sencillos para vehículos e infantería ----------
func _mat(c: Color, metal := 0.4, rough := 0.55) -> StandardMaterial3D:
	var m := StandardMaterial3D.new(); m.albedo_color = c; m.metallic = metal; m.roughness = rough; return m

func _box(parent: Node3D, size: Vector3, pos: Vector3, mat: Material) -> MeshInstance3D:
	var mi := MeshInstance3D.new(); var bm := BoxMesh.new(); bm.size = size; mi.mesh = bm; mi.material_override = mat; mi.position = pos; parent.add_child(mi); return mi

func _build_vehicle(u: Dictionary) -> Node3D:
	var root := Node3D.new(); root.name = "Vehicle"
	var pal: Array = MechBuilder.PALETTES["steiner" if u.side == "p" else "kurita"]
	var main := _mat(pal[0]); var dark := _mat(pal[1], 0.6, 0.45)
	var t: float = float(u.d.get("t", 30))
	var s := 0.55 + t / 100.0 * 0.5
	var mv: String = u.d.get("mv", "tr")
	if mv == "hv":   # aerodeslizador
		_box(root, Vector3(0.9 * s, 0.22 * s, 1.3 * s), Vector3(0, 0.22 * s, 0), main)
		_box(root, Vector3(1.0 * s, 0.08 * s, 1.4 * s), Vector3(0, 0.1 * s, 0), dark)
	elif mv == "wh":
		_box(root, Vector3(0.8 * s, 0.35 * s, 1.3 * s), Vector3(0, 0.35 * s, 0), main)
		for sx in [-1, 1]:
			for sz in [-1, 0, 1]:
				var w := MeshInstance3D.new(); var cm := CylinderMesh.new(); cm.top_radius = 0.16 * s; cm.bottom_radius = 0.16 * s; cm.height = 0.14 * s; w.mesh = cm
				w.material_override = dark; w.rotation_degrees = Vector3(0, 0, 90); w.position = Vector3(sx * 0.46 * s, 0.17 * s, sz * 0.45 * s); root.add_child(w)
	else:
		_box(root, Vector3(0.95 * s, 0.38 * s, 1.4 * s), Vector3(0, 0.34 * s, 0), main)
		for sx in [-1, 1]: _box(root, Vector3(0.22 * s, 0.3 * s, 1.5 * s), Vector3(sx * 0.5 * s, 0.17 * s, 0), dark)
	turret = Node3D.new(); turret.name = "turret"; turret.position = Vector3(0, 0.6 * s, -0.05 * s); root.add_child(turret)
	_box(turret, Vector3(0.6 * s, 0.26 * s, 0.7 * s), Vector3(0, 0.05 * s, 0), main)
	var barrel := MeshInstance3D.new(); var bc := CylinderMesh.new(); bc.top_radius = 0.045 * s; bc.bottom_radius = 0.05 * s; bc.height = 0.9 * s; barrel.mesh = bc
	barrel.material_override = dark; barrel.rotation_degrees = Vector3(90, 0, 0); barrel.position = Vector3(0, 0.07 * s, -0.7 * s); turret.add_child(barrel)
	return root

func _build_infantry(u: Dictionary) -> Node3D:
	var root := Node3D.new(); root.name = "Infantry"
	var n := clampi(ceili(float(u.get("n", 20)) / 5.0), 1, 6)
	var pal: Array = MechBuilder.PALETTES["steiner" if u.side == "p" else "kurita"]
	var body := _mat(pal[0], 0.1, 0.8); var skin := _mat(Color("#d8b894"), 0.0, 0.9)
	for i in n:
		var a := float(i) / n * TAU + 0.4; var r := 0.0 if n == 1 else 0.42
		var f := Node3D.new(); f.position = Vector3(cos(a) * r, 0, sin(a) * r); root.add_child(f)
		var cm := CapsuleMesh.new(); cm.radius = 0.07; cm.height = 0.32
		var tb := MeshInstance3D.new(); tb.mesh = cm; tb.material_override = body; tb.position = Vector3(0, 0.2, 0); f.add_child(tb)
		var hm := SphereMesh.new(); hm.radius = 0.05; hm.height = 0.1
		var hd := MeshInstance3D.new(); hd.mesh = hm; hd.material_override = skin; hd.position = Vector3(0, 0.42, 0); f.add_child(hd)
		var gm := CylinderMesh.new(); gm.top_radius = 0.012; gm.bottom_radius = 0.012; gm.height = 0.3
		var gn := MeshInstance3D.new(); gn.mesh = gm; gn.material_override = _mat(Color("#222")); gn.rotation_degrees = Vector3(90, 0, 0); gn.position = Vector3(0.07, 0.3, -0.12); f.add_child(gn)
	return root

## ---------- marcador y etiqueta ----------
func _side_color(u: Dictionary) -> Color:
	if u.side == "p": return Color("#5fb3a0") if u.ai else Color("#5d9be0")
	return Color("#e0675c")

func _build_marker(u: Dictionary) -> void:
	marker = Node3D.new(); marker.name = "Marker"; add_child(marker)
	var c := _side_color(u)
	disc_mat = StandardMaterial3D.new(); disc_mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; disc_mat.albedo_color = Color(c, 0.22); disc_mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	var disc := MeshInstance3D.new(); var dm := CylinderMesh.new(); dm.top_radius = 0.86; dm.bottom_radius = 0.86; dm.height = 0.01; dm.radial_segments = 32; disc.mesh = dm
	disc.material_override = disc_mat; disc.position.y = 0.025; disc.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; marker.add_child(disc)
	ring_mat = StandardMaterial3D.new(); ring_mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; ring_mat.albedo_color = c
	var ring := MeshInstance3D.new(); var tm := TorusMesh.new(); tm.inner_radius = 0.84; tm.outer_radius = 0.92; tm.rings = 40; tm.ring_segments = 6; ring.mesh = tm
	ring.material_override = ring_mat; ring.position.y = 0.03; ring.scale = Vector3(1, 0.12, 1); ring.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; marker.add_child(ring)
	# flecha de orientación (delante = -Z del modelo)
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for v in [Vector3(0, 0.04, -1.15), Vector3(0.28, 0.04, -0.9), Vector3(-0.28, 0.04, -0.9)]: st.add_vertex(v)
	var am := StandardMaterial3D.new(); am.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; am.albedo_color = Color(1, 1, 1, 0.95); am.cull_mode = BaseMaterial3D.CULL_DISABLED
	var ar := MeshInstance3D.new(); ar.mesh = st.commit(); ar.material_override = am; ar.name = "Arrow"; ar.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	yaw_node.add_child(ar)

func _build_label(u: Dictionary) -> void:
	label = Label3D.new(); label.text = u.d.n; label.font_size = 56; label.outline_size = 14; label.outline_modulate = Color(0, 0, 0, 0.85)
	label.billboard = BaseMaterial3D.BILLBOARD_ENABLED; label.no_depth_test = true; label.pixel_size = 0.0050; label.render_priority = 5; label.fixed_size = false
	label.modulate = Color("#e4e8e2")
	add_child(label)
	bar_bg = _bar_quad(Color(0, 0, 0, 0.7), 1)
	bar_fg = _bar_quad(Color("#5fb383"), 2)
	_place_hud()

func _bar_quad(c: Color, prio: int) -> MeshInstance3D:
	var mi := MeshInstance3D.new(); var q := QuadMesh.new(); q.size = Vector2(bar_w, 0.09); mi.mesh = q
	var m := StandardMaterial3D.new(); m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; m.albedo_color = c; m.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
	m.no_depth_test = true; m.render_priority = prio + 4; m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	mi.material_override = m; mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(mi)
	return mi

func _place_hud() -> void:
	var y := height + 0.55
	label.position = Vector3(0, y + 0.22, 0)
	bar_bg.position = Vector3(0, y, 0); bar_fg.position = Vector3(0, y, 0)

## ---------- estado visible ----------
func apply_status(u: Dictionary, b: Battle, selected: bool, targeted: bool, show_done: bool) -> void:
	if is_wreck: return
	var hp := clampf(b.hp_of(u), 0.0, 1.0)
	var q := bar_fg.mesh as QuadMesh
	q.size.x = maxf(0.001, bar_w * hp); q.center_offset = Vector3(-(bar_w - q.size.x) / 2.0, 0, 0)
	(bar_fg.material_override as StandardMaterial3D).albedo_color = Color("#5fb383") if hp > 0.66 else (Color("#e0a24a") if hp > 0.33 else Color("#e0675c"))
	var txt: String = u.d.n
	if u.side == "p" and u.ai: txt += " [%s]" % {"agg": "A", "def": "D", "sup": "S", "ret": "R"}.get(u.ord if u.ord != "" else "agg", "A")
	if u.heat >= 8: txt += " ♨"
	if show_done and u.done: txt += " ✓"
	if u.prone: txt += " ↓"
	if u.shut: txt += " (apagado)"
	if txt != _flag_text:
		_flag_text = txt; label.text = txt
	label.modulate = Color("#ffc857") if selected else (Color("#ff8a7a") if targeted else Color("#e4e8e2"))
	ring_mat.albedo_color = Color("#d2b25f") if selected else (Color("#ff6b5b") if targeted else _side_color(u))
	marker.scale = Vector3.ONE * (1.12 if selected else 1.0)
	if rig is MechRig:
		var r := rig as MechRig
		r.set_damage(1.0 - hp)
		for l in u.gone:
			if u.gone[l] and not lost.has(l):
				lost[l] = true
				r.destroy_location(l)

## coloca el nodo en la posición y orientación lógicas (sin animar)
func place(pos: Vector3, f: float, tw: int, jump_h := 0.0) -> void:
	position = pos + Vector3(0, jump_h, 0)
	yaw = yaw_of_f(f)
	yaw_node.rotation.y = yaw
	apply_torso(f, tw)

func apply_torso(f: float, tw: int) -> void:
	var rel := -deg_to_rad(60.0 * tw)
	if rig is MechRig: (rig as MechRig).twist_to(rel)
	elif turret != null: turret.rotation.y = rel

## el vehículo apunta la torreta a un punto del mundo
func aim_turret(world_pos: Vector3) -> void:
	if turret == null: return
	var d := world_pos - global_position
	var want := atan2(-d.x, -d.z)
	turret.rotation.y = wrapf(want - yaw_node.rotation.y, -PI, PI)

func set_wreck() -> void:
	if is_wreck: return
	is_wreck = true
	marker.visible = false; label.visible = false; bar_bg.visible = false; bar_fg.visible = false
	var arrow := yaw_node.get_node_or_null("Arrow")
	if arrow != null: arrow.visible = false
	if rig is MechRig:
		(rig as MechRig).die(true)
	else:
		var dark := StandardMaterial3D.new(); dark.albedo_color = Color("#1c1c1c"); dark.roughness = 1.0
		for mi in rig.find_children("*", "MeshInstance3D", true, false): (mi as MeshInstance3D).material_override = dark
		BattleFx.explosion(get_parent(), global_position + Vector3(0, 0.4, 0), 0.8)
		BattleFx.wreck_fire(self)

func get_aim_point() -> Vector3:
	return global_position + Vector3(0, height * 0.6, 0)

func get_muzzle(weapon_loc: String, idx := 0) -> Vector3:
	if rig is MechRig:
		var m: Node3D = (rig as MechRig).muzzle_for(weapon_loc, idx)
		if m != null: return m.global_position
	return global_position + Vector3(0, height * 0.65, 0)
