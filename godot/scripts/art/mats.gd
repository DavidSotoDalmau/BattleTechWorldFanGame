class_name ArtMats
extends RefCounted
## Materiales PBR con caché. Las texturas vienen de TexGen (procedurales).

## Paletas: [color principal, color secundario, estilo ("camo" mezcla manchas; "solid" usa el 2.º en paneles/ribetes)]
const PAL := {
	"desert": [Color("#b79a63"), Color("#6b5a3a"), "camo"],
	"forest": [Color("#4f6b3a"), Color("#2c3b22"), "camo"],
	"urban": [Color("#6d737a"), Color("#3b4046"), "camo"],
	"snow": [Color("#d8dfe3"), Color("#7e8a92"), "camo"],
	"steel": [Color("#8c939b"), Color("#4a4f55"), "solid"],
	"kurita": [Color("#8b1f1f"), Color("#2d2d2d"), "solid"],
	"davion": [Color("#c6a13c"), Color("#2b3d6b"), "solid"],
	"steiner": [Color("#2f5aa8"), Color("#cfd4da"), "solid"],
	"liao": [Color("#2e7d4f"), Color("#d9c25a"), "solid"],
	"marik": [Color("#6a2c8f"), Color("#d8d8d8"), "solid"],
	"clan_jf": [Color("#2a3a2a"), Color("#b08d2f"), "solid"],
	"clan_gb": [Color("#9aa0a4"), Color("#3d4247"), "solid"],
	"clan_cw": [Color("#4a5560"), Color("#c8b27a"), "solid"],
	"merc": [Color("#7b6b4a"), Color("#2e2b26"), "camo"],
	"pirate": [Color("#3d3a38"), Color("#a3331c"), "solid"],
}
static var _c := {}

static func palette(key: String) -> Array:
	return PAL.get(key, PAL["steel"])

static func _pbr(set: Dictionary, tint := Color.WHITE, normal_scale := 0.9) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_texture = set["albedo"]; m.albedo_color = tint
	m.normal_enabled = true; m.normal_texture = set["normal"]; m.normal_scale = normal_scale
	m.roughness = 1.0; m.roughness_texture = set["orm"]; m.roughness_texture_channel = BaseMaterial3D.TEXTURE_CHANNEL_RED
	m.metallic = 1.0; m.metallic_texture = set["orm"]; m.metallic_texture_channel = BaseMaterial3D.TEXTURE_CHANNEL_BLUE
	m.metallic_specular = 0.5
	m.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS_ANISOTROPIC
	return m

## Juego de materiales de un mech/vehículo para una paleta: hull, trim, metal, joint, glass, dark.
static func hull_set(pal_key: String) -> Dictionary:
	var key := "set:" + pal_key
	if _c.has(key): return _c[key]
	var p := palette(pal_key)
	var c1: Color = p[0]; var c2: Color = p[1]; var style: String = p[2]
	var s := {
		"hull": _pbr(TexGen.hull(pal_key, c1, c2, style)),
		"trim": _pbr(TexGen.hull(pal_key + ":trim", c2.darkened(0.15), c1.darkened(0.2), "solid")),
		"metal": _shared("metal", Color(0.30, 0.31, 0.34), Color(0.16, 0.17, 0.19)),
		"joint": _shared("joint", Color(0.13, 0.13, 0.14), Color(0.07, 0.07, 0.08)),
		"barrel": _shared("barrel", Color(0.20, 0.21, 0.23), Color(0.10, 0.10, 0.11)),
		"glass": glass(),
		"dark": _plain(Color(0.05, 0.05, 0.06), 0.4, 0.7),
	}
	_c[key] = s
	return s

static func _shared(name: String, c1: Color, c2: Color) -> StandardMaterial3D:
	var key := "shared:" + name
	if not _c.has(key): _c[key] = _pbr(TexGen.hull("sh_" + name, c1, c2, "solid"), Color.WHITE, 0.6)
	return _c[key]

static func _plain(c: Color, rough := 0.6, metal := 0.0) -> StandardMaterial3D:
	var key := "plain:%s:%.2f:%.2f" % [c.to_html(), rough, metal]
	if _c.has(key): return _c[key]
	var m := StandardMaterial3D.new(); m.albedo_color = c; m.roughness = rough; m.metallic = metal
	_c[key] = m
	return m

static func plain(c: Color, rough := 0.6, metal := 0.0) -> StandardMaterial3D:
	return _plain(c, rough, metal)

static func glass(tint := Color(0.06, 0.16, 0.2, 0.82), emit := Color(0.05, 0.4, 0.5)) -> StandardMaterial3D:
	var key := "glass:%s" % tint.to_html()
	if _c.has(key): return _c[key]
	var m := StandardMaterial3D.new(); m.albedo_color = tint; m.metallic = 0.85; m.roughness = 0.06
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; m.emission_enabled = true; m.emission = emit; m.emission_energy_multiplier = 0.55
	m.cull_mode = BaseMaterial3D.CULL_BACK
	_c[key] = m
	return m

static func emissive(c: Color, energy := 3.0) -> StandardMaterial3D:
	var key := "emit:%s:%.1f" % [c.to_html(), energy]
	if _c.has(key): return _c[key]
	var m := StandardMaterial3D.new(); m.albedo_color = c.darkened(0.6); m.roughness = 0.3
	m.emission_enabled = true; m.emission = c; m.emission_energy_multiplier = energy
	_c[key] = m
	return m

## Material aditivo sin sombreado para destellos y llamas.
static func glow(c: Color, tex: Texture2D = null, energy := 1.0) -> StandardMaterial3D:
	var key := "glow:%s:%s:%.1f" % [c.to_html(), str(tex.get_instance_id()) if tex else "-", energy]
	if _c.has(key): return _c[key]
	var m := StandardMaterial3D.new()
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; m.albedo_color = Color(c.r * energy, c.g * energy, c.b * energy, c.a)
	m.vertex_color_use_as_albedo = true
	if tex != null:
		m.albedo_texture = tex; m.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
	m.no_depth_test = false; m.disable_receive_shadows = true
	_c[key] = m
	return m

## Material de decal (número/escudo): quad con textura RGBA.
static func decal(tex: Texture2D) -> StandardMaterial3D:
	var key := "decal:" + str(tex.get_instance_id())
	if _c.has(key): return _c[key]
	var m := StandardMaterial3D.new(); m.albedo_texture = tex; m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA_SCISSOR
	m.alpha_scissor_threshold = 0.4; m.roughness = 0.7; m.cull_mode = BaseMaterial3D.CULL_DISABLED
	m.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS_ANISOTROPIC
	_c[key] = m
	return m

## Material de chamuscado (capa semitransparente negra) para mechs destruidos.
static func scorch() -> StandardMaterial3D:
	if _c.has("scorch"): return _c["scorch"]
	var m := StandardMaterial3D.new(); m.albedo_color = Color(0.02, 0.02, 0.02, 0.62); m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.roughness = 0.95; m.shading_mode = BaseMaterial3D.SHADING_MODE_PER_VERTEX
	_c["scorch"] = m
	return m

static func clear_cache() -> void:
	_c.clear()
