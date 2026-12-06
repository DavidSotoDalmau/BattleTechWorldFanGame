class_name Scatter
extends RefCounted
## Árboles, rocas y arbustos variados por bioma, instanciados con MultiMesh.
## Scatter.populate(terrain) añade los nodos al terreno. Scatter.tree_mesh(kind, variant, rng) devuelve {trunk, crown} (ArrayMesh).
const KINDS := ["broadleaf", "pine", "cactus", "dead", "cypress", "bush", "rock", "spike"]
static var _mesh_cache := {}
static var _mat_cache := {}

static func _bark() -> StandardMaterial3D:
	if _mat_cache.has("bark"): return _mat_cache["bark"]
	var g := TexGen.ground("dirt")
	var m := StandardMaterial3D.new(); m.albedo_texture = g["albedo"]; m.albedo_color = Color(0.55, 0.38, 0.24) * 1.6
	m.normal_enabled = true; m.normal_texture = g["normal"]; m.roughness = 1.0
	_mat_cache["bark"] = m
	return m

static func _leaf() -> StandardMaterial3D:
	if _mat_cache.has("leaf"): return _mat_cache["leaf"]
	var g := TexGen.ground("grass")
	var m := StandardMaterial3D.new(); m.albedo_texture = g["albedo"]; m.vertex_color_use_as_albedo = true; m.roughness = 0.9
	m.normal_enabled = true; m.normal_texture = g["normal"]
	_mat_cache["leaf"] = m
	return m

static func _stone() -> StandardMaterial3D:
	if _mat_cache.has("stone"): return _mat_cache["stone"]
	var g := TexGen.ground("rock")
	var m := StandardMaterial3D.new(); m.albedo_texture = g["albedo"]; m.vertex_color_use_as_albedo = true; m.roughness = 0.95
	m.normal_enabled = true; m.normal_texture = g["normal"]
	_mat_cache["stone"] = m
	return m

## Devuelve {mesh, mat_leaf(bool)}: surfaces: 0 = tronco (si hay), 1 = follaje/roca.
static func make_mesh(kind: String, variant: int) -> ArrayMesh:
	var key := "%s:%d" % [kind, variant]
	if _mesh_cache.has(key): return _mesh_cache[key]
	var rng := RandomNumberGenerator.new(); rng.seed = hash(key)
	var trunk := Geo.Batch.new(); var crown := Geo.Batch.new()
	trunk.uv_scale = 2.0; crown.uv_scale = 2.0
	var bark := _bark(); var leaf := _leaf(); var stone := _stone()
	match kind:
		"broadleaf":
			var h := 0.28 + variant * 0.05
			trunk.cyl(bark, Geo.xf(Vector3(0, h * 0.5, 0)), 0.018, 0.034, h, 6, 0.0, true, false)
			for i in 3 + variant % 2:
				crown.blob(leaf, Geo.xf(Vector3(rng.randf_range(-0.07, 0.07), h + 0.06 + i * 0.045, rng.randf_range(-0.07, 0.07))), 0.15 - i * 0.015, rng, 0.25, 8)
		"pine":
			var h := 0.14 + variant * 0.04
			trunk.cyl(bark, Geo.xf(Vector3(0, h * 0.5, 0)), 0.014, 0.028, h, 6, 0.0, true, false)
			var layers := 4 + variant
			for i in layers:
				var f := float(i) / layers
				var r := 0.19 * (1.0 - f * 0.8)
				crown.cyl(leaf, Geo.xf(Vector3(0, h * 0.7 + i * 0.1 * (0.9), 0)), 0.012, r, 0.17, 8, 0.0, false)
		"cactus":
			var h := 0.28 + variant * 0.06
			crown.cyl(leaf, Geo.xf(Vector3(0, h * 0.5, 0)), 0.04, 0.045, h, 8, 0.012)
			for sx in [-1, 1]:
				if variant == 0 and sx > 0: continue
				crown.pipe(leaf, Vector3(sx * 0.035, h * 0.45, 0), Vector3(sx * 0.1, h * 0.45, 0), 0.025, 6, true)
				crown.cyl(leaf, Geo.xf(Vector3(sx * 0.1, h * 0.62, 0)), 0.024, 0.025, h * 0.35, 6, 0.008)
		"dead":
			var h := 0.3 + variant * 0.06
			trunk.cyl(bark, Geo.xf(Vector3(0, h * 0.5, 0)), 0.01, 0.03, h, 5, 0.0, true, false)
			for i in 3:
				var a := rng.randf() * TAU
				trunk.pipe(bark, Vector3(0, h * (0.5 + i * 0.15), 0), Vector3(cos(a) * 0.12, h * (0.65 + i * 0.15), sin(a) * 0.12), 0.01, 4, true, 0.004)
		"cypress":
			var h := 0.3 + variant * 0.05
			trunk.cyl(bark, Geo.xf(Vector3(0, h * 0.5, 0)), 0.02, 0.05, h, 6, 0.0, true, false)
			for i in 3:
				crown.blob(leaf, Geo.xf(Vector3(rng.randf_range(-0.06, 0.06), h + i * 0.015, rng.randf_range(-0.06, 0.06))), 0.15 - i * 0.02, rng, 0.2, 8, true)
		"bush":
			for i in 3: crown.blob(leaf, Geo.xf(Vector3(rng.randf_range(-0.05, 0.05), 0.04, rng.randf_range(-0.05, 0.05))), 0.07 + rng.randf() * 0.03, rng, 0.25, 6, true)
		"rock":
			var r := 0.1 + variant * 0.04
			crown.blob(stone, Geo.xf(Vector3(0, r * 0.35, 0), Vector3(0, rng.randf() * 360.0, 0), Vector3(1.0, 0.8, 1.15)), r, rng, 0.3, 7)
			if variant > 0: crown.blob(stone, Geo.xf(Vector3(r * 0.9, r * 0.2, r * 0.3)), r * 0.5, rng, 0.3, 6)
		"spike":
			for i in 3 + variant:
				var a := rng.randf() * TAU; var l := rng.randf_range(0.12, 0.26)
				crown.cyl(stone, Geo.xf(Vector3(cos(a) * 0.05, l * 0.5, sin(a) * 0.05), Vector3(rng.randf_range(-10, 10), 0, rng.randf_range(-10, 10))), 0.005, 0.045, l, 5, 0.0, false)
	var mesh := ArrayMesh.new()
	for bt in [trunk, crown]:
		var sub := (bt as Geo.Batch).build_mesh()
		if sub != null:
			for si in sub.get_surface_count():
				mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, sub.surface_get_arrays(si))
				mesh.surface_set_material(mesh.get_surface_count() - 1, sub.surface_get_material(si))
	_mesh_cache[key] = mesh
	return mesh

static func _plan(biome: String) -> Dictionary:
	## por tipo de hex: lista de [clase, variantes, cantidad por hex, escala mín-máx, tinte base]
	match biome:
		"des": return {"forest": [["cactus", 3, 4, 0.9, 1.3], ["bush", 2, 3, 0.8, 1.2]], "open": [["bush", 2, 0.35, 0.7, 1.1]], "rock": [["rock", 3, 3, 0.8, 1.4]]}
		"arc": return {"forest": [["pine", 3, 7, 0.8, 1.3]], "open": [["rock", 2, 0.25, 0.5, 0.9]], "rock": [["rock", 3, 4, 0.9, 1.5]]}
		"vol": return {"forest": [["dead", 3, 4, 0.8, 1.2], ["spike", 2, 2, 0.8, 1.2]], "open": [["spike", 2, 0.4, 0.5, 0.9]], "rock": [["spike", 2, 3, 1.0, 1.5], ["rock", 3, 3, 0.9, 1.4]]}
		"pan": return {"forest": [["cypress", 3, 4, 0.9, 1.3], ["bush", 2, 3, 0.8, 1.2]], "open": [["bush", 2, 0.8, 0.8, 1.3]], "rock": [["rock", 3, 2, 0.7, 1.2]]}
		"alt": return {"forest": [["pine", 3, 6, 0.9, 1.4], ["broadleaf", 2, 2, 0.8, 1.2]], "open": [["bush", 2, 0.3, 0.8, 1.1]], "rock": [["rock", 3, 5, 1.0, 1.7]]}
		_: return {"forest": [["broadleaf", 3, 4, 0.9, 1.3], ["pine", 3, 3, 0.9, 1.2]], "open": [["bush", 2, 0.3, 0.8, 1.2], ["rock", 2, 0.15, 0.6, 1.0]], "rock": [["rock", 3, 4, 0.9, 1.5]]}

## Rellena `terrain` (HexTerrain) con vegetación y rocas; devuelve el nodo "Scatter".
static func populate(terrain: Node3D) -> Node3D:
	var biome: String = terrain.get("biome")
	var pal: Dictionary = terrain.call("palette")
	var heights: Dictionary = terrain.get("heights"); var kinds: Dictionary = terrain.get("kinds")
	var rng := RandomNumberGenerator.new(); rng.seed = hash(biome) + heights.size()
	var plan := _plan(biome)
	var buckets := {}        ## "clase:variante" -> Array[Transform3D], colores
	var colors := {}
	for h in heights:
		var kind: String = kinds[h]
		if not plan.has(kind): continue
		var c: Vector3 = Hex.to_world(h)
		for entry in plan[kind]:
			var cls: String = entry[0]; var nv: int = entry[1]
			var cnt: float = entry[2]
			var n := int(floor(cnt)) + (1 if rng.randf() < cnt - floor(cnt) else 0)
			for i in n:
				var ang := rng.randf() * TAU; var rad := sqrt(rng.randf()) * 0.78
				var p := Vector3(c.x + cos(ang) * rad, 0, c.z + sin(ang) * rad)
				p.y = terrain.call("height_world", p)
				var sc: float = rng.randf_range(entry[3], entry[4])
				var bs := Basis(Vector3.UP, rng.randf() * TAU).scaled(Vector3(sc, sc * rng.randf_range(0.9, 1.15), sc))
				var key := "%s:%d" % [cls, rng.randi() % nv]
				if not buckets.has(key): buckets[key] = []; colors[key] = []
				buckets[key].append(Transform3D(bs, p))
				var tint := Color(pal["hw"]).lerp(Color(pal["lw"]), rng.randf()) if cls in ["broadleaf", "pine", "cypress", "bush", "cactus"] else Color(pal["ro"])
				if biome == "arc" and cls == "pine": tint = tint.lerp(Color(0.92, 0.95, 1.0), 0.55)
				if cls == "cactus": tint = Color(0.36, 0.55, 0.3).lerp(Color(pal["hw"]), 0.2)
				colors[key].append(tint.darkened(rng.randf() * 0.15) * 1.7 if cls != "rock" and cls != "spike" else tint.lightened(rng.randf() * 0.2) * 1.5)
	var root := Node3D.new(); root.name = "Scatter"
	for key in buckets:
		var parts: PackedStringArray = String(key).split(":")
		var mesh := make_mesh(parts[0], int(parts[1]))
		var arr: Array = buckets[key]
		var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.use_colors = true; mm.mesh = mesh; mm.instance_count = arr.size()
		for i in arr.size():
			mm.set_instance_transform(i, arr[i]); mm.set_instance_color(i, colors[key][i])
		var mmi := MultiMeshInstance3D.new(); mmi.name = String(key).replace(":", "_"); mmi.multimesh = mm
		mmi.visibility_range_end = 70.0; mmi.visibility_range_end_margin = 8.0; mmi.visibility_range_fade_mode = GeometryInstance3D.VISIBILITY_RANGE_FADE_SELF
		root.add_child(mmi)
	terrain.add_child(root)
	return root
