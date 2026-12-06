class_name BattleRegister
extends RefCounted
## Registro del módulo battle: enlaza los hooks. Lo invoca game/boot.gd: BattleRegister.install() (idempotente).
##   ui:start_battle [ids]   (first)  monta el combate (GameFlow.start_battle si existe, si no Battle.start) y muestra BattleScreen; devuelve true
##   battle:started [b]      (emit)   AirSupport.on_started: toma los cazas elegidos en el despliegue
##   battle:air_after [b, lines]      AirSupport.after: pagos y desgaste de los cazas al terminar la misión
## Al terminar el combate, el informe final vuelve al hub con AppShell.instance.show_hub().

static func _hook(evt: String, c: Callable) -> void:
	var cur: Array = Hooks._h.get(evt, [])
	for x in cur:
		if x == c: return
	Hooks.on(evt, c)

static func install() -> void:
	_hook("battle:air_after", Callable(BattleRegister, "_air_after"))
	_hook("battle:started", Callable(BattleRegister, "_started"))
	_hook("ui:start_battle", Callable(BattleRegister, "_start_battle"))

static func _air_after(b, lines) -> void:
	AirSupport.after(b, lines)

static func _started(b) -> void:
	AirSupport.on_started(b)

static func _start_battle(ids) -> Variant:
	var b: Variant = null
	var p := "res://scripts/game/game_flow.gd"
	if ResourceLoader.exists(p):
		b = load(p).start_battle(ids, false)
	else:
		b = Battle.start(ids, false)
	if b == null: return false
	if not (b is Battle): return false
	BattleScreen.open(b)
	return true
