class_name WorldDeps
extends RefCounted
## Interfaz con funciones que pertenecen a otros módulos (rules, economy, city, battle).
## Cada una se puede sustituir registrando un Callable con set_fn(nombre, callable); si no hay, se usa un fallback fiel y autocontenido.
## Nombres admitidos (firma en JS entre paréntesis):
##   rating(key)->int                      rating(k)                 [rules]
##   fresh_state(key)->Dictionary          freshState(key)           [rules]
##   mech_force(target,clan,cl,ef)->Array  mechForce(...)            [rules]
##   bio_force(target,biome,clan,cl,ef)->Array   bioForce(...)       [rules]   (patrulla)
##   urban_force(target,ef)->Array         urbanForce(...)           [rules]   (patrulla urbana)
##   nav_factor()->float                   navFactor()               [economy] (riesgo de viaje)
##   add_days(n)                           addDays(n)                [economy] (nómina, mercado...; world solo hace día+1, tl_tick y emite "days")
##   mk_veh(id,side,key,crew)->Dictionary  mkVeh                      [rules]   (bases)
##   mk_unit(id,side,mech,pilot,key,st)    mkUnit                     [rules]   (patrulla)
##   mk_inf(id,side,key,crew)              mkInf                      [rules]
##   hit_at(t,side,dmg,quiet)              hitAt                      [rules]   (explosión de depósito)
##   u_rating(u)->int                      uRating                    [rules]
##   blog(text)                            blog                       [rules]   (si falta, se añade a B.log)
##   is_alive(u)->bool                     isAlive                    [rules]
static var fn: Dictionary = {}

static func set_fn(name: String, c: Callable) -> void:
	fn[name] = c

static func has_fn(name: String) -> bool:
	return fn.has(name) and (fn[name] as Callable).is_valid()

static func call_fn(name: String, args: Array = [], default: Variant = null) -> Variant:
	if has_fn(name): return (fn[name] as Callable).callv(args)
	return default

static func clear() -> void:
	fn.clear()

# ---------- fallbacks ----------
static func rating(key: String) -> int:
	if has_fn("rating"): return int(call_fn("rating", [key]))
	var d: Dictionary = GameData.mechs[key]
	var f := 0.0
	for e in d["wp"]:
		var W: Dictionary = GameData.weapons[e[0]]
		var dm: float = (float(W["cl"]) * float(W["dmg"]) * .6) if W.get("cl", 0) else float(W["dmg"])
		var r1: float = float(W["r"][1])
		f += dm * (1.15 if r1 >= 10 else 1.0) * (1.6 if W.get("ultra", false) else 1.0)
	return Universe.jround(float(d["t"]) * 1.5 + f * 5 + float(d["af"]) / 10 + float(d["w"]) * 5)

static func is_of(t: int) -> Dictionary:
	WorldData.ensure()
	var tab: Array = WorldData.C["IS_TAB"][str(t)]
	return {"H": 3, "CT": tab[0], "LT": tab[1], "RT": tab[1], "LA": tab[2], "RA": tab[2], "LL": tab[3], "RL": tab[3]}

static func armor_of(t: int, af: float) -> Dictionary:
	var is_ := is_of(t)
	var mx := {"H": 9}
	var tot := 9
	for l in WorldData.C["LOCS"]:
		if l != "H":
			mx[l] = int(is_[l]) * 2
			tot += int(mx[l])
	var f := minf(1.0, af / tot)
	var a := {}
	for l in WorldData.C["LOCS"]:
		var v := maxi(1, Universe.jround(float(mx[l]) * f))
		if l == "CT" or l == "LT" or l == "RT":
			var rr := maxi(1, Universe.jround(v * .25))
			a[l] = maxi(1, v - rr)
			a[l + "r"] = rr
		else:
			a[l] = mini(v, 9) if l == "H" else v
	return a

static func fresh_state(key: String) -> Dictionary:
	if has_fn("fresh_state"): return call_fn("fresh_state", [key])
	var d: Dictionary = GameData.mechs[key]
	var ar: Dictionary = d["ar"].duplicate() if d.has("ar") and d["ar"] != null else armor_of(int(d["t"]), float(d["af"]))
	var am: Array = []
	for a in d["am"]:
		am.append(float(a[2]) * float(GameData.weapons[a[0]]["am"]))
	return {"ar": ar, "is": is_of(int(d["t"])), "gone": {}, "crit": {}, "ammo": am}

static func nav_factor() -> float:
	if has_fn("nav_factor"): return float(call_fn("nav_factor"))
	return 1.0

static func form_of(ef: String) -> Dictionary:
	if ef == "CS" or ef == "WOB": return {"n": "Nivel II", "size": 6}
	if ef == "PIR": return {"n": "Banda", "size": 4}
	if ef != "" and Universe.is_clan(ef): return {"n": "Estrella", "size": 5}
	return {"n": "Lanza", "size": 4}

static func mech_force(target: float, clan: bool, cl: Variant, ef: String) -> Array:
	## mechForce (core/05b-biomas.js): lista de claves de mech ajustada al objetivo de rating
	if has_fn("mech_force"): return call_fn("mech_force", [target, clan, cl, ef])
	var f := form_of(ef)
	var keys: Array = []
	for k in GameData.mechs:
		var m: Dictionary = GameData.mechs[k]
		if m.get("custom", false): continue
		if bool(m.get("clan", false)) == clan: keys.append(k)
	var pool: Array = keys
	var pref: Dictionary = WorldData.C["CLANPREF"]
	if clan and cl != null and pref.has(cl):
		pool = (pref[cl] as Array).filter(func(k): return GameData.mechs.has(k))
	var avg := 0.0
	for k in pool: avg += rating(k)
	avg /= pool.size()
	var nf := clampi(Universe.jround(target / (avg * f["size"] * .8)), 1, 2)
	var pts: int = f["size"] * nf
	var share := target / pts
	var out: Array = []
	for i in pts:
		var c := pool.filter(func(k): return rating(k) <= share * 1.3)
		if c.is_empty():
			var s2 := pool.duplicate()
			s2.sort_custom(func(a, b): return rating(a) < rating(b))
			c = [s2[0]]
		out.append(Rng.pick(c))
	return out
