class_name EcoHex
extends RefCounted
## Geometría hexagonal sobre diccionarios {q,r} (core/04-hex.js), para el motor espacial/aéreo. Columnas, pico plano.
const DIRS := [[0, -1], [1, -1], [1, 0], [0, 1], [-1, 1], [-1, 0]]

static func hdist(a: Dictionary, b: Dictionary) -> int:
	var dq: int = int(a.q) - int(b.q); var dr: int = int(a.r) - int(b.r)
	return maxi(maxi(absi(dq), absi(dr)), absi(dq + dr))

static func to_px(q, r) -> Array:
	return [1.5 * q, sqrt(3.0) * (r + q / 2.0)]

static func from_off(x: int, y: int) -> Dictionary:
	return {"q": x, "r": y - ((x - (x & 1)) >> 1)}

static func to_off(q: int, r: int) -> Dictionary:
	return {"x": q, "y": r + ((q - (q & 1)) >> 1)}

static func cube_round(x: float, y: float, z: float) -> Dictionary:
	var rx := Eco.jround(x); var ry := Eco.jround(y); var rz := Eco.jround(z)
	var dx: float = absf(rx - x); var dy: float = absf(ry - y); var dz: float = absf(rz - z)
	if dx > dy and dx > dz: rx = -ry - rz
	elif dy > dz: ry = -rx - rz
	else: rz = -rx - ry
	return {"q": rx, "r": rz}

static func ang_to(a: Dictionary, b: Dictionary) -> float:
	var p1 := to_px(a.q, a.r); var p2 := to_px(b.q, b.r)
	return atan2(p2[1] - p1[1], p2[0] - p1[0]) * 180.0 / PI

static func rel_ang(from: Dictionary, f: int, to: Dictionary) -> float:
	var d: float = ang_to(from, to) - (-90.0 + 60.0 * f)
	while d > 180: d -= 360
	while d <= -180: d += 360
	return d

static func arc_of(rel: float) -> String:
	var a := absf(rel)
	if a <= 60.01: return "front"
	if a <= 120.01: return "right" if rel > 0 else "left"
	return "rear"
