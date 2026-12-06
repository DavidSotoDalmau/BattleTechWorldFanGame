class_name TexGen
extends RefCounted
## Texturas procedurales generadas por código (sin ficheros). Todo con caché de ImageTexture.
## - hull(): chapa de blindaje (albedo con desgaste/camuflaje, normal de paneles y remaches, rugosidad/metal)
## - ground(): capas de terreno neutras (se tiñen con la paleta del bioma en el shader)
## - number()/emblem(): decales de número y escudo de casa
## - particle(): sprites suaves para partículas
const N := 256

static var _cache := {}
static var _panel := {}      ## datos compartidos de la rejilla de paneles

# ------------------------------------------------------------------ utilidades
static func _noise(seed_v: int, freq: float, octaves := 3, kind := FastNoiseLite.TYPE_SIMPLEX_SMOOTH, size := N) -> PackedByteArray:
	var n := FastNoiseLite.new()
	n.seed = seed_v; n.frequency = freq; n.noise_type = kind
	n.fractal_octaves = octaves; n.fractal_type = FastNoiseLite.FRACTAL_FBM if octaves > 1 else FastNoiseLite.FRACTAL_NONE
	var img: Image = n.get_seamless_image(size, size, false, false, 0.15, true)
	if img == null:
		return PackedByteArray()
	img.convert(Image.FORMAT_L8)
	return img.get_data()

static func _tex(img: Image, mips := true) -> ImageTexture:
	if mips: img.generate_mipmaps()
	return ImageTexture.create_from_image(img)

static func _normal_from_height(h: PackedFloat32Array, size: int, strength: float) -> Image:
	var out := PackedByteArray(); out.resize(size * size * 3)
	for y in size:
		var ym := ((y - 1 + size) % size) * size; var yp := ((y + 1) % size) * size; var y0 := y * size
		for x in size:
			var xm := (x - 1 + size) % size; var xp := (x + 1) % size
			var dx := (h[y0 + xp] - h[y0 + xm]) * strength
			var dy := (h[yp + x] - h[ym + x]) * strength
			var inv := 1.0 / sqrt(dx * dx + dy * dy + 1.0)
			var i := (y0 + x) * 3
			out[i] = int((-dx * inv * 0.5 + 0.5) * 255.0)
			out[i + 1] = int((-dy * inv * 0.5 + 0.5) * 255.0)
			out[i + 2] = int((inv * 0.5 + 0.5) * 255.0)
	return Image.create_from_data(size, size, false, Image.FORMAT_RGB8, out)

static func clear_cache() -> void:
	_cache.clear(); _panel.clear()

static func cache_size() -> int:
	return _cache.size()

# ------------------------------------------------------------------ paneles de blindaje
static func _split(rects: Array, r: Rect2i, rng: RandomNumberGenerator, depth: int) -> void:
	var minw := 56
	if depth >= 5 or (r.size.x < minw * 2 and r.size.y < minw * 2) or (depth >= 2 and rng.randf() < 0.18):
		rects.append(r); return
	var horiz := r.size.x < r.size.y if abs(r.size.x - r.size.y) > 30 else rng.randf() < 0.5
	if horiz and r.size.y >= minw * 2:
		var cut := rng.randi_range(minw, r.size.y - minw)
		_split(rects, Rect2i(r.position, Vector2i(r.size.x, cut)), rng, depth + 1)
		_split(rects, Rect2i(r.position + Vector2i(0, cut), Vector2i(r.size.x, r.size.y - cut)), rng, depth + 1)
	elif r.size.x >= minw * 2:
		var cut2 := rng.randi_range(minw, r.size.x - minw)
		_split(rects, Rect2i(r.position, Vector2i(cut2, r.size.y)), rng, depth + 1)
		_split(rects, Rect2i(r.position + Vector2i(cut2, 0), Vector2i(r.size.x - cut2, r.size.y)), rng, depth + 1)
	else:
		rects.append(r)

static func _panel_data() -> Dictionary:
	if not _panel.is_empty(): return _panel
	var rng := RandomNumberGenerator.new(); rng.seed = 90210
	var rects: Array = []
	_split(rects, Rect2i(0, 0, N, N), rng, 0)
	var cnt := N * N
	var edge := PackedFloat32Array(); edge.resize(cnt)
	var tone := PackedFloat32Array(); tone.resize(cnt)
	var acc := PackedByteArray(); acc.resize(cnt)
	var rivet := PackedFloat32Array(); rivet.resize(cnt)
	var idx := 0
	for r in rects:
		var rc: Rect2i = r
		var t := rng.randf_range(-0.07, 0.07)
		var a := 1 if rng.randf() < 0.22 else 0
		for y in range(rc.position.y, rc.position.y + rc.size.y):
			for x in range(rc.position.x, rc.position.x + rc.size.x):
				var d := minf(minf(x - rc.position.x, rc.position.x + rc.size.x - 1 - x), minf(y - rc.position.y, rc.position.y + rc.size.y - 1 - y))
				var i := y * N + x
				edge[i] = d; tone[i] = t; acc[i] = a
		# remaches a lo largo de los bordes
		var step := 14
		for xx in range(rc.position.x + 6, rc.position.x + rc.size.x - 4, step):
			for yy in [rc.position.y + 5, rc.position.y + rc.size.y - 6]:
				_dot(rivet, xx, yy, 2.2)
		for yy2 in range(rc.position.y + 6 + step, rc.position.y + rc.size.y - 8, step):
			for xx2 in [rc.position.x + 5, rc.position.x + rc.size.x - 6]:
				_dot(rivet, xx2, yy2, 2.2)
		idx += 1
	# altura -> normal
	var h := PackedFloat32Array(); h.resize(cnt)
	var nz := _noise(5, 0.09, 3)
	for i in cnt:
		var e := edge[i]
		var hv := 0.0
		if e < 1.5: hv = -1.0
		elif e < 3.5: hv = 0.35
		hv += rivet[i] * 0.9 + (float(nz[i]) / 255.0 - 0.5) * 0.35
		h[i] = hv
	# suavizado mínimo para evitar dientes de sierra
	var normal := _normal_from_height(h, N, 1.7)
	# desgaste y suciedad compartidos
	var n1 := _noise(11, 0.07, 4); var n2 := _noise(23, 0.025, 3); var n3 := _noise(37, 0.12, 2, FastNoiseLite.TYPE_CELLULAR)
	var wear := PackedFloat32Array(); wear.resize(cnt)
	var dirt := PackedFloat32Array(); dirt.resize(cnt)
	var orm := PackedByteArray(); orm.resize(cnt * 3)
	for i in cnt:
		var chip := float(n1[i]) / 255.0
		var ee := edge[i]
		var w := 0.0
		if ee < 5.0: w = clampf((chip - 0.54) * 5.0 + (5.0 - ee) * 0.05, 0.0, 1.0)
		w = maxf(w, clampf((float(n3[i]) / 255.0 - 0.9) * 8.0, 0.0, 1.0) * 0.6)
		wear[i] = w
		dirt[i] = clampf((float(n2[i]) / 255.0 - 0.35) * 1.9, 0.0, 1.0)
		var rough := 0.5 + (float(n1[i]) / 255.0 - 0.5) * 0.25 + dirt[i] * 0.25 + w * 0.12
		var metal := 0.25 + w * 0.65
		orm[i * 3] = int(clampf(rough, 0.0, 1.0) * 255.0); orm[i * 3 + 1] = 255; orm[i * 3 + 2] = int(clampf(metal, 0.0, 1.0) * 255.0)
	_panel = {
		"edge": edge, "tone": tone, "acc": acc, "rivet": rivet, "wear": wear, "dirt": dirt,
		"normal": _tex(normal), "orm": _tex(Image.create_from_data(N, N, false, Image.FORMAT_RGB8, orm)),
		"camo": _noise(77, 0.022, 3), "grain": _noise(91, 0.5, 1),
	}
	return _panel

static func _dot(arr: PackedFloat32Array, cx: int, cy: int, r: float) -> void:
	var ri := int(ceil(r))
	for dy in range(-ri, ri + 1):
		for dx in range(-ri, ri + 1):
			var d := sqrt(float(dx * dx + dy * dy))
			if d <= r:
				var x := posmod(cx + dx, N); var y := posmod(cy + dy, N)
				arr[y * N + x] = maxf(arr[y * N + x], 1.0 - d / (r + 0.01))

## Conjunto de texturas de casco para una paleta: {albedo, normal, orm}. style: "camo" o "solid".
static func hull(pal_key: String, c1: Color, c2: Color, style := "solid") -> Dictionary:
	var key := "hull:" + pal_key
	if _cache.has(key): return _cache[key]
	var p := _panel_data()
	var edge: PackedFloat32Array = p["edge"]; var tone: PackedFloat32Array = p["tone"]; var acc: PackedByteArray = p["acc"]
	var rivet: PackedFloat32Array = p["rivet"]; var wear: PackedFloat32Array = p["wear"]; var dirt: PackedFloat32Array = p["dirt"]
	var camo: PackedByteArray = p["camo"]; var grain: PackedByteArray = p["grain"]
	var cnt := N * N
	var out := PackedByteArray(); out.resize(cnt * 3)
	var bare := Color(0.55, 0.56, 0.6); var rust := Color(0.34, 0.2, 0.12)
	for i in cnt:
		var base := c1
		if style == "camo":
			var m := float(camo[i]) / 255.0
			if m > 0.56: base = c2
			elif m > 0.5: base = c1.lerp(c2, (m - 0.5) / 0.06)
		elif acc[i] == 1:
			base = c1.lerp(c2, 0.85)
		var g := 1.0 + (float(grain[i]) / 255.0 - 0.5) * 0.08
		var col := Color(base.r, base.g, base.b) * (1.0 + tone[i]) * g
		col.a = 1.0
		var e := edge[i]
		if e < 1.2: col = col * 0.62
		elif e < 2.4: col = col * 1.08
		col = col * (1.0 + rivet[i] * 0.22)
		var d := dirt[i]
		col = col.lerp(col * 0.62, d * 0.45)
		var w := wear[i]
		if w > 0.0:
			var bc := bare.lerp(rust, clampf(d * 1.2, 0.0, 0.85))
			col = col.lerp(bc, w)
		out[i * 3] = int(clampf(col.r, 0, 1) * 255.0); out[i * 3 + 1] = int(clampf(col.g, 0, 1) * 255.0); out[i * 3 + 2] = int(clampf(col.b, 0, 1) * 255.0)
	var res := {"albedo": _tex(Image.create_from_data(N, N, false, Image.FORMAT_RGB8, out)), "normal": p["normal"], "orm": p["orm"]}
	_cache[key] = res
	return res

# ------------------------------------------------------------------ terreno
## Textura neutra (media ~0.5) y normal para una capa de suelo. kind: grass|sand|snow|rock|ash|mud|dirt
static func ground(kind: String) -> Dictionary:
	var key := "ground:" + kind
	if _cache.has(key): return _cache[key]
	var cnt := N * N
	var seed_v := hash(kind) & 0xffff
	var a := _noise(seed_v, 0.035, 4); var b := _noise(seed_v + 3, 0.2, 2); var c := _noise(seed_v + 9, 0.012, 2)
	var cell := _noise(seed_v + 5, 0.045, 1, FastNoiseLite.TYPE_CELLULAR)
	var h := PackedFloat32Array(); h.resize(cnt)
	var out := PackedByteArray(); out.resize(cnt * 3)
	for y in N:
		for x in N:
			var i := y * N + x
			var na := float(a[i]) / 255.0; var nb := float(b[i]) / 255.0; var nc := float(c[i]) / 255.0; var ce := float(cell[i]) / 255.0
			var lum := 0.5; var hv := 0.0; var tint := Vector3.ZERO
			match kind:
				"grass":
					lum = 0.42 + na * 0.3 + (nb - 0.5) * 0.28 + (nc - 0.5) * 0.2; hv = nb * 0.8 + na * 0.2; tint = Vector3(0.0, 0.04 * (nb - 0.5), 0.0)
				"sand":
					var rip := sin(TAU * 6.0 * float(x) / N + 5.0 * na + 2.0 * nc) * 0.5 + 0.5
					lum = 0.5 + (na - 0.5) * 0.3 + (rip - 0.5) * 0.14 + (nb - 0.5) * 0.12; hv = rip * 0.6 + nb * 0.2
				"snow":
					lum = 0.72 + (na - 0.5) * 0.2 + (nb - 0.5) * 0.08; hv = na * 0.6 + nb * 0.1
				"rock":
					var strata := sin(TAU * 7.0 * float(y) / N + 6.0 * na) * 0.5 + 0.5
					lum = 0.28 + ce * 0.3 + (na - 0.5) * 0.25 + strata * 0.12 + (nb - 0.5) * 0.15; hv = ce * 0.9 + strata * 0.3 + nb * 0.15
				"ash":
					lum = 0.38 + na * 0.25 + (nb - 0.5) * 0.18 + (ce * 0.2); hv = na * 0.7 + nb * 0.2 + ce * 0.2
				"mud":
					lum = 0.38 + na * 0.3 + (nb - 0.5) * 0.12 + (nc - 0.5) * 0.18; hv = na * 0.5 + nc * 0.4
				_: # dirt
					lum = 0.4 + na * 0.25 + (nb - 0.5) * 0.3; hv = na * 0.4 + nb * 0.4
			lum = clampf(lum, 0.0, 1.0)
			out[i * 3] = int(clampf(lum + tint.x, 0, 1) * 255.0); out[i * 3 + 1] = int(clampf(lum + tint.y, 0, 1) * 255.0); out[i * 3 + 2] = int(clampf(lum + tint.z, 0, 1) * 255.0)
			h[i] = hv
	var res := {"albedo": _tex(Image.create_from_data(N, N, false, Image.FORMAT_RGB8, out)), "normal": _tex(_normal_from_height(h, N, 3.0 if kind != "snow" else 1.2))}
	_cache[key] = res
	return res

## Normal de agua (dos octavas) y espuma/lava.
static func water_normal() -> ImageTexture:
	if _cache.has("water_n"): return _cache["water_n"]
	var a := _noise(401, 0.03, 3); var b := _noise(402, 0.08, 2)
	var h := PackedFloat32Array(); h.resize(N * N)
	for i in N * N: h[i] = float(a[i]) / 255.0 * 0.7 + float(b[i]) / 255.0 * 0.3
	var t := _tex(_normal_from_height(h, N, 6.0))
	_cache["water_n"] = t
	return t

static func lava_tex() -> ImageTexture:
	if _cache.has("lava"): return _cache["lava"]
	var cell := _noise(501, 0.03, 2, FastNoiseLite.TYPE_CELLULAR); var a := _noise(502, 0.05, 3)
	var out := PackedByteArray(); out.resize(N * N * 3)
	for i in N * N:
		var ce := float(cell[i]) / 255.0; var na := float(a[i]) / 255.0
		var crack := clampf(1.0 - ce * 2.2, 0.0, 1.0)         ## bordes de celda = grietas incandescentes
		var heat := clampf(crack * 1.2 + (na - 0.55) * 0.9, 0.0, 1.0)
		out[i * 3] = int(clampf(0.12 + heat * 1.3, 0, 1) * 255.0); out[i * 3 + 1] = int(clampf(0.03 + heat * heat * 0.9, 0, 1) * 255.0); out[i * 3 + 2] = int(clampf(heat * heat * heat * 0.3, 0, 1) * 255.0)
	var t := _tex(Image.create_from_data(N, N, false, Image.FORMAT_RGB8, out))
	_cache["lava"] = t
	return t

# ------------------------------------------------------------------ decales
const _SEG := {"0": "abcdef", "1": "bc", "2": "abdeg", "3": "abcdg", "4": "bcfg", "5": "acdfg", "6": "acdefg", "7": "abc", "8": "abcdefg", "9": "abcdfg", "-": "g"}

static func _rect(img: Image, x0: int, y0: int, w: int, h: int, c: Color) -> void:
	for y in range(y0, y0 + h):
		for x in range(x0, x0 + w):
			if x >= 0 and y >= 0 and x < img.get_width() and y < img.get_height(): img.set_pixel(x, y, c)

## Número en 7 segmentos con borde (RGBA transparente). text: "0".."99".
static func number(text: String, col := Color(0.95, 0.95, 0.9)) -> ImageTexture:
	var key := "num:%s:%s" % [text, col.to_html()]
	if _cache.has(key): return _cache[key]
	var dw := 22; var dh := 40; var th := 5; var gap := 6
	var w := text.length() * (dw + gap) + 8; var h := dh + 8
	var img := Image.create(w, h, false, Image.FORMAT_RGBA8); img.fill(Color(0, 0, 0, 0))
	var x := 4
	for ch in text:
		var segs: String = _SEG.get(ch, "g")
		for s in segs:
			var r := Rect2i()
			match s:
				"a": r = Rect2i(x, 4, dw, th)
				"b": r = Rect2i(x + dw - th, 4, th, dh / 2)
				"c": r = Rect2i(x + dw - th, 4 + dh / 2, th, dh / 2)
				"d": r = Rect2i(x, 4 + dh - th, dw, th)
				"e": r = Rect2i(x, 4 + dh / 2, th, dh / 2)
				"f": r = Rect2i(x, 4, th, dh / 2)
				"g": r = Rect2i(x, 4 + dh / 2 - th / 2, dw, th)
			_rect(img, r.position.x, r.position.y, r.size.x, r.size.y, col)
		x += dw + gap
	var t := _tex(img)
	_cache[key] = t
	return t

## Escudo de unidad: kind 0..5 (círculo, chevron, estrella, rombo, franja, triángulo).
static func emblem(kind: int, c1: Color, c2: Color) -> ImageTexture:
	var key := "emb:%d:%s:%s" % [kind, c1.to_html(), c2.to_html()]
	if _cache.has(key): return _cache[key]
	var s := 96
	var img := Image.create(s, s, false, Image.FORMAT_RGBA8); img.fill(Color(0, 0, 0, 0))
	var cc := Vector2(s * 0.5, s * 0.5)
	for y in s:
		for x in s:
			var p := Vector2(x, y) - cc; var d := p.length(); var col := Color(0, 0, 0, 0)
			match kind % 6:
				0:
					if d < 44: col = c2
					if d < 36: col = c1
					if d < 14: col = c2
				1:
					var v := absf(p.x) * 0.9 + p.y * 0.6
					if absf(v) < 14 and absf(p.x) < 42 and absf(p.y) < 44: col = c1
					if absf(v) < 14 and absf(v) > 9: col = c2
				2:
					var ang := atan2(p.y, p.x); var rr := 42.0 * (0.45 + 0.55 * absf(cos(ang * 2.5)))
					if d < rr: col = c1
					if d < rr and d > rr - 5: col = c2
				3:
					if absf(p.x) + absf(p.y) < 44: col = c2
					if absf(p.x) + absf(p.y) < 34: col = c1
					if absf(p.x) < 5 or absf(p.y) < 5: if absf(p.x) + absf(p.y) < 34: col = c2
				4:
					if absf(p.y) < 40 and absf(p.x) < 42 and (int(p.x + 48) / 16) % 2 == 0: col = c1
					if absf(p.y) < 40 and absf(p.x) < 42 and (int(p.x + 48) / 16) % 2 == 1: col = c2
				_:
					if p.y < 40 and p.y > -40 and absf(p.x) < (p.y + 40) * 0.5: col = c2
					if p.y < 30 and p.y > -26 and absf(p.x) < (p.y + 30) * 0.42: col = c1
			if col.a > 0: img.set_pixel(x, y, col)
	var t := _tex(img)
	_cache[key] = t
	return t

# ------------------------------------------------------------------ partículas
## kind: dot (punto suave), puff (nube con ruido), spark (chispa alargada), ring (onda), flare (destello en estrella), smoke
static func particle(kind: String) -> ImageTexture:
	var key := "pt:" + kind
	if _cache.has(key): return _cache[key]
	var s := 128
	var img := Image.create(s, s, false, Image.FORMAT_RGBA8)
	var nz := FastNoiseLite.new(); nz.seed = hash(kind) & 0xfff; nz.frequency = 0.045; nz.fractal_octaves = 4
	var cx := s * 0.5
	for y in s:
		for x in s:
			var dx := (x - cx + 0.5) / cx; var dy := (y - cx + 0.5) / cx; var d := sqrt(dx * dx + dy * dy)
			var a := 0.0
			match kind:
				"dot": a = pow(clampf(1.0 - d, 0.0, 1.0), 2.0)
				"puff", "smoke":
					var n := nz.get_noise_2d(x, y) * 0.5 + 0.5
					a = clampf(1.0 - d, 0.0, 1.0); a = pow(a, 0.8) * clampf(n * 1.5 - 0.1 + (0.2 if kind == "smoke" else 0.0), 0.0, 1.0)
				"spark": a = pow(clampf(1.0 - absf(dx) * 6.0, 0.0, 1.0), 1.5) * pow(clampf(1.0 - absf(dy), 0.0, 1.0), 1.0)
				"ring": a = clampf(1.0 - absf(d - 0.82) * 9.0, 0.0, 1.0) * clampf((1.0 - d) * 6.0 + 0.2, 0.0, 1.0)
				"flare":
					var ang := atan2(dy, dx); var star := pow(absf(cos(ang * 2.0)), 14.0)
					a = clampf(pow(clampf(1.0 - d, 0.0, 1.0), 2.2) * (0.5 + star * 1.6), 0.0, 1.0)
			img.set_pixel(x, y, Color(1, 1, 1, clampf(a, 0.0, 1.0)))
	var t := _tex(img)
	_cache[key] = t
	return t

## Fachada con ventanas: {albedo, emission, normal}. 4x4 ventanas por repetición; hormigón con manchas.
static func windows(style := "office") -> Dictionary:
	var key := "win:" + style
	if _cache.has(key): return _cache[key]
	var cnt := N * N
	var n1 := _noise(61, 0.03, 4); var n2 := _noise(62, 0.2, 2)
	var rng := RandomNumberGenerator.new(); rng.seed = hash(style)
	var alb := PackedByteArray(); alb.resize(cnt * 3)
	var emi := PackedByteArray(); emi.resize(cnt * 3)
	var h := PackedFloat32Array(); h.resize(cnt)
	var lit := []
	for i in 16: lit.append(rng.randf() < 0.35)
	for y in N:
		for x in N:
			var i := y * N + x
			var cx := (x % 64); var cy := (y % 64)
			var wi := (x / 64) + (y / 64) * 4
			var inwin := cx > 12 and cx < 52 and cy > 14 and cy < 50
			var wall := 0.55 + (float(n1[i]) / 255.0 - 0.5) * 0.3 + (float(n2[i]) / 255.0 - 0.5) * 0.08
			var col := Vector3(wall, wall, wall * 0.97)
			var em := Vector3.ZERO
			var hv := 0.0
			if inwin:
				var on: bool = lit[wi]
				col = Vector3(0.05, 0.08, 0.1)
				if on: em = Vector3(0.9, 0.75, 0.4) * (0.7 + float(n2[i]) / 255.0 * 0.5)
				hv = -1.0
				if cy == 14 + 1 or cx == 12 + 1: col = Vector3(0.02, 0.02, 0.02)
				if cx == 32 or cy == 32: col = Vector3(0.3, 0.3, 0.3); em = Vector3.ZERO
			elif cy < 6 and cy >= 0 and (cx > 8 and cx < 56): hv = 0.4; col *= 0.9
			alb[i * 3] = int(clampf(col.x, 0, 1) * 255.0); alb[i * 3 + 1] = int(clampf(col.y, 0, 1) * 255.0); alb[i * 3 + 2] = int(clampf(col.z, 0, 1) * 255.0)
			emi[i * 3] = int(clampf(em.x, 0, 1) * 255.0); emi[i * 3 + 1] = int(clampf(em.y, 0, 1) * 255.0); emi[i * 3 + 2] = int(clampf(em.z, 0, 1) * 255.0)
			h[i] = hv
	var res := {"albedo": _tex(Image.create_from_data(N, N, false, Image.FORMAT_RGB8, alb)), "emission": _tex(Image.create_from_data(N, N, false, Image.FORMAT_RGB8, emi)), "normal": _tex(_normal_from_height(h, N, 1.5))}
	_cache[key] = res
	return res
