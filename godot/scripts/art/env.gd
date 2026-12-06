class_name ArtEnv
extends RefCounted
## Entorno por bioma y hora del día: cielo procedural (HDR), Sol con sombras, niebla, SSAO/SSR/SSIL/glow/niebla volumétrica
## (Forward+) y partículas ambientales. En gl_compatibility se desactivan los efectos no soportados sin errores.
## ArtEnv.apply(root, biome, tod) -> {env, sun, fill, sky_mat, world_env}.  tod: dawn | day | dusk | night | overcast
const TODS := ["dawn", "day", "dusk", "night", "overcast"]

static func is_compat() -> bool:
	return RenderingServer.get_current_rendering_method() == "gl_compatibility"

## Parámetros por bioma: cielo cenit/horizonte, niebla, color de Sol base, nubes.
const BIOME := {
	"tem": {"top": "#3d6ea8", "hor": "#bcd0e4", "gnd": "#9aa7b0", "fog": "#c3d3e2", "fogd": 0.006, "cloud": 0.5, "sun": "#fff1d8"},
	"des": {"top": "#4a86c4", "hor": "#f0dcb4", "gnd": "#c8aa78", "fog": "#e8d4a8", "fogd": 0.009, "cloud": 0.2, "sun": "#fff0c8"},
	"arc": {"top": "#6e94bd", "hor": "#dbe6ee", "gnd": "#c4d0d8", "fog": "#dfe8ef", "fogd": 0.012, "cloud": 0.7, "sun": "#f0f4ff"},
	"vol": {"top": "#2b2527", "hor": "#8a4a30", "gnd": "#3a2a24", "fog": "#6a3c2c", "fogd": 0.02, "cloud": 0.85, "sun": "#ffb48a"},
	"pan": {"top": "#58786c", "hor": "#aab89a", "gnd": "#6e7a62", "fog": "#9aa88c", "fogd": 0.02, "cloud": 0.65, "sun": "#f4ecc8"},
	"alt": {"top": "#3a68a0", "hor": "#c4d4e0", "gnd": "#8f9a92", "fog": "#bccbd8", "fogd": 0.008, "cloud": 0.55, "sun": "#fff4e0"},
}
## Hora: elevación del Sol (grados), azimut, energía, tinte de Sol, multiplicador de cielo/ambiente.
const TOD := {
	"dawn": {"elev": 9.0, "az": 100.0, "energy": 1.0, "tint": "#ffb88a", "sky": 0.75, "amb": 0.55, "stars": 0.15},
	"day": {"elev": 48.0, "az": -30.0, "energy": 1.35, "tint": "#ffffff", "sky": 1.0, "amb": 0.9, "stars": 0.0},
	"dusk": {"elev": 7.0, "az": -110.0, "energy": 0.95, "tint": "#ff9a63", "sky": 0.7, "amb": 0.5, "stars": 0.1},
	"night": {"elev": -25.0, "az": 40.0, "energy": 0.0, "tint": "#8fa8ff", "sky": 0.12, "amb": 0.25, "stars": 1.0},
	"overcast": {"elev": 55.0, "az": -30.0, "energy": 0.55, "tint": "#dfe6ee", "sky": 0.85, "amb": 1.15, "stars": 0.0},
}

static func apply(root: Node, biome := "tem", tod := "day") -> Dictionary:
	var b: Dictionary = BIOME.get(biome, BIOME["tem"]); var t: Dictionary = TOD.get(tod, TOD["day"])
	var compat := is_compat()
	var env := Environment.new()
	# --- cielo
	env.background_mode = Environment.BG_SKY
	var sky := Sky.new(); var sm := ShaderMaterial.new(); sm.shader = load("res://shaders/sky.gdshader")
	var k: float = t["sky"]
	sm.set_shader_parameter("top_col", Color(b["top"]) * k); sm.set_shader_parameter("horizon_col", Color(b["hor"]) * k); sm.set_shader_parameter("ground_col", Color(b["gnd"]) * k)
	sm.set_shader_parameter("sun_col", Color(t["tint"])); sm.set_shader_parameter("cloud_cover", float(b["cloud"]) * (1.35 if tod == "overcast" else 1.0))
	sm.set_shader_parameter("cloud_col", Color(t["tint"]).lerp(Color.WHITE, 0.5) * (1.0 if tod != "night" else 0.15)); sm.set_shader_parameter("stars", float(t["stars"]))
	sky.sky_material = sm; sky.process_mode = Sky.PROCESS_MODE_QUALITY if not compat else Sky.PROCESS_MODE_AUTOMATIC
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_SKY; env.ambient_light_sky_contribution = 1.0; env.ambient_light_energy = float(t["amb"])
	env.reflected_light_source = Environment.REFLECTION_SOURCE_SKY
	# --- tonemap y ajustes
	env.tonemap_mode = Environment.TONE_MAPPER_ACES; env.tonemap_exposure = 1.0 if tod != "night" else 1.4; env.tonemap_white = 6.0
	env.adjustment_enabled = true; env.adjustment_saturation = 1.08; env.adjustment_contrast = 1.05
	# --- niebla
	env.fog_enabled = true; env.fog_light_color = Color(b["fog"]) * k; env.fog_density = float(b["fogd"]) * (1.6 if tod == "overcast" else 1.0)
	env.fog_sky_affect = 0.5; env.fog_aerial_perspective = 0.4
	# --- glow
	env.glow_enabled = true; env.glow_intensity = 0.6 if not compat else 0.4; env.glow_hdr_threshold = 1.1; env.glow_bloom = 0.04
	if not compat:
		env.ssao_enabled = true; env.ssao_radius = 1.2; env.ssao_intensity = 2.0
		env.ssr_enabled = true; env.ssr_max_steps = 48
		env.ssil_enabled = true
		env.volumetric_fog_enabled = true; env.volumetric_fog_density = 0.004 + (0.02 if biome in ["pan", "vol"] else 0.0); env.volumetric_fog_albedo = Color(b["fog"]); env.volumetric_fog_length = 80.0
		env.sdfgi_enabled = false
	var we := WorldEnvironment.new(); we.name = "WorldEnvironment"; we.environment = env
	root.add_child(we)
	# --- Sol
	var sun := DirectionalLight3D.new(); sun.name = "Sun"
	sun.rotation_degrees = Vector3(-float(t["elev"]), float(t["az"]), 0)
	sun.light_color = Color(b["sun"]).lerp(Color(t["tint"]), 0.6); sun.light_energy = float(t["energy"])
	sun.shadow_enabled = float(t["energy"]) > 0.05; sun.directional_shadow_max_distance = 60.0
	sun.directional_shadow_mode = DirectionalLight3D.SHADOW_PARALLEL_4_SPLITS if not compat else DirectionalLight3D.SHADOW_ORTHOGONAL
	sun.shadow_blur = 1.2; sun.light_angular_distance = 0.5; sun.sky_mode = DirectionalLight3D.SKY_MODE_LIGHT_AND_SKY
	root.add_child(sun)
	var fill: DirectionalLight3D = null
	if tod == "night":
		fill = DirectionalLight3D.new(); fill.name = "Moon"; fill.rotation_degrees = Vector3(-40, 140, 0); fill.light_color = Color("#8fa8ff"); fill.light_energy = 0.35; fill.shadow_enabled = true
		fill.sky_mode = DirectionalLight3D.SKY_MODE_LIGHT_ONLY
		root.add_child(fill)
	return {"env": env, "sun": sun, "fill": fill, "sky_mat": sm, "world_env": we}

## Partículas de ambiente según bioma: polen/polvo, arena al viento, nieve, ceniza y brasas, neblina con luciérnagas, bruma.
static func add_ambient(root: Node, biome := "tem", extent := 14.0) -> Node3D:
	var holder := Node3D.new(); holder.name = "Ambient"; root.add_child(holder)
	var cfg := {"tem": ["dot", 90, 7.0, Color(1, 1, 0.85, 0.35), Vector3(0.25, 0.05, 0.1), 0.04, Vector3(0, 0.02, 0)],
		"des": ["puff", 120, 5.0, Color(0.85, 0.72, 0.5, 0.18), Vector3(1.6, 0.0, 0.5), 0.35, Vector3.ZERO],
		"arc": ["dot", 320, 8.0, Color(1, 1, 1, 0.85), Vector3(0.4, -0.8, 0.2), 0.05, Vector3.ZERO],
		"vol": ["dot", 160, 6.0, Color(1, 0.45, 0.12, 0.9), Vector3(0.2, 0.7, 0.1), 0.045, Vector3(0, 0.15, 0)],
		"pan": ["puff", 60, 9.0, Color(0.75, 0.85, 0.7, 0.14), Vector3(0.15, 0.03, 0.08), 0.8, Vector3.ZERO],
		"alt": ["puff", 50, 9.0, Color(0.9, 0.95, 1.0, 0.1), Vector3(0.3, 0.0, 0.1), 0.9, Vector3.ZERO]}
	var c: Array = cfg.get(biome, cfg["tem"])
	var p := CPUParticles3D.new(); p.name = "Particles"
	p.amount = c[1]; p.lifetime = c[2]; p.preprocess = c[2]
	p.emission_shape = CPUParticles3D.EMISSION_SHAPE_BOX; p.emission_box_extents = Vector3(extent, 3.0, extent)
	p.direction = Vector3(c[4]).normalized() if Vector3(c[4]).length() > 0.0 else Vector3.UP; p.spread = 25.0
	p.initial_velocity_min = Vector3(c[4]).length() * 0.6; p.initial_velocity_max = Vector3(c[4]).length() * 1.2; p.gravity = c[6]
	p.scale_amount_min = c[5] * 0.6; p.scale_amount_max = c[5] * 1.4
	var g := Gradient.new(); var col: Color = c[3]
	g.colors = PackedColorArray([Color(col.r, col.g, col.b, 0.0), col, Color(col.r, col.g, col.b, 0.0)]); g.offsets = PackedFloat32Array([0.0, 0.5, 1.0])
	p.color_ramp = g
	var q := QuadMesh.new(); q.size = Vector2.ONE
	q.material = Vfx._mat(String(c[0]), biome in ["vol", "tem", "arc"], Color.WHITE)
	p.mesh = q; p.position = Vector3(0, 2.5, 0); p.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	holder.add_child(p)
	return holder

## Crea un escenario completo (terreno + entorno + ambiente) listo para usar: devuelve el HexTerrain.
static func build_scene(root: Node3D, biome: String, tod := "day", radius := 9, seed_value := 1) -> HexTerrain:
	var t := HexTerrain.new(); t.name = "Terrain"; root.add_child(t)
	t.generate(radius, biome, seed_value)
	apply(root, biome, tod)
	add_ambient(root, biome, radius * 1.4)
	return t
