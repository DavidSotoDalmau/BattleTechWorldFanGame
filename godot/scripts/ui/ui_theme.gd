class_name UITheme
extends RefCounted
## Tema visual militar/latón (paleta del CSS web, modo oscuro). Diseñado en unidades de 1920x1080; el proyecto escala con canvas_items.
## Variaciones de tipo: Button -> BtnPri, BtnDan, BtnSm, BtnGhost, NavBtn, NavBtnOn · PanelContainer -> Card, CardHi, Bar, Modal, Toast ·
## Label -> H1, H2, H3, Sub, Ok, Warn, Bad, Brass, Mono.

const BG := Color("101922")
const BG2 := Color("17232e")
const PANEL := Color("1b2a37")
const PANEL2 := Color("223445")
const INK := Color("e4e8e2")
const INK2 := Color("9fb0bb")
const LINE := Color("2e4151")
const BRASS := Color("d2b25f")
const BRASS_D := Color("8d7332")
const FRIEND := Color("5d9be0")
const ENEMY := Color("e0675c")
const OK := Color("5fb383")
const WARN := Color("e0a24a")

const F_DISPLAY := "res://assets/ui/fonts/Anton-Regular.ttf"
const F_BODY := "res://assets/ui/fonts/Inter-Regular.otf"
const F_BOLD := "res://assets/ui/fonts/Inter-SemiBold.otf"

static var _theme: Theme = null
static var _fonts: Dictionary = {}

static func font(kind: String = "body") -> Font:
	if _fonts.has(kind): return _fonts[kind]
	var p := F_BODY
	match kind:
		"display": p = F_DISPLAY
		"bold": p = F_BOLD
	var f: Font = load(p) if ResourceLoader.exists(p) else null
	if f == null and FileAccess.file_exists(p):
		# sin importar (p. ej. gtest.sh con --editor --quit): se carga el archivo TTF/OTF directamente
		var ff := FontFile.new(); ff.data = FileAccess.get_file_as_bytes(p); f = ff
	if f == null:
		var sf := SystemFont.new(); sf.font_names = PackedStringArray(["Arial Narrow", "Liberation Sans Narrow", "DejaVu Sans"]); f = sf
	_fonts[kind] = f
	return f

static func box(bg: Color, border: Color = Color(0, 0, 0, 0), bw := 0, radius := 6, pad := Vector4(12, 8, 12, 8)) -> StyleBoxFlat:
	var s := StyleBoxFlat.new()
	s.bg_color = bg; s.border_color = border
	s.set_border_width_all(bw); s.set_corner_radius_all(radius)
	s.content_margin_left = pad.x; s.content_margin_top = pad.y; s.content_margin_right = pad.z; s.content_margin_bottom = pad.w
	s.anti_aliasing = true
	return s

static func _btn(th: Theme, name: String, base: String, bg: Color, border: Color, fg: Color, hover_bg: Color, size := 18, pad := Vector4(18, 10, 18, 10)) -> void:
	th.set_type_variation(name, "Button")
	th.set_stylebox("normal", name, box(bg, border, 1, 5, pad))
	th.set_stylebox("hover", name, box(hover_bg, border.lightened(0.25), 1, 5, pad))
	th.set_stylebox("pressed", name, box(bg.darkened(0.2), BRASS, 1, 5, pad))
	th.set_stylebox("disabled", name, box(bg.darkened(0.25), border.darkened(0.3), 1, 5, pad))
	var fo := box(Color(0, 0, 0, 0), BRASS, 2, 5, pad)
	th.set_stylebox("focus", name, fo)
	th.set_color("font_color", name, fg); th.set_color("font_hover_color", name, fg.lightened(0.15))
	th.set_color("font_pressed_color", name, fg); th.set_color("font_disabled_color", name, fg.darkened(0.55))
	th.set_color("font_focus_color", name, fg)
	th.set_font("font", name, font("bold")); th.set_font_size("font_size", name, size)

static func build() -> Theme:
	if _theme != null: return _theme
	var th := Theme.new()
	th.default_font = font("body"); th.default_font_size = 18
	# Etiquetas
	th.set_color("font_color", "Label", INK)
	for v in [["H1", 56, "display", BRASS], ["H2", 36, "display", INK], ["H3", 26, "display", INK], ["Sub", 16, "body", INK2], ["Ok", 16, "body", OK], ["Warn", 16, "body", WARN], ["Bad", 16, "body", ENEMY], ["Brass", 18, "bold", BRASS], ["Mono", 15, "body", INK2]]:
		th.set_type_variation(v[0], "Label")
		th.set_font("font", v[0], font(v[2])); th.set_font_size("font_size", v[0], v[1]); th.set_color("font_color", v[0], v[3])
	# Botones
	_btn(th, "BtnStd", "Button", BG2, LINE, INK, PANEL2)
	th.set_stylebox("normal", "Button", box(BG2, LINE, 1, 5, Vector4(18, 10, 18, 10)))
	th.set_stylebox("hover", "Button", box(PANEL2, LINE.lightened(0.3), 1, 5, Vector4(18, 10, 18, 10)))
	th.set_stylebox("pressed", "Button", box(BG, BRASS, 1, 5, Vector4(18, 10, 18, 10)))
	th.set_stylebox("disabled", "Button", box(BG2.darkened(0.2), LINE.darkened(0.3), 1, 5, Vector4(18, 10, 18, 10)))
	th.set_stylebox("focus", "Button", box(Color(0, 0, 0, 0), BRASS, 2, 5))
	th.set_color("font_color", "Button", INK); th.set_color("font_hover_color", "Button", Color.WHITE); th.set_color("font_disabled_color", "Button", INK2.darkened(0.5))
	th.set_font("font", "Button", font("bold")); th.set_font_size("font_size", "Button", 18)
	_btn(th, "BtnPri", "Button", BRASS, BRASS, BG, BRASS.lightened(0.15))
	_btn(th, "BtnDan", "Button", BG2, ENEMY, ENEMY, Color("2b2024"))
	_btn(th, "BtnSm", "Button", BG2, LINE, INK, PANEL2, 16, Vector4(12, 5, 12, 5))
	_btn(th, "BtnSmPri", "Button", BRASS, BRASS, BG, BRASS.lightened(0.15), 16, Vector4(12, 5, 12, 5))
	_btn(th, "BtnGhost", "Button", Color(0, 0, 0, 0), Color(0, 0, 0, 0), INK2, PANEL2, 17, Vector4(14, 8, 14, 8))
	_btn(th, "NavBtn", "Button", Color(0, 0, 0, 0), Color(0, 0, 0, 0), INK2, PANEL, 18, Vector4(20, 14, 20, 14))
	_btn(th, "NavBtnOn", "Button", PANEL, BRASS_D, BRASS, PANEL2, 18, Vector4(20, 14, 20, 14))
	_btn(th, "BtnOn", "Button", PANEL2, BRASS, BRASS, PANEL2, 16, Vector4(12, 5, 12, 5))
	# Paneles
	th.set_stylebox("panel", "PanelContainer", box(PANEL, LINE, 1, 6, Vector4(16, 14, 16, 14)))
	for n in ["Card", "CardHi", "Bar", "Modal", "Toast", "Flat", "Chip"]:
		th.set_type_variation(n, "PanelContainer")
	th.set_stylebox("panel", "Card", box(PANEL, LINE, 1, 6, Vector4(16, 14, 16, 14)))
	th.set_stylebox("panel", "CardHi", box(PANEL, BRASS_D, 2, 6, Vector4(16, 14, 16, 14)))
	var bar := box(BG2, LINE, 0, 0, Vector4(18, 8, 18, 8)); bar.border_width_bottom = 1
	th.set_stylebox("panel", "Bar", bar)
	var md := box(PANEL, BRASS, 2, 10, Vector4(26, 22, 26, 22)); md.shadow_color = Color(0, 0, 0, 0.6); md.shadow_size = 24
	th.set_stylebox("panel", "Modal", md)
	var tt := box(Color("0d151d"), BRASS_D, 1, 8, Vector4(18, 12, 18, 12)); tt.shadow_color = Color(0, 0, 0, 0.5); tt.shadow_size = 10
	th.set_stylebox("panel", "Toast", tt)
	th.set_stylebox("panel", "Flat", box(Color(0, 0, 0, 0), Color(0, 0, 0, 0), 0, 0, Vector4(0, 0, 0, 0)))
	th.set_stylebox("panel", "Chip", box(BG2, LINE, 1, 12, Vector4(10, 2, 10, 2)))
	# Campos de texto y listas
	th.set_stylebox("normal", "LineEdit", box(BG, LINE, 1, 5, Vector4(10, 8, 10, 8)))
	th.set_stylebox("focus", "LineEdit", box(BG, BRASS, 1, 5, Vector4(10, 8, 10, 8)))
	th.set_color("font_color", "LineEdit", INK); th.set_color("caret_color", "LineEdit", BRASS)
	th.set_color("font_placeholder_color", "LineEdit", INK2.darkened(0.3))
	th.set_stylebox("normal", "TextEdit", box(BG, LINE, 1, 5, Vector4(10, 8, 10, 8)))
	th.set_stylebox("focus", "TextEdit", box(BG, BRASS, 1, 5, Vector4(10, 8, 10, 8)))
	th.set_color("font_color", "TextEdit", INK)
	for t in ["OptionButton", "MenuButton"]:
		th.set_stylebox("normal", t, box(BG, LINE, 1, 5, Vector4(12, 8, 12, 8)))
		th.set_stylebox("hover", t, box(PANEL2, BRASS_D, 1, 5, Vector4(12, 8, 12, 8)))
		th.set_stylebox("pressed", t, box(BG, BRASS, 1, 5, Vector4(12, 8, 12, 8)))
		th.set_stylebox("disabled", t, box(BG2, LINE, 1, 5, Vector4(12, 8, 12, 8)))
		th.set_color("font_color", t, INK); th.set_color("font_hover_color", t, Color.WHITE)
	th.set_stylebox("panel", "PopupMenu", box(Color("0d151d"), BRASS_D, 1, 6, Vector4(6, 6, 6, 6)))
	th.set_stylebox("hover", "PopupMenu", box(PANEL2, Color(0, 0, 0, 0), 0, 4, Vector4(6, 4, 6, 4)))
	th.set_color("font_color", "PopupMenu", INK); th.set_color("font_hover_color", "PopupMenu", BRASS)
	th.set_constant("v_separation", "PopupMenu", 8)
	th.set_stylebox("panel", "PopupPanel", box(Color("0d151d"), BRASS_D, 1, 6, Vector4(6, 6, 6, 6)))
	# CheckBox/CheckButton
	th.set_color("font_color", "CheckBox", INK); th.set_color("font_color", "CheckButton", INK)
	# Barras de progreso
	th.set_stylebox("background", "ProgressBar", box(BG, LINE, 0, 4, Vector4(0, 0, 0, 0)))
	th.set_stylebox("fill", "ProgressBar", box(OK, Color(0, 0, 0, 0), 0, 4, Vector4(0, 0, 0, 0)))
	th.set_constant("outline_size", "ProgressBar", 0)
	# Scroll
	var grab := box(LINE.lightened(0.15), Color(0, 0, 0, 0), 0, 4, Vector4(0, 0, 0, 0))
	for t in ["VScrollBar", "HScrollBar"]:
		th.set_stylebox("scroll", t, box(Color(0, 0, 0, 0.15), Color(0, 0, 0, 0), 0, 4, Vector4(0, 0, 0, 0)))
		th.set_stylebox("grabber", t, grab)
		th.set_stylebox("grabber_highlight", t, box(BRASS_D, Color(0, 0, 0, 0), 0, 4, Vector4(0, 0, 0, 0)))
		th.set_stylebox("grabber_pressed", t, box(BRASS, Color(0, 0, 0, 0), 0, 4, Vector4(0, 0, 0, 0)))
	var sep := StyleBoxLine.new(); sep.color = LINE; sep.thickness = 1
	th.set_stylebox("separator", "HSeparator", sep)
	# Texto enriquecido y tooltips
	th.set_color("default_color", "RichTextLabel", INK)
	th.set_font("normal_font", "RichTextLabel", font("body")); th.set_font("bold_font", "RichTextLabel", font("bold"))
	th.set_font_size("normal_font_size", "RichTextLabel", 18); th.set_font_size("bold_font_size", "RichTextLabel", 18)
	th.set_stylebox("panel", "TooltipPanel", box(Color("0d151d"), BRASS_D, 1, 6, Vector4(10, 6, 10, 6)))
	th.set_color("font_color", "TooltipLabel", INK)
	th.set_stylebox("panel", "Window", box(PANEL, BRASS, 2, 10))
	_theme = th
	return th
