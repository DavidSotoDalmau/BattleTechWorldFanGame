class_name U
extends RefCounted
## Utilidades puras (fmt, clamp, esc...) equivalentes a src/js/core/01-utils.js.
static func fmt(n: float) -> String:
	var s := str(int(roundf(absf(n))))
	var out := ""
	var c := 0
	for i in range(s.length() - 1, -1, -1):
		out = s[i] + out; c += 1
		if c % 3 == 0 and i > 0: out = "." + out
	return ("-" if n < 0 else "") + out

static func p2(n: int) -> float:
	## probabilidad de sacar n o más con 2d6
	if n <= 2: return 1.0
	if n > 12: return 0.0
	var c := 0
	for a in range(1, 7):
		for b in range(1, 7):
			if a + b >= n: c += 1
	return c / 36.0

static func clampf2(x: float, a: float, b: float) -> float:
	return maxf(a, minf(b, x))

static func hash_str(s: String) -> int:
	var h := 2166136261
	for i in s.length():
		h = ((h ^ s.unicode_at(i)) * 16777619) & 0xffffffff
	return h
