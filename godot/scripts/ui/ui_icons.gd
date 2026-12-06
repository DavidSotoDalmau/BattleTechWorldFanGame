class_name UIIcons
extends RefCounted
## Iconos vectoriales (rutas SVG de la web, 24x24) rasterizados con ThorVG a la resolución pedida y cacheados.
## tex(nombre, px) devuelve un ImageTexture blanco: úsalo con modulate/self_modulate para teñirlo.
const P := {
	"co": "M12 3l7 3v5c0 5-3 8-7 10c-4-2-7-5-7-10V6z",
	"mp": "M12 3a9 9 0 100 18a9 9 0 000-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18",
	"ct": "M7 3h8l4 4v14H7zM15 3v4h4M10 12h6M10 16h6",
	"pe": "M12 4a4 4 0 100 8a4 4 0 000-8zM4 20c0-4 4-6 8-6s8 2 8 6",
	"un": "M4 18h16M6 18V9l6-4l6 4v9M10 18v-5h4v5",
	"ma": "M3 7l9-4l9 4v10l-9 4l-9-4zM3 7l9 4l9-4M12 11v10",
	"mas": "M5 12h.01M12 12h.01M19 12h.01",
	"city": "M4 20V9l5-3 5 3v11M14 20V4l6 3v13M8 12h2M8 15h2M17 11h1M17 14h1",
	"wait": "M12 4a8 8 0 100 16a8 8 0 000-16zM12 8v4l3 2",
	"book": "M5 4h11a3 3 0 013 3v13H8a3 3 0 01-3-3zM5 17a3 3 0 013-3h11",
	"scroll": "M6 4h12v14a2 2 0 01-2 2H8a2 2 0 01-2-2zM9 8h6M9 12h6M9 16h4",
	"gear": "M12 8a4 4 0 100 8a4 4 0 000-8zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2",
	"save": "M5 4h11l3 3v13H5zM8 4v5h7V4M8 20v-6h8v6",
	"load": "M12 4v11M7 10l5 5 5-5M5 20h14",
	"import": "M12 15V4M7 9l5-5 5 5M5 20h14",
	"menu": "M4 7h16M4 12h16M4 17h16",
	"close": "M6 6l12 12M18 6L6 18",
	"star": "M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z",
	"target": "M12 3a9 9 0 100 18a9 9 0 000-18zM12 8a4 4 0 100 8a4 4 0 000-8zM12 11.5h.01",
	"ship": "M12 2l3 6v8l3 4H6l3-4V8zM9 12H5l-1 4h5M15 12h4l1 4h-5",
	"wrench": "M14 6a4 4 0 005 5L10 20a2.5 2.5 0 01-4-4zM15 3l-2 3 3 3 3-2",
	"mech": "M9 3h6v5H9zM6 9h12v6H6zM3 9h3v8H3zM18 9h3v8h-3zM8 15h3v6H8zM13 15h3v6h-3z",
	"coin": "M12 4a8 8 0 100 16a8 8 0 000-16zM12 7v10M9.5 9.5c0-1 1-1.7 2.5-1.7s2.5.7 2.5 1.7-1 1.5-2.5 1.8-2.5.7-2.5 1.8 1 1.7 2.5 1.7 2.5-.7 2.5-1.7",
	"flag": "M6 21V4M6 5h11l-2 4 2 4H6",
	"warn": "M12 3l10 18H2zM12 10v5M12 18h.01",
	"check": "M5 12l5 5 9-10",
	"plus": "M12 5v14M5 12h14",
	"minus": "M5 12h14",
	"fit": "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5",
	"locate": "M12 8a4 4 0 100 8a4 4 0 000-8zM12 2v4M12 18v4M2 12h4M18 12h4",
	"search": "M11 4a7 7 0 100 14a7 7 0 000-14zM16 16l5 5",
	"news": "M4 5h13v14H6a2 2 0 01-2-2zM17 9h3v8a2 2 0 01-2 2M7 9h7M7 13h7",
	"scale": "M12 4v16M6 20h12M5 8h14M5 8l-3 7a3 3 0 006 0zM19 8l-3 7a3 3 0 006 0z",
	"globe": "M12 3a9 9 0 100 18a9 9 0 000-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18",
	"jet": "M12 3l2 8 8 3v2l-8-1-1 5 2 1v1l-3-.5L9 21v-1l2-1-1-5-8 1v-2l8-3z",
}
static var _cache: Dictionary = {}

static func has_icon(n: String) -> bool:
	return P.has(n)

static func tex(name: String, px: int = 24) -> Texture2D:
	var k := "%s|%d" % [name, px]
	if _cache.has(k): return _cache[k]
	var d: String = P.get(name, P["star"])
	var svg := '<svg xmlns="http://www.w3.org/2000/svg" width="%d" height="%d" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="%s"/></svg>' % [px, px, d]
	var t := svg_tex(svg, 1.0)
	_cache[k] = t
	return t

static func svg_tex(svg: String, scale := 1.0) -> Texture2D:
	var img := Image.new()
	var err := img.load_svg_from_string(svg, scale)
	if err != OK or img.is_empty():
		img = Image.create(8, 8, false, Image.FORMAT_RGBA8)
	return ImageTexture.create_from_image(img)

## TextureRect ya teñido
static func rect(name: String, px: int = 24, color: Color = Color.WHITE) -> TextureRect:
	var r := TextureRect.new()
	r.texture = tex(name, px * 2)   # el doble de resolución: nítido en 4K
	r.custom_minimum_size = Vector2(px, px)
	r.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	r.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	r.self_modulate = color
	r.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return r
