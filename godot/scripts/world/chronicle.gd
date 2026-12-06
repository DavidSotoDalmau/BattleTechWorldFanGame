class_name Chronicle
extends RefCounted
## Crónica, noticias y epílogo (ui/28-cronica.js). Datos de cronología en WorldData.C["TL"].

static func tl_date(e: Dictionary) -> String:
	var k := int(e["k"])
	if Universe.truthy(e.get("yr")): return str(k / 100)
	return "%s de %d" % [Universe.MESES[(k % 100) - 1], k / 100]

## Entradas ya ocurridas, de la más reciente a la más antigua (a igual fecha, la última de la lista primero). Cada una {i, e}.
static func past() -> Array:
	var k := Universe.dkey()
	var T := Universe.tl()
	var idx: Array = []
	for i in T.size():
		if int(T[i]["k"]) <= k: idx.append(i)
	idx.sort_custom(func(a, b):
		var ka := int(T[a]["k"]); var kb := int(T[b]["k"])
		if ka != kb: return ka > kb
		return a > b)
	return idx.map(func(i): return {"i": i, "e": T[i]})

static func era_name() -> String:
	return Universe.era_name(Universe.dkey())

## showNews: devuelve las noticias pendientes (índices de TL y 'epi') y las vacía.
static func take_news() -> Array:
	var s := GameState.s
	var q: Array = (s.get("news", []) as Array).duplicate()
	s["news"] = []
	Universe.save()
	return q

static func news_entry(i: Variant) -> Variant:
	if i is String: return null
	return Universe.tl()[int(i)]

## Datos del epílogo (epilogueHTML).
static func epilogue() -> Dictionary:
	var s := GameState.s
	var m: Dictionary = s["mrb"]
	var EXPN: Array = WorldData.C["EXPN"]
	return {"name": s["name"], "years": int(s["day"]) / 360, "ok": m["ok"], "bad": m["bad"], "rating": "%s · fiabilidad %s" % [EXPN[int(m["exp"])], Universe.rel_letter(float(m["rel"]))],
		"mechs": (s["mechs"] as Array).size(), "pilots": (s["warriors"] as Array).size(), "cb": s["cb"]}
