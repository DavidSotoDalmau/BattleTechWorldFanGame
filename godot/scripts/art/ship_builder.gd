class_name ShipBuilder
extends RefCounted
## DropShips (data/dropships.json): casco esferoidal por revolución, patas de aterrizaje, toberas, torretas y rampas.
static func build(key: String, palette := "steel", seed_value := 0) -> Node3D:
	var d0: Dictionary = GameData.dropships.get(key, {})
	var t0 := float(d0.get("t", 3000))
	var R0 := clampf(0.7 + sqrt(t0) * 0.018, 0.8, 2.6)
	var H0 := R0 * (1.35 if t0 < 2500 else 1.6 if t0 < 6000 else 1.9)
	var ext := ModelLib.make("ships", key, maxf(H0 * 1.28, R0 * 2.3))   ## el mayor lado mide como el procedural
	if ext != null:
		var er := UnitRig.new(); er.name = key; er.kind = "ship"; er.tons = t0
		er.add_child(ext); ModelLib.add_ship_extras(ext, er.flames, er.muzzle_nodes); er.muzzles = er.muzzle_nodes.duplicate()
		er.height = float(ext.get_meta("height", 1.0)); er.bind_anims(); return er
	return _procedural(key, palette, seed_value)

static func _procedural(key: String, palette := "steel", seed_value := 0) -> Node3D:
	var d: Dictionary = GameData.dropships.get(key, {})
	var tons := float(d.get("t", 3000))
	var rig := UnitRig.new(); rig.name = key; rig.kind = "ship"; rig.tons = tons
	var S := ArtMats.hull_set(palette)
	var rng := RandomNumberGenerator.new(); rng.seed = hash(key) + seed_value
	var R := clampf(0.7 + sqrt(tons) * 0.018, 0.8, 2.6)       ## radio mayor
	var Ht := R * (1.35 if tons < 2500 else 1.6 if tons < 6000 else 1.9)
	var bodyn := Node3D.new(); bodyn.name = "Body"; rig.add_child(bodyn)
	var p := Geo.Part.new(bodyn, 40.0); var b := p.main
	var hull: Material = S["hull"]; var trim: Material = S["trim"]; var jt: Material = S["joint"]; var mt: Material = S["metal"]
	var leg_h := Ht * 0.28
	# casco por revolución (perfil: radio vs altura)
	var prof: Array = [[0.0, 0.0], [0.55, 0.04], [0.85, 0.16], [1.0, 0.45], [0.95, 0.65], [0.7, 0.86], [0.35, 0.97], [0.0, 1.0]]
	if tons < 2500: prof = [[0.0, 0.0], [0.5, 0.03], [0.8, 0.12], [0.92, 0.35], [0.9, 0.6], [0.6, 0.85], [0.28, 0.97], [0.0, 1.0]]
	var rings: Array = []
	var seg := 20
	for pr in prof:
		var ring := PackedVector3Array()
		var rr := maxf(0.002, float(pr[0]) * R)
		for j in seg:
			var a := TAU * j / seg
			ring.append(Vector3(cos(a) * rr, leg_h + float(pr[1]) * Ht, sin(a) * rr))
		rings.append(ring)
	var sm: Array = []
	for i in rings.size() - 1: sm.append(i % 2 == 0 and i > 0 and i < rings.size() - 2)
	b.loft(hull, Transform3D(), rings, sm, true, true)
	# banda ecuatorial y bandas de paneles
	b.cyl(trim, Geo.xf(Vector3(0, leg_h + Ht * 0.45, 0)), R * 1.015, R * 1.015, Ht * 0.07, seg, R * 0.01, false)
	b.cyl(jt, Geo.xf(Vector3(0, leg_h + Ht * 0.2, 0)), R * 0.9, R * 0.9, Ht * 0.03, seg, R * 0.01, false)
	# toberas
	var engine_y := leg_h + Ht * 0.03
	for i in 4:
		var a := TAU * i / 4.0 + PI * 0.25
		var pos := Vector3(cos(a) * R * 0.45, engine_y, sin(a) * R * 0.45)
		b.pipe(mt, pos + Vector3(0, Ht * 0.04, 0), pos - Vector3(0, Ht * 0.08, 0), R * 0.1, 12, true, R * 0.15)
		var fl := MeshInstance3D.new(); var cm := CylinderMesh.new(); cm.top_radius = R * 0.13; cm.bottom_radius = 0.0; cm.height = Ht * 0.5
		fl.mesh = cm; fl.material_override = ArtMats.glow(Color(0.5, 0.7, 1.0, 0.8), null, 2.0); fl.position = pos - Vector3(0, Ht * 0.08 + Ht * 0.25, 0); fl.visible = false
		fl.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; bodyn.add_child(fl); rig.flames.append(fl)
	b.cyl(mt, Geo.xf(Vector3(0, engine_y, 0)), R * 0.2, R * 0.28, Ht * 0.1, 14, R * 0.01)
	# patas de aterrizaje con pistón y plato
	var legs := 4 if tons < 6000 else 6
	for i in legs:
		var a := TAU * i / legs
		var dir := Vector3(cos(a), 0, sin(a))
		var top := dir * R * 0.7 + Vector3(0, leg_h + Ht * 0.13, 0)
		var foot := dir * R * 1.05 + Vector3(0, 0.02, 0)
		b.pipe(jt, top, foot + Vector3(0, leg_h * 0.35, 0), R * 0.055, 8)
		b.pipe(mt, top.lerp(foot, 0.35) + Vector3(0, 0, 0), top.lerp(foot, 0.7) + Vector3(0, 0.03, 0), R * 0.035, 6)
		var hip := dir * R * 0.4 + Vector3(0, leg_h + Ht * 0.04, 0)
		b.pipe(jt, hip, top.lerp(foot, 0.55), R * 0.03, 6)
		b.cyl(trim, Geo.xf(foot + Vector3(0, 0.02, 0)), R * 0.14, R * 0.17, 0.05, 12, 0.01)
	# torretas de defensa y escotillas
	for i in 6:
		var a := TAU * (i + 0.5) / 6.0
		var pos := Vector3(cos(a) * R * 0.97, leg_h + Ht * (0.32 + (i % 2) * 0.3), sin(a) * R * 0.97)
		var tr := Geo.xf(pos, Vector3(0, -rad_to_deg(a) + 90, 0))
		b.box(trim, tr, Vector3(R * 0.18, R * 0.12, R * 0.2), R * 0.02)
		var gt := Transform3D(tr.basis, tr * Vector3(0, 0, -R * 0.1))
		b.pipe(S["barrel"], gt * Vector3(R * 0.03, 0, 0), gt * Vector3(R * 0.03, 0, -R * 0.22), R * 0.018, 6)
		b.pipe(S["barrel"], gt * Vector3(-R * 0.03, 0, 0), gt * Vector3(-R * 0.03, 0, -R * 0.22), R * 0.018, 6)
		var m := Marker3D.new(); m.name = "muz_%d" % i; bodyn.add_child(m)
		m.transform = Transform3D(tr.basis, tr * Vector3(0, 0, -R * 0.33)); m.set_meta("kind", "ppc" if i % 3 == 0 else "laser"); m.set_meta("loc", "T")
		rig.muzzle_nodes.append(m); rig.muzzles.append(m)
	# rampa/bodega y luces
	b.box(jt, Geo.xf(Vector3(0, leg_h + Ht * 0.28, -R * 0.86), Vector3(-8, 0, 0)), Vector3(R * 0.5, Ht * 0.22, R * 0.12), R * 0.02)
	b.box(trim, Geo.xf(Vector3(0, leg_h + Ht * 0.1, -R * 0.95), Vector3(-72, 0, 0)), Vector3(R * 0.42, R * 0.5, R * 0.03), R * 0.01)
	p.fine.pipe(mt, Vector3(0, leg_h + Ht * 1.0, 0), Vector3(0, leg_h + Ht * 1.0 + R * 0.5, 0), R * 0.01, 4, true, R * 0.005)
	for i in 8:
		var a2 := TAU * i / 8.0
		p.fine.box(ArtMats.emissive(Color("#ffd08a"), 1.6), Geo.xf(Vector3(cos(a2) * R * 0.99, leg_h + Ht * 0.52, sin(a2) * R * 0.99), Vector3(0, -rad_to_deg(a2), 0)), Vector3(R * 0.06, R * 0.025, R * 0.01), 0.0)
	p.finish()
	rig.height = leg_h + Ht
	rig.tri_estimate = p.tris()
	return rig
