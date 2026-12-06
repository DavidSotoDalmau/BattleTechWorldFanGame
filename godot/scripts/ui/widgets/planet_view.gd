class_name PlanetView
extends ColorRect
## Ventana al planeta de la sala de control. Shader procedural semillado por el sistema (colores del bioma, estación orbital).
const SHADER := "res://assets/ui/shaders/planet.gdshader"
var _mat: ShaderMaterial

func setup(sys_key: String, has_station := false) -> PlanetView:
	var sh: Shader = load(SHADER)
	_mat = ShaderMaterial.new(); _mat.shader = sh
	var keys := ["tem", "des", "arc", "vol", "pan", "alt"]
	var hs := U.hash_str("bridge" + sys_key)
	var bk: String = keys[hs % 6]
	var pal: Variant = GameData.biomes.get(bk, {}).get("pal")
	var land := Color("4f8a52"); var sea := Color("2f6f99")
	if pal is Dictionary: land = Color(pal["c"]); sea = Color(pal["wa"])
	_mat.set_shader_parameter("land_col", land)
	_mat.set_shader_parameter("sea_col", sea)
	_mat.set_shader_parameter("seed", float(hs % 1000) / 37.0)
	_mat.set_shader_parameter("has_station", 1.0 if has_station else 0.0)
	material = _mat
	color = Color.BLACK
	resized.connect(_on_resized)
	_on_resized()
	return self

func _on_resized() -> void:
	if _mat and size.y > 0: _mat.set_shader_parameter("aspect", size.x / size.y)
