extends Node3D
## Galería de revisión: todos los modelos en cuadrícula con iluminación de estudio.
## Modos: all (todo) | mech (SHOT_KEY) | grid (todos los mechs) | vehicles | infantry | aero | ships | buildings | terrain | vfx
var mode := "all"
var keys := ""
var pal := ""
var cam_mode := ""
var biome := ""
var cam: Camera3D
var _env: Environment

func _ready() -> void:
	if mode == "": mode = "all"
	_env = Environment.new()
	_setup_env()
	cam = Camera3D.new(); cam.fov = 40; cam.far = 600; add_child(cam); cam.current = true
	match mode:
		"mech": _mechs(keys.split(",", false) if keys != "" else ["AS7D"], true)
		"grid": _mechs(GameData.mechs.keys(), false)
		"terrain": _terrain()
		"vfx": _vfx()
		"vehicles", "infantry", "aero", "ships", "buildings": _units(mode)
		_: _mechs(GameData.mechs.keys(), false)

func _setup_env() -> void:
	var we := WorldEnvironment.new(); we.environment = _env; add_child(we)
	_env.background_mode = Environment.BG_COLOR; _env.background_color = Color("#6e7c88")
	_env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR; _env.ambient_light_color = Color("#9fb0c0"); _env.ambient_light_energy = 0.7
	_env.tonemap_mode = Environment.TONE_MAPPER_ACES
	var sun := DirectionalLight3D.new(); sun.rotation_degrees = Vector3(-42, -35, 0); sun.light_energy = 1.4; sun.shadow_enabled = true; add_child(sun)
	var fill := DirectionalLight3D.new(); fill.rotation_degrees = Vector3(-20, 150, 0); fill.light_energy = 0.45; add_child(fill)
	var floor_m := MeshInstance3D.new(); var pm := PlaneMesh.new(); pm.size = Vector2(400, 400); floor_m.mesh = pm
	floor_m.material_override = ArtMats.plain(Color("#4a5057"), 0.9); add_child(floor_m)

func _mechs(list: Array, single: bool) -> void:
	var n := list.size(); var cols := n if single else 8
	var gap := 2.6 if single else 3.2; var i := 0
	var pals := ArtMats.PAL.keys()
	var hmax := 1.0
	for k in list:
		var p: String = pal if pal != "" else String(pals[i % pals.size()])
		var m := MechBuilder.build(String(k), p, i)
		m.position = Vector3((i % cols) * gap, 0, (i / cols) * gap)
		m.rotation.y = deg_to_rad(-25 if single else -20)
		add_child(m); i += 1
		hmax = maxf(hmax, MechBuilder.height_for(float(GameData.mechs.get(k, {}).get("t", 50))))
	var rows := int(ceil(float(n) / cols))
	var cx := (mini(n, cols) - 1) * gap * 0.5; var cz := (rows - 1) * gap * 0.5
	if single:
		var d := maxf(hmax * (1.9 if cam_mode != "close" else 1.2), (n - 1) * gap * 0.9 + hmax)
		var yaw := deg_to_rad(50 if cam_mode != "side" else 90)
		cam.position = Vector3(cx + sin(yaw) * d, hmax * 0.6, cz - cos(yaw) * d)
		cam.look_at(Vector3(cx, hmax * 0.5, cz))
	else:
		cam.position = Vector3(cx, 4 + rows * 2.2, cz - 8 - rows * 3.5)
		cam.look_at(Vector3(cx, 1.0, cz))

func _units(what: String) -> void:
	var items: Array = []
	var pals := ArtMats.PAL.keys()
	match what:
		"vehicles": for k in GameData.vehicles.keys(): items.append(VehicleBuilder.build(k, pals[items.size() % pals.size()], items.size()))
		"infantry": for k in GameData.infantry.keys(): items.append(InfantryBuilder.build(k, pals[items.size() % pals.size()], items.size()))
		"aero": for k in AeroBuilder.keys(): items.append(AeroBuilder.build(k, pals[items.size() % pals.size()], items.size()))
		"ships": for k in GameData.dropships.keys(): items.append(ShipBuilder.build(k, pals[items.size() % pals.size()], items.size()))
		"buildings": for k in GameData.buildings.keys(): items.append(BuildingBuilder.build(k, "urban", items.size()))
	var cols := 6 if what != "ships" else 3
	var gap := 2.2 if what != "ships" else 6.0
	var i := 0
	for n in items:
		(n as Node3D).position = Vector3((i % cols) * gap, 0 if what != "aero" else 1.2, (i / cols) * gap)
		add_child(n); i += 1
	var rows := int(ceil(float(items.size()) / cols))
	var cx := (mini(items.size(), cols) - 1) * gap * 0.5; var cz := (rows - 1) * gap * 0.5
	cam.position = Vector3(cx + gap * 0.5, 2.5 + rows * 1.2 + (gap * 0.4 if what == "ships" else 0.0), cz - 5.5 - rows * 2.0 - (gap * 1.2 if what == "ships" else 0.0))
	cam.look_at(Vector3(cx, 0.4, cz))

func _terrain() -> void:
	var b := biome if biome != "" else "tem"
	var tod := keys if keys != "" else "day"
	remove_child(get_child(0)) if false else null
	for c in get_children():
		if c is WorldEnvironment or c is DirectionalLight3D or c is MeshInstance3D: c.queue_free()
	var t := ArtEnv.build_scene(self, b, tod, 9, 7)
	var mk := ["AS7D", "WVR6R", "LCT1V", "MAD3R"]
	var hx: Array = [Vector2i(-2, 0), Vector2i(0, 1), Vector2i(2, -1), Vector2i(-1, -2)]
	for i in mk.size():
		var m := MechBuilder.build(mk[i], "steiner" if i % 2 == 0 else "kurita", i)
		m.position = Hex.to_world(hx[i], t.height_at(hx[i])); m.rotation.y = deg_to_rad(40 + i * 30); add_child(m)
	cam.position = Vector3(0, 7.5, -12.0); cam.look_at(Vector3(0, 0.3, 0))

func _vfx() -> void:
	if keys == "boom":
		cam.position = Vector3(0, 2.0, -5.0); cam.look_at(Vector3(0, 1.0, 0))
		await get_tree().process_frame
		Vfx.explosion(self, Vector3(0, 1.0, 0), 1.3)
		Vfx.muzzle(self, Vector3(1.5, 1.0, 0), Vector3.FORWARD, "cannon")
		Vfx.impact(self, Vector3(-1.5, 1.0, 0), Vector3.UP, "armor")
		return
	var a := MechBuilder.build("WHM6R", "steiner", 1); a.position = Vector3(-3, 0, 0); a.rotation.y = deg_to_rad(-90); add_child(a)
	var b := MechBuilder.build("AS7D", "kurita", 2); b.position = Vector3(3, 0, 0); b.rotation.y = deg_to_rad(90); add_child(b)
	cam.position = Vector3(0, 3.2, -7.5); cam.look_at(Vector3(0, 1.0, 0))
	await get_tree().process_frame
	a.fire("RA"); a.fire("LA")
	for loc in ["RA", "LA"]:
		var m: Node3D = a.muzzle_for(loc)
		if m: Vfx.beam(self, m.global_position, b.global_position + Vector3(0, 1.2, 0), "ppc", 3.0)
	var m2: Node3D = a.muzzle_for("RT")
	if m2: Vfx.beam(self, m2.global_position, b.global_position + Vector3(0.3, 1.0, 0.2), "laser", 3.0)
	Vfx.explosion(self, Vector3(3.3, 1.5, 0.4), 1.3)
	Vfx.impact(self, Vector3(2.8, 1.8, -0.3), Vector3(-1, 0, 0), "armor")
	b.set_damage(0.8)
	Vfx.missile(self, Vector3(3, 2.5, 0.5), Vector3(-2.4, 1.4, 0.1), 1.0, 3.0)
	Vfx.crater(self, Vector3(0, 0, 1.5), 1.0)
	Vfx.footstep(self, Vector3(-1.2, 0, 0.8), 80.0)
