class_name Hex
extends RefCounted
## Cuadrícula hexagonal en coordenadas axiales (q, r), igual que el juego web.
## Orientación "flat-top": el lado largo mira al eje X.
const DIRS: Array[Vector2i] = [Vector2i(0,-1), Vector2i(1,-1), Vector2i(1,0), Vector2i(0,1), Vector2i(-1,1), Vector2i(-1,0)]
const SIZE := 1.0  ## radio del hexágono (centro a vértice) en metros de juego

static func to_world(h: Vector2i, y: float = 0.0) -> Vector3:
	return Vector3(SIZE * 1.5 * h.x, y, SIZE * sqrt(3.0) * (h.y + h.x * 0.5))

static func from_world(p: Vector3) -> Vector2i:
	var q := (2.0 / 3.0 * p.x) / SIZE
	var r := (-1.0 / 3.0 * p.x + sqrt(3.0) / 3.0 * p.z) / SIZE
	return round_axial(q, r)

static func round_axial(q: float, r: float) -> Vector2i:
	var s := -q - r
	var rq := roundf(q); var rr := roundf(r); var rs := roundf(s)
	var dq := absf(rq - q); var dr := absf(rr - r); var ds := absf(rs - s)
	if dq > dr and dq > ds: rq = -rr - rs
	elif dr > ds: rr = -rq - rs
	return Vector2i(int(rq), int(rr))

static func distance(a: Vector2i, b: Vector2i) -> int:
	var dq := a.x - b.x; var dr := a.y - b.y
	return int((absi(dq) + absi(dr) + absi(dq + dr)) / 2)

static func neighbors(h: Vector2i) -> Array[Vector2i]:
	var out: Array[Vector2i] = []
	for d in DIRS: out.append(h + d)
	return out

static func disc(radius: int) -> Array[Vector2i]:
	var out: Array[Vector2i] = []
	for q in range(-radius, radius + 1):
		for r in range(maxi(-radius, -q - radius), mini(radius, -q + radius) + 1):
			out.append(Vector2i(q, r))
	return out

static func corner(i: int, r: float = SIZE) -> Vector2:
	var a := deg_to_rad(60.0 * i)
	return Vector2(r * cos(a), r * sin(a))
