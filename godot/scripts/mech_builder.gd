class_name MechBuilder
extends RefCounted
## Genera por código un mech articulado con materiales PBR a partir de los datos de reglas.
## Si existe res://models/mechs/<CLAVE>.glb (o <Nombre>.glb) se usa ese modelo en su lugar.

const PALETTES := {
	"desert": [Color("#b79a63"), Color("#6b5a3a")],
	"forest": [Color("#4f6b3a"), Color("#2c3b22")],
	"urban": [Color("#6d737a"), Color("#3b4046")],
	"snow": [Color("#d8dfe3"), Color("#7e8a92")],
	"steel": [Color("#8c939b"), Color("#4a4f55")],
	"kurita": [Color("#8b1f1f"), Color("#2d2d2d")],
	"davion": [Color("#c6a13c"), Color("#2b3d6b")],
	"steiner": [Color("#2f5aa8"), Color("#cfd4da")],
	"liao": [Color("#2e7d4f"), Color("#d9c25a")],
	"marik": [Color("#6a2c8f"), Color("#d8d8d8")],
	"clan_jf": [Color("#2a3a2a"), Color("#b08d2f")],
}

static func weapon_kind(key: String) -> String:
	var k := key.trim_prefix("C")
	if k.contains("PPC"): return "ppc"
	if k.contains("GAUSS"): return "gauss"
	if k.begins_with("AC") or k.begins_with("UAC") or k.begins_with("LB") or k.begins_with("LBX"): return "cannon"
	if k.contains("LRM"): return "lrm"
	if k.contains("SRM"): return "srm"
	if k == "MG" or key == "MG": return "mg"
	return "laser"

static func _mat(c: Color, metal := 0.55, rough := 0.45) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = c; m.metallic = metal; m.roughness = rough
	m.metallic_specular = 0.6
	return m

static func _emit(c: Color, energy := 3.0) -> StandardMaterial3D:
	var m := _mat(c, 0.0, 0.2)
	m.emission_enabled = true; m.emission = c; m.emission_energy_multiplier = energy
	return m

static func _mesh(parent: Node3D, mesh: Mesh, mat: Material, pos := Vector3.ZERO, rot := Vector3.ZERO) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	mi.mesh = mesh; mi.material_override = mat; mi.position = pos; mi.rotation_degrees = rot
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	parent.add_child(mi)
	return mi

static func _box(s: Vector3) -> BoxMesh:
	var b := BoxMesh.new(); b.size = s; return b

static func _cyl(rt: float, rb: float, h: float, seg := 16) -> CylinderMesh:
	var c := CylinderMesh.new(); c.top_radius = rt; c.bottom_radius = rb; c.height = h; c.radial_segments = seg; return c

static func _joint(parent: Node3D, name: String, pos: Vector3) -> Node3D:
	var n := Node3D.new(); n.name = name; n.position = pos; parent.add_child(n); return n

static func load_model(key: String, data: Dictionary) -> Node3D:
	for path in ["res://models/mechs/%s.glb" % key, "res://models/mechs/%s.glb" % String(data.get("n", "")).replace(" ", "_")]:
		if ResourceLoader.exists(path):
			var scn: PackedScene = load(path)
			if scn: return scn.instantiate() as Node3D
	return null

static func build(key: String, palette := "steel", seed_value := 0) -> Node3D:
	var data: Dictionary = GameData.mechs.get(key, {})
	var ext := load_model(key, data)
	if ext != null:
		var wrap := MechRig.new(); wrap.name = key; wrap.add_child(ext); wrap.external = true; return wrap
	var tons := float(data.get("t", 50))
	var pal: Array = PALETTES.get(palette, PALETTES["steel"])
	var rng := RandomNumberGenerator.new(); rng.seed = hash(key) + seed_value
	var main := _mat(pal[0], 0.5, 0.42); var dark := _mat(pal[1], 0.7, 0.38); var trim := _mat(pal[1].lightened(0.1), 0.8, 0.3)
	var light_class := tons <= 35; var heavy := tons >= 60
	var s := 0.42 + tons / 100.0 * 0.30            ## escala global por tonelaje
	var leg_len := (0.62 if not light_class else 0.74) * s * 2.2
	var rig := MechRig.new(); rig.name = key; rig.tons = tons
	var body := Node3D.new(); body.name = "Body"; rig.add_child(body)
	var hip_y := leg_len * 1.02
	# ---- piernas ----
	var leg_w := s * (0.30 if heavy else 0.24)
	for side in [-1, 1]:
		var tag := "l" if side < 0 else "r"
		var hip := _joint(body, "hip_" + tag, Vector3(side * s * 0.42, hip_y, 0))
		_mesh(hip, _box(Vector3(leg_w * 1.1, leg_len * 0.5, leg_w * 1.2)), main, Vector3(0, -leg_len * 0.22, 0.02 * s))
		var knee := _joint(hip, "knee_" + tag, Vector3(0, -leg_len * 0.48, -s * 0.04))
		_mesh(knee, _cyl(leg_w * 0.55, leg_w * 0.55, leg_w * 1.4, 12), dark, Vector3.ZERO, Vector3(0, 0, 90))
		_mesh(knee, _box(Vector3(leg_w, leg_len * 0.5, leg_w * 0.95)), main, Vector3(0, -leg_len * 0.26, s * 0.06), Vector3(-14, 0, 0))
		var ankle := _joint(knee, "ankle_" + tag, Vector3(0, -leg_len * 0.5, s * 0.12))
		_mesh(ankle, _box(Vector3(leg_w * 1.6, leg_w * 0.55, leg_w * 2.6)), dark, Vector3(0, -leg_w * 0.2, leg_w * 0.55))
	# ---- cadera y torso ----
	_mesh(body, _box(Vector3(s * 0.95, s * 0.28, s * 0.6)), dark, Vector3(0, hip_y + s * 0.04, 0))
	var torso := _joint(body, "torso", Vector3(0, hip_y + s * 0.2, 0))
	var tw := s * (1.2 if heavy else 0.95); var th := s * (0.95 if heavy else 0.78); var td := s * 0.78
	_mesh(torso, _box(Vector3(tw, th, td)), main, Vector3(0, th * 0.5, 0))
	_mesh(torso, _box(Vector3(tw * 1.06, th * 0.22, td * 0.7)), trim, Vector3(0, th * 0.88, -td * 0.04), Vector3(8, 0, 0))
	for i in 3: _mesh(torso, _box(Vector3(tw * 0.62, th * 0.05, td * 0.04)), dark, Vector3(0, th * (0.3 + i * 0.16), td * 0.51))
	# cabina
	var head := _joint(torso, "head", Vector3(0, th * 1.0, -td * 0.18))
	_mesh(head, _box(Vector3(s * 0.42, s * 0.3, s * 0.48)), dark, Vector3(0, s * 0.12, 0))
	_mesh(head, _box(Vector3(s * 0.36, s * 0.1, s * 0.05)), _emit(Color("#ffb347"), 2.2), Vector3(0, s * 0.14, -s * 0.255))
	# ---- brazos ----
	var arms := {}
	for side in [-1, 1]:
		var tag := "l" if side < 0 else "r"
		var sh := _joint(torso, "shoulder_" + tag, Vector3(side * (tw * 0.5 + s * 0.16), th * 0.78, 0))
		_mesh(sh, _box(Vector3(s * 0.34, s * 0.4, s * 0.4)), dark)
		var ua := _mesh(sh, _box(Vector3(s * 0.2, s * 0.62, s * 0.22)), main, Vector3(side * s * 0.03, -s * 0.34, 0))
		var elbow := _joint(sh, "elbow_" + tag, Vector3(side * s * 0.03, -s * 0.66, 0))
		_mesh(elbow, _box(Vector3(s * 0.22, s * 0.5, s * 0.26)), main, Vector3(0, -s * 0.2, -s * 0.06))
		arms[tag] = elbow
	# ---- armamento según datos ----
	var cnt := {}
	for w in data.get("wp", []):
		var loc: String = w[1]; var kind := weapon_kind(w[0])
		var idx := int(cnt.get(loc, 0)); cnt[loc] = idx + 1
		var host: Node3D; var pos := Vector3.ZERO
		match loc:
			"LA": host = arms["l"]; pos = Vector3(-s * 0.02, -s * 0.34, -s * 0.2 - idx * s * 0.07)
			"RA": host = arms["r"]; pos = Vector3(s * 0.02, -s * 0.34, -s * 0.2 - idx * s * 0.07)
			"LT": host = torso; pos = Vector3(-tw * 0.33, th * (0.55 + idx * 0.18), -td * 0.5)
			"RT": host = torso; pos = Vector3(tw * 0.33, th * (0.55 + idx * 0.18), -td * 0.5)
			"CT": host = torso; pos = Vector3((idx - 0.5) * s * 0.3, th * 0.45, -td * 0.51)
			"H": host = head; pos = Vector3(0, s * 0.32, -s * 0.1)
			_: host = torso; pos = Vector3(0, th * 0.5, -td * 0.5)
		_add_weapon(host, kind, pos, s, main, dark)
		if kind == "lrm" or kind == "srm":
			rig.muzzles.append(host)
	# ---- desgaste: manchas y paneles aleatorios ----
	for i in rng.randi_range(2, 5):
		var panel := _mesh(torso, _box(Vector3(s * rng.randf_range(0.1, 0.25), s * 0.02, s * rng.randf_range(0.1, 0.3))), trim,
			Vector3(rng.randf_range(-tw * 0.4, tw * 0.4), th * 1.0, rng.randf_range(-td * 0.3, td * 0.3)))
		panel.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	rig.bind()
	return rig

static func _add_weapon(host: Node3D, kind: String, pos: Vector3, s: float, main: Material, dark: Material) -> void:
	var w := Node3D.new(); w.name = "weapon_" + kind; w.position = pos; host.add_child(w)
	match kind:
		"laser":
			_mesh(w, _box(Vector3(s * 0.09, s * 0.09, s * 0.22)), dark, Vector3(0, 0, -s * 0.06))
			_mesh(w, _cyl(s * 0.025, s * 0.025, s * 0.14, 8), _emit(Color("#ff3b2f"), 3.5), Vector3(0, 0, -s * 0.2), Vector3(90, 0, 0))
		"ppc":
			_mesh(w, _cyl(s * 0.07, s * 0.07, s * 0.5, 14), dark, Vector3(0, 0, -s * 0.2), Vector3(90, 0, 0))
			for i in 3: _mesh(w, _cyl(s * 0.11, s * 0.11, s * 0.04, 14), _emit(Color("#3aa7ff"), 2.2), Vector3(0, 0, -s * (0.05 + i * 0.12)), Vector3(90, 0, 0))
		"cannon", "gauss":
			var len := s * (0.8 if kind == "gauss" else 0.6)
			_mesh(w, _cyl(s * 0.055, s * 0.07, len, 12), dark, Vector3(0, 0, -len * 0.4), Vector3(90, 0, 0))
			_mesh(w, _box(Vector3(s * 0.16, s * 0.16, s * 0.26)), main, Vector3(0, 0, s * 0.02))
		"lrm", "srm":
			var n := 5 if kind == "lrm" else 2
			_mesh(w, _box(Vector3(s * 0.26, s * 0.26, s * 0.3)), main, Vector3(0, 0, -s * 0.02))
			for i in n * 2:
				_mesh(w, _cyl(s * 0.028, s * 0.028, s * 0.04, 8), _emit(Color("#222"), 0.0), Vector3(((i % n) - (n - 1) * 0.5) * s * 0.045, (i / n - 0.5) * s * 0.12, -s * 0.17), Vector3(90, 0, 0))
		_:
			_mesh(w, _cyl(s * 0.02, s * 0.02, s * 0.2, 8), dark, Vector3(0, 0, -s * 0.12), Vector3(90, 0, 0))
