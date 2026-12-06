extends Node
## Idiomas ES/EN/DE (equivale a TX/LT del juego web). Autoload "I18n".
## tx(es, en, de) devuelve el texto según el idioma activo. tr_es(texto) traduce por cadena española exacta usando data/i18n.json.
var lang := "es"
var _tab: Dictionary = {}

func _ready() -> void:
	var f := FileAccess.open("res://data/i18n.json", FileAccess.READ)
	if f:
		var v: Variant = JSON.parse_string(f.get_as_text())
		if v is Dictionary: _tab = v.get("s", {})

func set_lang(l: String) -> void:
	lang = l if l in ["es", "en", "de"] else "es"

func tx(es: String, en: String = "", de: String = "") -> String:
	match lang:
		"en": return en if en != "" else es
		"de": return de if de != "" else (en if en != "" else es)
	return es

func tr_es(es: String) -> String:
	if lang == "es" or not _tab.has(es): return es
	var a: Array = _tab[es]
	return a[0] if lang == "en" else (a[1] if a.size() > 1 else a[0])
