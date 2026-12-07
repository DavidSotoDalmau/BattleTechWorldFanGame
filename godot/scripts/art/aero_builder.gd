class_name AeroBuilder
extends RefCounted
## Cazas aeroespaciales (economy_aero.json: AFT). Orientados hacia -Z. Llamas de motor en rig.flames; set_engines(bool).
static var _data := {}

static func data_for(key: String) -> Dictionary:
	if _data.is_empty():
		var f := FileAccess.open("res://data/economy_aero.json", FileAccess.READ)
		if f != null:
			var v: Variant = JSON.parse_string(f.get_as_text())
			if v is Dictionary and (v as Dictionary).has("AFT"): _data = v["AFT"]
	return _data.get(key, {})

static func keys() -> Array:
	data_for("")
	return _data.keys()

static func build(key: String, palette := "steel", seed_value := 0) -> Node3D:
	var d := data_for(key)
	var tons := float(d.get("t", 60))
	var ext := ModelLib.make("aero", key, 2.0 * (0.7 + tons / 140.0))
	if ext != null:
		var er := UnitRig.new(); er.name = key; er.kind = "aero"; er.tons = tons
		er.add_child(ext); ModelLib.add_muzzles(ext, d.get("wp", []), er.muzzle_nodes); er.height = float(ext.get_meta("height", 0.5)); return er
	var rig := UnitRig.new(); rig.name = key; rig.kind = "aero"; rig.tons = tons
	var S := ArtMats.hull_set(palette)
	var rng := RandomNumberGenerator.new(); rng.seed = hash(key) + seed_value
	var sc := 0.7 + tons / 140.0
	var hull: Material = S["hull"]; var trim: Material = S["trim"]; var jt: Material = S["joint"]; var mt: Material = S["metal"]
	var root := Node3D.new(); root.name = "Body"; rig.add_child(root)
	var p := Geo.Part.new(root, 20.0); var b := p.main
	var swept := hash(key) % 3          ## 0 ala delta, 1 ala en flecha, 2 ala recta con dobles timones
	# fuselaje
	var fl := 2.0 * sc; var fw := 0.34 * sc; var fh := 0.26 * sc
	b.box(hull, Geo.xf(Vector3(0, 0, 0.1 * sc)), Vector3(fw, fh, fl * 0.7), fh * 0.2, Vector2(0.85, 0.8), Vector2(1, 1))
	b.box(trim, Transform3D(Basis.from_euler(Vector3(deg_to_rad(-90), 0, 0)), Vector3(0, -0.01 * sc, -fl * 0.35 - 0.05 * sc)), Vector3(fw * 0.9, fl * 0.5, fh * 0.9), fh * 0.15, Vector2(0.2, 0.3), Vector2(1, 1))
	b.sphere(S["glass"], Geo.xf(Vector3(0, fh * 0.45, -fl * 0.12), Vector3.ZERO, Vector3(0.6, 0.55, 1.5)), fw * 0.45, 12, 0, 90)
	b.box(jt, Geo.xf(Vector3(0, fh * 0.3, fl * 0.3)), Vector3(fw * 0.5, fh * 0.5, fl * 0.3), fh * 0.1)
	# alas
	for sx in [-1, 1]:
		var span := 1.0 * sc
		var rot_y: float = (-35.0 if swept == 1 else -12.0 if swept == 2 else -48.0) * sx
		var chord := 0.9 * sc if swept != 1 else 0.7 * sc
		b.box(hull, Geo.xf(Vector3(sx * (fw * 0.5 + span * 0.5 * cos(deg_to_rad(rot_y))), -fh * 0.1, fl * 0.12 - sin(deg_to_rad(rot_y)) * span * 0.25), Vector3(0, rot_y, 0)), Vector3(span, 0.04 * sc, chord), 0.012 * sc, Vector2(1, 0.5), Vector2(1, 1))
		b.box(trim, Geo.xf(Vector3(sx * (fw * 0.5 + span * 0.92), -fh * 0.1, fl * 0.2), Vector3(0, 0, 0)), Vector3(0.04 * sc, 0.18 * sc, 0.3 * sc), 0.01 * sc)
		# timón de cola
		if swept == 2:
			b.box(hull, Geo.xf(Vector3(sx * fw * 0.6, fh * 0.9, fl * 0.38), Vector3(0, 0, sx * 12)), Vector3(0.04 * sc, 0.4 * sc, 0.4 * sc), 0.01 * sc, Vector2(1, 0.5), Vector2(1, 1))
		# motores
		var ex: float = sx * fw * 0.5
		b.cyl(jt, Transform3D(Basis.from_euler(Vector3(deg_to_rad(90), 0, 0)), Vector3(ex, 0, fl * 0.42)), 0.11 * sc, 0.13 * sc, 0.5 * sc, 12, 0.01)
		b.pipe(mt, Vector3(ex, 0, fl * 0.42 + 0.22 * sc), Vector3(ex, 0, fl * 0.42 + 0.34 * sc), 0.1 * sc, 12, true, 0.13 * sc)
		var fn := MeshInstance3D.new(); fn.name = "flame"; var cm := CylinderMesh.new(); cm.top_radius = 0.1 * sc; cm.bottom_radius = 0.0; cm.height = 0.7 * sc
		fn.mesh = cm; fn.material_override = ArtMats.glow(Color(0.5, 0.7, 1.0, 0.8), null, 2.0); fn.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		fn.rotation_degrees = Vector3(90, 0, 0); fn.position = Vector3(ex, 0, fl * 0.42 + 0.34 * sc + 0.35 * sc); root.add_child(fn); fn.visible = false; rig.flames.append(fn)
	b.box(hull, Geo.xf(Vector3(0, fh * 0.9, fl * 0.38)), Vector3(0.04 * sc, 0.45 * sc, 0.45 * sc), 0.01 * sc, Vector2(1, 0.5), Vector2(1, 1))
	# armamento visible bajo las alas y en el morro
	var u := 0.1 * sc; var i := 0
	for w in d.get("wp", [["ML", "N"]]):
		var wk := MechBuilder.weapon_kind(String(w[0]))
		var loc := String(w[1])
		var xo := 0.0 if loc == "N" else (-1.0 if loc == "L" else 1.0 if loc == "R" else 0.0)
		var pos := Vector3(xo * (fw * 0.5 + 0.35 * sc) + (i % 2 - 0.5) * 0.1 * sc * (1 if loc == "N" else 0), -fh * 0.35, -fl * 0.2 if loc != "N" else -fl * 0.52)
		var t := Transform3D(Basis(), pos)
		if loc == "A": t = Transform3D(Basis(Vector3.UP, PI), Vector3(0, 0, fl * 0.5))
		var length := WeaponParts.build(p, wk, String(w[0]), t, u, S)
		var m := Marker3D.new(); m.name = "muz_%s_%d" % [loc, i]; root.add_child(m)
		m.transform = Transform3D(t.basis.orthonormalized(), t * Vector3(0, 0, -length)); m.set_meta("kind", wk); m.set_meta("loc", loc)
		rig.muzzle_nodes.append(m); rig.muzzles.append(m); i += 1
	p.finish()
	rig.height = 0.5 * sc; rig.tri_estimate = p.tris()
	return rig
