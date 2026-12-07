class_name MechBuilder
extends RefCounted
## Genera por código un mech articulado y detallado a partir de los datos de reglas (godot/data/mechs.json).
## - Silueta por chasis (art/mech_profiles.gd): bípedo humanoide, pierna de ave, torso de pájaro, cabeza baja, joroba...
## - Mallas biseladas (art/geo.gd), materiales PBR con texturas procedurales (art/mats.gd, art/tex_gen.gd), armas reales.
## - Si existe res://models/mechs/<CLAVE>.glb (o <Nombre>.glb) se usa ese modelo (ver assets/README.md).
## API: MechBuilder.build(key, palette, seed) -> MechRig.

const PALETTES := ArtMats.PAL
const FINE_RANGE := 18.0       ## distancia hasta la que se ven los detalles finos (LOD)
const MODEL_DIRS := ["res://models/mechs/", "res://assets/models/mechs/"]

static func weapon_kind(key: String) -> String:
	var k := key.trim_prefix("C")
	if k.contains("PPC"): return "ppc"
	if k.contains("GAUSS"): return "gauss"
	if k.begins_with("AC") or k.begins_with("UAC") or k.begins_with("LB") or k.begins_with("LBX"): return "cannon"
	if k.contains("LRM"): return "lrm"
	if k.contains("SRM"): return "srm"
	if k == "MG" or key == "MG": return "mg"
	return "laser"

static func load_model(key: String, data: Dictionary) -> Node3D:
	var mapped := ModelLib.make("mechs", key, height_for(float(data.get("t", 50))))
	if mapped != null: return mapped
	for dir in MODEL_DIRS:
		for nm in [key, String(data.get("n", "")).replace(" ", "_"), String(data.get("n", "")).replace(" ", "")]:
			if nm == "": continue
			for ext in [".glb", ".gltf"]:
				var path: String = dir + nm + ext
				if ResourceLoader.exists(path):
					var scn: Resource = load(path)
					if scn is PackedScene: return (scn as PackedScene).instantiate() as Node3D
	return null

static func build(key: String, palette := "steel", seed_value := 0) -> Node3D:
	var data: Dictionary = GameData.mechs.get(key, {})
	var ext := load_model(key, data)
	if ext != null:
		var wrap := MechRig.new(); wrap.name = key; wrap.add_child(ext); wrap.external = true
		wrap.tons = float(data.get("t", 50)); ModelLib.add_muzzles(ext, data.get("wp", []), wrap.muzzle_nodes); wrap.bind(); return wrap
	var b := _Build.new()
	return b.run(key, data, palette, seed_value)

## Altura aproximada (m de juego) de un mech de ese tonelaje.
static func height_for(tons: float) -> float:
	return 1.35 + tons * 0.0085

class _Build extends RefCounted:
	var key := ""
	var P: Dictionary
	var S: Dictionary                ## materiales
	var H := 1.8                     ## altura de diseño
	var u := 0.18                    ## unidad (tamaño de arma)
	var rng := RandomNumberGenerator.new()
	var rig: MechRig
	var parts: Array = []            ## todas las Part para commit
	var by_name := {}
	var tons := 50.0
	var data: Dictionary
	var hip_y := 0.9
	var foot_h := 0.06
	var tw := 0.6; var th := 0.5; var td := 0.35
	var torso_p: Geo.Part
	var head_p: Geo.Part
	var body_p: Geo.Part
	var arm_rest := {}               ## tag -> [shoulder_rest, elbow_rest]
	var arm_style := ""
	var pal_key := "steel"
	var weapon_counts := {}
	var sh_pos := {}                 ## posición de hombros

	func pf(k: String) -> float: return float(P.get(k, 1.0))
	func ps(k: String) -> String: return String(P.get(k, ""))

	func part(nm: String, parent: Node3D, pos: Vector3) -> Geo.Part:
		var n := Node3D.new(); n.name = nm; n.position = pos; parent.add_child(n)
		var p := Geo.Part.new(n, FINE_RANGE)
		parts.append(p); by_name[nm] = p
		return p

	static func seg(lo: Vector3, hi: Vector3, roll := 0.0) -> Transform3D:
		var y := (hi - lo).normalized()
		var x := (Vector3.RIGHT - y * y.dot(Vector3.RIGHT)).normalized()
		var z := x.cross(y)
		var bs := Basis(x, y, z)
		if roll != 0.0: bs = bs * Basis(Vector3.UP, roll)
		return Transform3D(bs, (lo + hi) * 0.5)

	func run(k: String, d: Dictionary, palette: String, seed_value: int) -> Node3D:
		key = k; data = d; pal_key = palette if ArtMats.PAL.has(palette) else "steel"
		tons = float(data.get("t", 50))
		P = MechProfiles.get_profile(String(data.get("n", k)), tons)
		rng.seed = hash(k) + seed_value
		S = ArtMats.hull_set(pal_key)
		H = MechBuilder.height_for(tons)
		u = H * 0.1
		rig = MechRig.new(); rig.name = k; rig.tons = tons; rig.height = H; rig.palette = pal_key
		rig.set_meta("profile", P)
		hip_y = H * 0.50 * pf("legl") * (1.0 if ps("leg") == "human" else 0.97)
		foot_h = H * 0.035
		tw = 0.36 * H * pf("tw"); th = 0.30 * H * pf("th"); td = 0.21 * H * pf("td")
		var body_n := Node3D.new(); body_n.name = "Body"; rig.add_child(body_n)
		body_p = Geo.Part.new(body_n, MechBuilder.FINE_RANGE); parts.append(body_p)
		_pelvis()
		_leg(-1); _leg(1)
		var tn := Node3D.new(); tn.name = "torso"; tn.position = Vector3(0, hip_y + H * 0.045, 0); body_n.add_child(tn)
		torso_p = Geo.Part.new(tn, MechBuilder.FINE_RANGE); parts.append(torso_p); by_name["torso"] = torso_p
		arm_style = ps("arm")
		_torso()
		_head()
		_arm(-1); _arm(1)
		_weapons()
		_jets()
		_decals()
		for p in parts: (p as Geo.Part).finish()
		rig.tri_estimate = 0
		for p in parts: rig.tri_estimate += (p as Geo.Part).tris()
		rig.bind()
		return rig

	# ------------------------------------------------------------------ pelvis y piernas
	func _pelvis() -> void:
		var hw := H * 0.095 * pf("hipw")
		var pw := hw * 2.0 + H * 0.09 * pf("legw")
		var b := body_p.main
		b.box(S["trim"], Geo.xf(Vector3(0, hip_y + H * 0.02, 0)), Vector3(pw, H * 0.075, H * 0.17 * pf("td")), H * 0.012, Vector2(0.95, 0.95), Vector2(0.85, 0.9))
		b.box(S["hull"], Geo.xf(Vector3(0, hip_y + H * 0.045, -H * 0.075 * pf("td")), Vector3(-12, 0, 0)), Vector3(pw * 0.45, H * 0.07, H * 0.04), H * 0.008)
		b.box(S["joint"], Geo.xf(Vector3(0, hip_y + H * 0.005, 0)), Vector3(pw * 0.55, H * 0.05, H * 0.13), H * 0.01)
		body_p.fine.cable(S["joint"], [Vector3(-hw * 0.5, hip_y + H * 0.06, H * 0.075), Vector3(0, hip_y + H * 0.11, H * 0.09), Vector3(hw * 0.5, hip_y + H * 0.06, H * 0.075)], H * 0.006, H * 0.01, 5)

	func _leg(side: int) -> void:
		var tag := "l" if side < 0 else "r"
		var digi := ps("leg") == "digi"
		var hw := H * 0.095 * pf("hipw")
		var lw := H * 0.115 * pf("legw")            ## grosor del muslo
		var th1 := deg_to_rad(36.0 if digi else 6.0)
		var th2 := deg_to_rad(-44.0 if digi else -8.0)
		var V := hip_y - foot_h
		var f1 := 0.47 if digi else 0.5
		var L1 := V * f1 / cos(th1); var L2 := V * (1.0 - f1) / cos(th2)
		var knee_pos := Vector3(0, -cos(th1), -sin(th1)) * L1
		var ankle_pos := Vector3(0, -cos(th2), -sin(th2)) * L2
		var hip := part("hip_" + tag, body_p.node, Vector3(side * hw, hip_y, 0))
		var knee := part("knee_" + tag, hip.node, knee_pos)
		var ankle := part("ankle_" + tag, knee.node, ankle_pos)
		var hull: Material = S["hull"]; var trim: Material = S["trim"]; var jt: Material = S["joint"]; var mt: Material = S["metal"]
		# ---- muslo ----
		var t := seg(knee_pos, Vector3.ZERO)
		var thick := lw * (1.0 if not digi else 0.85)
		hip.main.box(hull, t, Vector3(thick, L1, thick * 0.95), H * 0.012, Vector2(1, 1), Vector2(0.78, 0.82))
		hip.main.cyl(jt, Geo.xf(Vector3(side * thick * 0.02, 0, 0), Vector3(0, 0, 90)), lw * 0.5, lw * 0.5, lw * 1.25, 14, H * 0.006)
		var zb := t.basis.z; var xb := t.basis.x; var yb := t.basis.y
		hip.main.box(trim, Transform3D(t.basis, t.origin + xb * side * thick * 0.52 + yb * L1 * 0.05), Vector3(thick * 0.2, L1 * 0.78, thick * 0.9), H * 0.008, Vector2(1, 1), Vector2(0.85, 0.9))
		hip.main.box(hull, Transform3D(t.basis, t.origin - zb * thick * 0.5 + yb * L1 * 0.08), Vector3(thick * 0.85, L1 * 0.7, thick * 0.22), H * 0.01, Vector2(1, 1), Vector2(0.8, 0.9))
		# falda de cadera
		hip.main.box(hull, Geo.xf(Vector3(side * thick * 0.18, H * 0.015, -H * 0.005), Vector3(0, 0, side * 10)), Vector3(thick * 1.25, H * 0.06, thick * 1.15), H * 0.01, Vector2(0.95, 0.95), Vector2(0.9, 0.9))
		# ---- rodilla ----
		var kr := lw * 0.34
		knee.main.cyl(jt, Geo.xf(Vector3.ZERO, Vector3(0, 0, 90)), kr, kr, thick * 0.95, 14, H * 0.006)
		knee.main.cyl(mt, Geo.xf(Vector3(side * thick * 0.6, 0, 0), Vector3(0, 0, 90)), kr * 0.55, kr * 0.55, H * 0.012, 12)
		if digi:
			knee.main.box(hull, Geo.xf(Vector3(0, kr * 0.2, -kr * 0.95), Vector3(20, 0, 0)), Vector3(thick * 0.8, kr * 1.8, kr * 1.0), H * 0.01, Vector2(0.8, 0.9), Vector2(1, 1))
		else:
			knee.main.box(hull, Geo.xf(Vector3(0, kr * 0.15, -kr * 1.1), Vector3(-10, 0, 0)), Vector3(thick * 0.82, kr * 1.7, kr * 1.1), H * 0.012, Vector2(0.9, 0.85), Vector2(1, 1))
		# ---- espinilla ----
		var t2 := seg(ankle_pos, Vector3.ZERO)
		var sthick := thick * (0.78 if digi else 0.92)
		knee.main.box(hull, t2, Vector3(sthick, L2, sthick), H * 0.012, Vector2(1, 1), Vector2(0.72 if not digi else 0.55, 0.72 if not digi else 0.6))
		var zb2 := t2.basis.z; var xb2 := t2.basis.x; var yb2 := t2.basis.y
		if digi:
			knee.main.box(trim, Transform3D(t2.basis, t2.origin - zb2 * sthick * 0.45 + yb2 * L2 * 0.12), Vector3(sthick * 0.7, L2 * 0.65, sthick * 0.25), H * 0.008, Vector2(1, 1), Vector2(0.6, 0.9))
		else:
			knee.main.box(hull, Transform3D(t2.basis, t2.origin + zb2 * sthick * 0.52 + yb2 * L2 * 0.1), Vector3(sthick * 0.95, L2 * 0.62, sthick * 0.4), H * 0.012, Vector2(1, 1), Vector2(0.75, 0.6))
			knee.main.box(trim, Transform3D(t2.basis, t2.origin + xb2 * side * sthick * 0.5 + yb2 * L2 * 0.12), Vector3(sthick * 0.2, L2 * 0.7, sthick * 0.8), H * 0.008)
		# ---- pistón hidráulico (muslo + espinilla) ----
		var mid := Vector3(0, -L1 * 0.5, 0.0) * 0.0
		var pa := knee_pos * 0.35 + Vector3(0, 0, thick * 0.62)
		var pb := knee_pos + Vector3(0, 0, thick * 0.6)
		var pc := Vector3(0, 0, sthick * 0.58) + ankle_pos * 0.25
		hip.fine.pipe(jt, pa, pa.lerp(pb, 0.8), H * 0.014, 8)
		hip.fine.pipe(mt, pa.lerp(pb, 0.78), pb, H * 0.009, 6)
		knee.fine.pipe(mt, Vector3(0, 0, thick * 0.6), pc * 0.5, H * 0.009, 6)
		knee.fine.pipe(jt, pc * 0.5, pc, H * 0.013, 8)
		knee.fine.cable(jt, [Vector3(side * sthick * 0.3, 0, thick * 0.5), Vector3(side * sthick * 0.4, ankle_pos.y * 0.5, ankle_pos.z * 0.5 + sthick * 0.5), Vector3(side * sthick * 0.3, ankle_pos.y * 0.9, ankle_pos.z * 0.9 + sthick * 0.4)], H * 0.005, H * 0.012, 4)
		# ---- pie ----
		var fw := lw * 1.15 * pf("foot"); var fl := H * 0.20 * pf("foot")
		var fb := ankle.main
		fb.cyl(jt, Geo.xf(Vector3.ZERO, Vector3(0, 0, 90)), kr * 0.7, kr * 0.7, sthick * 0.9, 12, H * 0.004)
		if digi:
			for i in 3:
				var ang := deg_to_rad((i - 1) * 24.0)
				var tl := fl * (1.0 if i == 1 else 0.82)
				var dir := Vector3(sin(ang), 0, -cos(ang))
				var base := Vector3(0, -foot_h * 0.45, 0)
				var xs := dir.cross(Vector3.UP).normalized()
				var tb := Basis(xs, dir, xs.cross(dir))
				fb.box(hull, Transform3D(tb, base + dir * tl * 0.5), Vector3(fw * 0.42, tl, foot_h * 0.9), H * 0.006, Vector2(0.55, 1), Vector2(1, 1))
				fb.pipe(mt, base + dir * tl * 0.95, base + dir * tl * 1.12 + Vector3(0, -foot_h * 0.15, 0), H * 0.008, 5, true, H * 0.002)
			fb.box(trim, Geo.xf(Vector3(0, -foot_h * 0.4, fl * 0.12)), Vector3(fw * 0.7, foot_h * 1.1, fl * 0.38), H * 0.008, Vector2(1, 0.8), Vector2(1, 1))
			fb.box(hull, Geo.xf(Vector3(0, -foot_h * 0.1 + foot_h * 0.3, -fl * 0.12), Vector3(18, 0, 0)), Vector3(fw * 0.55, foot_h * 0.5, fl * 0.5), H * 0.006, Vector2(0.8, 0.7))
		else:
			fb.box(hull, Geo.xf(Vector3(0, -foot_h * 0.45, -fl * 0.22)), Vector3(fw, foot_h * 1.05, fl), H * 0.01, Vector2(0.95, 0.8), Vector2(1, 1))
			fb.box(trim, Geo.xf(Vector3(0, -foot_h * 0.5, -fl * 0.62), Vector3(14, 0, 0)), Vector3(fw * 0.9, foot_h * 0.8, fl * 0.3), H * 0.008, Vector2(0.85, 0.8), Vector2(1, 1))
			fb.box(hull, Geo.xf(Vector3(0, foot_h * 0.25, fl * 0.05)), Vector3(fw * 0.62, foot_h * 0.75, fl * 0.45), H * 0.008, Vector2(0.9, 0.9))
			ankle.fine.box(jt, Geo.xf(Vector3(0, foot_h * 0.55, -fl * 0.02)), Vector3(fw * 0.5, foot_h * 0.3, fl * 0.3), H * 0.004)

	# ------------------------------------------------------------------ torso
	func _torso() -> void:
		var kind := ps("torso")
		var b := torso_p.main; var f := torso_p.fine
		var hull: Material = S["hull"]; var trim: Material = S["trim"]; var jt: Material = S["joint"]; var mt: Material = S["metal"]
		var lean := deg_to_rad(pf("lean"))
		# cintura
		b.box(jt, Geo.xf(Vector3(0, th * 0.06, 0)), Vector3(tw * 0.55, th * 0.18, td * 0.8), H * 0.01)
		if kind == "bird":
			_torso_bird(); return
		var ch := th * 0.76; var cy := th * 0.22 + ch * 0.5
		var taper_b := Vector2(0.72, 0.86); var taper_t := Vector2(1.0, 1.0)
		match kind:
			"box": taper_b = Vector2(0.9, 0.95)
			"wide": taper_b = Vector2(0.8, 0.9)
			"low": taper_b = Vector2(0.66, 0.85); taper_t = Vector2(1.05, 1.0)
			"hunch": taper_b = Vector2(0.75, 0.9)
		var cxf := Geo.xf(Vector3(0, cy, -td * 0.02), Vector3(-rad_to_deg(lean) * 0.0 - pf("lean") * 0.6, 0, 0))
		b.box(hull, cxf, Vector3(tw, ch, td), H * 0.014, taper_t, taper_b)
		# placa frontal inclinada y vientre
		b.box(trim, Geo.xf(Vector3(0, cy + ch * 0.05, -td * 0.5), Vector3(-14, 0, 0)), Vector3(tw * 0.78, ch * 0.78, td * 0.14), H * 0.012, Vector2(0.9, 0.9), Vector2(1, 1))
		b.box(hull, Geo.xf(Vector3(0, th * 0.2, -td * 0.34)), Vector3(tw * 0.5, th * 0.2, td * 0.4), H * 0.01, Vector2(1, 1), Vector2(0.8, 0.9))
		# yugo de hombros
		b.box(hull, Geo.xf(Vector3(0, th * 0.93, 0.0)), Vector3(tw * 1.04, th * 0.16, td * 0.92), H * 0.012, Vector2(0.92, 0.9), Vector2(1, 1))
		# costados de aire
		for side in [-1, 1]:
			b.box(trim, Geo.xf(Vector3(side * tw * 0.505, cy, 0)), Vector3(tw * 0.08, ch * 0.7, td * 0.7), H * 0.01)
			for i in 4:
				f.box(jt, Geo.xf(Vector3(side * tw * 0.55, cy - ch * 0.25 + i * ch * 0.16, 0.0)), Vector3(tw * 0.03, ch * 0.05, td * 0.55), H * 0.003)
		# rejillas frontales (fine)
		for i in 3:
			f.box(jt, Geo.xf(Vector3(0, th * 0.22 + i * th * 0.055, -td * 0.575), Vector3(-14, 0, 0)), Vector3(tw * 0.5, th * 0.025, td * 0.04), H * 0.002)
		match kind:
			"wide":
				for side in [-1, 1]:
					b.box(trim, Geo.xf(Vector3(side * tw * 0.55, th * 0.55, -td * 0.1)), Vector3(tw * 0.22, th * 0.55, td * 0.85), H * 0.012, Vector2(0.9, 0.9), Vector2(1, 1))
			"hunch":
				var hs := -1 if ps("hump") == "l" else 1
				b.box(hull, Geo.xf(Vector3(hs * tw * 0.3, th * 1.12, td * 0.05)), Vector3(tw * 0.5, th * 0.36, td * 0.95), H * 0.016, Vector2(0.8, 0.85), Vector2(1, 1))
				b.box(trim, Geo.xf(Vector3(hs * tw * 0.3, th * 1.32, -td * 0.05)), Vector3(tw * 0.34, th * 0.1, td * 0.6), H * 0.01)
			"low":
				b.box(hull, Geo.xf(Vector3(0, th * 1.0, -td * 0.02)), Vector3(tw * 1.12, th * 0.22, td * 1.0), H * 0.014, Vector2(0.9, 0.9), Vector2(1, 0.95))
		# mochila
		var pk := pf("pack")
		var pkb := Geo.xf(Vector3(0, th * 0.62, td * 0.5 + td * 0.16 * pk))
		b.box(trim, pkb, Vector3(tw * 0.68, th * 0.78, td * 0.34 * pk), H * 0.012, Vector2(0.9, 0.9), Vector2(1, 1))
		for sx in [-1, 1]:
			b.pipe(mt, Vector3(sx * tw * 0.2, th * 0.95, td * 0.62), Vector3(sx * tw * 0.2, th * 1.2 + H * 0.02 * pk, td * 0.62), H * 0.017 * pk, 10, true, H * 0.014 * pk)
			f.pipe(jt, Vector3(sx * tw * 0.2, th * 1.18 + H * 0.02 * pk, td * 0.62), Vector3(sx * tw * 0.2, th * 1.22 + H * 0.02 * pk, td * 0.62), H * 0.019 * pk, 10)
		for i in 5:
			f.box(jt, Geo.xf(Vector3(0, th * (0.35 + i * 0.1), td * 0.5 + td * 0.34 * pk + H * 0.003)), Vector3(tw * 0.5, th * 0.04, H * 0.008), H * 0.002)
		if P.get("fins", false):
			for sx in [-1, 1]:
				b.box(hull, Geo.xf(Vector3(sx * tw * 0.4, th * 1.15, td * 0.5), Vector3(0, 0, sx * 12)), Vector3(H * 0.012, th * 0.7, td * 0.55), H * 0.004, Vector2(1, 0.4), Vector2(1, 1))

	func _torso_bird() -> void:
		var b := torso_p.main; var f := torso_p.fine
		var hull: Material = S["hull"]; var trim: Material = S["trim"]; var jt: Material = S["joint"]; var mt: Material = S["metal"]
		var L := td * 2.9
		b.box(hull, Geo.xf(Vector3(0, th * 0.5, td * 0.1)), Vector3(tw * 0.9, th * 0.78, L * 0.62), H * 0.014, Vector2(0.92, 0.9), Vector2(0.8, 0.85))
		# morro (la sección superior apunta hacia delante, estrechándose)
		b.box(trim, Transform3D(Basis.from_euler(Vector3(deg_to_rad(-90), 0, 0)), Vector3(0, th * 0.5, -L * 0.12 - L * 0.22)), Vector3(tw * 0.8, L * 0.5, th * 0.7), H * 0.012, Vector2(0.55, 0.55), Vector2(1, 1))
		# cubierta superior inclinada
		b.box(hull, Geo.xf(Vector3(0, th * 0.9, td * 0.25), Vector3(8, 0, 0)), Vector3(tw * 0.82, th * 0.12, L * 0.55), H * 0.01, Vector2(0.85, 0.9), Vector2(1, 1))
		# vientre y motor trasero
		b.box(jt, Geo.xf(Vector3(0, th * 0.12, -td * 0.05)), Vector3(tw * 0.6, th * 0.14, L * 0.5), H * 0.01)
		var pk := pf("pack")
		b.box(trim, Geo.xf(Vector3(0, th * 0.55, td * 0.1 + L * 0.34)), Vector3(tw * 0.62, th * 0.62, L * 0.2 * pk), H * 0.012, Vector2(0.8, 0.8), Vector2(1, 1))
		for sx in [-1, 1]:
			b.pipe(mt, Vector3(sx * tw * 0.22, th * 0.55, td * 0.1 + L * 0.44), Vector3(sx * tw * 0.22, th * 0.55, td * 0.1 + L * 0.53), H * 0.022 * pk, 10, true, H * 0.027 * pk)
			f.pipe(ArtMats.emissive(Color("#ff8f3a"), 0.8), Vector3(sx * tw * 0.22, th * 0.55, td * 0.1 + L * 0.53), Vector3(sx * tw * 0.22, th * 0.55, td * 0.1 + L * 0.535), H * 0.02 * pk, 10)
		# paneles laterales
		for side in [-1, 1]:
			b.box(trim, Geo.xf(Vector3(side * tw * 0.46, th * 0.5, td * 0.1)), Vector3(tw * 0.08, th * 0.55, L * 0.4), H * 0.008)
			for i in 3:
				f.box(jt, Geo.xf(Vector3(side * tw * 0.51, th * 0.55, td * 0.1 - L * 0.1 + i * L * 0.1)), Vector3(tw * 0.02, th * 0.3, L * 0.04), H * 0.002)

	# ------------------------------------------------------------------ cabeza
	func _head() -> void:
		var kind := ps("head")
		var hs := pf("hs")
		var hn := Node3D.new(); hn.name = "head"
		var bird := ps("torso") == "bird"
		var tyz := Vector3(0, th * 0.98, -td * 0.12)
		if bird: tyz = Vector3(0, th * 0.88, -td * 1.55)
		elif kind == "low" or kind == "skull": tyz = Vector3(0, th * 0.96, -td * 0.2)
		elif ps("torso") == "hunch": tyz = Vector3(0, th * 0.96, -td * 0.3)
		hn.position = tyz
		torso_p.node.add_child(hn)
		head_p = Geo.Part.new(hn, MechBuilder.FINE_RANGE); parts.append(head_p); by_name["head"] = head_p
		var b := head_p.main; var f := head_p.fine
		var hull: Material = S["hull"]; var trim: Material = S["trim"]; var jt: Material = S["joint"]; var mt: Material = S["metal"]; var gl: Material = S["glass"]
		var hh := H * 0.092 * hs
		var vis := ArtMats.emissive(Color("#ffb347"), 2.2)
		match kind:
			"canopy":
				var cw := hh * (1.55 if bird else 1.4); var cl := hh * (2.2 if bird else 1.7)
				b.box(trim, Geo.xf(Vector3(0, hh * 0.1, 0)), Vector3(cw * 1.1, hh * 0.35, cl * 1.05), H * 0.01, Vector2(0.95, 0.9), Vector2(1, 1))
				b.sphere(gl, Geo.xf(Vector3(0, hh * 0.22, -cl * 0.02), Vector3.ZERO, Vector3(cw * 0.5, hh * 0.85, cl * 0.5) / (cw * 0.5)), cw * 0.5, 12, 0, 90)
				# marco del parabrisas
				for i in 3:
					var zf := -cl * 0.3 + i * cl * 0.28
					f.cyl(hull, Geo.xf(Vector3(0, hh * 0.22, zf), Vector3(0, 0, 90)), cw * 0.04, cw * 0.04, cw * 0.98, 8)
				f.box(hull, Geo.xf(Vector3(0, hh * 0.22 + hh * 0.82, -cl * 0.02)), Vector3(cw * 0.06, hh * 0.04, cl * 0.9), H * 0.003)
			"dome", "skull":
				var sk := kind == "skull"
				b.sphere(hull, Geo.xf(Vector3(0, hh * 0.45, 0), Vector3.ZERO, Vector3(1.0, 0.85, 1.05)), hh * 0.62, 14, -10, 90)
				b.box(trim, Geo.xf(Vector3(0, hh * 0.2, -hh * 0.18), Vector3(-8, 0, 0)), Vector3(hh * 0.95, hh * 0.38, hh * 0.85), H * 0.008, Vector2(1, 1), Vector2(0.9, 0.9))
				b.box(jt, Geo.xf(Vector3(0, hh * 0.1, -hh * 0.5), Vector3(-4, 0, 0)), Vector3(hh * 0.75, hh * 0.13, hh * 0.1))
				b.box(vis, Geo.xf(Vector3(0, hh * 0.3, -hh * 0.585), Vector3(-6, 0, 0)), Vector3(hh * 0.62, hh * 0.1 if not sk else hh * 0.07, hh * 0.04))
				if sk:
					b.box(trim, Geo.xf(Vector3(0, -hh * 0.08, -hh * 0.35)), Vector3(hh * 0.62, hh * 0.22, hh * 0.5), H * 0.006, Vector2(0.9, 0.9), Vector2(1, 1))
					for i in 4: f.box(jt, Geo.xf(Vector3((i - 1.5) * hh * 0.14, -hh * 0.1, -hh * 0.61)), Vector3(hh * 0.05, hh * 0.18, hh * 0.03))
			"wedge":
				b.box(hull, Geo.xf(Vector3(0, hh * 0.35, 0)), Vector3(hh * 1.05, hh * 0.7, hh * 1.2), H * 0.01, Vector2(0.85, 0.5), Vector2(1, 1), Vector2(0, -hh * 0.2))
				b.box(vis, Geo.xf(Vector3(0, hh * 0.38, -hh * 0.55), Vector3(-30, 0, 0)), Vector3(hh * 0.82, hh * 0.1, hh * 0.04))
				b.box(trim, Geo.xf(Vector3(0, hh * 0.05, -hh * 0.1)), Vector3(hh * 0.8, hh * 0.18, hh * 0.9), H * 0.006)
			"low":
				b.box(hull, Geo.xf(Vector3(0, hh * 0.15, 0)), Vector3(hh * 1.2, hh * 0.55, hh * 1.1), H * 0.01, Vector2(0.85, 0.85), Vector2(1, 1))
				b.box(vis, Geo.xf(Vector3(0, hh * 0.2, -hh * 0.56)), Vector3(hh * 0.9, hh * 0.09, hh * 0.03))
				b.box(trim, Geo.xf(Vector3(0, hh * 0.46, -hh * 0.12)), Vector3(hh * 0.9, hh * 0.1, hh * 0.7), H * 0.006)
			_: # visor / box
				var bx := kind == "box"
				b.box(hull, Geo.xf(Vector3(0, hh * 0.45, 0)), Vector3(hh * (1.15 if bx else 1.0), hh * (0.85 if bx else 0.9), hh * 1.1), H * 0.012, Vector2(0.9, 0.85), Vector2(1, 1))
				b.box(trim, Geo.xf(Vector3(0, hh * 0.2, -hh * 0.5), Vector3(-10, 0, 0)), Vector3(hh * 0.95, hh * 0.4, hh * 0.18), H * 0.008, Vector2(1, 1), Vector2(0.9, 1))
				b.box(vis, Geo.xf(Vector3(0, hh * 0.52, -hh * 0.555), Vector3(-6, 0, 0)), Vector3(hh * 0.78, hh * 0.17, hh * 0.04))
				b.box(gl, Geo.xf(Vector3(0, hh * 0.52, -hh * 0.56), Vector3(-6, 0, 0)), Vector3(hh * 0.8, hh * 0.19, hh * 0.015))
				b.box(trim, Geo.xf(Vector3(0, hh * 0.92, -hh * 0.1)), Vector3(hh * 0.7, hh * 0.1, hh * 0.7), H * 0.006)
		# cuello
		b.cyl(jt, Geo.xf(Vector3(0, -hh * 0.1, 0)), hh * 0.28, hh * 0.32, hh * 0.3, 8)
		# antenas
		var n_ant := int(P.get("antenna", 1))
		for i in n_ant:
			var sx := 1.0 if i % 2 == 0 else -1.0
			var ax := hh * (0.45 + i * 0.06) * sx
			b.pipe(mt, Vector3(ax, hh * 0.55, hh * 0.35), Vector3(ax * 1.15, hh * (1.7 + i * 0.35), hh * 0.5), H * 0.0035, 4, true, H * 0.002)
		f.box(jt, Geo.xf(Vector3(hh * 0.5, hh * 0.35, -hh * 0.2)), Vector3(hh * 0.12, hh * 0.18, hh * 0.3), H * 0.002)

	# ------------------------------------------------------------------ brazos
	func _arm(side: int) -> void:
		var tag := "l" if side < 0 else "r"
		var bird := ps("torso") == "bird"
		var sh := pf("sh"); var aw := H * 0.062 * pf("armw")
		var style := arm_style
		var ua := H * (0.145 if style != "stub" else 0.085) * pf("arml")
		var fa := H * (0.15 if style != "stub" else 0.09) * pf("arml")
		var pw := H * 0.085 * sh
		var sx := side * (tw * 0.5 + pw * 0.4)
		var sy := th * 0.8
		var sz := 0.0
		if bird:
			sx = side * (tw * 0.5 + aw * 0.5); sy = th * 0.35; sz = -td * 0.9
		var shp := part("shoulder_" + tag, torso_p.node, Vector3(sx, sy, sz))
		sh_pos[tag] = shp.node.position
		var hull: Material = S["hull"]; var trim: Material = S["trim"]; var jt: Material = S["joint"]; var mt: Material = S["metal"]
		var has_w := _arm_has_weapon(tag)
		var rest_sh := 0.10 if has_w else 0.0
		var rest_el := 0.42 if has_w else 0.18
		if style == "stub": rest_el = 0.3
		arm_rest[tag] = [rest_sh, rest_el]
		shp.node.rotation.x = rest_sh
		var elbow := part("elbow_" + tag, shp.node, Vector3(side * aw * 0.05, -ua, 0))
		elbow.node.rotation.x = rest_el
		# hombrera + rótula
		var sb := shp.main
		sb.sphere(jt, Geo.xf(), aw * 0.75, 12)
		if style != "stub":
			sb.box(hull, Geo.xf(Vector3(side * pw * 0.12, pw * 0.1, 0)), Vector3(pw, pw * 0.8, pw * 1.12), H * 0.014, Vector2(1.0, 1.0), Vector2(0.72, 0.8))
			sb.box(trim, Geo.xf(Vector3(side * pw * 0.12, pw * 0.58, 0)), Vector3(pw * 0.86, pw * 0.14, pw * 0.98), H * 0.008, Vector2(0.9, 0.9), Vector2(1, 1))
			sb.box(trim, Geo.xf(Vector3(side * (pw * 0.52), pw * 0.05, 0)), Vector3(pw * 0.12, pw * 0.56, pw * 0.9), H * 0.006)
			shp.fine.box(jt, Geo.xf(Vector3(side * pw * 0.12, pw * 0.25, -pw * 0.59)), Vector3(pw * 0.6, pw * 0.08, pw * 0.04))
		else:
			sb.box(hull, Geo.xf(Vector3(side * aw * 0.3, aw * 0.15, 0)), Vector3(aw * 1.3, aw * 1.1, aw * 1.4), H * 0.01)
		# brazo superior
		var thick := aw * (1.0 if style == "std" else 1.15)
		sb.box(hull, seg(Vector3(0, -ua, 0), Vector3(0, -aw * 0.3, 0)), Vector3(thick, ua - aw * 0.3, thick), H * 0.01, Vector2(1, 1), Vector2(0.85, 0.85))
		shp.fine.pipe(jt, Vector3(side * thick * 0.55, -ua * 0.25, thick * 0.1), Vector3(side * thick * 0.55, -ua * 0.85, thick * 0.1), H * 0.008, 6)
		# codo
		var eb := elbow.main
		eb.cyl(jt, Geo.xf(Vector3.ZERO, Vector3(0, 0, 90)), thick * 0.52, thick * 0.52, thick * 1.12, 12, H * 0.004)
		eb.box(trim, Geo.xf(Vector3(0, thick * 0.1, -thick * 0.55), Vector3(-15, 0, 0)), Vector3(thick * 0.85, thick * 0.6, thick * 0.4), H * 0.008, Vector2(1, 1), Vector2(0.9, 1))
		# antebrazo
		var fth := thick * 1.15
		match style:
			"gun", "pod":
				var gw := thick * (2.0 if style == "pod" else 1.7); var gl := fa * 1.3
				eb.box(hull, seg(Vector3(0, -gl, 0), Vector3(0, -thick * 0.2, 0)), Vector3(gw, gl - thick * 0.2, gw * 0.92), H * 0.012, Vector2(1, 1), Vector2(0.92, 0.85))
				eb.box(trim, Geo.xf(Vector3(side * gw * 0.5, -gl * 0.5, 0)), Vector3(gw * 0.14, gl * 0.75, gw * 0.8), H * 0.008)
				eb.box(trim, Geo.xf(Vector3(0, -gl, -gw * 0.1), Vector3(0, 0, 0)), Vector3(gw * 1.02, gw * 0.14, gw * 1.0), H * 0.008)
				elbow.fine.box(jt, Geo.xf(Vector3(0, -gl * 0.5, gw * 0.5)), Vector3(gw * 0.5, gl * 0.4, gw * 0.1))
			"stub":
				eb.box(hull, seg(Vector3(0, -fa, 0), Vector3(0, -thick * 0.2, 0)), Vector3(thick * 1.1, fa - thick * 0.2, thick * 1.1), H * 0.008, Vector2(1, 1), Vector2(0.8, 0.8))
			_:
				eb.box(hull, seg(Vector3(0, -fa, 0), Vector3(0, -thick * 0.2, 0)), Vector3(fth, fa - thick * 0.2, fth * 1.05), H * 0.012, Vector2(1, 1), Vector2(0.78, 0.85))
				eb.box(trim, Geo.xf(Vector3(side * fth * 0.52, -fa * 0.5, 0)), Vector3(fth * 0.16, fa * 0.7, fth * 0.9), H * 0.006)
				elbow.fine.pipe(mt, Vector3(0, -fa * 0.2, fth * 0.52), Vector3(0, -fa * 0.8, fth * 0.52), H * 0.007, 5)
				if not has_w:
					# mano
					eb.box(jt, Geo.xf(Vector3(0, -fa - thick * 0.15, 0)), Vector3(thick * 1.0, thick * 0.8, thick * 1.05), H * 0.008)
					for i in 3:
						elbow.fine.box(hull, Geo.xf(Vector3((i - 1) * thick * 0.3, -fa - thick * 0.7, -thick * 0.15)), Vector3(thick * 0.22, thick * 0.6, thick * 0.3), H * 0.003)
		# escudo / antebrazo acorazado
		if ps("shield") == tag:
			eb.box(hull, Geo.xf(Vector3(side * fth * 0.55, -fa * 0.45, -fth * 0.1)), Vector3(fth * 0.22, fa * 1.15, fth * 1.7), H * 0.012, Vector2(1, 1), Vector2(1, 0.9))

	func _arm_has_weapon(tag: String) -> bool:
		var loc := "LA" if tag == "l" else "RA"
		for w in data.get("wp", []):
			if String(w[1]) == loc: return true
		return false

	# ------------------------------------------------------------------ armas
	func _weapons() -> void:
		var idxc := {}
		for w in data.get("wp", []):
			var wkey: String = w[0]; var loc: String = w[1]
			var kind := MechBuilder.weapon_kind(wkey)
			var idx := int(idxc.get(loc, 0)); idxc[loc] = idx + 1
			var host: Geo.Part; var t := Transform3D()
			var sz := WeaponParts.size_of(wkey)
			match loc:
				"LA", "RA":
					var tag := "l" if loc == "LA" else "r"
					var side := -1 if tag == "l" else 1
					host = by_name["elbow_" + tag]
					var rest: Array = arm_rest[tag]
					var comp := Basis(Vector3.RIGHT, -(float(rest[0]) + float(rest[1])))
					var aw := H * 0.062 * pf("armw")
					var fa := H * (0.15 if arm_style != "stub" else 0.09) * pf("arml")
					var big := (kind == "ppc" or kind == "cannon" or kind == "gauss")
					var fy := -fa * (1.2 if arm_style in ["gun", "pod"] else 0.95)
					var pos := Vector3.ZERO
					# ranuras alrededor del extremo del antebrazo
					var slots := [Vector3(0, 0, 0), Vector3(1, 0, 0), Vector3(-1, 0, 0), Vector3(0, 1, 0), Vector3(1, 1, 0), Vector3(-1, 1, 0)]
					var sl: Vector3 = slots[idx % slots.size()]
					if kind == "lrm" or kind == "srm":
						pos = Vector3(side * aw * 1.9 + sl.x * side * u * 0.5, fy * 0.55 + sl.y * u * 0.5, -aw * 0.2)
					elif big:
						pos = Vector3(sl.x * u * 0.55 * side, fy + sl.y * u * 0.4, -aw * 0.8)
					else:
						pos = Vector3(side * aw * (0.75 + sl.x * 0.9 * side * -1.0 * 0.0 + (0.0 if idx == 0 else 0.7)), fy + aw * 0.2 + sl.y * aw * 0.8, -aw * 0.95)
						if arm_style == "stub": pos = Vector3(sl.x * aw * 0.5, fy * 0.9, -aw * 0.8)
					t = Transform3D(comp, pos)
				"LT", "RT":
					host = torso_p
					var side := -1 if loc == "LT" else 1
					var is_hump := ps("hump") == ("l" if loc == "LT" else "r") and kind == "cannon"
					if kind == "lrm" or kind == "srm":
						var g := WeaponParts.missile_grid(int(sz) if sz > 1.0 else 6)
						var cell := (0.24 if kind == "lrm" else 0.28) * u
						var hrack := g.y * cell + 0.16 * u
						var wrack := g.x * cell + 0.16 * u
						if ps("torso") == "bird":
							t = Transform3D(Basis(Vector3.RIGHT, deg_to_rad(8)), Vector3(side * (tw * 0.45 + wrack * 0.5), th * 0.55 + idx * hrack * 1.05, -td * 1.0))
						elif idx == 0 and sz >= 10:
							var xo := side * (tw * 0.5 - wrack * 0.12)
							t = Transform3D(Basis(Vector3.RIGHT, deg_to_rad(12)), Vector3(xo, th * 1.0 + hrack * 0.5, -td * 0.2))
						else:
							t = Transform3D(Basis(Vector3.RIGHT, deg_to_rad(10)), Vector3(side * (tw * 0.5 - wrack * 0.12), th * 1.0 + hrack * 0.5 + idx * hrack * 1.05, -td * 0.2))
					elif is_hump:
						t = Transform3D(Basis(), Vector3(side * tw * 0.3, th * 1.14, -td * 0.35))
					else:
						var yy := th * (0.5 + idx * 0.2)
						t = Transform3D(Basis(), Vector3(side * tw * (0.32 + (0.06 if kind == "laser" else 0.0)), yy, -td * 0.55 if ps("torso") != "bird" else -td * 1.35))
				"CT":
					host = torso_p
					var ox := (idx - 0.5) * u * 0.5 if idx > 0 else 0.0
					t = Transform3D(Basis(), Vector3(ox, th * 0.4, -td * 0.58 if ps("torso") != "bird" else -td * 1.6))
				"H":
					host = head_p
					var hh := H * 0.092 * pf("hs")
					t = Transform3D(Basis(), Vector3(hh * 0.5 * (1 if idx % 2 == 0 else -1), hh * 0.35, -hh * 0.5))
				_:
					host = torso_p; t = Transform3D(Basis(), Vector3(0, th * 0.5, -td * 0.55))
			var wu := u * (0.8 if loc == "H" else 1.0)
			var length := WeaponParts.build(host, kind, wkey, t, wu, S)
			var m := Marker3D.new()
			m.name = "muz_%s_%d" % [loc, idx]
			host.node.add_child(m)
			m.transform = Transform3D(t.basis.orthonormalized(), t * Vector3(0, 0, -length))
			m.set_meta("kind", kind); m.set_meta("loc", loc); m.set_meta("key", wkey)
			rig.muzzle_nodes.append(m)
			rig.muzzles.append(m)

	# ------------------------------------------------------------------ propulsores de salto
	func _jets() -> void:
		var n := int(data.get("j", 0))
		if n <= 0: return
		var jn := Node3D.new(); jn.name = "jets"; torso_p.node.add_child(jn)
		var bird := ps("torso") == "bird"
		var tb := torso_p.main
		var mt: Material = S["metal"]; var jt: Material = S["joint"]
		var z := td * 0.78 if not bird else td * 1.7
		var cnt := 2 if n < 6 else 4
		for i in cnt:
			var sx := -1.0 if i % 2 == 0 else 1.0
			var x := sx * tw * (0.34 if i < 2 else 0.18)
			var y := th * (0.2 if i < 2 else 0.05)
			var zz := z + (0.0 if i < 2 else td * 0.1)
			tb.cyl(jt, Geo.xf(Vector3(x, y, zz), Vector3(10, 0, 0)), H * 0.024, H * 0.034, H * 0.075, 10, H * 0.004)
			tb.cyl(mt, Geo.xf(Vector3(x, y - H * 0.04, zz + H * 0.007), Vector3(10, 0, 0)), H * 0.034, H * 0.024, H * 0.022, 10)
			var flame := MeshInstance3D.new(); flame.name = "flame_%d" % i
			var cone := CylinderMesh.new(); cone.top_radius = H * 0.026; cone.bottom_radius = 0.0; cone.height = H * 0.2; cone.radial_segments = 8
			flame.mesh = cone; flame.material_override = ArtMats.glow(Color(0.55, 0.75, 1.0, 0.85), null, 2.2)
			flame.position = Vector3(x, y - H * 0.04 - H * 0.1, zz + H * 0.02); flame.rotation_degrees = Vector3(10, 0, 0)
			flame.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; flame.visible = false
			jn.add_child(flame)
			rig.jet_flames.append(flame)
		# también en las piernas (si son de ave)
		var jl := OmniLight3D.new(); jl.name = "jet_light"; jl.light_color = Color(0.6, 0.8, 1.0); jl.light_energy = 0.0; jl.omni_range = H * 2.0
		jl.position = Vector3(0, th * 0.1, z); jn.add_child(jl)
		rig.jet_light = jl

	# ------------------------------------------------------------------ decales (número y escudo)
	func _decals() -> void:
		var numtxt := str((absi(hash(key) + int(rng.seed)) % 99) + 1)
		var pal := ArtMats.palette(pal_key)
		var c1: Color = pal[1]; var c2: Color = pal[0]
		var pw := H * 0.085 * pf("sh")
		if arm_style == "stub": return
		for tag in ["l", "r"]:
			var side := -1 if tag == "l" else 1
			var shp: Geo.Part = by_name["shoulder_" + tag]
			var q := QuadMesh.new(); q.size = Vector2(pw * 0.62, pw * 0.62)
			var mi := MeshInstance3D.new(); mi.mesh = q; mi.name = "decal"
			mi.position = Vector3(side * (pw * 0.12 + pw * 0.585), pw * 0.08, 0)
			mi.rotation_degrees = Vector3(0, 90 * side, 0)
			mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
			if tag == "r":
				var tx := TexGen.number(numtxt, Color(0.95, 0.93, 0.85))
				mi.material_override = ArtMats.decal(tx)
				q.size = Vector2(pw * 0.62 * numtxt.length() * 0.62, pw * 0.5)
			else:
				mi.material_override = ArtMats.decal(TexGen.emblem(absi(hash(pal_key)) % 6, c1.lightened(0.15), c2))
			shp.node.add_child(mi)
