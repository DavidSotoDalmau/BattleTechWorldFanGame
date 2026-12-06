class_name BattleMap3D
extends Node3D
## Terreno 3D del combate construido a partir de b.map (tipos de casilla c, lw, hw, ro, wa, hl, mt, la, ic, sw, dp, rd, ru, bl/bm/bh/bx) y su bioma.
## Misma geometría hexagonal que HexTerrain (Hex.to_world / Hex.corner). Altura por tipo; vegetación, rocas, edificios y rejilla instanciados.
## API: build(map) · top(q, r) -> float · hex_pos(q, r) -> Vector3 (centro sobre la superficie)

const H := {"c": 0.10, "lw": 0.10, "hw": 0.10, "ro": 0.15, "wa": -0.06, "hl": 0.42, "mt": 0.78, "la": 0.04, "ic": 0.10, "sw": 0.0, "dp": 0.11, "rd": 0.12, "ru": 0.13, "bl": 0.10, "bm": 0.10, "bh": 0.10, "bx": 0.10}
const BASE := {"hl": "#7a8a62", "mt": "#6a6560", "la": "#a8400c", "ic": "#a8d4e8", "sw": "#3c5a3e", "dp": "#b0a070", "rd": "#4d535c", "ru": "#7a7468", "bl": "#59606a", "bm": "#59606a", "bh": "#59606a", "bx": "#59606a"}

var map: Dictionary = {}
var heights := {}      ## "q,r" -> altura de la cara superior
var kinds := {}        ## "q,r" -> tipo de casilla
var extent := Vector3.ZERO   ## ancho (x), 0, alto (z) del mapa
var center := Vector3.ZERO
var pal := {}

static func _h2(x: int, y: int, i: int) -> float:
	var h: int = (x * 374761393 + y * 668265263 + i * 1274126177) & 0x7fffffff
	h = (h ^ (h >> 13)) * 1274126177 & 0x7fffffff
	return float((h ^ (h >> 16)) & 0xffff) / 65535.0

func top(q: int, r: int) -> float:
	return heights.get(HexRules.hk(q, r), 0.1)

func hex_pos(q: int, r: int) -> Vector3:
	return Hex.to_world(Vector2i(q, r), top(q, r))

func _col(t: String) -> Color:
	if t == "lw": return Color(pal.get("c", "#86995f"))
	if pal.has(t) and t != "lw": return Color(pal[t])
	return Color(BASE.get(t, pal.get("c", "#86995f")))

func build(m: Dictionary) -> void:
	for c in get_children(): c.queue_free()
	map = m
	var bio: Dictionary = RulesData.biomes.get(m.get("biome", ""), {})
	pal = {"c": "#7d9a58", "lw": "#6f9150", "hw": "#3f6a3a", "ro": "#8a8478", "wa": "#3b7fa6"}
	if bio.get("pal") is Dictionary:
		for k in bio.pal: pal[k] = bio.pal[k]
	heights.clear(); kinds.clear()
	var hexes: Array = []
	for x in m.W:
		for y in m.H:
			var o := HexRules.from_off(x, y)
			var k := HexRules.hk(o.q, o.r)
			var t: String = m.t.get(k, "c")
			var h: float = H.get(t, 0.1) + (_h2(x, y, 1) - 0.5) * (0.0 if (t == "wa" or t == "sw" or t == "la") else 0.035)
			heights[k] = h; kinds[k] = t
			hexes.append({"x": x, "y": y, "q": o.q, "r": o.r, "t": t, "h": h, "p": Hex.to_world(Vector2i(o.q, o.r)), "k": k})
	_build_ground(hexes)
	_decorate(hexes)
	_buildings(hexes)
	_grid(hexes)
	var w: float = 1.5 * (m.W - 1) + 2.0
	var d: float = sqrt(3.0) * (m.H + 0.5)
	extent = Vector3(w, 0, d)
	# centro real: media de los centros de casilla
	var mn := Vector3(1e9, 0, 1e9); var mx := Vector3(-1e9, 0, -1e9)
	for o in hexes:
		mn.x = minf(mn.x, o.p.x); mn.z = minf(mn.z, o.p.z); mx.x = maxf(mx.x, o.p.x); mx.z = maxf(mx.z, o.p.z)
	center = Vector3((mn.x + mx.x) / 2.0, 0, (mn.z + mx.z) / 2.0)
	extent = Vector3(mx.x - mn.x + 2.0, 0, mx.z - mn.z + 2.0)
	# suelo oscuro infinito alrededor
	var gp := MeshInstance3D.new(); var pm := PlaneMesh.new(); pm.size = Vector2(extent.x * 6, extent.z * 6)
	var gm := StandardMaterial3D.new(); gm.albedo_color = Color("#161c24"); gm.roughness = 1.0
	gp.mesh = pm; gp.material_override = gm; gp.position = Vector3(center.x, -0.9, center.z); gp.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(gp)

func _add_hex(st: SurfaceTool, c: Vector3, y: float, col: Color, skirt := -0.9) -> void:
	var topv := Vector3(c.x, y, c.z)
	for i in 6:
		var a := Hex.corner(i, 0.985); var b := Hex.corner((i + 1) % 6, 0.985)
		var va := Vector3(c.x + a.x, y, c.z + a.y); var vb := Vector3(c.x + b.x, y, c.z + b.y)
		for v in [topv, va, vb]:
			st.set_color(col); st.set_normal(Vector3.UP); st.add_vertex(v)
		var dark := col.darkened(0.4)
		var n := Vector3(vb.z - va.z, 0, -(vb.x - va.x)).normalized()
		for v in [va, vb, Vector3(vb.x, skirt, vb.z), va, Vector3(vb.x, skirt, vb.z), Vector3(va.x, skirt, va.z)]:
			st.set_color(dark); st.set_normal(n); st.add_vertex(v)

func _build_ground(hexes: Array) -> void:
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var wst := SurfaceTool.new(); wst.begin(Mesh.PRIMITIVE_TRIANGLES)
	var lst := SurfaceTool.new(); lst.begin(Mesh.PRIMITIVE_TRIANGLES)
	var have_w := false; var have_l := false
	for o in hexes:
		var col := _col(o.t).darkened(0.12).lightened((_h2(o.x, o.y, 2) - 0.5) * 0.08)
		match o.t:
			"wa", "sw":
				_add_hex(st, o.p, o.h - 0.12, col.darkened(0.45))   # lecho
				_add_hex(wst, o.p, o.h, _col(o.t)); have_w = true
			"la":
				_add_hex(lst, o.p, o.h, Color("#ff5a1a")); have_l = true
				_add_hex(st, o.p, o.h - 0.1, Color("#3a1a10"))
			_: _add_hex(st, o.p, o.h, col)
	var mat := StandardMaterial3D.new(); mat.vertex_color_use_as_albedo = true; mat.roughness = 0.93; mat.metallic = 0.0
	var mi := MeshInstance3D.new(); mi.name = "Ground"; mi.mesh = st.commit(); mi.material_override = mat; add_child(mi)
	if have_w:
		var wm := StandardMaterial3D.new(); wm.vertex_color_use_as_albedo = true; wm.albedo_color = Color(1, 1, 1, 0.72)
		wm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; wm.roughness = 0.08; wm.metallic = 0.35
		var wi := MeshInstance3D.new(); wi.name = "Water"; wi.mesh = wst.commit(); wi.material_override = wm
		wi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(wi)
	if have_l:
		var lm := StandardMaterial3D.new(); lm.vertex_color_use_as_albedo = true; lm.emission_enabled = true; lm.emission = Color("#ff4a10"); lm.emission_energy_multiplier = 1.6
		var li := MeshInstance3D.new(); li.name = "Lava"; li.mesh = lst.commit(); li.material_override = lm
		li.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(li)

func _mm(mesh: Mesh, mat: Material, items: Array, cast := true) -> void:
	if items.is_empty(): return
	var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.use_colors = true; mm.mesh = mesh; mm.instance_count = items.size()
	for i in items.size():
		var o: Dictionary = items[i]
		var basis := Basis.from_euler(Vector3(0, o.get("ry", 0.0), 0)).scaled(Vector3(o.sx, o.sy, o.get("sz", o.sx)))
		mm.set_instance_transform(i, Transform3D(basis, o.pos))
		mm.set_instance_color(i, o.c)
	var mmi := MultiMeshInstance3D.new(); mmi.multimesh = mm; mmi.material_override = mat
	mmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if cast else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(mmi)

func _vmat(rough := 0.9) -> StandardMaterial3D:
	var m := StandardMaterial3D.new(); m.vertex_color_use_as_albedo = true; m.roughness = rough
	return m

func _decorate(hexes: Array) -> void:
	var fol: Array = []; var trunk: Array = []; var rocks: Array = []; var peaks: Array = []; var caps: Array = []; var stripes: Array = []; var rub: Array = []
	for o in hexes:
		var c: Vector3 = o.p; var h: float = o.h; var x: int = o.x; var y: int = o.y
		match o.t:
			"lw", "hw":
				var n := 6 if o.t == "hw" else 3
				var cl := Color(pal.hw) if o.t == "hw" else Color("#5c8a50")
				for i in n:
					var a := _h2(x, y, i) * TAU; var rr := sqrt(_h2(x, y, i + 9)) * 0.66
					var p := Vector3(c.x + cos(a) * rr, h, c.z + sin(a) * rr)
					var sc := (1.15 if o.t == "hw" else 0.85) * (0.8 + _h2(x, y, i + 3) * 0.5)
					trunk.append({"pos": p + Vector3(0, 0.17 * sc, 0), "sx": 0.06 * sc, "sy": 0.34 * sc, "c": Color("#5a4128")})
					fol.append({"pos": p + Vector3(0, 0.62 * sc, 0), "sx": 0.27 * sc, "sy": 0.9 * sc, "c": cl.lightened((_h2(x, y, i + 5) - 0.5) * 0.25)})
			"ro":
				for i in 4:
					var s := 0.14 + _h2(x, y, i) * 0.18
					rocks.append({"pos": Vector3(c.x + (_h2(x, y, i + 4) - 0.5) * 1.1, h + s * 0.35, c.z + (_h2(x, y, i + 8) - 0.5) * 1.1), "sx": s, "sy": s * 0.8, "sz": s * 1.1, "ry": _h2(x, y, i) * 3.0, "c": Color(pal.ro).darkened(0.25 + _h2(x, y, i + 2) * 0.2)})
			"mt":
				peaks.append({"pos": Vector3(c.x, h + 0.5, c.z), "sx": 0.85, "sy": 1.0, "ry": _h2(x, y, 2) * 3.0, "c": Color(BASE.mt).lightened(0.1)})
				peaks.append({"pos": Vector3(c.x + 0.32, h + 0.28, c.z - 0.25), "sx": 0.42, "sy": 0.56, "c": Color(BASE.mt).darkened(0.05)})
			"hl":
				caps.append({"pos": Vector3(c.x, h + 0.0, c.z), "sx": 0.8, "sy": 0.2, "c": Color(BASE.hl).lightened(0.08)})
			"rd":
				stripes.append({"pos": Vector3(c.x, h + 0.012, c.z), "sx": 0.95, "sy": 0.012, "sz": 0.06, "ry": ((x + y) % 3) * PI / 3.0, "c": Color("#e8e2c8")})
			"ru":
				for i in 7:
					var s2 := 0.1 + _h2(x, y, i) * 0.14
					rub.append({"pos": Vector3(c.x + (_h2(x, y, i + 4) - 0.5) * 1.2, h + s2 * 0.3, c.z + (_h2(x, y, i + 8) - 0.5) * 1.2), "sx": s2, "sy": s2 * 0.7, "sz": s2 * 1.2, "ry": _h2(x, y, i) * 3.0, "c": Color(BASE.ru).lightened((_h2(x, y, i + 2) - 0.5) * 0.4)})
	var cone := CylinderMesh.new(); cone.top_radius = 0.0; cone.bottom_radius = 1.0; cone.height = 1.0; cone.radial_segments = 6
	var cone5 := CylinderMesh.new(); cone5.top_radius = 0.0; cone5.bottom_radius = 1.0; cone5.height = 1.0; cone5.radial_segments = 5
	var cyl := CylinderMesh.new(); cyl.top_radius = 1.0; cyl.bottom_radius = 1.0; cyl.height = 1.0; cyl.radial_segments = 6
	var sph := SphereMesh.new(); sph.radius = 1.0; sph.height = 2.0; sph.radial_segments = 8; sph.rings = 4
	var box := BoxMesh.new(); box.size = Vector3.ONE
	_mm(cone, _vmat(), fol); _mm(cyl, _vmat(), trunk); _mm(sph, _vmat(), rocks); _mm(cone5, _vmat(), peaks)
	_mm(sph, _vmat(), caps, false); _mm(box, _vmat(), stripes, false); _mm(box, _vmat(), rub)

static func _window_tex() -> ImageTexture:
	var img := Image.create(64, 64, false, Image.FORMAT_RGBA8)
	img.fill(Color("#59616d"))
	for j in 2:
		for i in 2:
			var lit := _h2(i, j, 5) > 0.45
			var col := Color("#ffd98a") if lit else Color("#1e2530")
			for yy in range(8 + j * 32, 24 + j * 32):
				for xx in range(8 + i * 32, 24 + i * 32): img.set_pixel(xx, yy, col)
	return ImageTexture.create_from_image(img)

func _buildings(hexes: Array) -> void:
	var tex := _window_tex()
	for o in hexes:
		var bl: Variant = RulesData.bld.get(o.t)
		if bl == null: continue
		var lv: int = bl.h
		var hh: float = lv * 0.95 + 0.3
		var c: Vector3 = o.p
		var bm := StandardMaterial3D.new(); bm.albedo_texture = tex; bm.uv1_triplanar = true; bm.uv1_scale = Vector3(1.0, 1.0, 1.0); bm.roughness = 0.8
		bm.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS
		var b := MeshInstance3D.new(); var bx := BoxMesh.new(); bx.size = Vector3(1.3, hh, 1.2); b.mesh = bx; b.material_override = bm
		b.position = Vector3(c.x, o.h + hh / 2.0, c.z); add_child(b)
		var roof := MeshInstance3D.new(); var rb := BoxMesh.new(); rb.size = Vector3(1.38, 0.1, 1.28); roof.mesh = rb
		var rm := StandardMaterial3D.new(); rm.albedo_color = Color("#43484f") if bl.cf >= 100 else Color("#3c4249"); roof.material_override = rm
		roof.position = Vector3(c.x, o.h + hh + 0.05, c.z); add_child(roof)
		if lv >= 2:
			var an := MeshInstance3D.new(); var cm := CylinderMesh.new(); cm.top_radius = 0.015; cm.bottom_radius = 0.015; cm.height = 0.5; an.mesh = cm
			an.position = Vector3(c.x + 0.35, o.h + hh + 0.35, c.z - 0.2); add_child(an)
		var bd: Variant = map.get("bd", {}).get(o.k)
		if bd != null and bd.get("obj", false):
			var beam := MeshInstance3D.new(); var bc := CylinderMesh.new(); bc.top_radius = 0.07; bc.bottom_radius = 0.07; bc.height = 6.0; beam.mesh = bc
			var bmat := StandardMaterial3D.new(); bmat.albedo_color = Color(0.5, 0.78, 1.0, 0.4); bmat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
			bmat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; beam.material_override = bmat; beam.position = Vector3(c.x, o.h + hh + 3.1, c.z); add_child(beam)
			var lbl := Label3D.new(); lbl.text = "★"; lbl.font_size = 96; lbl.modulate = Color("#ffd166"); lbl.billboard = BaseMaterial3D.BILLBOARD_ENABLED; lbl.no_depth_test = true
			lbl.position = Vector3(c.x, o.h + hh + 1.1, c.z); lbl.pixel_size = 0.01; add_child(lbl)

func _grid(hexes: Array) -> void:
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_LINES)
	for o in hexes:
		var c: Vector3 = o.p
		for i in 6:
			var a := Hex.corner(i, 0.985); var b := Hex.corner((i + 1) % 6, 0.985)
			st.add_vertex(Vector3(c.x + a.x, o.h + 0.012, c.z + a.y)); st.add_vertex(Vector3(c.x + b.x, o.h + 0.012, c.z + b.y))
	var m := StandardMaterial3D.new(); m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; m.albedo_color = Color(0, 0, 0, 0.38); m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	var mi := MeshInstance3D.new(); mi.name = "Grid"; mi.mesh = st.commit(); mi.material_override = m; mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(mi)
