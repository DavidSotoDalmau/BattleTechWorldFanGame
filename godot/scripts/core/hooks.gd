extends Node
## Bus de eventos (equivale a HOOK de src/js/core/01-utils.js). Autoload "Hooks".
## on(evt, callable) · emit(evt, ...args) · filter(evt, value, ...args) encadena el valor · first(evt, ...args) primer resultado verdadero.
var _h: Dictionary = {}

func on(evt: String, f: Callable) -> void:
	if not _h.has(evt): _h[evt] = []
	_h[evt].append(f)

func emit(evt: String, args: Array = []) -> void:
	for f in _h.get(evt, []): f.callv(args)

func filter(evt: String, value: Variant, args: Array = []) -> Variant:
	for f in _h.get(evt, []): value = f.callv([value] + args)
	return value

func first(evt: String, args: Array = []) -> Variant:
	for f in _h.get(evt, []):
		var r: Variant = f.callv(args)
		if r: return r
	return false

func clear_all() -> void:
	_h.clear()
