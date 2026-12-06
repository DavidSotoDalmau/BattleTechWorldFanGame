class_name HexTerrain
extends Node3D
## Terreno hexagonal 3D: malla continua y suave (mesetas por hex con pendientes entre niveles), mezcla de capas por bioma
## con shader (hierba/arena/nieve/ceniza/barro + roca + tierra), agua o lava animada, y vegetación/rocas con MultiMesh.
## API estable: generate(radius, biome, seed), height_at(hex), height_world(p), heights, kinds, palette().
var radius := 9
var heights := {}      ## Vector2i -> float (altura en metros de juego)
var kinds := {}        ## Vector2i -> "open"|"forest"|"rock"|"water"
var biome := "tem"
var rng := RandomNumberGenerator.new()
var grid_visible := true
var ground_mat: ShaderMaterial
var water_node: MeshInstance3D
var scatter_node: Node3D
var _water_cells: Array = []

const STEP := 0.22     ## altura por nivel
const WATER_Y := -0.11
const CELL := 0.22     ## resolución de la malla

func generate(r: int, biome_key: String, seed_value: int) -> void:
	for c in get_children(): c.queue_free()
	heights.clear(); kinds.clear()
	radius = r; biome = biome_key; rng.seed = seed_value
	var noise := FastNoiseLite.new(); noise.seed = seed_value; noise.frequency = 0.11; noise.fractal_octaves = 3
	var wet := FastNoiseLite.new(); wet.seed = seed_value + 7; wet.frequency = 0.17
	for h in Hex.disc(radius):
		var w := Hex.to_world(h)
		var n := noise.get_noise_2d(w.x, w.z)
		var lvl := roundf(n * 4.0)
		var k := "open"
		if wet.get_noise_2d(w.x, w.z) > 0.42: k = "water"; lvl = -1.0
		elif n > 0.28: k = "rock"
		elif wet.get_noise_2d(w.x * 1.7, w.z * 1.7) < -0.18: k = "forest"
		heights[h] = lvl * STEP; kinds[h] = k
	_build_mesh()
	_build_water()
	scatter_node = Scatter.populate(self)

func height_at(h: Vector2i) -> float:
	return heights.get(h, 0.0)

## Altura real de la superficie suavizada en un punto del mundo.
func height_world(p: Vector3) -> float:
	var s := _sample(p.x, p.z)
	return s[0]

func palette() -> Dictionary:
	var p: Variant = GameData.biomes.get(biome, {}).get("pal", null)
	var d := {"c": Color("#6f8f4a"), "lw": Color("#58733a"), "hw": Color("#3f5a2c"), "ro": Color("#7d7a72"), "wa": Color("#3b7ea3")}
	if p is Dictionary:
		for k in p: d[k] = Color(String(p[k]))
	return d

func is_lava() -> bool:
	return biome == "vol"

## Devuelve [altura, wr, wg, wb] mezclando el hex propio con sus vecinos.
func _sample(x: float, z: float) -> Array:
	var h0 := Hex.from_world(Vector3(x, 0, z))
	if not heights.has(h0): return [-INF, 0.0, 0.0, 0.0]
	var sumw := 0.0; var sy := 0.0; var wr := 0.0; var wg := 0.0; var wb := 0.0
	var cand: Array[Vector2i] = [h0]
	cand.append_array(Hex.neighbors(h0))
	for h in cand:
		if not heights.has(h): continue
		var c := Hex.to_world(h)
		var d := Vector2(x - c.x, z - c.z).length()
		var w := pow(maxf(0.0, 1.0 - d / 1.3), 5.0)
		if w <= 0.0: continue
		sumw += w; sy += w * float(heights[h])
		match String(kinds[h]):
			"open": wr += w
			"forest": wr += w * 0.4; wb += w * 0.6
			"rock": wg += w * 0.95; wr += w * 0.05
			"water": wb += w
	if sumw <= 0.0: return [heights[h0], 1.0, 0.0, 0.0]
	return [sy / sumw, wr / sumw, wg / sumw, wb / sumw]

func _build_mesh() -> void:
	var pal := palette()
	var ext := radius * 1.75 + 1.0
	var nx := int(ceil(ext * 2.0 / CELL)) + 1
	var noise := FastNoiseLite.new(); noise.seed = int(rng.seed); noise.frequency = 0.9; noise.fractal_octaves = 2
	var mid := FastNoiseLite.new(); mid.seed = int(rng.seed) + 3; mid.frequency = 0.22
	var idx := PackedInt32Array(); idx.resize(nx * nx); idx.fill(-1)
	var P := PackedVector3Array(); var COL := PackedColorArray(); var Hs := PackedFloat32Array()
	for j in nx:
		for i in nx:
			var x := -ext + i * CELL; var z := -ext + j * CELL
			var s := _sample(x, z)
			if s[0] == -INF: continue
			var y: float = s[0] + noise.get_noise_2d(x, z) * 0.018 + mid.get_noise_2d(x, z) * 0.03
			var jit := mid.get_noise_2d(x * 2.3 + 40.0, z * 2.3) * 0.25
			var wr: float = maxf(0.0, s[1] + jit * s[1]); var wg: float = s[2]; var wb: float = s[3]
			idx[j * nx + i] = P.size(); P.append(Vector3(x, y, z)); COL.append(Color(wr, wg, wb, 1.0)); Hs.append(y)
	# normales por diferencias
	var N := PackedVector3Array(); N.resize(P.size())
	for j in nx:
		for i in nx:
			var k := idx[j * nx + i]
			if k < 0: continue
			var y0 := Hs[k]
			var yl := y0; var yr := y0; var yu := y0; var yd := y0
			if i > 0 and idx[j * nx + i - 1] >= 0: yl = Hs[idx[j * nx + i - 1]]
			if i < nx - 1 and idx[j * nx + i + 1] >= 0: yr = Hs[idx[j * nx + i + 1]]
			if j > 0 and idx[(j - 1) * nx + i] >= 0: yu = Hs[idx[(j - 1) * nx + i]]
			if j < nx - 1 and idx[(j + 1) * nx + i] >= 0: yd = Hs[idx[(j + 1) * nx + i]]
			N[k] = Vector3(yl - yr, 2.0 * CELL, yu - yd).normalized()
	var tris := PackedInt32Array()
	var skirt := PackedVector3Array()
	for j in nx - 1:
		for i in nx - 1:
			var a := idx[j * nx + i]; var b := idx[j * nx + i + 1]; var c := idx[(j + 1) * nx + i]; var d := idx[(j + 1) * nx + i + 1]
			if a < 0 or b < 0 or c < 0 or d < 0: continue
			tris.append_array([a, b, c, b, d, c])
	# faldón: aristas de borde (celdas vecinas ausentes)
	for j in nx - 1:
		for i in nx - 1:
			var a := idx[j * nx + i]; var b := idx[j * nx + i + 1]; var c := idx[(j + 1) * nx + i]; var d := idx[(j + 1) * nx + i + 1]
			if a < 0 or b < 0 or c < 0 or d < 0: continue
			var edges := []
			if j == 0 or _cell_missing(idx, nx, i, j - 1): edges.append([a, b])
			if j == nx - 2 or _cell_missing(idx, nx, i, j + 1): edges.append([d, c])
			if i == 0 or _cell_missing(idx, nx, i - 1, j): edges.append([c, a])
			if i == nx - 2 or _cell_missing(idx, nx, i + 1, j): edges.append([b, d])
			for e in edges:
				var p1: Vector3 = P[e[0]]; var p2: Vector3 = P[e[1]]
				skirt.append_array([p1, p2, Vector3(p2.x, -1.0, p2.z), p1, Vector3(p2.x, -1.0, p2.z), Vector3(p1.x, -1.0, p1.z)])
	var mesh := ArrayMesh.new()
	var arr := []; arr.resize(Mesh.ARRAY_MAX)
	arr[Mesh.ARRAY_VERTEX] = P; arr[Mesh.ARRAY_NORMAL] = N; arr[Mesh.ARRAY_COLOR] = COL; arr[Mesh.ARRAY_INDEX] = tris
	mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arr)
	ground_mat = _make_ground_material(pal)
	mesh.surface_set_material(0, ground_mat)
	if skirt.size() > 0:
		var sa := []; sa.resize(Mesh.ARRAY_MAX)
		var sn := PackedVector3Array(); sn.resize(skirt.size()); sn.fill(Vector3.UP)
		sa[Mesh.ARRAY_VERTEX] = skirt; sa[Mesh.ARRAY_NORMAL] = sn
		mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, sa)
		var sm := StandardMaterial3D.new(); sm.albedo_color = Color(pal["ro"]).darkened(0.55); sm.roughness = 1.0; sm.cull_mode = BaseMaterial3D.CULL_DISABLED
		mesh.surface_set_material(1, sm)
	_water_cells = []
	for j in nx - 1:
		for i in nx - 1:
			var a := idx[j * nx + i]; var b := idx[j * nx + i + 1]; var c := idx[(j + 1) * nx + i]; var d := idx[(j + 1) * nx + i + 1]
			if a < 0 or b < 0 or c < 0 or d < 0: continue
			if minf(minf(Hs[a], Hs[b]), minf(Hs[c], Hs[d])) < WATER_Y + 0.03:
				_water_cells.append([P[a], P[b], P[c], P[d]])
	var mi := MeshInstance3D.new(); mi.name = "Ground"; mi.mesh = mesh
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	add_child(mi)

func _cell_missing(idx: PackedInt32Array, nx: int, i: int, j: int) -> bool:
	if i < 0 or j < 0 or i >= nx - 1 or j >= nx - 1: return true
	return idx[j * nx + i] < 0 or idx[j * nx + i + 1] < 0 or idx[(j + 1) * nx + i] < 0 or idx[(j + 1) * nx + i + 1] < 0

func _make_ground_material(pal: Dictionary) -> ShaderMaterial:
	var base_kind := "grass"
	match biome:
		"des": base_kind = "sand"
		"arc": base_kind = "snow"
		"vol": base_kind = "ash"
		"pan": base_kind = "mud"
	var mat := ShaderMaterial.new()
	mat.shader = load("res://shaders/terrain.gdshader")
	var tb := TexGen.ground(base_kind); var tr := TexGen.ground("rock"); var td := TexGen.ground("mud" if biome in ["pan", "vol"] else "dirt")
	mat.set_shader_parameter("tex_base", tb["albedo"]); mat.set_shader_parameter("nrm_base", tb["normal"])
	mat.set_shader_parameter("tex_rock", tr["albedo"]); mat.set_shader_parameter("nrm_rock", tr["normal"])
	mat.set_shader_parameter("tex_dirt", td["albedo"])
	mat.set_shader_parameter("col_base", Color(pal["c"])); mat.set_shader_parameter("col_rock", Color(pal["ro"]).darkened(0.22))
	mat.set_shader_parameter("col_dirt", Color(pal["lw"]).darkened(0.15))
	mat.set_shader_parameter("col_shore", Color(pal["c"]).darkened(0.45).lerp(Color(0.2, 0.17, 0.12), 0.4) if biome != "vol" else Color(0.08, 0.06, 0.05))
	mat.set_shader_parameter("water_y", WATER_Y); mat.set_shader_parameter("foam_amt", 0.0 if biome == "vol" else 0.55)
	mat.set_shader_parameter("grid_strength", 0.16 if grid_visible else 0.0)
	mat.set_shader_parameter("snow_cover", 0.55 if biome == "arc" else 0.0)
	return mat

func set_grid_visible(v: bool) -> void:
	grid_visible = v
	if ground_mat != null: ground_mat.set_shader_parameter("grid_strength", 0.16 if v else 0.0)

func _build_water() -> void:
	var pal := palette()
	var wm := ShaderMaterial.new(); wm.shader = load("res://shaders/water.gdshader")
	wm.set_shader_parameter("normal_tex", TexGen.water_normal())
	wm.set_shader_parameter("lava_tex", TexGen.lava_tex())
	wm.set_shader_parameter("lava", is_lava())
	var wc: Color = pal["wa"]
	wm.set_shader_parameter("shallow_col", wc); wm.set_shader_parameter("deep_col", wc.darkened(0.65))
	var wv := PackedVector3Array(); var wn := PackedVector3Array()
	for q in _water_cells:
		var a: Vector3 = q[0]; var b: Vector3 = q[1]; var c: Vector3 = q[2]; var d: Vector3 = q[3]
		for v in [a, b, c, b, d, c]: wv.append(Vector3(v.x, 0.0, v.z)); wn.append(Vector3.UP)
	var wmesh := ArrayMesh.new()
	if wv.size() > 0:
		var wa := []; wa.resize(Mesh.ARRAY_MAX); wa[Mesh.ARRAY_VERTEX] = wv; wa[Mesh.ARRAY_NORMAL] = wn
		wmesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, wa)
	water_node = MeshInstance3D.new(); water_node.name = "Water"; water_node.mesh = wmesh; water_node.material_override = wm
	water_node.position = Vector3(0, WATER_Y, 0)
	water_node.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(water_node)
