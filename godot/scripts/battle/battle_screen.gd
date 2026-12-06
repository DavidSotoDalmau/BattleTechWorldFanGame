class_name BattleScreen
extends Control
## Pantalla de combate completa: vista 3D (en un SubViewport), controlador y HUD. Se usa como pantalla del AppShell o suelta en una escena.
##   var s := BattleScreen.create(battle)       monta todo y arranca (iniciativa + pruebas previas)
##   BattleScreen.open(battle)                  la muestra: AppShell.instance (pantalla "battle") o la raíz del árbol
## Sin ventana (pruebas): create(b, {"hud": false, "view": false}) deja solo el controlador.

var battle: Battle
var ctl: BattleController
var view: BattleView
var hud: BattleHud
var svc: SubViewportContainer
var sv: SubViewport
var opts := {}

static func create(b: Battle, o := {}) -> BattleScreen:
	var s := BattleScreen.new()
	s.battle = b; s.opts = o
	return s

func _ready() -> void:
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	if not (get_parent() is Control):
		_fit_viewport()
		get_viewport().size_changed.connect(_fit_viewport)
	theme = UITheme.build()
	mouse_filter = Control.MOUSE_FILTER_PASS
	ctl = BattleController.new(); ctl.name = "Controller"; add_child(ctl)
	ctl.setup(battle)
	ctl.go_hub = opts.get("go_hub", true)
	if opts.get("view", true):
		svc = SubViewportContainer.new(); svc.stretch = true; svc.set_anchors_preset(Control.PRESET_FULL_RECT); svc.mouse_filter = Control.MOUSE_FILTER_STOP
		add_child(svc)
		sv = SubViewport.new(); sv.msaa_3d = Viewport.MSAA_2X; sv.handle_input_locally = true; sv.size = Vector2i(1280, 720)
		svc.add_child(sv)
		view = BattleView.new(); view.name = "View"; sv.add_child(view)
		view.fast = opts.get("fast", false)
		view.bind(ctl)
	if opts.get("hud", true):
		hud = BattleHud.new(); hud.name = "Hud"; add_child(hud)
		hud.setup(ctl)
	if opts.get("begin", true): ctl.begin()

func _fit_viewport() -> void:
	position = Vector2.ZERO
	size = get_viewport_rect().size

## muestra el combate: como pantalla del AppShell si existe, si no sobre la raíz de la escena actual
static func open(b: Battle, o := {}) -> BattleScreen:
	var s := create(b, o)
	if AppShell.instance != null:
		AppShell.instance._set_screen(s, "battle")
	else:
		var root: Node = Engine.get_main_loop().root
		s.set_anchors_preset(Control.PRESET_FULL_RECT)
		root.add_child(s)
	return s
