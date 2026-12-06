class_name UIGfx
extends RefCounted
## Gráficos procedurales (equivale a 19-gfx.js): retratos de pilotos a partir de una semilla, siluetas cenitales de mechs, emblema.
static var _cache: Dictionary = {}

static func hash_str(s: String) -> int:
	return U.hash_str(s)

static func _rng(seed_v: int) -> RandomNumberGenerator:
	var r := RandomNumberGenerator.new(); r.seed = seed_v; return r

static func shade(c: Color, k: float) -> Color:
	return c.lightened(k) if k > 0 else c.darkened(-k)

## Retrato SVG determinista por nombre: la misma persona tiene siempre la misma cara.
static func portrait(name: String, px: int = 96) -> Texture2D:
	var key := "p|%s|%d" % [name, px]
	if _cache.has(key): return _cache[key]
	var r := _rng(hash_str(name))
	var skins := ["#f2cfae", "#e6b58f", "#c98f66", "#a06a45", "#7a4d30", "#5c3822"]
	var hairs := ["#1c1410", "#3a2616", "#6a4424", "#a0703a", "#c9b08a", "#8e8e8e", "#a33a1c"]
	var jackets := ["#3d5a46", "#2f4a63", "#5a4a2f", "#4a3a55", "#5a3a3a", "#33454d"]
	var skin: String = skins[r.randi() % skins.size()]; var hair: String = hairs[r.randi() % hairs.size()]; var jk: String = jackets[r.randi() % jackets.size()]
	var jw := 30 + r.randi() % 8; var eye := 5 + r.randi() % 3; var style := r.randi() % 4
	var s := '<svg xmlns="http://www.w3.org/2000/svg" width="%d" height="%d" viewBox="0 0 100 100">' % [px, px]
	s += '<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#27405a"/><stop offset="1" stop-color="#101c27"/></linearGradient></defs><rect width="100" height="100" rx="12" fill="url(#bg)"/>'
	s += '<path d="M14 100 Q14 70 50 68 Q86 70 86 100z" fill="%s"/><path d="M42 68 L50 82 L58 68z" fill="#d2b25f"/>' % jk
	s += '<rect x="43" y="56" width="14" height="16" rx="5" fill="%s"/>' % skin
	s += '<ellipse cx="50" cy="42" rx="%d" ry="%d" fill="%s"/>' % [jw - 4, 25, skin]
	match style:
		0: s += '<path d="M%d 38 Q50 8 %d 38 Q50 22 %d 38z" fill="%s"/>' % [50 - jw + 3, 50 + jw - 3, 50 - jw + 3, hair]
		1: s += '<path d="M%d 40 Q%d 10 50 12 Q%d 10 %d 40 Q50 26 %d 40z" fill="%s"/>' % [50 - jw + 2, 50 - jw, 50 + jw, 50 + jw - 2, 50 - jw + 2, hair]
		2: s += '<path d="M%d 36 Q50 14 %d 36 L%d 30 Q50 6 %d 30z" fill="%s"/>' % [50 - jw + 3, 50 + jw - 3, 50 + jw - 3, 50 - jw + 3, hair]
		_: s += '<ellipse cx="50" cy="26" rx="%d" ry="8" fill="%s"/>' % [jw - 6, hair]
	s += '<circle cx="%d" cy="43" r="2.6" fill="#1a1a1a"/><circle cx="%d" cy="43" r="2.6" fill="#1a1a1a"/>' % [50 - eye - 3, 50 + eye + 3]
	s += '<path d="M44 54 Q50 58 56 54" stroke="#7a3a30" stroke-width="2" fill="none" stroke-linecap="round"/>'
	if r.randf() < 0.35: s += '<path d="M%d 56 Q50 70 %d 56 Q50 62 %d 56z" fill="%s" opacity=".85"/>' % [50 - jw + 8, 50 + jw - 8, 50 - jw + 8, hair]
	s += '</svg>'
	var t := UIIcons.svg_tex(s)
	_cache[key] = t
	return t

## Silueta cenital del mech (más ancha y larga cuanto más pesado) sobre fondo de hangar con malla hexagonal.
static func mech_thumb(key: String, px: int = 96) -> Texture2D:
	var ck := "m|%s|%d" % [key, px]
	if _cache.has(ck): return _cache[ck]
	var d: Dictionary = GameData.mechs.get(key, {})
	var t := float(d.get("t", 50)); var f := clampf(t / 100.0, 0.2, 1.0)
	var hue := float(hash_str(key) % 100) / 100.0
	var body := "#" + Color.from_hsv(0.58, 0.18, 0.62 + 0.2 * hue).to_html(false)
	var dark := "#" + Color.from_hsv(0.58, 0.25, 0.32).to_html(false)
	var w := 16.0 + 22.0 * f; var arm := 7.0 + 6.0 * f
	var s := '<svg xmlns="http://www.w3.org/2000/svg" width="%d" height="%d" viewBox="0 0 100 100">' % [px, px]
	s += '<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#27405a"/><stop offset="1" stop-color="#101c27"/></linearGradient></defs><rect width="100" height="100" rx="10" fill="url(#bg)"/>'
	for i in 3:
		for j in 3:
			var cx := 12 + i * 38 + (19 if j % 2 else 0); var cy := 10 + j * 38
			var pts := ""
			for a in 6: pts += "%.1f,%.1f " % [cx + 15 * cos(PI / 3 * a), cy + 15 * sin(PI / 3 * a)]
			s += '<polygon points="%s" fill="none" stroke="#ffffff" stroke-opacity=".08"/>' % pts
	var cx2 := 50.0
	s += '<g stroke="#0a1118" stroke-width="1.2">'
	s += '<rect x="%.1f" y="%.1f" width="%.1f" height="%.1f" rx="3" fill="%s"/><rect x="%.1f" y="%.1f" width="%.1f" height="%.1f" rx="3" fill="%s"/>' % [cx2 - w / 2 - arm - 1, 32, arm, 36 + 10 * f, dark, cx2 + w / 2 + 1, 32, arm, 36 + 10 * f, dark]
	s += '<rect x="%.1f" y="58" width="%.1f" height="30" rx="3" fill="%s"/><rect x="%.1f" y="58" width="%.1f" height="30" rx="3" fill="%s"/>' % [cx2 - w / 2 + 1, w / 2 - 2, dark, cx2 + 1, w / 2 - 2, dark]
	s += '<rect x="%.1f" y="30" width="%.1f" height="34" rx="6" fill="%s"/>' % [cx2 - w / 2, w, body]
	s += '<rect x="%.1f" y="19" width="%.1f" height="14" rx="4" fill="%s"/><rect x="%.1f" y="22" width="%.1f" height="4" rx="1" fill="#d2b25f"/></g></svg>' % [cx2 - 6, 12.0, body, cx2 - 4.5, 9.0]
	var tex := UIIcons.svg_tex(s)
	_cache[ck] = tex
	return tex

static func emblem(px: int = 40) -> Texture2D:
	var ck := "e|%d" % px
	if _cache.has(ck): return _cache[ck]
	var s := '<svg xmlns="http://www.w3.org/2000/svg" width="%d" height="%d" viewBox="0 0 28 28"><path d="M14 2l10.4 6v12L14 26 3.6 20V8z" fill="none" stroke="#d2b25f" stroke-width="2"/><path d="M14 8l5.2 3v6L14 20l-5.2-3v-6z" fill="#d2b25f" opacity=".9"/><path d="M14 2v6M24.4 8l-5.2 3M3.6 8l5.2 3" stroke="#d2b25f" stroke-width="1.4"/></svg>' % [px, px]
	var t := UIIcons.svg_tex(s)
	_cache[ck] = t
	return t
