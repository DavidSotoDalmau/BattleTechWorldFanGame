class_name UITr
extends RefCounted
## Motor de traducción en tiempo de ejecución (equivale a 99-i18n-engine.js): traduce TEXTO ESPAÑOL producido por la lógica (diario,
## noticias, crónica, contratos...) a EN/DE usando data/i18n.json: cadenas exactas ("s"), plantillas con {1} {2} ("p") y reserva por fragmentos.
## Uso: UITr.t("Aceptas un contrato.") -> texto en el idioma activo de I18n. Los textos propios de la UI usan I18n.tx(es,en,de).
static var _loaded := false
static var _stat: Dictionary = {}
static var _pre: Dictionary = {}
static var _suf: Dictionary = {}
static var _gen: Array = []
static var _cache := {"en": {}, "de": {}}
static var _frag: RegEx = null
static var _re_date: RegEx = null
static var _re_punct: RegEx = null
static var _re_ph: RegEx = null

static func _load() -> void:
	if _loaded: return
	_loaded = true
	var f := FileAccess.open("res://data/i18n.json", FileAccess.READ)
	if f == null: return
	var d: Variant = JSON.parse_string(f.get_as_text())
	if not (d is Dictionary): return
	_stat = d.get("s", {})
	_re_ph = RegEx.create_from_string("\\{\\d+\\}")
	_re_date = RegEx.create_from_string("^(\\d+/\\d+/\\d+ · )([\\s\\S]+)$")
	_re_punct = RegEx.create_from_string("^([\\s\\S]*?[^\\s.:;,!?…])([.:;,!?…]+)$")
	for row in d.get("p", []):
		var k: String = row[0]
		var parts: Array = []
		var last := 0
		for m in _re_ph.search_all(k):
			parts.append(k.substr(last, m.get_start() - last)); last = m.get_end()
		parts.append(k.substr(last))
		var n := parts.size() - 1
		var lead: bool = n >= 1 and parts[0] == ""
		var trail: bool = n >= 1 and parts[n] == ""
		var pcs: Array = []
		for i in parts.size():
			var a: String = parts[i]; var pre := ""; var post := ""
			if lead and i == 1: a = a.lstrip(" \t\n"); pre = "\\s*"
			if trail and i == n - 1: a = a.rstrip(" \t\n"); post = "\\s*"
			pcs.append(pre + _esc(a) + post)
		var re := RegEx.create_from_string("(?s)^" + "(.*?)".join(PackedStringArray(pcs)) + "$")
		if re == null: continue
		var e := {"re": re, "len": ("(.*?)".join(PackedStringArray(pcs))).length(), "en": row[1], "de": row[2], "n": n, "lead": lead, "trail": trail}
		var p0: String = (parts[0] as String).strip_edges(); var pl: String = (parts[parts.size() - 1] as String).strip_edges()
		if p0.length() >= 4: _add(_pre, p0.substr(0, 4), e)
		elif pl.length() >= 4: _add(_suf, pl.substr(pl.length() - 4), e)
		else: _gen.append(e)
	for l in _pre.values(): l.sort_custom(func(a, b): return a["len"] > b["len"])
	for l in _suf.values(): l.sort_custom(func(a, b): return a["len"] > b["len"])
	_gen.sort_custom(func(a, b): return a["len"] > b["len"])

static func _add(dict: Dictionary, key: String, e: Dictionary) -> void:
	if not dict.has(key): dict[key] = []
	dict[key].append(e)

static func _esc(s: String) -> String:
	var out := ""
	for ch in s:
		if ch in "\\.^$|?*+()[]{}": out += "\\"
		out += ch
	return out

## Texto español -> idioma activo
static func t(s: String) -> String:
	if I18n.lang == "es" or s == "": return s
	_load()
	return _tr1(s, 0 if I18n.lang == "en" else 1, 0)

static func _tr1(s: String, ix: int, depth: int) -> String:
	var lead := s.length() - s.lstrip(" \t\n").length()
	var trail := s.length() - s.rstrip(" \t\n").length()
	var core := s.strip_edges()
	if core == "": return s
	return s.substr(0, lead) + _core(core, ix, depth, false) + s.substr(s.length() - trail)

static func _core(s: String, ix: int, depth: int, nofrag: bool) -> String:
	var lang := "en" if ix == 0 else "de"
	var cache: Dictionary = _cache[lang]
	if not nofrag and cache.has(s): return cache[s]
	var r := ""; var found := false
	if _stat.has(s):
		var a: Array = _stat[s]; r = a[ix] if ix < a.size() else a[0]; found = true
	else:
		var cands: Array = []
		if _pre.has(s.substr(0, 4)): cands.append(_pre[s.substr(0, 4)])
		if s.length() >= 4 and _suf.has(s.substr(s.length() - 4)): cands.append(_suf[s.substr(s.length() - 4)])
		cands.append(_gen)
		for list in cands:
			for e in list:
				var m: RegExMatch = e["re"].search(s)
				if m == null: continue
				var tpl: String = e["en"] if ix == 0 else e["de"]
				for i in range(e["n"], 0, -1):
					var v := m.get_string(i)
					tpl = tpl.replace("{%d}" % i, _tr1(v, ix, depth + 1) if depth < 3 else v)
				if e["lead"] and m.get_string(1) == "": tpl = tpl.lstrip(" \t\n")
				if e["trail"] and m.get_string(e["n"]) == "": tpl = tpl.rstrip(" \t\n")
				r = tpl; found = true
				break
			if found: break
		if not found and depth < 3:
			var md := _re_date.search(s)
			if md:
				var q := _core(md.get_string(2), ix, depth + 1, false)
				if q != md.get_string(2): r = md.get_string(1) + q; found = true
			else:
				var mp := _re_punct.search(s)
				if mp:
					var q2 := _core(mp.get_string(1), ix, depth + 1, true)
					if q2 != mp.get_string(1): r = q2 + mp.get_string(2); found = true
		if not found and not nofrag:
			var t2 := _frag_replace(s, ix)
			if t2 != s: r = t2; found = true
	if not found: r = s
	if nofrag: return r
	if cache.size() > 20000: cache.clear()
	cache[s] = r
	return r

static func _frag_replace(s: String, ix: int) -> String:
	if _frag == null:
		var keys: Array = []
		for k in _stat:
			var ks: String = k
			if ks.length() >= 4: keys.append(ks)
		keys.sort_custom(func(a, b): return a.length() > b.length())
		var parts := PackedStringArray()
		for k in keys: parts.append(_esc(k))
		_frag = RegEx.create_from_string("(?<![\\p{L}\\p{N}])(?:" + "|".join(parts) + ")(?![\\p{L}])")
	if _frag == null: return s
	var out := ""; var last := 0
	for m in _frag.search_all(s):
		out += s.substr(last, m.get_start() - last)
		var a: Array = _stat.get(m.get_string(), [m.get_string()])
		out += a[ix] if ix < a.size() else a[0]
		last = m.get_end()
	return out + s.substr(last)
