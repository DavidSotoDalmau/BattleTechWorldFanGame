class_name VehicleBuilder
extends RefCounted
## Vehículos (oruga "tr", aerodeslizador "hv", ruedas "wh") y torretas fijas ("tu") a partir de data/vehicles.json.
## Las instalaciones (CRG, GEN, TWR, COM, DEP) y el DropShip hostil (DSH) se delegan en BuildingBuilder / ShipBuilder.
const INSTALLATIONS := ["CRG", "GEN", "TWR", "COM", "DEP"]

static func build(key: String, palette := "steel", seed_value := 0) -> Node3D:
	var data: Dictionary = GameData.vehicles.get(key, {})
	if key in INSTALLATIONS: return BuildingBuilder.build_installation(key, palette, seed_value)
	if key == "DSH": return ShipBuilder.build("UNI", palette, seed_value)
	var is_tu := String(data.get("mv", "tr")) == "tu"
	var scm := clampf((0.5 + float(data.get("t", 40)) / 100.0) if is_tu else (0.55 + float(data.get("t", 40)) / 160.0), 0.5, 0.85 if is_tu else 1.1)
	var ext := ModelLib.make("turrets" if is_tu else "vehicles", key, scm * (1.2 if is_tu else 1.25))
	if ext != null:
		var mr := UnitRig.new(); mr.name = key; mr.kind = "vehicle"; mr.tons = float(data.get("t", 40))
		mr.add_child(ext); ModelLib.add_muzzles(ext, data.get("wp", []), mr.muzzle_nodes); mr.height = float(ext.get_meta("height", 1.0)); return mr
	var rig := UnitRig.new(); rig.name = key; rig.kind = "vehicle"
	var S := ArtMats.hull_set(palette)
	var tons := float(data.get("t", 40)); rig.tons = tons
	var mv := String(data.get("mv", "tr"))
	var rng := RandomNumberGenerator.new(); rng.seed = hash(key) + seed_value
	var sc := clampf(0.55 + tons / 160.0, 0.55, 1.1)
	if mv == "tu": sc = clampf(0.5 + tons / 100.0, 0.5, 0.85)
	var L := 1.0 * sc; var W := 0.62 * sc; var Hh := 0.26 * sc
	var body := Node3D.new(); body.name = "Body"; rig.add_child(body)
	var bp := Geo.Part.new(body, MechBuilder.FINE_RANGE)
	var hull: Material = S["hull"]; var trim: Material = S["trim"]; var jt: Material = S["joint"]; var mt: Material = S["metal"]
	var tp: Geo.Part
	var ground := 0.0
	match mv:
		"hv":
			ground = 0.1 * sc
			var b := bp.main
			# faldón (colchón de aire)
			b.box(jt, Geo.xf(Vector3(0, ground * 0.55, 0)), Vector3(W * 1.15, ground * 1.1, L * 1.1), ground * 0.45, Vector2(1, 1), Vector2(0.92, 0.94))
			b.box(hull, Geo.xf(Vector3(0, ground + Hh * 0.4, 0)), Vector3(W, Hh * 0.8, L), Hh * 0.18, Vector2(0.72, 0.8), Vector2(1, 1))
			b.box(trim, Geo.xf(Vector3(0, ground + Hh * 0.55, -L * 0.3), Vector3(-18, 0, 0)), Vector3(W * 0.8, Hh * 0.7, L * 0.45), Hh * 0.1, Vector2(1, 0.7), Vector2(1, 1))
			for sx in [-1, 1]:
				b.box(hull, Geo.xf(Vector3(sx * W * 0.5, ground + Hh * 0.3, L * 0.1)), Vector3(W * 0.14, Hh * 0.5, L * 0.55), Hh * 0.1)
				var fan := Node3D.new(); fan.position = Vector3(sx * W * 0.3, ground + Hh * 1.0, L * 0.38); fan.set_meta("spd", 28.0 * sx); body.add_child(fan)
				b.pipe(jt, Vector3(sx * W * 0.3, ground + Hh * 0.6, L * 0.38), Vector3(sx * W * 0.3, ground + Hh * 1.05, L * 0.38), Hh * 0.28, 14, true)
				var fp := Geo.Part.new(fan, 18.0)
				for i in 4: fp.main.box(mt, Geo.xf(Vector3.ZERO, Vector3(0, i * 45, 0)), Vector3(Hh * 0.5, Hh * 0.02, Hh * 0.08), 0.0)
				fp.finish(); rig.spinners.append(fan)
			rig.hovers.append(body); body.set_meta("y0", 0.0); body.set_meta("ph", 0.0)
		"tu":
			var b := bp.main
			b.cyl(jt, Geo.xf(Vector3(0, 0.05 * sc, 0)), W * 0.75, W * 0.85, 0.1 * sc, 18, 0.02 * sc)
			b.cyl(trim, Geo.xf(Vector3(0, 0.14 * sc, 0)), W * 0.62, W * 0.7, 0.1 * sc, 16, 0.015 * sc)
			ground = 0.2 * sc
			for i in 10:
				var a := TAU * i / 10.0
				b.box(ArtMats.plain(Color(0.55, 0.5, 0.38), 0.95), Geo.xf(Vector3(cos(a) * W * 0.95, 0.03 * sc, sin(a) * W * 0.95), Vector3(0, -rad_to_deg(a), 0)), Vector3(W * 0.3, 0.06 * sc, 0.07 * sc), 0.02 * sc)
		_:
			var b := bp.main
			var th := Hh * 0.95
			ground = Hh * 0.4
			# orugas
			for sx in [-1, 1]:
				var x: float = sx * (W * 0.5 + W * 0.06)
				b.box(jt, Geo.xf(Vector3(x, th * 0.5, 0)), Vector3(W * 0.26, th, L * 1.02), th * 0.38)
				b.box(trim, Geo.xf(Vector3(x, th * 0.92, 0)), Vector3(W * 0.3, th * 0.14, L * 0.9), th * 0.05)
				for i in 6:
					var z := -L * 0.4 + i * L * 0.16
					var wh := Node3D.new(); wh.position = Vector3(x + sx * W * 0.14, th * 0.4, z); wh.set_meta("r", th * 0.3); body.add_child(wh)
					var wp := Geo.Part.new(wh, 14.0)
					wp.main.cyl(mt, Geo.xf(Vector3.ZERO, Vector3(0, 0, 90)), th * 0.3, th * 0.3, W * 0.05, 12, 0.005)
					wp.fine.cyl(jt, Geo.xf(Vector3(sx * W * 0.03, 0, 0), Vector3(0, 0, 90)), th * 0.12, th * 0.12, W * 0.04, 8)
					for k in 4: wp.fine.box(jt, Geo.xf(Vector3(sx * W * 0.03, 0, 0), Vector3(k * 45, 0, 0)), Vector3(W * 0.04, th * 0.5, th * 0.04))
					wp.finish(); rig.wheels.append(wh)
				# guardabarros
				b.box(hull, Geo.xf(Vector3(x + sx * W * 0.02, th * 1.02, 0)), Vector3(W * 0.34, th * 0.05, L * 1.08), th * 0.02)
			# casco
			b.box(hull, Geo.xf(Vector3(0, th * 0.95, 0)), Vector3(W * 0.95, Hh * 0.75, L * 0.92), Hh * 0.12, Vector2(0.9, 0.95), Vector2(1, 1))
			b.box(trim, Geo.xf(Vector3(0, th * 1.0, -L * 0.43), Vector3(-32, 0, 0)), Vector3(W * 0.9, Hh * 0.7, L * 0.2), Hh * 0.06, Vector2(1, 1), Vector2(1, 0.95))
			b.box(jt, Geo.xf(Vector3(0, th * 1.25, L * 0.3)), Vector3(W * 0.7, Hh * 0.12, L * 0.3), Hh * 0.03)
			for i in 5: bp.fine.box(jt, Geo.xf(Vector3(0, th * 1.33, L * 0.2 + i * L * 0.05)), Vector3(W * 0.6, Hh * 0.04, L * 0.025))
			bp.fine.pipe(mt, Vector3(W * 0.3, th * 1.3, L * 0.43), Vector3(W * 0.3, th * 1.6, L * 0.43), Hh * 0.06, 8)
	# torreta
	var top := ground + Hh * (1.25 if mv == "tr" else 1.05) + (0.15 * sc if mv == "tu" else 0.0)
	var tn := Node3D.new(); tn.name = "turret"; tn.position = Vector3(0, top, -L * (0.02 if mv != "hv" else -0.05)); rig.add_child(tn)
	rig.turret = tn
	tp = Geo.Part.new(tn, MechBuilder.FINE_RANGE)
	var tw := W * (0.62 if mv != "tu" else 0.7); var tl := L * (0.5 if mv != "tu" else 0.5); var thh := Hh * (0.55 if mv != "hv" else 0.45)
	tp.main.box(hull, Geo.xf(Vector3(0, thh * 0.5, 0)), Vector3(tw, thh, tl), thh * 0.22, Vector2(0.8, 0.82), Vector2(1, 1), Vector2(0, -tl * 0.05))
	tp.main.box(trim, Geo.xf(Vector3(0, thh * 0.62, -tl * 0.46), Vector3(-10, 0, 0)), Vector3(tw * 0.78, thh * 0.6, tl * 0.1), thh * 0.08)
	tp.main.cyl(jt, Geo.xf(Vector3(tw * 0.18, thh * 1.04, tl * 0.12)), thh * 0.17, thh * 0.19, thh * 0.1, 10, 0.005)
	tp.fine.pipe(mt, Vector3(-tw * 0.3, thh, tl * 0.3), Vector3(-tw * 0.3, thh + Hh * 0.9, tl * 0.32), Hh * 0.012, 4, true, Hh * 0.006)
	tp.fine.box(jt, Geo.xf(Vector3(-tw * 0.5, thh * 0.45, tl * 0.2)), Vector3(tw * 0.1, thh * 0.5, tl * 0.4), 0.01)
	# armas
	var u := 0.16 * sc
	var cnt := {}
	for w in data.get("wp", []):
		var wkey: String = w[0]; var loc: String = w[1]
		var wkind := MechBuilder.weapon_kind(wkey)
		var idx := int(cnt.get(loc, 0)); cnt[loc] = idx + 1
		var host: Geo.Part = tp; var t := Transform3D()
		if loc == "T":
			var n_t := 0
			for ww in data.get("wp", []): if String(ww[1]) == "T": n_t += 1
			var off := (idx - (n_t - 1) * 0.5) * tw * (0.5 if n_t > 1 else 0.0)
			if wkind == "lrm" or wkind == "srm":
				t = Transform3D(Basis(Vector3.RIGHT, deg_to_rad(8)), Vector3(off * 1.0 + (0.0 if n_t > 1 else tw * 0.45), thh * 0.95, -tl * 0.1))
			else:
				t = Transform3D(Basis(), Vector3(off, thh * 0.55, -tl * 0.5))
		else:
			host = bp
			t = Transform3D(Basis(), Vector3(W * 0.2 * (1 if idx % 2 == 0 else -1), ground + Hh * 0.95, -L * 0.48))
		var length := WeaponParts.build(host, wkind, wkey, t, u, S)
		var m := Marker3D.new(); m.name = "muz_%s_%d" % [loc, idx]; host.node.add_child(m)
		m.transform = Transform3D(t.basis.orthonormalized(), t * Vector3(0, 0, -length))
		m.set_meta("kind", wkind); m.set_meta("loc", loc); m.set_meta("key", wkey)
		rig.muzzle_nodes.append(m); rig.muzzles.append(m)
	bp.finish(); tp.finish()
	rig.height = top + thh
	rig.tri_estimate = bp.tris() + tp.tris()
	return rig
