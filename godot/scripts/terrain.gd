class_name HexTerrain
extends Node3D
## Terreno hexagonal 3D con relieve por ruido, color por altura y bioma, y vegetación instanciada.
var radius := 9
var heights := {}      ## Vector2i -> float (altura en metros de juego)
var kinds := {}        ## Vector2i -> "open"|"forest"|"rock"|"water"
var biome := "tem"
var rng := RandomNumberGenerator.new()

const STEP := 0.22     ## altura por nivel

func generate(r: int, biome_key: String, seed_value: int) -> void:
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
	_scatter()

func height_at(h: Vector2i) -> float:
	return heights.get(h, 0.0)

func _palette() -> Dictionary:
	var p: Variant = GameData.biomes.get(biome, {}).get("pal", null)
	var d := {"c": Color("#6f8f4a"), "lw": Color("#58733a"), "hw": Color("#3f5a2c"), "ro": Color("#7d7a72"), "wa": Color("#3b7ea3")}
	if p is Dictionary:
		for k in p: d[k] = Color(String(p[k]))
	return d

func _build_mesh() -> void:
	var pal := _palette()
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for h in heights:
		var y: float = heights[h]; var c: Vector3 = Hex.to_world(h)
		var col: Color = pal["c"]
		match kinds[h]:
			"rock": col = pal["ro"]
			"water": col = pal["wa"]
			"forest": col = pal["lw"]
		col = col.lightened(clampf(y * 0.25, -0.12, 0.25)).darkened(rng.randf() * 0.06)
		var top := Vector3(c.x, y, c.z)
		for i in 6:
			var a := Hex.corner(i, Hex.SIZE * 0.985); var b := Hex.corner((i + 1) % 6, Hex.SIZE * 0.985)
			var va := Vector3(c.x + a.x, y, c.z + a.y); var vb := Vector3(c.x + b.x, y, c.z + b.y)
			for v in [top, va, vb]:
				st.set_color(col); st.set_normal(Vector3.UP); st.add_vertex(v)
			# faldón hasta la base para ocultar huecos entre niveles
			var bot := -1.2
			var dark := col.darkened(0.35)
			var n := Vector3(vb.z - va.z, 0, -(vb.x - va.x)).normalized()
			for v in [va, vb, Vector3(vb.x, bot, vb.z), va, Vector3(vb.x, bot, vb.z), Vector3(va.x, bot, va.z)]:
				st.set_color(dark); st.set_normal(n); st.add_vertex(v)
	var mesh := st.commit()
	var mi := MeshInstance3D.new(); mi.name = "Ground"; mi.mesh = mesh
	var m := StandardMaterial3D.new(); m.vertex_color_use_as_albedo = true; m.roughness = 0.92; m.metallic = 0.0
	m.cull_mode = BaseMaterial3D.CULL_DISABLED
	mi.material_override = m; mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	add_child(mi)
	# agua con brillo
	var wm := StandardMaterial3D.new(); wm.albedo_color = Color(pal["wa"], 0.55); wm.metallic = 0.3; wm.roughness = 0.08
	wm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	var plane := PlaneMesh.new(); plane.size = Vector2(radius * 4.0, radius * 4.0)
	var water := MeshInstance3D.new(); water.name = "Water"; water.mesh = plane; water.material_override = wm
	water.position = Vector3(Hex.to_world(Vector2i.ZERO).x, -0.2 + 0.01, Hex.to_world(Vector2i.ZERO).z)
	water.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(water)

func _scatter() -> void:
	var trunk := CylinderMesh.new(); trunk.top_radius = 0.025; trunk.bottom_radius = 0.04; trunk.height = 0.3
	var crown := CylinderMesh.new(); crown.top_radius = 0.0; crown.bottom_radius = 0.17; crown.height = 0.5; crown.radial_segments = 7
	var tm := StandardMaterial3D.new(); tm.albedo_color = Color("#4a3a28"); tm.roughness = 1.0
	var cm := StandardMaterial3D.new(); cm.albedo_color = _palette()["hw"]; cm.roughness = 0.9
	var pts: Array[Vector3] = []
	for h in heights:
		if kinds[h] != "forest": continue
		var c: Vector3 = Hex.to_world(h)
		for i in 6:
			var ang := rng.randf() * TAU; var rad := rng.randf() * 0.7
			pts.append(Vector3(c.x + cos(ang) * rad, heights[h], c.z + sin(ang) * rad))
	for pair in [[trunk, tm, 0.15], [crown, cm, 0.55]]:
		var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.mesh = pair[0]; mm.instance_count = pts.size()
		for i in pts.size():
			var sc := 0.8 + rng.randf() * 0.7
			var t := Transform3D(Basis().scaled(Vector3(sc, sc, sc)), pts[i] + Vector3(0, pair[2] * sc, 0))
			mm.set_instance_transform(i, t)
		var mmi := MultiMeshInstance3D.new(); mmi.multimesh = mm; mmi.material_override = pair[1]; add_child(mmi)
