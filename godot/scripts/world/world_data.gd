class_name WorldData
extends RefCounted
## Datos estáticos del módulo world (sistemas SYS, facciones FAC, constantes y textos), cargados de godot/data/*.json.
## Equivale a SDATA/SYS/SYSK/FAC/FCODE de core/13-universo.js y a las constantes de los módulos 26-54.
## Se carga una sola vez (ensure()). Las funciones de Universe llaman a ensure() antes de usar los datos.

static var loaded := false
static var C: Dictionary = {}          ## world_const.json (EMPN, TL, JUMPS, MTYPES, DIFF, POLRIV...)
static var FAC: Dictionary = {}        ## código → {n, c}
static var FCODE: Array = []           ## índice → código de facción
static var SYS: Dictionary = {}        ## id → {k,n,x,y,sp,a0,pop:[p1,p2],st,ev,i}
static var SYSK: Array = []            ## ids en orden de catálogo
static var MTYPE_BY_ID: Dictionary = {}

static func _read(path: String) -> Variant:
	var f := FileAccess.open(path, FileAccess.READ)
	if f == null:
		push_error("world: no se encuentra " + path)
		return null
	return JSON.parse_string(f.get_as_text())

static func ensure() -> void:
	if loaded: return
	loaded = true
	var sd: Dictionary = _read("res://data/sysdata.json")
	C = _read("res://data/world_const.json")
	FAC = _read("res://data/world_fac.json")
	FCODE = sd["f"]
	var i := 0
	for r in sd["s"]:
		var a0i := int(r[5])
		var q := {"k": r[0], "n": r[1], "x": float(r[2]), "y": float(r[3]), "sp": r[4],
			"a0": ("" if a0i < 0 else FCODE[a0i]), "pop": [float(r[6]), float(r[7])], "st": int(r[8]), "ev": r[9], "i": i}
		SYS[r[0]] = q
		SYSK.append(r[0])
		i += 1
	for t in C["MTYPES"]:
		MTYPE_BY_ID[t["id"]] = t

## Recarga forzada (pruebas).
static func reload() -> void:
	loaded = false
	C = {}; FAC = {}; FCODE = []; SYS = {}; SYSK = []; MTYPE_BY_ID = {}
	ensure()
