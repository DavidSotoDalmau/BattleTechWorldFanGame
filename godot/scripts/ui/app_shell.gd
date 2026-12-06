class_name AppShell
extends Control
## Armazón de la aplicación: tema, pantallas (menú / hub), capa de ventanas modales y toasts. Escena: scenes/menu.tscn.
## API estática: AppShell.toast(texto, tipo), AppShell.open_modal(titulo, contenido, opts), AppShell.close_modals().
static var instance: AppShell = null
var screen_host: Control
var modal_layer: Control
var toast_box: VBoxContainer
var current: Control = null
var modals: Array = []
var screen_name := ""     # "menu" | "hub"

func _ready() -> void:
	instance = self
	theme = UITheme.build()
	set_anchors_preset(Control.PRESET_FULL_RECT)
	UIBoot.ensure_defaults()
	if not get_meta("no_boot", false): GameBoot.boot()   # integración: ganchos, adaptadores y register.gd de los módulos (godot/scripts/game/boot.gd)
	if not get_meta("keep_lang", false): UISettings.load_all()
	var bg := ColorRect.new(); bg.color = UITheme.BG; bg.set_anchors_preset(Control.PRESET_FULL_RECT); bg.mouse_filter = Control.MOUSE_FILTER_IGNORE; add_child(bg)
	screen_host = Control.new(); screen_host.set_anchors_preset(Control.PRESET_FULL_RECT); add_child(screen_host)
	modal_layer = Control.new(); modal_layer.set_anchors_preset(Control.PRESET_FULL_RECT); modal_layer.mouse_filter = Control.MOUSE_FILTER_IGNORE; add_child(modal_layer)
	var tl := Control.new(); tl.set_anchors_preset(Control.PRESET_FULL_RECT); tl.mouse_filter = Control.MOUSE_FILTER_IGNORE; add_child(tl)
	toast_box = VBoxContainer.new(); toast_box.add_theme_constant_override("separation", 8)
	toast_box.set_anchors_preset(Control.PRESET_BOTTOM_WIDE); toast_box.offset_top = -200; toast_box.offset_bottom = -30
	toast_box.alignment = BoxContainer.ALIGNMENT_END; toast_box.mouse_filter = Control.MOUSE_FILTER_IGNORE
	tl.add_child(toast_box)
	if not get_meta("no_autostart", false): show_menu()

func _exit_tree() -> void:
	if instance == self: instance = null

func _set_screen(c: Control, name: String) -> void:
	close_modals()
	if current: current.queue_free()
	current = c; screen_name = name
	c.set_anchors_preset(Control.PRESET_FULL_RECT)
	screen_host.add_child(c)
	UIK.fade_in(c, 0.3)

func show_menu() -> void:
	_set_screen(MenuScreen.new(), "menu")

func show_hub(tab := "company") -> void:
	var h := HubScreen.new(); h.start_tab = tab
	_set_screen(h, "hub")

## Refresca el hub activo (barra y pestaña) tras un cambio de estado hecho por otro módulo
static func refresh() -> void:
	if instance and instance.current is HubScreen: (instance.current as HubScreen).refresh()

func rebuild_all() -> void:
	if current and current.has_method("rebuild"): current.rebuild()

# ---------- modales ----------
static func open_modal(title: String, content: Control, opts: Dictionary = {}) -> ModalWindow:
	var m := ModalWindow.make(title, content, opts)
	var host: Control = instance.modal_layer if instance else null
	if host == null:
		push_warning("AppShell no existe: no se puede mostrar el modal"); return m
	host.add_child(m)
	instance.modals.append(m)
	return m

func _modal_closed(m: ModalWindow) -> void:
	modals.erase(m)

static func close_modals() -> void:
	if not instance: return
	for m in instance.modals.duplicate():
		if is_instance_valid(m): m.queue_free()
	instance.modals.clear()

static func top_modal() -> ModalWindow:
	return instance.modals.back() if instance and not instance.modals.is_empty() else null

# ---------- toasts ----------
static func toast(text: String, kind := "info") -> void:
	if not instance: print("[toast] ", text); return
	var p := PanelContainer.new(); p.theme_type_variation = "Toast"
	var h := UIK.hbox(12)
	var ic := "check" if kind == "ok" else ("warn" if kind in ["warn", "bad"] else "news")
	var col := UITheme.OK if kind == "ok" else (UITheme.WARN if kind == "warn" else (UITheme.ENEMY if kind == "bad" else UITheme.BRASS))
	h.add_child(UIK.icon(ic, 24, col))
	var l := UIK.label(text); l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART; l.custom_minimum_size.x = 520; h.add_child(l)
	p.add_child(h)
	var wrap := CenterContainer.new(); wrap.mouse_filter = Control.MOUSE_FILTER_IGNORE; wrap.add_child(p)
	p.mouse_filter = Control.MOUSE_FILTER_IGNORE
	instance.toast_box.add_child(wrap)
	wrap.modulate.a = 0.0
	var tw := instance.create_tween()
	tw.tween_property(wrap, "modulate:a", 1.0, 0.2)
	tw.tween_interval(3.2)
	tw.tween_property(wrap, "modulate:a", 0.0, 0.4)
	tw.tween_callback(wrap.queue_free)

static func toast_result(r: Dictionary) -> void:
	## muestra el mensaje de un resultado {ok,msg} de los adaptadores
	var msg: String = UITr.t(str(r.get("msg", "")))
	if msg != "": toast(msg, "ok" if r.get("ok", false) else "warn")
