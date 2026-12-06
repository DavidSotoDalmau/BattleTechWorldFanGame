class_name UILink
extends RefCounted
## Enlace dinámico con los módulos de lógica (world, economy, rules, city). Carga el script solo si existe y compila, de modo que la UI
## sigue funcionando con los stubs de los adaptadores aunque un módulo falte o esté roto. `UILink.enabled = false` fuerza los stubs (pruebas).
static var enabled := true
static var _cache: Dictionary = {}

static func script(rel_path: String) -> Variant:
	if not enabled: return null
	if _cache.has(rel_path): return _cache[rel_path]
	var p := "res://scripts/" + rel_path
	var r: Variant = null
	if ResourceLoader.exists(p):
		var sc: Variant = load(p)
		if sc is GDScript and (sc as GDScript).can_instantiate(): r = sc
	_cache[rel_path] = r
	return r

static func world() -> Variant: return script("world/universe.gd")
static func contracts() -> Variant: return script("world/contracts.gd")
static func chronicle() -> Variant: return script("world/chronicle.gd")
static func fronts() -> Variant: return script("world/fronts.gd")
static func company() -> Variant: return script("economy/company.gd")
static func warehouse() -> Variant: return script("economy/warehouse.gd")
static func rules_data() -> Variant: return script("rules/rules_data.gd")
static func battle_core() -> Variant: return script("rules/battle_core.gd")

static func linked() -> Array:
	var a: Array = []
	for n in ["world/universe.gd", "world/contracts.gd", "world/chronicle.gd", "world/fronts.gd", "economy/company.gd", "economy/warehouse.gd", "rules/rules_data.gd", "rules/battle_core.gd"]:
		if script(n) != null: a.append(n)
	return a
