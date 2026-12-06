class_name BuildingBuilder
extends RefCounted
## Edificios de la batalla (data/buildings.json: bl/bm/bh/bx) e instalaciones (CRG, GEN, TWR, COM, DEP).
static var _mats := {}

static func _wall(style: String, tint: Color) -> StandardMaterial3D:
	var key := "w:%s:%s" % [style, tint.to_html()]
	if _mats.has(key): return _mats[key]
	var t := TexGen.windows(style)
	var m := StandardMaterial3D.new()
	m.albedo_texture = t["albedo"]; m.albedo_color = tint; m.normal_enabled = true; m.normal_texture = t["normal"]
	m.emission_enabled = true; m.emission_texture = t["emission"]; m.emission_energy_multiplier = 1.4
	m.roughness = 0.85; m.metallic = 0.05; m.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS_ANISOTROPIC
	_mats[key] = m
	return m

static func _concrete(tint := Color(0.55, 0.55, 0.52)) -> StandardMaterial3D:
	var g := TexGen.ground("dirt")
	var key := "c:" + tint.to_html()
	if _mats.has(key): return _mats[key]
	var m := StandardMaterial3D.new(); m.albedo_texture = g["albedo"]; m.albedo_color = tint * 1.7; m.normal_enabled = true; m.normal_texture = g["normal"]; m.roughness = 0.95
	_mats[key] = m
	return m

static func build(key: String, palette := "urban", seed_value := 0) -> Node3D:
	if key in VehicleBuilder.INSTALLATIONS: return build_installation(key, palette, seed_value)
	var d: Dictionary = GameData.buildings.get(key, {"h": 2})
	var floors := int(d.get("h", 2))
	var rig := UnitRig.new(); rig.name = key; rig.kind = "building"
	var rng := RandomNumberGenerator.new(); rng.seed = hash(key) + seed_value
	var S := ArtMats.hull_set("urban")
	var tint: Color = [Color(0.85, 0.82, 0.76), Color(0.7, 0.75, 0.8), Color(0.8, 0.72, 0.62), Color(0.65, 0.68, 0.7)][rng.randi() % 4]
	var n := Node3D.new(); n.name = "mesh_root"; rig.add_child(n)
	var p := Geo.Part.new(n, 30.0); var b := p.main
	var fh := 0.34
	var w := 0.75 + 0.05 * floors; var dpt := 0.7 + rng.randf() * 0.1
	var bh := floors * fh + 0.12
	if key == "bx":
		# búnker reforzado
		b.box(_concrete(Color(0.5, 0.5, 0.48)), Geo.xf(Vector3(0, 0.3, 0)), Vector3(1.3, 0.6, 1.2), 0.06, Vector2(0.88, 0.88), Vector2(1, 1))
		b.box(_concrete(Color(0.45, 0.45, 0.43)), Geo.xf(Vector3(0, 0.66, 0)), Vector3(0.95, 0.14, 0.85), 0.04)
		for i in 3: b.box(S["dark"], Geo.xf(Vector3((i - 1) * 0.35, 0.4, -0.61)), Vector3(0.22, 0.06, 0.04), 0.0)
		b.box(S["metal"], Geo.xf(Vector3(0, 0.22, -0.605)), Vector3(0.3, 0.38, 0.03), 0.01)
		for i in 3: p.fine.box(S["trim"], Geo.xf(Vector3(-0.5 + i * 0.5, 0.75, 0.2), Vector3(0, 0, 0)), Vector3(0.18, 0.06, 0.18), 0.01)
		rig.height = 0.75
	else:
		b.box(_wall("office", tint), Geo.xf(Vector3(0, bh * 0.5 + 0.03, 0)), Vector3(w, bh, dpt), 0.03)
		b.box(_concrete(), Geo.xf(Vector3(0, 0.02, 0)), Vector3(w * 1.1, 0.06, dpt * 1.1), 0.01)
		b.box(_concrete(Color(0.4, 0.4, 0.4)), Geo.xf(Vector3(0, bh + 0.07, 0)), Vector3(w * 1.04, 0.05, dpt * 1.04), 0.015)
		# entrada
		b.box(S["dark"], Geo.xf(Vector3(0, 0.12, -dpt * 0.5 - 0.005)), Vector3(0.2, 0.2, 0.02), 0.0)
		b.box(S["trim"], Geo.xf(Vector3(0, 0.25, -dpt * 0.5 - 0.06)), Vector3(0.34, 0.025, 0.14), 0.005)
		# azotea: climatización, antena, depósito
		for i in rng.randi_range(1, 3):
			p.fine.box(S["metal"], Geo.xf(Vector3(rng.randf_range(-w * 0.3, w * 0.3), bh + 0.15, rng.randf_range(-dpt * 0.3, dpt * 0.3))), Vector3(0.14, 0.09, 0.14), 0.01)
		b.pipe(S["metal"], Vector3(w * 0.3, bh + 0.1, 0), Vector3(w * 0.3, bh + 0.1 + 0.2 * floors * 0.5, 0), 0.008, 4, true, 0.004)
		if floors >= 3: p.fine.cyl(S["trim"], Geo.xf(Vector3(-w * 0.25, bh + 0.2, dpt * 0.2)), 0.07, 0.07, 0.15, 10)
		rig.height = bh + 0.1
	p.finish(); rig.tri_estimate = p.tris()
	return rig

static func build_installation(key: String, palette := "steel", seed_value := 0) -> Node3D:
	var rig := UnitRig.new(); rig.name = key; rig.kind = "building"
	var S := ArtMats.hull_set(palette)
	var n := Node3D.new(); n.name = "mesh_root"; rig.add_child(n)
	var p := Geo.Part.new(n, 25.0); var b := p.main
	var rng := RandomNumberGenerator.new(); rng.seed = hash(key) + seed_value
	match key:
		"CRG":
			var cols := [Color("#a33a2b"), Color("#2f5d8c"), Color("#c9a227"), Color("#4a6b3a"), Color("#8d8d8d")]
			for i in 6:
				var c: Color = cols[rng.randi() % cols.size()]
				var m := ArtMats.plain(c, 0.55, 0.5)
				var x := (i % 3 - 1) * 0.36; var lvl := i / 3
				var z := 0.0 if lvl == 0 else 0.0
				b.box(m, Geo.xf(Vector3(x, 0.1 + lvl * 0.2, z + (0.1 if i == 5 else 0.0)), Vector3(0, rng.randf_range(-6, 6), 0)), Vector3(0.32, 0.19, 0.75), 0.012)
				for k in 5: p.fine.box(S["trim"], Geo.xf(Vector3(x - 0.13 + k * 0.065, 0.1 + lvl * 0.2, -0.38 - 0.0)), Vector3(0.012, 0.17, 0.01), 0.0)
			rig.height = 0.45
		"GEN":
			b.cyl(S["trim"], Geo.xf(Vector3(0, 0.05, 0)), 0.5, 0.55, 0.1, 20, 0.02)
			b.cyl(S["hull"], Geo.xf(Vector3(0, 0.35, 0)), 0.32, 0.36, 0.5, 18, 0.02)
			b.sphere(S["hull"], Geo.xf(Vector3(0, 0.6, 0)), 0.32, 14, 0, 90)
			b.cyl(ArtMats.emissive(Color("#5fd0ff"), 2.5), Geo.xf(Vector3(0, 0.35, 0)), 0.34, 0.34, 0.06, 18, 0.0)
			for i in 3:
				var a := TAU * i / 3.0
				b.cyl(S["metal"], Geo.xf(Vector3(cos(a) * 0.42, 0.28, sin(a) * 0.42)), 0.08, 0.08, 0.45, 10, 0.01)
				p.fine.pipe(S["joint"], Vector3(cos(a) * 0.42, 0.45, sin(a) * 0.42), Vector3(cos(a) * 0.32, 0.4, sin(a) * 0.32), 0.03, 6)
			rig.height = 0.95
			var l := OmniLight3D.new(); l.light_color = Color("#5fd0ff"); l.light_energy = 0.8; l.omni_range = 1.6; l.position = Vector3(0, 0.4, 0); rig.add_child(l)
		"TWR":
			b.box(_concrete(), Geo.xf(Vector3(0, 0.45, 0)), Vector3(0.22, 0.9, 0.22), 0.02, Vector2(0.8, 0.8), Vector2(1, 1))
			b.box(S["trim"], Geo.xf(Vector3(0, 0.95, 0)), Vector3(0.52, 0.2, 0.52), 0.03, Vector2(1.0, 1.0), Vector2(0.7, 0.7))
			b.box(S["glass"], Geo.xf(Vector3(0, 1.0, 0)), Vector3(0.54, 0.12, 0.54), 0.0)
			b.box(S["hull"], Geo.xf(Vector3(0, 1.1, 0)), Vector3(0.6, 0.04, 0.6), 0.01)
			b.pipe(S["metal"], Vector3(0, 1.12, 0), Vector3(0, 1.4, 0), 0.01, 4, true, 0.004)
			var rd := Node3D.new(); rd.position = Vector3(0.15, 1.16, 0); rd.set_meta("spd", 2.0); n.add_child(rd); rig.spinners.append(rd)
			var rp := Geo.Part.new(rd, 20.0); rp.main.box(S["metal"], Geo.xf(Vector3(0, 0.04, 0)), Vector3(0.22, 0.05, 0.02), 0.003); rp.finish()
			b.box(_concrete(), Geo.xf(Vector3(0, 0.03, 0)), Vector3(0.6, 0.06, 0.6), 0.01)
			rig.height = 1.4
		"COM":
			for i in 4:
				var a := TAU * i / 4.0 + PI * 0.25
				b.pipe(S["metal"], Vector3(cos(a) * 0.2, 0, sin(a) * 0.2), Vector3(cos(a) * 0.04, 1.3, sin(a) * 0.04), 0.012, 5)
			for k in 5:
				var y := 0.2 + k * 0.25; var r := 0.2 - k * 0.032
				b.cyl(S["metal"], Geo.xf(Vector3(0, y, 0)), r, r, 0.012, 4, 0.0, false)
			var dish := Node3D.new(); dish.position = Vector3(0.05, 1.1, 0); dish.rotation_degrees = Vector3(-35, 40, 0); n.add_child(dish)
			var dp := Geo.Part.new(dish, 20.0)
			dp.main.sphere(S["hull"], Geo.xf(Vector3.ZERO, Vector3(-90, 0, 0), Vector3(1, 0.35, 1)), 0.24, 14, 0, 90)
			dp.main.pipe(S["metal"], Vector3(0, 0, 0), Vector3(0, 0.0, -0.22), 0.01, 4)
			dp.finish()
			b.box(_concrete(), Geo.xf(Vector3(0, 0.04, 0)), Vector3(0.5, 0.08, 0.5), 0.01)
			rig.height = 1.35
		"DEP":
			b.box(_concrete(Color(0.45, 0.47, 0.4)), Geo.xf(Vector3(0, 0.2, 0)), Vector3(1.2, 0.4, 0.9), 0.04, Vector2(0.9, 0.85), Vector2(1, 1))
			b.box(S["trim"], Geo.xf(Vector3(0, 0.44, 0)), Vector3(1.0, 0.06, 0.7), 0.02)
			for i in 3:
				var x := (i - 1) * 0.36
				b.box(S["hull"], Geo.xf(Vector3(x, 0.18, -0.47)), Vector3(0.24, 0.3, 0.04), 0.01)
				p.fine.box(ArtMats.emissive(Color("#ff4a2f"), 1.5), Geo.xf(Vector3(x, 0.36, -0.46)), Vector3(0.1, 0.03, 0.01), 0.0)
			for i in 6: b.box(ArtMats.plain(Color("#6b6a3c"), 0.7, 0.3), Geo.xf(Vector3(-0.42 + i * 0.17, 0.5, 0.15)), Vector3(0.13, 0.12, 0.3), 0.01)
			rig.height = 0.6
		_:
			b.box(S["hull"], Geo.xf(Vector3(0, 0.2, 0)), Vector3(0.6, 0.4, 0.6), 0.03)
			rig.height = 0.4
	p.finish(); rig.tri_estimate = p.tris()
	return rig
