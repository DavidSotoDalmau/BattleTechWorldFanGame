class_name Eco
extends RefCounted
## Utilidades comunes del módulo economy: azar, redondeo JS, avisos y enganches con la interfaz.
##
## Convenciones (ver godot/docs/economy-api.md):
##  - Toda la lógica opera sobre GameState.s (equivale a S). El combate espacial/aéreo/de incursión vive en variables estáticas
##    (BattleSpace.sb, Aero.at, Raids.rc), igual que SB, AT y RC en la web.
##  - Las acciones que en la web hacían toast() devuelven {ok:false, msg:...} y emiten Hooks "toast"; save() emite Hooks "save".
##  - Los informes con HTML se devuelven como líneas de texto plano (Array[String]).
static var last_toast := ""
static var _inited := false

static func init() -> void:
	## Registra los enganches (HOOK.on) de raids y warships. Idempotente. Llamar al arrancar la partida.
	if _inited: return
	_inited = true
	Raids.register()
	Warships.register()

static func s() -> Dictionary:
	return GameState.s

static func toast(msg: String) -> Dictionary:
	last_toast = msg
	Hooks.emit("toast", [msg])
	return {"ok": false, "msg": msg}

static func save() -> void:
	Hooks.emit("save", [])

static func ok(extra: Dictionary = {}) -> Dictionary:
	var d := {"ok": true, "msg": ""}
	d.merge(extra, true)
	return d

## Math.round de JS (la mitad sube)
static func jround(x: float) -> int:
	return int(floor(x + 0.5))

static func cl(x, a, b):
	## clamp(x,a,b) = Math.max(a, Math.min(b, x)), conservando el tipo
	if x > b: x = b
	if x < a: x = a
	return x

static func rf() -> float:
	return Rng.r.randf()

static func fmt(n: float) -> String:
	return U.fmt(n)

## número sin ".0" para textos
static func ns(x) -> String:
	if x is float and x == floor(x) and absf(x) < 1e15: return str(int(x))
	return str(x)

static func has_id(arr: Array, id) -> bool:
	for v in arr:
		if v == id: return true
	return false

static func sum_vals(o) -> float:
	var t := 0.0
	if o == null: return t
	for k in o: t += float(o[k])
	return t

static func b(v) -> bool:
	## truthiness de JS para valores de estado
	if v == null: return false
	if v is bool: return v
	if v is int or v is float: return v != 0
	if v is String: return v != ""
	return true

static func dc(v):
	return v.duplicate(true) if (v is Dictionary or v is Array) else v

static func new_id() -> int:
	var st := GameState.s
	st["nid"] = int(st.get("nid", 0)) + 1
	return st["nid"]

static func mechs() -> Dictionary:
	return GameData.mechs

static func wpn() -> Dictionary:
	return GameData.weapons

static func drops() -> Dictionary:
	return GameData.dropships

static func shuffled(a: Array) -> Array:
	return Rng.shuffle(a)

static func take(a: Array, n: int) -> Array:
	return a.slice(0, n)

static func init_reset() -> void:
	## para pruebas: olvida los registros de enganches (tras Hooks.clear_all())
	_inited = false
	Raids._reg = false
	Warships._reg = false
