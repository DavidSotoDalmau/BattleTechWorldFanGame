class_name InfantryBuilder
extends RefCounted
## Pelotones de infantería (data/infantry.json): fusileros, lanzamisiles, motorizados, de salto y elementales Clan.
static func build(key: String, palette := "steel", seed_value := 0) -> Node3D:
	var data: Dictionary = GameData.infantry.get(key, {})
	var rig := UnitRig.new(); rig.name = key; rig.kind = "infantry"
	var S := ArtMats.hull_set(palette)
	var v := String(data.get("v", "")); var clan := bool(data.get("clan", false)) or key == "ELEM"
	var jump := int(data.get("j", 0)) > 0
	var motor := v.contains("motoriz")
	var n0 := int(data.get("n0", 20))
	var count := clampi(int(ceil(n0 / 5.0)), 3, 7) if not clan else 5
	var rng := RandomNumberGenerator.new(); rng.seed = hash(key) + seed_value
	var sc := 0.2 if not clan else 0.34
	var wk := String((data.get("wp", [["IRF", "T"]])[0])[0])
	var rocket := wk == "ISR"
	rig.height = sc * 1.4
	var cloth := ArtMats.plain(Color("#4b5640").lerp(ArtMats.palette(palette)[0], 0.35), 0.85)
	var skin := ArtMats.plain(Color("#c79a78"), 0.7)
	if motor:
		var truck := _truck(S)
		rig.add_child(truck); truck.position = Vector3(0, 0, 0.1)
		rig.height = 0.5
	for i in count:
		var ang := TAU * float(i) / count + rng.randf() * 0.4
		var rad := 0.3 + rng.randf() * 0.18
		var fig := _figure(S, cloth, skin, sc, clan, jump, rocket, rng, rig)
		fig.position = Vector3(cos(ang) * rad, 0, sin(ang) * rad) if not motor else Vector3((i - count * 0.5) * 0.12, 0.34, 0.08 * (i % 2))
		fig.rotation.y = rng.randf_range(-0.5, 0.5) + PI
		rig.add_child(fig)
	return rig

static func _figure(S: Dictionary, cloth: Material, skin: Material, sc: float, clan: bool, jump: bool, rocket: bool, rng: RandomNumberGenerator, rig: UnitRig) -> Node3D:
	var root := Node3D.new(); root.name = "soldier"
	var body := Node3D.new(); body.position = Vector3.ZERO; root.add_child(body)
	var bp := Geo.Part.new(body, 10.0)
	var arm_mat: Material = S["hull"] if clan else cloth
	var hip := sc * 0.5
	var legs: Array = []
	for sx in [-1, 1]:
		var leg := Node3D.new(); leg.position = Vector3(sx * sc * 0.1, hip, 0); body.add_child(leg)
		var lp := Geo.Part.new(leg, 10.0)
		lp.main.box(arm_mat if clan else cloth, Geo.xf(Vector3(0, -hip * 0.5, 0)), Vector3(sc * 0.14, hip, sc * 0.16), sc * 0.03, Vector2(1, 1), Vector2(0.8, 0.9))
		lp.main.box(S["joint"], Geo.xf(Vector3(0, -hip * 0.95, -sc * 0.03)), Vector3(sc * 0.16, sc * 0.08, sc * 0.26), sc * 0.02)
		lp.finish(); legs.append(leg)
	var tw := sc * (0.36 if not clan else 0.5)
	bp.main.box(arm_mat, Geo.xf(Vector3(0, hip + sc * 0.28, 0)), Vector3(tw, sc * 0.5, sc * 0.24), sc * 0.04, Vector2(1.0, 1.0), Vector2(0.8, 0.9))
	bp.main.box(S["trim"], Geo.xf(Vector3(0, hip + sc * 0.3, sc * 0.2)), Vector3(tw * 0.8, sc * 0.4, sc * 0.16), sc * 0.03)
	bp.main.sphere(S["hull"] if clan else ArtMats.plain(Color("#3e4638"), 0.6, 0.2), Geo.xf(Vector3(0, hip + sc * 0.66, 0)), sc * 0.15, 8, -30, 90)
	bp.main.sphere(skin, Geo.xf(Vector3(0, hip + sc * 0.6, -sc * 0.02)), sc * 0.1, 8)
	var arm := Node3D.new(); arm.position = Vector3(sc * 0.22 * (1), hip + sc * 0.45, 0); body.add_child(arm)
	var ap := Geo.Part.new(arm, 10.0)
	ap.main.box(arm_mat, Geo.xf(Vector3(0, -sc * 0.14, 0)), Vector3(sc * 0.1, sc * 0.32, sc * 0.1), sc * 0.02)
	# arma
	var wl := sc * (0.7 if not rocket else 0.9)
	if rocket:
		ap.main.pipe(S["metal"], Vector3(-sc * 0.1, -sc * 0.2, sc * 0.2), Vector3(-sc * 0.1, -sc * 0.2, -sc * 0.45), sc * 0.07, 8)
		ap.main.pipe(ArtMats.plain(Color(0.7, 0.2, 0.1)), Vector3(-sc * 0.1, -sc * 0.2, -sc * 0.45), Vector3(-sc * 0.1, -sc * 0.2, -sc * 0.55), sc * 0.05, 8, true, sc * 0.01)
	else:
		ap.main.box(S["barrel"], Geo.xf(Vector3(-sc * 0.08, -sc * 0.2, -sc * 0.15)), Vector3(sc * 0.05, sc * 0.07, wl), sc * 0.01)
	ap.finish()
	var arm2 := Node3D.new(); arm2.position = Vector3(-sc * 0.22, hip + sc * 0.45, 0); body.add_child(arm2)
	var a2 := Geo.Part.new(arm2, 10.0)
	a2.main.box(arm_mat, Geo.xf(Vector3(0, -sc * 0.14, 0), Vector3(-50, 0, 0)), Vector3(sc * 0.1, sc * 0.32, sc * 0.1), sc * 0.02)
	a2.finish()
	if jump or clan:
		for sx in [-1, 1]:
			bp.main.cyl(S["metal"], Geo.xf(Vector3(sx * sc * 0.12, hip + sc * 0.28, sc * 0.34)), sc * 0.06, sc * 0.08, sc * 0.3, 8)
	if clan:
		bp.main.box(S["trim"], Geo.xf(Vector3(sc * 0.32, hip + sc * 0.45, 0)), Vector3(sc * 0.16, sc * 0.2, sc * 0.18), sc * 0.02)
		bp.main.box(S["barrel"], Geo.xf(Vector3(-sc * 0.3, hip + sc * 0.3, -sc * 0.05)), Vector3(sc * 0.16, sc * 0.1, sc * 0.45), sc * 0.02)
	bp.finish()
	rig.walkers.append({"root": body, "leg_a": legs[0], "leg_b": legs[1], "arm": arm, "ph": rng.randf() * TAU})
	var m := Marker3D.new(); m.name = "muz"; m.position = Vector3(-sc * 0.08, hip + sc * 0.25, -sc * 0.8)
	m.set_meta("kind", "mg" if not rocket else "srm"); m.set_meta("loc", "T"); root.add_child(m)
	rig.muzzle_nodes.append(m); rig.muzzles.append(m)
	return root

static func _truck(S: Dictionary) -> Node3D:
	var n := Node3D.new(); n.name = "truck"
	var p := Geo.Part.new(n, 12.0)
	var b := p.main
	b.box(S["hull"], Geo.xf(Vector3(0, 0.24, 0.12)), Vector3(0.42, 0.14, 0.7), 0.03)
	b.box(S["hull"], Geo.xf(Vector3(0, 0.34, -0.22)), Vector3(0.4, 0.2, 0.26), 0.04, Vector2(0.9, 0.8), Vector2(1, 1))
	b.box(S["glass"], Geo.xf(Vector3(0, 0.37, -0.35), Vector3(-14, 0, 0)), Vector3(0.34, 0.12, 0.02))
	b.box(S["trim"], Geo.xf(Vector3(0, 0.33, 0.2)), Vector3(0.36, 0.18, 0.4), 0.03, Vector2(0.9, 0.9), Vector2(1, 1))
	for sx in [-1, 1]:
		for z in [-0.18, 0.3]:
			b.cyl(S["joint"], Geo.xf(Vector3(sx * 0.22, 0.1, z), Vector3(0, 0, 90)), 0.1, 0.1, 0.08, 14, 0.01)
			b.cyl(S["metal"], Geo.xf(Vector3(sx * 0.245, 0.1, z), Vector3(0, 0, 90)), 0.05, 0.05, 0.02, 8)
	p.finish()
	return n
