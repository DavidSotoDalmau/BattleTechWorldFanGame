extends Node3D
## Escena de combate de demostración: terreno 3D, mechs procedurales, selección y movimiento.
const HEX_RADIUS := 9
var terrain: HexTerrain
var cam: OrbitCamera
var units: Array = []          ## {rig, hex, side, key}
var selected := -1
var hud: Label
var tween_busy := false

func _ready() -> void:
	_setup_environment()
	terrain = HexTerrain.new(); terrain.name = "Terrain"; add_child(terrain)
	var biome_keys: Array = GameData.biomes.keys()
	terrain.generate(HEX_RADIUS, biome_keys[randi() % biome_keys.size()], randi())
	cam = OrbitCamera.new(); cam.name = "Camera"; add_child(cam); cam.current = true
	_spawn_forces()
	hud = Label.new(); hud.position = Vector2(16, 12); hud.add_theme_font_size_override("font_size", 20)
	var layer := CanvasLayer.new(); layer.add_child(hud); add_child(layer)
	_update_hud()

func _setup_environment() -> void:
	var env := Environment.new()
	env.background_mode = Environment.BG_SKY
	var sky := Sky.new(); var psm := ProceduralSkyMaterial.new()
	psm.sky_top_color = Color("#3d6ea8"); psm.sky_horizon_color = Color("#bcd0e4"); psm.ground_horizon_color = Color("#9aa7b0")
	sky.sky_material = psm; env.sky = sky
	env.tonemap_mode = Environment.TONE_MAPPER_ACES; env.tonemap_exposure = 1.0
	env.ssao_enabled = true; env.ssao_radius = 1.2; env.ssao_intensity = 2.0
	env.ssr_enabled = true; env.ssil_enabled = true
	env.glow_enabled = true; env.glow_intensity = 0.6; env.glow_hdr_threshold = 1.1
	env.fog_enabled = true; env.fog_density = 0.006; env.fog_light_color = Color("#c3d3e2")
	env.adjustment_enabled = true; env.adjustment_saturation = 1.08; env.adjustment_contrast = 1.05
	var we := WorldEnvironment.new(); we.environment = env; we.name = "WorldEnvironment"; add_child(we)
	var sun := DirectionalLight3D.new(); sun.name = "Sun"; sun.rotation_degrees = Vector3(-48, -30, 0)
	sun.light_energy = 1.35; sun.shadow_enabled = true; sun.directional_shadow_max_distance = 60.0
	sun.directional_shadow_mode = DirectionalLight3D.SHADOW_PARALLEL_4_SPLITS; sun.shadow_blur = 1.2
	add_child(sun)

func _spawn_forces() -> void:
	var keys: Array = GameData.mechs.keys().filter(func(k): return not bool(GameData.mechs[k].get("clan", false)))
	keys.sort()
	var rng := RandomNumberGenerator.new(); rng.randomize()
	var free := Hex.disc(HEX_RADIUS - 1).filter(func(h): return terrain.kinds.get(h, "open") != "water")
	for side in [0, 1]:
		for i in 4:
			var cand: Array = free.filter(func(h): return (h.x < -2) if side == 0 else (h.x > 2))
			var hx: Vector2i = cand[rng.randi() % cand.size()]
			free.erase(hx)
			_add_unit(keys[rng.randi() % keys.size()], hx, side)

func _add_unit(key: String, hx: Vector2i, side: int) -> void:
	var rig := MechBuilder.build(key, "steiner" if side == 0 else "kurita", units.size())
	rig.position = Hex.to_world(hx, terrain.height_at(hx))
	rig.rotation.y = PI * 0.5 if side == 0 else -PI * 0.5
	add_child(rig)
	units.append({"rig": rig, "hex": hx, "side": side, "key": key})

func _unit_at(hx: Vector2i) -> int:
	for i in units.size():
		if units[i]["hex"] == hx: return i
	return -1

func _unhandled_input(e: InputEvent) -> void:
	if tween_busy or not (e is InputEventMouseButton) or not e.pressed or e.button_index != MOUSE_BUTTON_LEFT: return
	var from := cam.project_ray_origin(e.position); var dir := cam.project_ray_normal(e.position)
	if absf(dir.y) < 0.0001: return
	var p := from + dir * (-from.y / dir.y)
	var hx := Hex.from_world(p)
	if not terrain.heights.has(hx): return
	var u := _unit_at(hx)
	if u >= 0 and units[u]["side"] == 0: selected = u
	elif selected >= 0 and u < 0 and terrain.kinds[hx] != "water": _move(selected, hx)
	_update_hud()

func _move(i: int, dest: Vector2i) -> void:
	var u: Dictionary = units[i]; var rig: MechRig = u["rig"]
	var steps := Hex.distance(u["hex"], dest)
	if steps > 6: return
	tween_busy = true
	var to := Hex.to_world(dest, terrain.height_at(dest))
	var yaw := atan2(-(to.x - rig.position.x), -(to.z - rig.position.z))
	rig.walking = true
	var tw := create_tween()
	tw.tween_property(rig, "rotation:y", yaw, 0.35).set_trans(Tween.TRANS_SINE)
	tw.tween_property(rig, "position", to, 0.45 * steps).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)
	tw.finished.connect(func():
		rig.walking = false; u["hex"] = dest; tween_busy = false; _update_hud())

func _update_hud() -> void:
	var t := "BattleTech HD · clic izq: elegir/mover · der: girar · rueda: zoom"
	if selected >= 0:
		var d: Dictionary = GameData.mechs[units[selected]["key"]]
		t += "\n%s %s · %d t · mov %d" % [d["n"], d["v"], d["t"], d["w"]]
	hud.text = t
