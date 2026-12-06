class_name UISettings
extends RefCounted
## Preferencias de la interfaz (idioma) en user://ui_settings.cfg. Equivale a localStorage 'bt_lang'.
const PATH := "user://ui_settings.cfg"

static func load_all() -> void:
	var c := ConfigFile.new()
	if c.load(PATH) == OK:
		I18n.set_lang(str(c.get_value("ui", "lang", "es")))
	else:
		var loc := OS.get_locale_language()
		I18n.set_lang("de" if loc == "de" else ("en" if loc == "en" else "es"))

static func save_lang() -> void:
	var c := ConfigFile.new()
	c.load(PATH)
	c.set_value("ui", "lang", I18n.lang)
	c.save(PATH)
