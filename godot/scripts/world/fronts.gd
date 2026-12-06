class_name Fronts
extends RefCounted
## Frentes de guerra en el mapa estelar (ui/52-frentes.js): sistemas donde la historia cambia de manos pronto o hace poco.
## Naranja: guerra entre Casas. Rojo: frente contra los Clanes. (El dibujo vive en ui/.)

static var _k: int = -1
static var _sig: String = ""
static var _l: Array = []

static func invalidate() -> void:
	_k = -1

static func _signature() -> String:
	var s := GameState.s
	var b = s.get("bal")
	var c = s.get("conq")
	return "%d|%d" % [(b["ovr"] as Dictionary).size() if b is Dictionary else 0, (c as Dictionary).size() if c is Dictionary else 0]

## frontList: [{id, w:{prev,nw,ym,dm,clan}}]
static func front_list() -> Array:
	var K := Universe.dkey()
	var sg := _signature()
	if _k == K and _sig == sg: return _l
	_k = K; _sig = sg; _l = []
	for id in Universe.sysk():
		var q := Universe.sys(id)
		if (q["ev"] as Array).is_empty() or Universe.pop(id) <= 0: continue
		var w = Universe.war_of(id, K)
		if w != null: _l.append({"id": id, "w": w})
	return _l

## Resumen para la leyenda del mapa: {houses:n, clan:n, total:n}
static func legend() -> Dictionary:
	var l := front_list()
	var cl := 0
	for f in l:
		if f["w"]["clan"] != null: cl += 1
	return {"houses": l.size() - cl, "clan": cl, "total": l.size()}

static func legend_text() -> String:
	var g := legend()
	if g["total"] == 0: return ""
	var t := "%s %d" % [Universe.tx("Frente entre Casas", "Front between Houses", "Front zwischen Häusern"), g["houses"]]
	if g["clan"] > 0: t += " · %s %d" % [Universe.tx("Frente Clan", "Clan front", "Clan-Front"), g["clan"]]
	return t

## Contexto de un sistema para la ficha del mapa (sysCtxHTML de ui/28): líneas BBCode.
static func sys_ctx(id: String) -> Array:
	var K := Universe.dkey()
	var w = Universe.war_of(id, K)
	var o := Universe.own(id)
	var out: Array = []
	if o != "" and Universe.is_clan(o): out.append("Ocupado por %s." % Universe.fac_name(o))
	if w != null:
		var wn := Universe.war_name(K)
		out.append("%s: %s (%s → %s)." % [wn if wn != "" else "Frente activo", "se espera un cambio de manos pronto" if w["dm"] > 0 else "cambió de manos hace poco", Universe.fac_name(w["prev"]), Universe.fac_name(w["nw"])])
	return out
