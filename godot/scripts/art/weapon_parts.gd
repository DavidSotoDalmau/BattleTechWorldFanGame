class_name WeaponParts
extends RefCounted
## Armas 3D realistas (láser, PPC, cañones AC/UAC/LB, Gauss, LRM/SRM, ametralladora).
## Marco local del arma: origen en el anclaje trasero, dispara hacia -Z. `u` = unidad de tamaño (≈ altura del mech / 10).

const LASER_COL := Color("#ff3b2f")
const CLAN_LASER_COL := Color("#58dcff")
const PPC_COL := Color("#4aa8ff")

## Tamaño relativo según clave de arma (SL/ML/LL, AC2..20, LRM5..20, SRM2..6).
static func size_of(key: String) -> float:
	var k := key.trim_prefix("C").trim_prefix("ER")
	if k.begins_with("SL"): return 0.6
	if k.begins_with("ML") or k.begins_with("MPL") or k.begins_with("MP"): return 0.85
	if k.begins_with("LL"): return 1.15
	var digits := ""
	for ch in k:
		if ch >= "0" and ch <= "9": digits += ch
	return float(digits.to_int()) if digits != "" else 1.0

static func missile_grid(count: int) -> Vector2i:
	match count:
		2: return Vector2i(2, 1)
		4: return Vector2i(2, 2)
		5: return Vector2i(5, 1)
		6: return Vector2i(3, 2)
		10: return Vector2i(5, 2)
		15: return Vector2i(5, 3)
		20: return Vector2i(5, 4)
	return Vector2i(maxi(1, count), 1)

static func _p(t: Transform3D, x: float, y: float, z: float) -> Vector3:
	return t * Vector3(x, y, z)

## Devuelve la longitud hacia delante (distancia del anclaje a la boca).
static func build(part: Geo.Part, kind: String, wkey: String, t: Transform3D, u: float, set: Dictionary) -> float:
	var b := part.main; var f := part.fine
	var hull: Material = set["hull"]; var trim: Material = set["trim"]; var metal: Material = set["metal"]
	var barrel: Material = set["barrel"]; var joint: Material = set["joint"]
	var clan := wkey.begins_with("C") and wkey != "CPLT"
	var sz := size_of(wkey)
	match kind:
		"laser":
			var w := 0.30 * u * (0.6 + sz * 0.5); var l := 1.05 * u * (0.7 + sz * 0.3)
			b.box(trim, Transform3D(t.basis, _p(t, 0, 0, -l * 0.5)), Vector3(w, w * 0.9, l), w * 0.12, Vector2(0.8, 0.8), Vector2.ONE)
			b.pipe(barrel, _p(t, 0, 0, -l * 0.9), _p(t, 0, 0, -l * 1.25), w * 0.28, 8, true, w * 0.22)
			var lc := CLAN_LASER_COL if clan else LASER_COL
			b.pipe(ArtMats.emissive(lc, 4.0), _p(t, 0, 0, -l * 1.22), _p(t, 0, 0, -l * 1.27), w * 0.2, 8)
			f.box(joint, Transform3D(t.basis, _p(t, 0, w * 0.55, -l * 0.35)), Vector3(w * 0.45, w * 0.25, l * 0.4), w * 0.04)
			f.pipe(metal, _p(t, w * 0.5, 0, -l * 0.15), _p(t, w * 0.5, 0, -l * 0.8), w * 0.07, 5)
			return l * 1.27
		"ppc":
			var r := 0.17 * u; var l := 2.1 * u
			b.pipe(barrel, _p(t, 0, 0, 0), _p(t, 0, 0, -l * 0.85), r, 12, true, r * 0.9)
			b.box(trim, Transform3D(t.basis, _p(t, 0, 0, -l * 0.08)), Vector3(r * 2.7, r * 2.7, l * 0.2), r * 0.3)
			for i in 4:
				var z := -l * (0.25 + i * 0.16)
				b.pipe(ArtMats.emissive(PPC_COL, 2.6), _p(t, 0, 0, z + 0.02 * u), _p(t, 0, 0, z - 0.02 * u), r * 1.28, 14)
				f.pipe(metal, _p(t, 0, 0, z + 0.05 * u), _p(t, 0, 0, z + 0.03 * u), r * 1.4, 12)
			# embudo emisor
			b.pipe(metal, _p(t, 0, 0, -l * 0.85), _p(t, 0, 0, -l), r * 0.9, 12, true, r * 1.75)
			b.pipe(ArtMats.emissive(PPC_COL, 3.4), _p(t, 0, 0, -l * 0.99), _p(t, 0, 0, -l * 1.0), r * 1.3, 12)
			f.pipe(joint, _p(t, r * 1.8, 0, -l * 0.1), _p(t, r * 1.8, 0, -l * 0.7), r * 0.18, 5)
			f.pipe(joint, _p(t, -r * 1.8, 0, -l * 0.1), _p(t, -r * 1.8, 0, -l * 0.7), r * 0.18, 5)
			return l
		"cannon":
			var br := 0.075 * u * (0.9 + minf(sz, 20.0) * 0.045)
			var bl := u * (1.0 + minf(sz, 20.0) * 0.06)
			var twin := wkey.contains("UAC") or wkey.contains("LB")
			var rec_w := br * 3.6
			b.box(hull, Transform3D(t.basis, _p(t, 0, 0, br * 1.2)), Vector3(rec_w, rec_w * 0.95, bl * 0.55), br * 0.5, Vector2(0.9, 0.9))
			var offs: Array = [-br * 1.2, br * 1.2] if twin else [0.0]
			for ox in offs:
				var rr := br * (0.75 if twin else 1.0)
				b.pipe(barrel, _p(t, ox, 0, -bl * 0.05), _p(t, ox, 0, -bl), rr, 12, true, rr * 0.88)
				b.pipe(metal, _p(t, ox, 0, -bl * 0.55), _p(t, ox, 0, -bl * 0.62), rr * 1.3, 12)
				# freno de boca
				b.pipe(metal, _p(t, ox, 0, -bl * 0.93), _p(t, ox, 0, -bl * 1.12), rr * 1.45, 10, true, rr * 1.35)
				b.pipe(ArtMats.plain(Color(0.01, 0.01, 0.01)), _p(t, ox, 0, -bl * 1.115), _p(t, ox, 0, -bl * 1.12), rr * 0.8, 8)
				f.pipe(joint, _p(t, ox, 0, -bl * 0.85), _p(t, ox, 0, -bl * 0.98), rr * 1.55, 10)
			f.box(metal, Transform3D(t.basis, _p(t, 0, rec_w * 0.62, br * 1.2)), Vector3(rec_w * 0.5, rec_w * 0.3, bl * 0.3), br * 0.2)
			f.cable(joint, [_p(t, rec_w * 0.5, 0, br * 2.0), _p(t, rec_w * 0.9, -rec_w * 0.7, br * 3.0)], br * 0.2, br * 0.8, 4)
			return bl * 1.12
		"gauss":
			var gl := 2.0 * u; var gr := 0.055 * u
			b.box(hull, Transform3D(t.basis, _p(t, 0, 0, 0.1 * u)), Vector3(0.62 * u, 0.5 * u, 0.9 * u), 0.05 * u, Vector2(0.9, 0.9))
			for sx in [-1, 1]:
				b.box(barrel, Transform3D(t.basis, _p(t, sx * 0.12 * u, 0, -gl * 0.5)), Vector3(gr * 2.0, gr * 3.0, gl), gr * 0.5)
			for i in 4:
				b.pipe(ArtMats.emissive(Color("#8fd6ff"), 1.8), _p(t, 0, 0, -gl * (0.15 + i * 0.22) + 0.02 * u), _p(t, 0, 0, -gl * (0.15 + i * 0.22) - 0.02 * u), 0.2 * u, 12)
			f.pipe(metal, _p(t, 0, 0, -gl * 0.9), _p(t, 0, 0, -gl), 0.13 * u, 10)
			return gl
		"lrm", "srm":
			var cnt := int(sz) if wkey.contains("SRM") or wkey.contains("LRM") else 6
			var g := missile_grid(cnt)
			var cell := 0.24 * u if kind == "lrm" else 0.28 * u
			var w := g.x * cell + 0.16 * u; var h := g.y * cell + 0.16 * u; var d := (1.2 if kind == "lrm" else 0.85) * u
			b.box(hull, Transform3D(t.basis, _p(t, 0, 0, -d * 0.5)), Vector3(w, h, d), 0.05 * u, Vector2(0.97, 0.97))
			b.box(trim, Transform3D(t.basis, _p(t, 0, 0, -d * 0.98)), Vector3(w * 1.02, h * 1.02, 0.07 * u), 0.02 * u)
			var tr := cell * 0.36
			for ix in g.x:
				for iy in g.y:
					var x := (ix - (g.x - 1) * 0.5) * cell; var y := (iy - (g.y - 1) * 0.5) * cell
					b.pipe(set["dark"], _p(t, x, y, -d * 0.99), _p(t, x, y, -d * 1.01), tr, 8)
					f.pipe(metal, _p(t, x, y, -d * 0.93), _p(t, x, y, -d * 1.0), tr * 1.2, 8, false)
					f.pipe(ArtMats.plain(Color(0.7, 0.55, 0.2), 0.4, 0.7), _p(t, x, y, -d * 0.9), _p(t, x, y, -d * 0.96), tr * 0.8, 6, true, tr * 0.2)
			# nervios y cierre trasero
			b.box(trim, Transform3D(t.basis, _p(t, 0, 0, -d * 0.05)), Vector3(w * 0.9, h * 0.9, 0.1 * u), 0.03 * u)
			f.box(joint, Transform3D(t.basis, _p(t, 0, h * 0.5 + 0.02 * u, -d * 0.5)), Vector3(w * 0.5, 0.04 * u, d * 0.6), 0.01 * u)
			return d * 1.02
		"mg":
			var ml := 0.7 * u
			b.box(trim, Transform3D(t.basis, _p(t, 0, 0, -0.1 * u)), Vector3(0.22 * u, 0.2 * u, 0.4 * u), 0.04 * u)
			for sx in [-1, 1]:
				b.pipe(barrel, _p(t, sx * 0.05 * u, 0, -0.15 * u), _p(t, sx * 0.05 * u, 0, -ml), 0.028 * u, 8, true, 0.022 * u)
				f.pipe(metal, _p(t, sx * 0.05 * u, 0, -ml * 0.55), _p(t, sx * 0.05 * u, 0, -ml * 0.75), 0.04 * u, 8)
			f.box(metal, Transform3D(t.basis, _p(t, 0, -0.17 * u, 0)), Vector3(0.18 * u, 0.12 * u, 0.3 * u), 0.02 * u)
			return ml
	return u
