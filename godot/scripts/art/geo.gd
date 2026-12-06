class_name Geo
extends RefCounted
## Geometría procedural con bisel real. Un Batch acumula mallas (cajas biseladas, cilindros, esferas, tubos...)
## ya transformadas, agrupadas por material, y las convierte en UN ArrayMesh con tangentes y UV proyectadas.
const UV_TILE := 0.8           ## metros de juego que cubre una repetición de la textura

static func xf(pos := Vector3.ZERO, rot_deg := Vector3.ZERO, scl := Vector3.ONE) -> Transform3D:
	var b := Basis.from_euler(Vector3(deg_to_rad(rot_deg.x), deg_to_rad(rot_deg.y), deg_to_rad(rot_deg.z)))
	return Transform3D(b.scaled(scl), pos)

## Transformación que apunta el eje -Z (adelante) del primitivo hacia `dir` desde `from`.
static func xf_look(from: Vector3, to: Vector3, up := Vector3.UP) -> Transform3D:
	var d := to - from
	if d.length() < 0.0001: return Transform3D(Basis(), from)
	var z := -d.normalized()
	var u := up if absf(z.dot(up)) < 0.98 else Vector3.RIGHT
	var x := u.cross(z).normalized()
	return Transform3D(Basis(x, z.cross(x), z), from)

class Batch extends RefCounted:
	var _m := {}          ## id -> {mat, p:PackedVector3Array, n:PackedVector3Array, uv:PackedVector2Array}
	var uv_scale := 1.0 / UV_TILE
	var tri_count := 0

	func is_empty() -> bool:
		return _m.is_empty()

	func _slot(mat: Material) -> Dictionary:
		var id := mat.get_instance_id()
		if not _m.has(id):
			_m[id] = {"mat": mat, "p": PackedVector3Array(), "n": PackedVector3Array(), "uv": PackedVector2Array()}
		return _m[id]

	func _uvp(p: Vector3, n: Vector3) -> Vector2:
		var an := n.abs()
		var s := uv_scale
		if an.x >= an.y and an.x >= an.z: return Vector2(p.z, -p.y) * s
		if an.y >= an.z: return Vector2(p.x, p.z) * s
		return Vector2(p.x, -p.y) * s

	## Añade un triángulo (puntos ya en el espacio del lote). hint = dirección hacia fuera. nrm* opcionales (suaves).
	func tri(mat: Material, a: Vector3, b: Vector3, c: Vector3, hint: Vector3, na := Vector3.ZERO, nb := Vector3.ZERO, nc := Vector3.ZERO) -> void:
		var g := (b - a).cross(c - a)
		if g.length_squared() < 1e-14: return
		var swap := g.dot(hint) > 0.0
		if swap:
			var t := b; b = c; c = t
			var tn := nb; nb = nc; nc = tn
			g = -g
		var fn := (-g).normalized()
		if na == Vector3.ZERO: na = fn
		if nb == Vector3.ZERO: nb = fn
		if nc == Vector3.ZERO: nc = fn
		var s := _slot(mat)
		var pp: PackedVector3Array = s["p"]; var nn: PackedVector3Array = s["n"]; var uu: PackedVector2Array = s["uv"]
		pp.append(a); pp.append(b); pp.append(c)
		nn.append(na); nn.append(nb); nn.append(nc)
		uu.append(_uvp(a, fn)); uu.append(_uvp(b, fn)); uu.append(_uvp(c, fn))
		s["p"] = pp; s["n"] = nn; s["uv"] = uu
		tri_count += 1

	## Pared entre anillos (Array de PackedVector3Array con el mismo nº de puntos). smooth[k] suaviza el tramo k.
	func loft(mat: Material, t: Transform3D, rings: Array, smooth: Array = [], cap_a := true, cap_b := true) -> void:
		var R := rings.size()
		var W: Array = []
		for r in rings:
			var pa := PackedVector3Array()
			for p in r: pa.append(t * p)
			W.append(pa)
		var nrm_xf := t.basis.inverse().transposed()
		var cent_all := Vector3.ZERO; var cnt := 0
		for r in W:
			for p in r: cent_all += p; cnt += 1
		cent_all /= maxf(1.0, cnt)
		for k in R - 1:
			var A: PackedVector3Array = W[k]; var B: PackedVector3Array = W[k + 1]
			var m := A.size()
			var sm: bool = smooth.size() > k and bool(smooth[k])
			# normales de cara
			var fns: Array = []; var hints: Array = []
			for j in m:
				var j2 := (j + 1) % m
				var ctr := (A[j] + A[j2] + B[j] + B[j2]) * 0.25
				var axis_c := Vector3()
				for q in m: axis_c += A[q] + B[q]
				axis_c /= float(2 * m)
				var h := ctr - axis_c
				var g := (A[j2] - A[j]).cross(B[j] - A[j])
				if g.length_squared() < 1e-14: g = (B[j2] - A[j2]).cross(B[j] - A[j2])
				if g.dot(h) > 0.0: g = -g
				fns.append((-g).normalized() if g.length_squared() > 1e-14 else h.normalized()); hints.append(h)
			for j in m:
				var j2 := (j + 1) % m; var jm := (j - 1 + m) % m
				var n00 := Vector3.ZERO; var n01 := Vector3.ZERO; var n10 := Vector3.ZERO; var n11 := Vector3.ZERO
				if sm:
					var a0: Vector3 = (fns[jm] + fns[j]).normalized(); var a1: Vector3 = (fns[j] + fns[j2]).normalized()
					n00 = a0; n10 = a0; n01 = a1; n11 = a1
				tri(mat, A[j], A[j2], B[j2], hints[j], n00, n01, n11)
				tri(mat, A[j], B[j2], B[j], hints[j], n00, n11, n10)
		if cap_a and R > 0: _cap(mat, W[0], cent_all, true)
		if cap_b and R > 0: _cap(mat, W[R - 1], cent_all, false)

	func _cap(mat: Material, ring: PackedVector3Array, body_center: Vector3, _first: bool) -> void:
		var c := Vector3()
		for p in ring: c += p
		c /= float(ring.size())
		var h := c - body_center
		if h.length() < 1e-5: return
		var m := ring.size()
		for j in m:
			tri(mat, c, ring[j], ring[(j + 1) % m], h)

	# ---------------------------------------------------------------- primitivos
	static func _rring(hx: float, hz: float, c: float, y: float, ox := 0.0, oz := 0.0) -> PackedVector3Array:
		c = minf(c, minf(hx, hz) * 0.9)
		var r := PackedVector3Array()
		if c <= 0.0004:
			r.append(Vector3(-hx + ox, y, -hz + oz)); r.append(Vector3(hx + ox, y, -hz + oz)); r.append(Vector3(hx + ox, y, hz + oz)); r.append(Vector3(-hx + ox, y, hz + oz))
		else:
			for p in [Vector2(-hx + c, -hz), Vector2(hx - c, -hz), Vector2(hx, -hz + c), Vector2(hx, hz - c), Vector2(hx - c, hz), Vector2(-hx + c, hz), Vector2(-hx, hz - c), Vector2(-hx, -hz + c)]:
				r.append(Vector3(p.x + ox, y, p.y + oz))
		return r

	## Caja biselada (centrada). taper_t / taper_b: escala (x,z) de arriba/abajo. shift: desplazamiento (x,z) de la cara superior.
	func box(mat: Material, t: Transform3D, size: Vector3, bevel := 0.0, taper_t := Vector2.ONE, taper_b := Vector2.ONE, shift := Vector2.ZERO) -> void:
		var hx := size.x * 0.5; var hy := size.y * 0.5; var hz := size.z * 0.5
		var b := minf(bevel, minf(minf(hx, hy), hz) * 0.8)
		var rings: Array = []
		var ys: Array = [-hy, -hy + b, hy - b, hy] if b > 0.0004 else [-hy, hy]
		for i in ys.size():
			var y: float = ys[i]
			var f := (y + hy) / maxf(size.y, 0.0001)
			var sx := lerpf(taper_b.x, taper_t.x, f); var sz := lerpf(taper_b.y, taper_t.y, f)
			var inset := 0.0
			if b > 0.0004 and (i == 0 or i == ys.size() - 1): inset = b
			rings.append(_rring(maxf(hx * sx - inset, 0.001), maxf(hz * sz - inset, 0.001), b, y, shift.x * f, shift.y * f))
		loft(mat, t, rings, [])

	## Cilindro/tronco de cono sobre el eje Y.
	func cyl(mat: Material, t: Transform3D, r_top: float, r_bot: float, h: float, seg := 12, bevel := 0.0, smooth := true, caps := true) -> void:
		var hy := h * 0.5
		var b := minf(bevel, minf(h * 0.4, minf(r_top, r_bot) * 0.7))
		var ys: Array = [-hy, -hy + b, hy - b, hy] if b > 0.0004 else [-hy, hy]
		var rings: Array = []; var sm: Array = []
		for i in ys.size():
			var y: float = ys[i]
			var f := (y + hy) / maxf(h, 0.0001)
			var r := lerpf(r_bot, r_top, f)
			if b > 0.0004 and (i == 0 or i == ys.size() - 1): r -= b
			var ring := PackedVector3Array()
			for j in seg:
				var a := TAU * float(j) / float(seg)
				ring.append(Vector3(cos(a) * maxf(r, 0.0005), y, sin(a) * maxf(r, 0.0005)))
			rings.append(ring)
		for i in rings.size() - 1:
			sm.append(smooth and (ys.size() == 2 or i == 1))
		loft(mat, t, rings, sm, caps, caps)

	## Esfera/cúpula (lat0..lat1 en grados), escalable con t.
	func sphere(mat: Material, t: Transform3D, r: float, seg := 10, lat0 := -90.0, lat1 := 90.0) -> void:
		var rings: Array = []
		var nl := maxi(3, seg / 2)
		for i in nl + 1:
			var la := deg_to_rad(lerpf(lat0, lat1, float(i) / nl))
			var ring := PackedVector3Array()
			var rr := maxf(cos(la) * r, 0.0006)
			for j in seg:
				var a := TAU * float(j) / float(seg)
				ring.append(Vector3(cos(a) * rr, sin(la) * r, sin(a) * rr))
			rings.append(ring)
		var sm: Array = []
		for i in nl: sm.append(true)
		loft(mat, t, rings, sm, lat0 > -89.0, lat1 < 89.0)

	## Bloque irregular (roca/copa de árbol): esfera con radios perturbados.
	func blob(mat: Material, t: Transform3D, r: float, rng: RandomNumberGenerator, amp := 0.3, seg := 8, flat := false) -> void:
		var nl := maxi(3, seg / 2)
		var jit: Array = []
		for i in nl + 1:
			var row: Array = []
			for j in seg: row.append(1.0 + rng.randf_range(-amp, amp))
			jit.append(row)
		var rings: Array = []
		for i in nl + 1:
			var la := deg_to_rad(lerpf(-80.0, 80.0, float(i) / nl))
			var ring := PackedVector3Array()
			for j in seg:
				var a := TAU * float(j) / float(seg)
				var k: float = jit[i][j] if i > 0 and i < nl else 1.0
				var rr := maxf(cos(la) * r * k, 0.001)
				ring.append(Vector3(cos(a) * rr, sin(la) * r * k * (0.7 if flat else 1.0), sin(a) * rr))
			rings.append(ring)
		loft(mat, t, rings, [], true, true)

	## Tubo de a a b (puntos en el espacio del lote); útil para pistones, cables y cañones.
	func pipe(mat: Material, a: Vector3, b: Vector3, r: float, seg := 6, caps := true, r2 := -1.0) -> void:
		var d := b - a
		var l := d.length()
		if l < 0.0005: return
		var y := d / l
		var x := y.cross(Vector3.RIGHT if absf(y.x) < 0.9 else Vector3.FORWARD).normalized()
		var z := x.cross(y)
		var t := Transform3D(Basis(x, y, z), (a + b) * 0.5)
		cyl(mat, t, (r if r2 < 0.0 else r2), r, l, seg, 0.0, true, caps)

	## Cable con comba entre puntos (lista de Vector3), con curvatura simple.
	func cable(mat: Material, pts: Array, r: float, sag := 0.0, seg := 5) -> void:
		var pl: Array = []
		if sag == 0.0 or pts.size() < 2:
			pl = pts
		else:
			for i in pts.size() - 1:
				var a: Vector3 = pts[i]; var b: Vector3 = pts[i + 1]
				for k in 5:
					var f := float(k) / 5.0
					pl.append(a.lerp(b, f) + Vector3(0, -sag * sin(f * PI), 0))
			pl.append(pts[pts.size() - 1])
		for i in pl.size() - 1: pipe(mat, pl[i], pl[i + 1], r, seg, false)

	## Convierte el lote en una malla; devuelve null si está vacío.
	func build_mesh() -> ArrayMesh:
		if _m.is_empty(): return null
		var mesh := ArrayMesh.new()
		for id in _m:
			var s: Dictionary = _m[id]
			var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
			var pp: PackedVector3Array = s["p"]; var nn: PackedVector3Array = s["n"]; var uu: PackedVector2Array = s["uv"]
			for i in pp.size():
				st.set_normal(nn[i]); st.set_uv(uu[i]); st.add_vertex(pp[i])
			st.generate_tangents()
			var arrays := st.commit_to_arrays()
			mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arrays)
			mesh.surface_set_material(mesh.get_surface_count() - 1, s["mat"])
		return mesh

	func commit(parent: Node3D, node_name := "Mesh", shadows := true, vis_end := 0.0) -> MeshInstance3D:
		var m := build_mesh()
		if m == null: return null
		var mi := MeshInstance3D.new(); mi.name = node_name; mi.mesh = m
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if shadows else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		if vis_end > 0.0:
			mi.visibility_range_end = vis_end; mi.visibility_range_end_margin = vis_end * 0.1
			mi.visibility_range_fade_mode = GeometryInstance3D.VISIBILITY_RANGE_FADE_SELF
		parent.add_child(mi)
		return mi

## Atajo: nodo articulado con lote principal (siempre visible) y lote fino (detalles, solo cerca).
class Part extends RefCounted:
	var node: Node3D
	var main := Batch.new()
	var fine := Batch.new()
	var fine_range := 16.0
	func _init(n: Node3D, range_m := 16.0) -> void:
		node = n; fine_range = range_m
	func finish() -> void:
		main.commit(node, "mesh")
		fine.commit(node, "detail", true, fine_range)
	func tris() -> int:
		return main.tri_count + fine.tri_count
