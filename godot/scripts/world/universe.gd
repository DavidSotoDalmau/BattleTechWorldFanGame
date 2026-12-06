class_name Universe
extends RefCounted
## Universo: sistemas, dueños por mes, fechas, cronología, flota de naves, rutas y viajes, Junta de Mercenarios.
## Traducción de src/js/core/13-universo.js (+ lógica de ui/26-mapa-estelar.js: viaje y astillero).
## Todo opera sobre GameState.s. Los textos con formato usan BBCode ([b], [color]) en lugar de HTML.

const MESES := ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"]
const COL_BAD := "#e0705f"
const COL_OK := "#7ee08a"

# ---------------------------------------------------------------- utilidades JS
static func jround(x: float) -> int:
	## Math.round de JS (redondea .5 hacia +inf)
	return int(floorf(x + 0.5))

static func truthy(v: Variant) -> bool:
	match typeof(v):
		TYPE_NIL: return false
		TYPE_BOOL: return v
		TYPE_INT, TYPE_FLOAT: return v != 0
		TYPE_STRING: return v != ""
	return true

static func tx(es: String, en: String = "", de: String = "") -> String:
	return I18n.tx(es, en, de)

static func lt(o: Variant) -> String:
	## LT(L3(es,en,de)): objeto {es,en,de} o cadena
	if o is String: return o
	var d: Dictionary = o
	return I18n.tx(d.get("es", ""), d.get("en", ""), d.get("de", ""))

static func fmt(n: float) -> String:
	return U.fmt(n)

static func bad(t: String) -> String:
	return "[color=%s]%s[/color]" % [COL_BAD, t]

static func ok_(t: String) -> String:
	return "[color=%s]%s[/color]" % [COL_OK, t]

static func nid() -> int:
	var s := GameState.s
	s["nid"] = int(s.get("nid", 0)) + 1
	return int(s["nid"])

static func hypot(dx: float, dy: float) -> float:
	## Math.hypot en doble precisión (Vector2.length() usa 32 bits)
	return sqrt(dx * dx + dy * dy)

static func month_idx(ym: int) -> int:
	return floori(ym / 100.0) * 12 + ym % 100

static func date_str() -> String:
	var s := GameState.s
	var d := int(s.get("day", 0))
	return "%d/%d/%d" % [1 + d % 30, 1 + (d / 30) % 12, int(s.get("era", 3025)) + d / 360]

static func jlog(m: String) -> void:
	GameState.jlog(date_str() + " · " + m)

static func save() -> void:
	Hooks.emit("save")

static func dkey() -> int:
	return GameState.dkey()

static func ei() -> int:
	return 1 if dkey() >= 304000 else 0

# ---------------------------------------------------------------- sistemas y dueños
static func sys(id: String) -> Dictionary:
	WorldData.ensure()
	return WorldData.SYS[id]

static func sysk() -> Array:
	WorldData.ensure()
	return WorldData.SYSK

static func sys_name(id: String) -> String:
	return sys(id)["n"]

static func fac(code: String) -> Dictionary:
	WorldData.ensure()
	return WorldData.FAC.get(code, {"n": code, "c": "#888888"})

static func fac_name(code: String) -> String:
	WorldData.ensure()
	return WorldData.FAC[code]["n"] if WorldData.FAC.has(code) else code

static func empn() -> Dictionary:
	WorldData.ensure()
	return WorldData.C["EMPN"]

static func emp_of(f: String) -> String:
	return empn().get(f, "Cliente independiente")

static func is_clan(c: String) -> bool:
	WorldData.ensure()
	return c in WorldData.C["CLANCODES"]

## Dueño según la historia canónica (sin acciones del jugador). "" = sin dueño.
static func owner_at_base(id: String, key: int) -> String:
	var q := sys(id)
	var o: String = q["a0"]
	var ev: Array = q["ev"]
	var i := 0
	while i < ev.size():
		if int(ev[i]) > key: break
		var f := int(ev[i + 1])
		o = "" if f < 0 else WorldData.FCODE[f]
		i += 2
	return o

## ownerAt final: balance (acciones del jugador) > conquista (REALM) > historia.
static func owner_at(id: String, key: int) -> String:
	var s := GameState.s
	var conq: Dictionary = s.get("conq") if s.get("conq") is Dictionary else {}
	var bal = s.get("bal")
	if bal is Dictionary and (bal["ovr"] as Dictionary).has(id) and not truthy(conq.get(id)):
		var o = Balance.active(id, key)
		if o != null: return o["o"]
	if truthy(conq.get(id)):
		var nm := _realm_name()
		if not WorldData.FAC.has("REALM") or WorldData.FAC["REALM"]["n"] != nm:
			WorldData.FAC["REALM"] = {"n": nm, "c": "#f4f4f4"}
		return "REALM"
	return owner_at_base(id, key)

static func _realm_name() -> String:
	var s := GameState.s
	var p = s.get("pol")
	if p is Dictionary and p.get("realm") is Dictionary: return p["realm"]["n"]
	return str(s.get("name", ""))

static func own(id: String) -> String:
	return owner_at(id, dkey())

static func pop(id: String) -> float:
	return float(sys(id)["pop"][ei()])

static func inhab(id: String) -> bool:
	var o := own(id)
	return pop(id) > 0 and o != "" and o != "ABN" and o != "UND"

static func st_bits(id: String) -> int:
	return (int(sys(id)["st"]) >> (ei() * 2)) & 3

static func has_station(id: String) -> bool:
	return st_bits(id) > 0

static func hub() -> String:
	return "outreach" if dkey() >= 303203 else "galatea"

static func sys_key(k: String) -> String:
	WorldData.ensure()
	if WorldData.SYS.has(k): return k
	var al: Dictionary = WorldData.C["ALIAS"]
	if al.has(k) and WorldData.SYS.has(al[k]): return al[k]
	return ""

static func hyp(a: String, b: String) -> float:
	var p := sys(a); var q := sys(b)
	return hypot(p["x"] - q["x"], p["y"] - q["y"])

## Para sistemas que cambian de manos: guerra en curso (hasta 5 meses atrás o 3 por delante).
static func war_of_base(id: String, K: int) -> Variant:
	var q := sys(id)
	var ev: Array = q["ev"]
	if ev.is_empty(): return null
	var km := month_idx(K)
	var prev: String = q["a0"]
	var nat: Dictionary = WorldData.C["NATION"]
	var i := 0
	while i < ev.size():
		var ym := int(ev[i])
		var nw: String = "" if int(ev[i + 1]) < 0 else WorldData.FCODE[int(ev[i + 1])]
		var dm := month_idx(ym) - km
		if dm >= -5 and dm <= 3 and prev != "" and nw != "" and prev != nw:
			var pc := is_clan(prev); var nc := is_clan(nw)
			var np = nat.get(prev); var nn = nat.get(nw)
			if pc or nc or (np != null and nn != null and np != nn):
				return {"prev": prev, "nw": nw, "ym": ym, "dm": dm, "clan": (prev if pc else (nw if nc else null))}
		prev = nw
		i += 2
	return null

static func war_of(id: String, K: int) -> Variant:
	var s := GameState.s
	var bal = s.get("bal")
	if bal is Dictionary and (bal["ovr"] as Dictionary).has(id) and Balance.active(id, K) != null: return null
	return war_of_base(id, K)

static func war_name(K: int) -> String:
	if K >= 302808 and K < 303001: return "Cuarta Guerra de Sucesión"
	if K >= 303900 and K < 304002: return "Guerra de 3039"
	if K >= 304908 and K < 305905: return "Invasión Clan"
	if K >= 305905 and K < 306101: return "Operación Bulldog"
	return ""

static func era_name(K: int) -> String:
	if K < 302808: return "Paz armada tras la Tercera Guerra de Sucesión"
	if K < 303001: return "Cuarta Guerra de Sucesión"
	if K < 303900: return "Años de reconstrucción"
	if K < 304002: return "Guerra de 3039"
	if K < 304908: return "Mancomunidad Federada: década de paz"
	if K < 305206: return "Invasión Clan (Operación Revival)"
	if K < 305905: return "Tregua de Tukayyid"
	if K < 306101: return "Operación Bulldog"
	return "Después de la invasión"

static func urb_p(id: String) -> float:
	## urbP (core/05-citytech-datos.js)
	var p := pop(id)
	return .55 if p >= 5e8 else (.4 if p >= 1e8 else (.25 if p >= 2e7 else .1))

# ---------------------------------------------------------------- cronología
static func tl() -> Array:
	WorldData.ensure()
	return WorldData.C["TL"]

static func end_key() -> int:
	WorldData.ensure()
	return int(WorldData.C["END_KEY"])

static func tukayyid_contract() -> void:
	var s := GameState.s
	if not s.has("specials"): s["specials"] = []
	var cls := ["CJF", "CW", "CSJ", "CGB", "CNC", "CSV", "CDS"]
	var c := {"id": nid(), "sys": "tukayyid", "emp": "ComStar", "df": 2, "types": ["raid", "amb", "def"], "done": 0, "salv": 40, "foe": "clan", "cl": Rng.pick(cls),
		"trans": 100, "noreq": true, "special": "tukayyid", "exp": month_idx(305207), "ctx": "Batalla de Tukayyid: defensa del camino a Terra",
		"est": jround(comp_rating() * 1.2 * 1200 * 1.1 * rep_mul() * 1.25 * 2 / 1000) * 1000}
	(s["specials"] as Array).append(c)
	(s["contracts"] as Array).push_front(c)

## tlTick: avanza la cronología; mete en S.news los índices de TL (y 'epi' al terminar la campaña).
static func tl_tick() -> void:
	var s := GameState.s
	var k := dkey()
	if s.get("tlk") == null: s["tlk"] = k
	if k <= int(s["tlk"]): return
	var a := int(s["tlk"])
	s["tlk"] = k
	if not s.has("news"): s["news"] = []
	var T := tl()
	for i in T.size():
		var e: Dictionary = T[i]
		var ek := int(e["k"])
		if ek > a and ek <= k:
			jlog(e["t"])
			(s["news"] as Array).append(i)
			if e.get("fx", "") == "tukayyid": tukayyid_contract()
	if k >= end_key() and not truthy(s.get("epi")):
		s["epi"] = true
		(s["news"] as Array).append("epi")

# ---------------------------------------------------------------- tiempo
## Hook de sustitución: economy registra WorldDeps.set_fn("add_days", ...) con su addDays completo.
static func add_days(n: int) -> void:
	if WorldDeps.has_fn("add_days"):
		WorldDeps.call_fn("add_days", [n])
		return
	var s := GameState.s
	for i in n:
		s["day"] = int(s.get("day", 0)) + 1
		tl_tick()
	Hooks.emit("days", [n])

## Registra los manejadores del hook "days" (tick político y de la Liga). Idempotente.
static func init_hooks() -> void:
	var f := Callable(Universe, "_on_days")
	var lst: Array = Hooks._h.get("days", [])
	if f in lst: return
	Hooks.on("days", f)

static func _on_days(_n = 0) -> void:
	Politics.tick()
	League.tick()

# ---------------------------------------------------------------- viaje: parámetros físicos
static func sp_idx(sp: String) -> float:
	var re := RegEx.create_from_string("^([OBAFGKML])(\\d(?:\\.\\d)?)")
	var m := re.search(sp)
	if m == null: return 42.0
	var SPL: Dictionary = WorldData.C["SPL"]
	return float(SPL[m.get_string(1)]) * 10.0 + float(m.get_string(2))

static func interp(P: Array, x: float, lg: bool) -> float:
	if x <= P[0][0]: return float(P[0][1])
	for i in range(1, P.size()):
		if x <= P[i][0]:
			var a: Array = P[i - 1]; var b: Array = P[i]
			var t: float = (x - a[0]) / float(b[0] - a[0])
			if lg: return exp(log(a[1]) + (log(b[1]) - log(a[1])) * t)
			return a[1] + (b[1] - a[1]) * t
	var L: Array = P[P.size() - 1]; var K: Array = P[P.size() - 2]
	var d: float = minf(x, 70.0) - float(L[0])
	if lg: return L[1] * exp(((log(L[1]) - log(K[1])) / (L[0] - K[0])) * d)
	return L[1] + ((L[1] - K[1]) / (L[0] - K[0])) * d

static func tr_of(id: String) -> float:
	WorldData.ensure()
	return interp(WorldData.C["TRPT"], sp_idx(sys(id)["sp"]), true)

static func rc_of(id: String) -> int:
	WorldData.ensure()
	return jround(interp(WorldData.C["RCPT"], sp_idx(sys(id)["sp"]), false))

static func charge_days(id: String) -> float:
	return 1.0 if has_station(id) else rc_of(id) / 24.0

# ---------------------------------------------------------------- Junta de Revisión de Mercenarios (MRB/MRBC)
static func exp_level() -> int:
	var w: Array = GameState.s.get("warriors", [])
	if w.is_empty(): return 0
	var t := 0.0
	for x in w: t += (float(x["g"]) + float(x["p"])) / 2.0
	var m := t / w.size()
	return 0 if m >= 5.5 else (1 if m >= 4.5 else (2 if m >= 3.5 else 3))

static func rel_letter(r: float) -> String:
	return "A" if r >= 85 else ("B" if r >= 70 else ("C" if r >= 50 else ("D" if r >= 30 else "F")))

static func req_of(df: int) -> Dictionary:
	WorldData.ensure()
	var R: Array = WorldData.C["REQ"]
	return R[df] if df >= 0 and df < R.size() else R[0]

static func rep_mul() -> float:
	return .85 + float(GameState.s.get("rep", 40)) / 250.0

static func mrb_name() -> String:
	return "Comisión de Revisión y Fianza (MRBC)" if dkey() >= 305207 else "Junta de Revisión de Mercenarios (MRB)"

static func bond_for(c: Dictionary) -> int:
	if truthy(c.get("noreq")): return 0
	var s := GameState.s
	var bp: Dictionary = WorldData.C["BONDP"]
	return jround(float(c["est"]) * (c["types"] as Array).size() * float(bp[rel_letter(float(s["mrb"]["rel"]))]) / 100.0 / 1000.0) * 1000

static func mrb_sync() -> void:
	var s := GameState.s
	if not s.has("mrb") or s["mrb"] == null: return
	s["mrb"]["rel"] = minf(float(s["mrb"]["rel"]), float(s.get("rep", 40)))
	s["mrb"]["exp"] = mini(int(s["mrb"]["exp"]), exp_level())

## reqOk (ui/20-hub.js): cadena vacía si la Junta admite el contrato.
static func req_ok(c: Dictionary) -> String:
	if truthy(c.get("noreq")): return ""
	var r := req_of(int(c["df"]))
	var m: Dictionary = GameState.s["mrb"]
	var EXPN: Array = WorldData.C["EXPN"]
	if int(m["exp"]) < int(r["exp"]): return "La Junta exige experiencia %s o superior" % EXPN[int(r["exp"])]
	if float(m["rel"]) < float(r["rel"]): return "La Junta exige fiabilidad %s o mejor" % rel_letter(float(r["rel"]))
	return ""

## Revisión de la Junta (ACT.mrbrev): solo en el centro mercenario; cuesta 20.000 C.
static func mrb_review() -> Dictionary:
	var s := GameState.s
	if s.get("loc") != hub(): return {"ok": false, "msg": ""}
	if int(s["cb"]) < 20000: return {"ok": false, "msg": "Fondos insuficientes."}
	s["cb"] = int(s["cb"]) - 20000
	var m: Dictionary = s["mrb"]
	m["rel"] = s["rep"]; m["exp"] = exp_level(); m["rev"] = s["day"]
	var EXPN: Array = WorldData.C["EXPN"]
	jlog("Revisión de la Junta: %s, fiabilidad %s." % [EXPN[int(m["exp"])], rel_letter(float(m["rel"]))])
	save()
	return {"ok": true, "msg": "La Junta actualiza tu calificación: %s, fiabilidad %s." % [EXPN[int(m["exp"])], rel_letter(float(m["rel"]))]}

## compRating (core/14): suma de los cuatro mejores ratings de la compañía
static func comp_rating() -> int:
	var r: Array = []
	for m in GameState.s.get("mechs", []): r.append(WorldDeps.rating(m["key"]))
	r.sort(); r.reverse()
	var t := 0
	for i in mini(4, r.size()): t += r[i]
	return t if t > 0 else 200

# ---------------------------------------------------------------- naves y flota
static func drops() -> Dictionary:
	WorldData.ensure()
	return WorldData.C["DROPS"]

static func jumps() -> Dictionary:
	WorldData.ensure()
	return WorldData.C["JUMPS"]

static func fleet_keys() -> Array:
	var s := GameState.s
	var out: Array = [s.get("ds") if truthy(s.get("ds")) else "LEO"]
	out.append_array(s.get("fleet", []))
	return out

static func fleet_bays() -> int:
	var t := 0
	for k in fleet_keys(): t += int(drops()[k]["bays"])
	return t

static func fleet_ftr() -> int:
	var t := 0
	for k in fleet_keys(): t += int(drops()[k].get("ftr", 0))
	return t

static func fleet_t() -> float:
	var t := 0.0
	for k in fleet_keys(): t += float(drops()[k]["t"])
	return t

static func fleet_g() -> float:
	var g := 1e9
	for k in fleet_keys(): g = minf(g, float(drops()[k]["g"]))
	return g

static func fleet_max() -> int:
	WorldData.ensure()
	return int(WorldData.C["FLEETMAX"])

static func fleet_cap() -> int:
	var js = GameState.s.get("js")
	return int(jumps()[js]["col"]) if truthy(js) else fleet_max()

static func ship_monthly() -> int:
	var c := 0.0
	for k in fleet_keys():
		var d: Dictionary = drops()[k]
		c += float(d["crew"]) * 1000.0 + float(d["c"]) * .0003
	var js = GameState.s.get("js")
	if truthy(js): c += float(jumps()[js]["c"]) * .0002
	return jround(c)

# ---------------------------------------------------------------- red de saltos
static var _adj_n: Array = []          ## i → PackedInt32Array de vecinos
static var _adj_d: Array = []          ## i → PackedFloat64Array de distancias
static var _chg: Array = [null, null]  ## días de recarga por nodo y por era (EI)
static var _pc: Dictionary = {}

static func _build_adj() -> void:
	if not _adj_n.is_empty(): return
	WorldData.ensure()
	var K := WorldData.SYSK
	var n := K.size()
	var g := {}
	for i in n:
		var q: Dictionary = WorldData.SYS[K[i]]
		var key := Vector2i(floori(q["x"] / 30.0), floori(q["y"] / 30.0))
		if not g.has(key): g[key] = []
		(g[key] as Array).append(i)
	_adj_n.resize(n); _adj_d.resize(n)
	for i in n:
		var q: Dictionary = WorldData.SYS[K[i]]
		var gx := floori(q["x"] / 30.0); var gy := floori(q["y"] / 30.0)
		var nb := PackedInt32Array(); var dd := PackedFloat64Array()
		for a in range(-1, 2):
			for b in range(-1, 2):
				var l = g.get(Vector2i(gx + a, gy + b))
				if l == null: continue
				for j in l:
					if j == i: continue
					var o: Dictionary = WorldData.SYS[K[j]]
					var d: float = hypot(o["x"] - q["x"], o["y"] - q["y"])
					if d <= 30.0:
						nb.append(j); dd.append(d)
		_adj_n[i] = nb; _adj_d[i] = dd

static func adj_count() -> int:
	_build_adj()
	var t := 0
	for a in _adj_n: t += (a as PackedInt32Array).size()
	return t

static func _charge_arr() -> PackedFloat64Array:
	var e := ei()
	if _chg[e] == null:
		var arr := PackedFloat64Array()
		for k in WorldData.SYSK: arr.append(charge_days(k))
		_chg[e] = arr
	return _chg[e]

## Ruta más barata (Dijkstra con montículo binario idéntico al JS) entre dos sistemas; índices de catálogo o null.
static func route_idx(a: String, b: String) -> Variant:
	_build_adj()
	var n := WorldData.SYSK.size()
	var ia: int = sys(a)["i"]; var ib: int = sys(b)["i"]
	var dist := PackedFloat64Array(); dist.resize(n); dist.fill(INF)
	var prev := PackedInt32Array(); prev.resize(n); prev.fill(-1)
	var chg := _charge_arr()
	dist[ia] = 0.0
	var hd := PackedFloat64Array([0.0]); var hi := PackedInt32Array([ia])
	while hd.size() > 0:
		# pop
		var d := hd[0]; var i := hi[0]
		var ld := hd[hd.size() - 1]; var li := hi[hi.size() - 1]
		hd.resize(hd.size() - 1); hi.resize(hi.size() - 1)
		if hd.size() > 0:
			hd[0] = ld; hi[0] = li
			var p := 0
			while true:
				var m := p; var L := 2 * p + 1; var R := L + 1
				if L < hd.size() and hd[L] < hd[m]: m = L
				if R < hd.size() and hd[R] < hd[m]: m = R
				if m == p: break
				var td := hd[m]; hd[m] = hd[p]; hd[p] = td
				var ti := hi[m]; hi[m] = hi[p]; hi[p] = ti
				p = m
		if d > dist[i]: continue
		if i == ib: break
		var nb: PackedInt32Array = _adj_n[i]; var dd: PackedFloat64Array = _adj_d[i]
		for e in nb.size():
			var j := nb[e]
			var w := d + .5 + dd[e] / 100.0 + chg[j]
			if w < dist[j]:
				dist[j] = w; prev[j] = i
				# push
				hd.append(w); hi.append(j)
				var x := hd.size() - 1
				while x > 0:
					var pp := (x - 1) >> 1
					if hd[pp] <= hd[x]: break
					var td2 := hd[pp]; hd[pp] = hd[x]; hd[x] = td2
					var ti2 := hi[pp]; hi[pp] = hi[x]; hi[x] = ti2
					x = pp
	if dist[ib] == INF: return null
	var path: Array = []
	var c := ib
	while c != -1:
		path.append(c); c = prev[c]
	path.reverse()
	return path

## planTrip: ruta de salto en salto con paradas intermedias (via). Devuelve null si no hay ruta.
## No modificar el resultado (se comparte en caché).
static func plan_trip(a: String, b: String, via: Array = []) -> Variant:
	var s := GameState.s
	var ck := "%s|%s|%s|%d|%s|%d" % [a, b, ",".join(via), ei(), ",".join(fleet_keys()), 1 if truthy(s.get("js")) else 0]
	if _pc.has(ck): return _pc[ck]
	var P = null
	if a != b or not via.is_empty():
		var hops: Variant = [a]
		var pts: Array = [a]; pts.append_array(via); pts.append(b)
		var q := 1
		while q < pts.size() and hops != null:
			if pts[q - 1] == pts[q]:
				q += 1; continue
			var pa = route_idx(pts[q - 1], pts[q])
			if pa == null:
				hops = null; break
			for ii in range(1, pa.size()): (hops as Array).append(WorldData.SYSK[pa[ii]])
			q += 1
		if hops != null and (hops as Array).size() > 1:
			var H: Array = hops
			var D := 0.0
			for i in range(1, H.size()): D += hyp(H[i - 1], H[i])
			var jumps_n := H.size() - 1
			var gF := fleet_g()
			var out_ := tr_of(a) / sqrt(gF); var inn := tr_of(b) / sqrt(gF)
			var stops: Array = []
			for h in H.slice(1, H.size() - 1): stops.append(charge_days(h))
			var sum := 0.0
			for x in stops: sum += x
			var has_js := truthy(s.get("js"))
			var days := int(ceilf(out_ + inn + sum + (0 if has_js else 2)))
			var fee := 0 if has_js else jround(jumps_n * (25000.0 + 1500.0 * D / jumps_n)) * fleet_keys().size()
			var fuel := jround((out_ + inn) * fleet_t() * 3.0)
			P = {"D": D, "straight": hyp(a, b), "jumps": jumps_n, "hops": H, "stops": stops, "out": out_, "inn": inn, "days": days, "fee": fee, "fuel": fuel, "cost": fee + fuel, "via": via}
	if _pc.size() > 500: _pc.clear()
	_pc[ck] = P
	return P

static func clear_route_cache() -> void:
	_pc.clear()

## El contratante adelanta el transporte hacia su sistema: se descuenta del fondo necesario para salir.
static func tr_adv(dest: String, P: Variant) -> int:
	var s := GameState.s
	var c = find_by_id(s["contracts"], s.get("active"))
	if c != null and c["sys"] == dest and not truthy(c.get("paid")) and float(c.get("trans", 0)) > 0 and P != null:
		return jround(float(P["cost"]) * float(c["trans"]) / 100.0)
	return 0

## Igualdad de identificadores sin error entre tipos (los ids son enteros o cadenas como "plc12").
static func id_eq(a: Variant, b: Variant) -> bool:
	var ta := typeof(a); var tb := typeof(b)
	var na := ta == TYPE_INT or ta == TYPE_FLOAT; var nb := tb == TYPE_INT or tb == TYPE_FLOAT
	if na and nb: return float(a) == float(b)
	if ta != tb: return false
	return a == b

static func find_by_id(arr: Array, id: Variant) -> Variant:
	if id == null: return null
	for x in arr:
		if x is Dictionary and id_eq(x.get("id"), id): return x
	return null

## Plazo de un contrato: el doble del viaje previsto más tres semanas.
static func due_days(c: Variant) -> int:
	var s := GameState.s
	if c == null or c["sys"] == s.get("loc"): return 30
	var P = plan_trip(s["loc"], c["sys"])
	return int(ceilf(P["days"] * 2.0)) + 21 if P != null else 90

static func risk_at(id: String) -> float:
	var q := sys(id)
	var extra := .04 if (own(id) == "IND" or not inhab(id)) else 0.0
	return clampf((.03 + hypot(q["x"], q["y"]) / 2500.0 + extra) * WorldDeps.nav_factor(), .02, .2)

# ---------------------------------------------------------------- viaje por pasos
static var trv: Variant = null   ## estado del viaje en curso (equivale a TRV)

static func auto_pirates(where: String) -> void:
	var T: Dictionary = trv
	var s := GameState.s
	var ds: Dictionary = drops()[s["ds"]]
	var a := [Rng.d6(), Rng.d6()]
	var b := [Rng.d6(), Rng.d6()]
	var bb := Rng.rnd(4)
	var ta: int = a[0] + a[1] + int(ds["pw"])
	var tb: int = b[0] + b[1] + bb
	var diff := ta - tb
	var res := ""; var text := ""; var win := false
	if diff >= 1:
		win = true
		var g := (20 + Rng.rnd(80)) * 1000
		T["X"]["cost"] -= g
		res = "Piratas rechazados"
		text = "Tu %s los obliga a retirarse. Recuperas material por valor de %s C." % [ds["n"], fmt(g)]
	elif diff >= -2:
		var c := (40 + Rng.rnd(110)) * 1000
		var dd := 1 + Rng.rnd(3)
		T["X"]["cost"] += c; T["X"]["days"] += dd
		res = "Combate breve"
		text = "Escaramuza sin bajas graves. Reparaciones: %s C y %d día(s) de retraso." % [fmt(c), dd]
	else:
		var c2 := mini(int(s["cb"]), (150 + Rng.rnd(250)) * 1000)
		var dd2 := 2 + Rng.rnd(4)
		T["X"]["cost"] += c2; T["X"]["days"] += dd2
		res = "Rescate pagado"
		text = "Te inmovilizan y pagas %s C para seguir viaje. Retraso de %d días." % [fmt(c2), dd2]
	T["ev"].append({"k": "duel", "title": "Emboscada pirata en " + where, "a": a, "b": b, "ab": int(ds["pw"]), "bb": bb, "ta": ta, "tb": tb, "win": win, "res": res, "text": text})

## rollTravelEvent: devuelve {t:'pirates',where} o null (tormentas y tasas se aplican directamente).
static func roll_travel_event(risk: float, where: String) -> Variant:
	if Rng.r.randf() >= risk: return null
	var r := Rng.r.randf()
	var T: Dictionary = trv
	if r < .55: return {"t": "pirates", "where": where}
	if r < .8:
		var dd := 1 + Rng.rnd(3)
		T["X"]["days"] += dd
		T["ev"].append({"k": "txt", "t": "Tormenta solar cerca de %s: %d día(s) de espera." % [where, dd]})
	else:
		var c := (20 + Rng.rnd(40)) * 1000
		T["X"]["cost"] += c
		T["ev"].append({"k": "txt", "t": "Inspección y tasas en %s: %s C." % [where, fmt(c)]})
	return null

static func travel_start(dest: String, ids: Array, via: Array = []) -> Dictionary:
	var s := GameState.s
	var from: String = s["loc"]
	var P = plan_trip(from, dest, via)
	if P == null: return {"error": "No hay ruta de salto hasta ese sistema."}
	trv = {"from": from, "dest": dest, "ids": ids.duplicate(), "P": P, "ev": [], "X": {"cost": 0, "days": 0}, "days": 0.0, "st": 0, "enc": null}
	trv["ev"].append({"k": "sec", "t": "Viaje: %s → %s" % [sys_name(from), sys_name(dest)]})
	trv["ev"].append({"k": "txt", "t": "%d años luz de ruta (%d en línea recta) en %d salto%s. %s" % [jround(P["D"]), jround(P["straight"]), P["jumps"], "s" if P["jumps"] > 1 else "",
		"Viajas con tu propio JumpShip." if truthy(s.get("js")) else "Contratas pasaje en un JumpShip comercial."]})
	return travel_step()

static func travel_step() -> Dictionary:
	var T: Dictionary = trv
	var P: Dictionary = T["P"]
	var s := GameState.s
	var ds: Dictionary = drops()[s["ds"]]
	while true:
		if T["st"] == 0:
			T["days"] += P["out"]
			T["ev"].append({"k": "txt", "t": "La %s acelera hacia el punto de salto de %s: %.1f días a %s g." % [ds["n"], sys_name(T["from"]), P["out"], _num(ds["g"])]})
			T["st"] = 1
			var e = roll_travel_event(risk_at(T["from"]), "el punto de salto de " + sys_name(T["from"]))
			if e != null:
				T["enc"] = e; return {"pause": true}
			continue
		if T["st"] >= 1 and T["st"] <= P["jumps"]:
			var i: int = T["st"]; var h: String = P["hops"][i]
			T["st"] += 1
			if i < P["jumps"]:
				var d: float = P["stops"][i - 1]
				T["days"] += d
				T["ev"].append({"k": "txt", "t": "Salto %d/%d (%d ly) a %s: %s." % [i, P["jumps"], jround(hyp(P["hops"][i - 1], h)), sys_name(h),
					"estación de recarga (1 día)" if has_station(h) else "recarga con vela solar (%.1f días)" % d]})
				var e2 = roll_travel_event(.04, sys_name(h))
				if e2 != null:
					T["enc"] = e2; return {"pause": true}
			else:
				T["ev"].append({"k": "txt", "t": "Salto %d/%d: emerges en %s." % [i, P["jumps"], sys_name(T["dest"])]})
			continue
		if T["st"] == P["jumps"] + 1:
			T["days"] += P["inn"]
			T["ev"].append({"k": "txt", "t": "La %s se separa del JumpShip y desciende al planeta: %.1f días." % [ds["n"], P["inn"]]})
			T["st"] += 1
			var e3 = roll_travel_event(risk_at(T["dest"]), "el punto de salto de " + sys_name(T["dest"]))
			if e3 != null:
				T["enc"] = e3; return {"pause": true}
			continue
		return {"done": true, "ev": travel_finish()}
	return {}

static func _num(v: Variant) -> String:
	## número JS: 2 → "2", 1.5 → "1.5"
	var f := float(v)
	return str(int(f)) if f == floorf(f) else str(f)

static func travel_finish() -> Array:
	var s := GameState.s
	var T: Dictionary = trv
	var P: Dictionary = T["P"]
	var from: String = T["from"]; var dest: String = T["dest"]; var ids: Array = T["ids"]; var ev: Array = T["ev"]; var X: Dictionary = T["X"]
	var total := int(ceilf(T["days"] + X["days"]))
	var spent := int(P["cost"]) + int(X["cost"])
	var ac = find_by_id(s["contracts"], s.get("active"))
	if ac != null and not truthy(ac.get("paid")): ac["tcost"] = int(ac.get("tcost", 0)) + spent
	s["cb"] = int(s["cb"]) - spent
	s["loc"] = dest; s["sel"] = dest
	for m in s["mechs"]:
		if m.get("sys") == from and _has_id(ids, m["id"]): m["sys"] = dest
	for m in s["mechs"]:
		if m.get("sys") != dest and truthy(m.get("pilot")): m["pilot"] = null
	add_days(total)
	ev.append({"k": "sec", "t": "Llegada"})
	ev.append({"k": "txt", "t": "[b]%d días[/b] de viaje. Coste total: [b]%s C[/b] (pasaje %s, combustible %s%s). Mechs a bordo: %d." % [total, fmt(spent), fmt(P["fee"]), fmt(P["fuel"]),
		(", imprevistos y reparaciones " + fmt(X["cost"])) if truthy(X["cost"]) else "", ids.size()]})
	var c = find_by_id(s["contracts"], s.get("active"))
	if c != null and c["sys"] == dest:
		if int(s["day"]) > int(c.get("due", 0)):
			ev.append({"k": "txt", "t": "%s rescinde el contrato%s." % [bad("Llegas tarde:") + " " + str(c["emp"]),
				(" y la Junta retiene tu fianza de %s C" % fmt(c["bond"])) if truthy(c.get("bond")) else ""]})
			s["contracts"] = (s["contracts"] as Array).filter(func(x): return x != c)
			s["active"] = null
			s["rep"] = maxi(0, int(s["rep"]) - 5)
			if s.get("mrb") != null: s["mrb"]["bad"] = int(s["mrb"]["bad"]) + 1
		elif not truthy(c.get("paid")) and float(c.get("trans", 0)) > 0:
			var r := jround(float(c.get("tcost", P["cost"])) * float(c["trans"]) / 100.0)
			s["cb"] = int(s["cb"]) + r
			c["paid"] = true
			ev.append({"k": "txt", "t": "%s te reembolsa el %d %% del transporte: [b]%s C[/b]." % [c["emp"], int(c["trans"]), fmt(r)]})
		else:
			ev.append({"k": "txt", "t": "Has llegado a tiempo al destino del contrato."})
	mrb_sync()
	jlog("Viaje a %s: %d días, %s C." % [sys_name(dest), total, fmt(spent)])
	save()
	return ev

static func _has_id(ids: Array, id: Variant) -> bool:
	for x in ids:
		if x == id: return true
	return false

## doTravel: viaje completo resolviendo los encuentros con piratas automáticamente. Devuelve el diario de eventos.
static func do_travel(dest: String, ids: Array, via: Array = []) -> Array:
	var r := travel_start(dest, ids, via)
	if r.has("error"): return []
	while r.has("pause"):
		auto_pirates(trv["enc"]["where"])
		trv["enc"] = null
		r = travel_step()
	return r["ev"]

# ---------------------------------------------------------------- astillero (ui/26: yard/buyds/buyxds/sellxds/buyjs)
static func buy_xds(k: String) -> Dictionary:
	var s := GameState.s
	if not drops().has(k): return {"ok": false, "msg": ""}
	var n: Dictionary = drops()[k]
	if fleet_keys().size() >= fleet_cap(): return {"ok": false, "msg": "No hay collar ni hueco para otro DropShip."}
	if int(n["c"]) > int(s["cb"]): return {"ok": false, "msg": "Fondos insuficientes."}
	s["cb"] = int(s["cb"]) - int(n["c"])
	if not s.has("fleet") or s["fleet"] == null: s["fleet"] = []
	(s["fleet"] as Array).append(k)
	jlog("Compras un DropShip %s auxiliar por %s C. Capacidad de la flota: %d mechs." % [n["n"], fmt(n["c"]), fleet_bays()])
	save()
	return {"ok": true, "msg": ""}

static func sell_xds(i: int) -> Dictionary:
	var s := GameState.s
	var fl: Array = s.get("fleet", [])
	if i < 0 or i >= fl.size(): return {"ok": false, "msg": ""}
	var k: String = fl[i]
	var v := jround(float(drops()[k]["c"]) * .5)
	fl.remove_at(i)
	s["cb"] = int(s["cb"]) + v
	jlog("Vendes un DropShip %s auxiliar por %s C." % [drops()[k]["n"], fmt(v)])
	save()
	return {"ok": true, "msg": ""}

static func buy_ds(k: String) -> Dictionary:
	var s := GameState.s
	var cur: Dictionary = drops()[s["ds"]]; var n: Dictionary = drops()[k]
	var net := int(n["c"]) - jround(float(cur["c"]) * .5)
	if net > int(s["cb"]): return {"ok": false, "msg": "Fondos insuficientes."}
	s["cb"] = int(s["cb"]) - net
	s["ds"] = k
	jlog("Cambias tu DropShip por una %s." % n["n"])
	save()
	return {"ok": true, "msg": ""}

static func buy_js(k: String) -> Dictionary:
	var s := GameState.s
	var n: Dictionary = jumps()[k]
	if fleet_keys().size() > int(n["col"]):
		return {"ok": false, "msg": "Ese JumpShip solo tiene %d collar%s y tu flota tiene %d DropShips. Vende alguna nave auxiliar." % [n["col"], "es" if int(n["col"]) > 1 else "", fleet_keys().size()]}
	var net := int(n["c"]) - (jround(float(jumps()[s["js"]]["c"]) * .5) if truthy(s.get("js")) else 0)
	if net > int(s["cb"]): return {"ok": false, "msg": "Fondos insuficientes."}
	s["cb"] = int(s["cb"]) - net
	s["js"] = k
	jlog("Adquieres un JumpShip %s." % n["n"])
	save()
	return {"ok": true, "msg": ""}

# ---------------------------------------------------------------- contratos: aceptar, rescindir, nuevos
static func accept_contract(id: Variant) -> Dictionary:
	var s := GameState.s
	var c = find_by_id(s["contracts"], id)
	if c == null: return {"ok": false, "msg": ""}
	var why := req_ok(c)
	if why != "": return {"ok": false, "msg": why + "."}
	var bond := bond_for(c)
	if bond > 0 and bond > int(s["cb"]): return {"ok": false, "msg": "La Junta exige una fianza de %s C y no tienes fondos suficientes." % fmt(bond)}
	var P = null if c["sys"] == s["loc"] else plan_trip(s["loc"], c["sys"])
	if c["sys"] != s["loc"] and P == null: return {"ok": false, "msg": "No hay ruta de salto hasta ese sistema."}
	s["cb"] = int(s["cb"]) - bond
	c["bond"] = bond
	s["active"] = c["id"]
	c["due"] = int(s["day"]) + due_days(c)
	jlog("Aceptas un contrato de %s en %s (fianza %s C)." % [c["emp"], sys_name(c["sys"]), fmt(bond)])
	save()
	return {"ok": true, "msg": ""}

static func cancel_contract() -> Dictionary:
	var s := GameState.s
	var c = find_by_id(s["contracts"], s.get("active"))
	if c == null: return {"ok": false, "msg": ""}
	var back := jround(float(c["bond"]) * .5) if (int(c.get("done", 0)) == 0 and truthy(c.get("bond"))) else 0
	s["cb"] = int(s["cb"]) + back
	s["contracts"] = (s["contracts"] as Array).filter(func(x): return x != c)
	s["active"] = null
	s["rep"] = maxi(0, int(s["rep"]) - 5)
	s["mrb"]["bad"] = int(s["mrb"]["bad"]) + 1
	mrb_sync()
	if (s["contracts"] as Array).is_empty(): Contracts.gen_contracts()
	save()
	var msg := "Contrato rescindido."
	if truthy(c.get("bond")):
		msg = "Rescindes el contrato. La Junta %s." % (("te devuelve la mitad de la fianza (%s C)" % fmt(back)) if back > 0 else ("retiene tu fianza de %s C" % fmt(c["bond"])))
	return {"ok": true, "msg": msg}

## newc: pedir nuevas ofertas (cuesta 3 días si no estás en el centro mercenario).
static func new_offers() -> void:
	Contracts.gen_contracts()
	add_days(0 if GameState.s["loc"] == hub() else 3)
	save()

## Comprobación previa al despliegue (ACT.deploy): devuelve "" si procede o el aviso; si el plazo venció, rescinde.
static func deploy_check() -> String:
	var s := GameState.s
	var c = find_by_id(s["contracts"], s.get("active"))
	if c == null: return "sin contrato"
	if s["loc"] != c["sys"]: return "El contrato está en %s. Viaja hasta allí desde el mapa." % sys_name(c["sys"])
	if int(s["day"]) > int(c.get("due", 0)):
		s["contracts"] = (s["contracts"] as Array).filter(func(x): return x != c)
		s["active"] = null
		s["rep"] = maxi(0, int(s["rep"]) - 5)
		s["mrb"]["bad"] = int(s["mrb"]["bad"]) + 1
		mrb_sync()
		save()
		return "El plazo del contrato ha vencido: se rescinde y la Junta retiene tu fianza."
	return ""

# ---------------------------------------------------------------- migración / inicio del mundo
## Campos del universo para una campaña nueva (los pone startCampaign en la web).
static func init_world_fields(era: String = "3025", n_mechs: int = 4) -> void:
	var s := GameState.s
	var E := "3050" if era == "3050" else "3025"
	s["era"] = E
	s["loc"] = "outreach" if E == "3050" else "galatea"
	s["ds"] = "LEO" if n_mechs <= 4 else "UNI"
	s["js"] = null
	s["sel"] = null
	s["day"] = 0
	s["rep"] = 40
	s["nid"] = 0
	s["contracts"] = []
	s["active"] = null
	s["news"] = []
	s["specials"] = []
	s["fleet"] = []
	s["tlk"] = dkey()
	s["mrb"] = {"rel": s["rep"], "exp": exp_level(), "rev": 0, "ok": 0, "bad": 0}
	clear_route_cache()

## migrate (ui/26): normaliza una partida cargada (parte de universo; lo demás lo migra su módulo).
static func migrate() -> void:
	var s := GameState.s
	if not truthy(s.get("era")): s["era"] = "3025"
	var k := sys_key(str(s.get("loc", "")))
	s["loc"] = k if k != "" else hub()
	if not truthy(s.get("ds")) or not drops().has(s["ds"]): s["ds"] = "LEO" if (s["mechs"] as Array).size() <= 4 else "UNI"
	if not s.has("js"): s["js"] = null
	if not (s.get("fleet") is Array): s["fleet"] = []
	var sk := sys_key(str(s.get("sel", ""))) if truthy(s.get("sel")) else ""
	s["sel"] = sk if sk != "" else s["loc"]
	for m in s["mechs"]:
		var mk := sys_key(str(m["sys"])) if m.get("sys") != null else ""
		m["sys"] = mk if mk != "" else s["loc"]
	if not truthy(s.get("mrb")):
		s["rep"] = maxi(int(s.get("rep", 40)), 40)
		s["mrb"] = {"rel": s["rep"], "exp": exp_level(), "rev": s.get("day", 0), "ok": 0, "bad": 0}
	var pool := []
	for q in sysk():
		if inhab(q) and empn().has(own(q)) and pop(q) >= 2e6: pool.append(q)
	for c in s.get("contracts", []):
		var q2 := sys_key(str(c["sys"])) if truthy(c.get("sys")) else ""
		if q2 == "":
			c["sys"] = s["loc"] if id_eq(c.get("id"), s.get("active")) else Rng.pick(pool)
			c["emp"] = emp_of(own(c["sys"]))
		else:
			c["sys"] = q2
		if c.get("trans") == null: c["trans"] = 50
		if not truthy(c.get("tv2")):
			c["tv2"] = 1
			c["trans"] = maxi(int(c["trans"]), 75)
		if not truthy(c.get("due")): c["due"] = int(s["day"]) + 60
	if not s.has("news"): s["news"] = []
	if not s.has("specials"): s["specials"] = []
	if s.get("tlk") == null: s["tlk"] = dkey()
	mrb_sync()
