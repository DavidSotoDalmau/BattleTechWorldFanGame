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

func _terrain() -> void:
	pass

func _vfx() -> void:
	pass
