class_name LangSelector
extends HBoxContainer
## Selector ES / EN / DE (equivale a LANGH de 99-i18n-engine.js). Cambia I18n.lang y emite Hooks "ui:lang_changed".
var _btns: Dictionary = {}

func _ready() -> void:
	add_theme_constant_override("separation", 4)
	for l in ["es", "en", "de"]:
		var b := UIK.btn(l.to_upper(), func(): LangSelector.set_language(l), "sm")
		b.toggle_mode = false
		_btns[l] = b; add_child(b)
	refresh()

static func set_language(l: String) -> void:
	if I18n.lang == l: return
	I18n.set_lang(l)
	UISettings.save_lang()
	Hooks.emit("ui:lang_changed", [l])
	if AppShell.instance: AppShell.instance.rebuild_all()

func refresh() -> void:
	for l in _btns:
		_btns[l].theme_type_variation = "BtnOn" if I18n.lang == l else "BtnSm"
