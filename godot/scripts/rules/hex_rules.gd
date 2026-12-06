class_name HexRules
extends RefCounted
## Geometría de combate (04-hex.js + helpers de 02-reglas-datos.js). Reutiliza Hex (scripts/hex.gd) para distancia, direcciones y paso a mundo.
## Los hexágonos del combate son Dictionary {q, r} (las unidades también tienen q, r), igual que en la web.
const DIRS := Hex.DIRS  ## Vector2i; la web usa [dq, dr]

static func jround(x: float) -> int:
	## Math.round de JS (redondea .5 hacia +infinito)
	return int(floorf(x + 0.5))

static func hk(q: int, r: int) -> String:
	return "%d,%d" % [q, r]

static func hex_of(k: String) -> Vector2i:
	var p := k.split(",")
	return Vector2i(int(p[0]), int(p[1]))

static func hdist(a, b) -> int:
	return Hex.distance(Vector2i(int(a.q), int(a.r)), Vector2i(int(b.q), int(b.r)))

static func to_px(q: int, r: int) -> Vector2:
	var w := Hex.to_world(Vector2i(q, r))
	return Vector2(w.x, w.z)

static func from_off(x: int, y: int) -> Dictionary:
	return {"q": x, "r": y - ((x - (x & 1)) >> 1)}

static func to_off(q: int, r: int) -> Dictionary:
	return {"x": q, "y": r + ((q - (q & 1)) >> 1)}

static func cube_round(x: float, y: float, z: float) -> Dictionary:
	var rx := jround(x); var ry := jround(y); var rz := jround(z)
	var dx := absf(rx - x); var dy := absf(ry - y); var dz := absf(rz - z)
	if dx > dy and dx > dz: rx = -ry - rz
	elif dy > dz: ry = -rx - rz
	else: rz = -rx - ry
	return {"q": rx, "r": rz}

static func hex_line(a, b) -> Array:
	var n := hdist(a, b)
	var out: Array = []
	if n < 2: return out
	var ax: float = a.q + 1e-6; var az: float = a.r + 2e-6; var ay := -ax - az
	var bx: float = b.q; var bz: float = b.r; var by := -bx - bz
	for i in range(1, n):
		var t := float(i) / n
		out.append(cube_round(ax + (bx - ax) * t, ay + (by - ay) * t, az + (bz - az) * t))
	return out

static func ang_to(a, b) -> float:
	var p1 := to_px(a.q, a.r); var p2 := to_px(b.q, b.r)
	return rad_to_deg(atan2(p2.y - p1.y, p2.x - p1.x))

static func rel_ang(from, f: int, to) -> float:
	var d := ang_to(from, to) - (-90.0 + 60.0 * f)
	while d > 180.0: d -= 360.0
	while d <= -180.0: d += 360.0
	return d

static func torso(u) -> int:
	return (int(u.f) + int(u.get("tw", 0)) + 6) % 6

static func arc_of(rel: float) -> String:
	var a := absf(rel)
	if a <= 60.01: return "front"
	if a <= 120.01: return "right" if rel > 0 else "left"
	return "rear"

static func in_map(M: Dictionary, q: int, r: int) -> bool:
	var o := to_off(q, r)
	return o.x >= 0 and o.x < M.W and o.y >= 0 and o.y < M.H

static func is_edge(M: Dictionary, q: int, r: int) -> bool:
	var o := to_off(q, r)
	return o.x == 0 or o.y == 0 or o.x == M.W - 1 or o.y == M.H - 1

static func edge_dist(M: Dictionary, q: int, r: int) -> int:
	var o := to_off(q, r)
	return mini(mini(o.x, o.y), mini(M.W - 1 - o.x, M.H - 1 - o.y))
