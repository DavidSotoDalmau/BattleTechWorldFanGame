class_name WorldAdapter
extends RefCounted
## ADAPTADOR del módulo `world` (universo, viaje, política, frentes, cronología, Junta).
## La interfaz de la UI son estas funciones; hoy se implementan con un STUB fiel a src/js/core/13-universo.js (suficiente para ver y
## probar el hub). Cuando scripts/world/ ofrezca la lógica estable (docs/world-api.md) se enlaza aquí sin tocar las pantallas.
## Todas las funciones son estáticas y operan sobre GameState.s (o el estado `s` pasado).

const FNAME := {"LA": "Mancomunidad Lirana", "FS": "Federación de Soles", "FC": "Mancomunidad Federada", "DC": "Condominio de Draconis", "CC": "Confederación de Capela", "FWL": "Liga de Mundos Libres", "FRR": "República Libre de Rasalhague", "CS": "ComStar", "IND": "Independiente", "MOC": "Magistratura de Canopus", "TC": "Concordato Tauriano", "OA": "Alianza de los Mundos Exteriores", "HL": "Liga Hanseática", "MH": "Hegemonía Mariana", "ABN": "Abandonado", "UND": "Sin explorar", "ARC": "Coalición Auriga", "SIC": "Compacto de St. Ives", "TD": "Dominios de Tortuga", "NC": "Nueva Castilla", "CIR": "Federación de Circinus", "MERC": "Mercenario", "PIR": "Piratas", "CW": "Clan Lobo", "CJF": "Clan Halcón de Jade", "CSJ": "Clan Jaguar de Humo", "CGB": "Clan Oso Fantasma", "CNC": "Clan Gato Nova", "CSV": "Clan Víbora de Acero", "CDS": "Clan Zorro Marino"}
const EMPN := {"LA": "Casa Steiner", "FS": "Casa Davion", "DC": "Casa Kurita", "CC": "Casa Liao", "FWL": "Casa Marik", "FC": "Mancomunidad Federada", "FRR": "República de Rasalhague", "TC": "Concordato Tauriano", "MOC": "Magistratura de Canopus", "OA": "Alianza de los Mundos Exteriores", "HL": "Liga Hanseática", "MH": "Hegemonía Mariana"}
const CLANCODES := ["CW", "CJF", "CSJ", "CGB", "CNC", "CSV", "CDS", "CHH", "CBS", "CFM", "CMG", "CSR", "CCO", "CGS", "CIH", "CSA", "CSL", "CB", "CP", "CCC"]
const NATION := {"FS": "FED", "LA": "FED", "FC": "FED", "DC": "DC", "FRR": "DC", "CC": "CC", "SIC": "CC", "FWL": "FWL", "DA": "FWL", "CS": "CS", "MOC": "MOC", "TC": "TC", "OA": "OA"}
const SPL := {"O": 0, "B": 1, "A": 2, "F": 3, "G": 4, "K": 5, "M": 6, "L": 7}
const TRPT := [[21, 47], [32, 18.75], [34, 16.1], [35, 14.94], [38, 12.01], [40, 10.43], [42, 9.12], [43, 8.53], [45, 7.47], [46, 7.01], [48, 6.19], [50, 5.48], [51, 5.18], [54, 4.31], [59, 3.31]]
const RCPT := [[21, 162], [32, 173], [34, 175], [35, 176], [38, 179], [40, 181], [42, 183], [43, 184], [45, 186], [46, 187], [48, 189], [50, 191], [54, 195], [59, 200]]

static var SYS: Dictionary = {}     # clave -> {k,n,x,y,sp,a0,pop:[p1,p2],st,ev,i}
static var SYSK: Array = []
static var FCODE: Array = []
static var FAC: Dictionary = {}     # código -> {n, c: Color}
static var _loaded := false
static var _adj: Array = []
static var _pc: Dictionary = {}

static func load_data() -> void:
	if _loaded: return
	var f := FileAccess.open("res://data/sysdata.json", FileAccess.READ)
	if f == null: push_error("sysdata.json no encontrado"); return
	var d: Dictionary = JSON.parse_string(f.get_as_text())
	FCODE = d["f"]
	for c in FCODE:
		var fc: Array = d["fc"].get(c, [c, "#888888"])
		var col: String = fc[1]
		if c == "ABN" or c == "UND": col = "#6b7680"
		if c == "CS": col = "#cdd3d8"
		FAC[c] = {"n": FNAME.get(c, fc[0]), "c": Color(col)}
	for r in d["s"]:
		var a0: int = int(r[5])
		SYS[r[0]] = {"k": r[0], "n": r[1], "x": float(r[2]), "y": float(r[3]), "sp": r[4], "a0": ("" if a0 < 0 else FCODE[a0]), "pop": [float(r[6]), float(r[7])], "st": int(r[8]), "ev": r[9], "i": SYSK.size()}
		SYSK.append(r[0])
	_loaded = true

# ---------- calendario ----------
static func dkey(s: Dictionary = {}) -> int:
	if s.is_empty(): s = GameState.s
	var day := int(s.get("day", 0))
	return (int(s.get("era", 3025)) + day / 360) * 100 + 1 + (day % 360) / 30

static func date_str(s: Dictionary = {}) -> String:
	if s.is_empty(): s = GameState.s
	var d := int(s.get("day", 0))
	return "%d/%d/%d" % [1 + d % 30, 1 + (d / 30) % 12, int(s.get("era", 3025)) + d / 360]

static func ei(s: Dictionary = {}) -> int:
	return 1 if dkey(s) >= 304000 else 0

static func owner_at(id: String, key: int) -> String:
	load_data()
	var q: Dictionary = SYS[id]; var o: String = q["a0"]
	var ev: Array = q["ev"]
	var i := 0
	while i < ev.size():
		if int(ev[i]) > key: break
		var f := int(ev[i + 1]); o = "" if f < 0 else FCODE[f]
		i += 2
	return o

static func own(id: String, s: Dictionary = {}) -> String:
	return owner_at(id, dkey(s))

static func pop(id: String, s: Dictionary = {}) -> float:
	load_data(); return SYS[id]["pop"][ei(s)]

static func inhab(id: String, s: Dictionary = {}) -> bool:
	var o := own(id, s)
	return pop(id, s) > 0 and o != "" and o != "ABN" and o != "UND"

static func st_bits(id: String, s: Dictionary = {}) -> int:
	return (int(SYS[id]["st"]) >> (ei(s) * 2)) & 3

static func hub(s: Dictionary = {}) -> String:
	return "outreach" if dkey(s) >= 303203 else "galatea"

static func sys_key(k: Variant) -> String:
	load_data()
	var ks := str(k)
	if SYS.has(ks): return ks
	var alias := {"atreus": "atreusfwl", "hesperus": "hesperusii"}
	return alias[ks] if alias.has(ks) and SYS.has(alias[ks]) else ""

static func sys_name(k: String) -> String:
	load_data(); return SYS[k]["n"] if SYS.has(k) else k

static func hyp(a: String, b: String) -> float:
	var p: Dictionary = SYS[a]; var q: Dictionary = SYS[b]
	return Vector2(p["x"], p["y"]).distance_to(Vector2(q["x"], q["y"]))

static func fac_name(code: String) -> String:
	load_data(); return FAC[code]["n"] if FAC.has(code) else (UIK.T("Sin dueño", "Unclaimed", "Herrenlos") if code == "" else code)

static func fac_color(code: String) -> Color:
	load_data(); return FAC[code]["c"] if FAC.has(code) else Color("6b7680")

static func emp_of(code: String) -> String:
	return EMPN.get(code, "Cliente independiente")

static func pop_fmt(p: float) -> String:
	if p >= 1e9: return ("%.1f" % (p / 1e9)).replace(".", ",") + UIK.T(" mil millones", " billion", " Mrd.")
	if p >= 1e6: return U.fmt(roundf(p / 1e6)) + UIK.T(" millones", " million", " Mio.")
	if p >= 1e3: return U.fmt(roundf(p / 1e3)) + UIK.T(" mil", " thousand", " Tsd.")
	return str(int(p)) if p > 0 else UIK.T("sin población", "uninhabited", "unbewohnt")

# ---------- viaje (stub de 13-universo.js) ----------
static func sp_idx(sp: String) -> float:
	if sp.length() < 2 or not SPL.has(sp[0]): return 42.0
	var num := ""
	for i in range(1, sp.length()):
		if sp[i] in "0123456789.": num += sp[i]
		else: break
	return SPL[sp[0]] * 10.0 + (float(num) if num != "" else 0.0)

static func _interp(P: Array, x: float, lg: bool) -> float:
	if x <= P[0][0]: return float(P[0][1])
	for i in range(1, P.size()):
		if x <= P[i][0]:
			var a: Array = P[i - 1]; var b: Array = P[i]; var t: float = (x - a[0]) / float(b[0] - a[0])
			return exp(log(a[1]) + (log(b[1]) - log(a[1])) * t) if lg else float(a[1]) + (float(b[1]) - float(a[1])) * t
	var L: Array = P[P.size() - 1]; var K: Array = P[P.size() - 2]; var d: float = minf(x, 70.0) - L[0]
	return L[1] * exp(((log(L[1]) - log(K[1])) / (L[0] - K[0])) * d) if lg else L[1] + ((L[1] - K[1]) / (L[0] - K[0])) * d

static func tr_of(id: String) -> float:
	return _interp(TRPT, sp_idx(SYS[id]["sp"]), true)

static func rc_of(id: String) -> int:
	return int(roundf(_interp(RCPT, sp_idx(SYS[id]["sp"]), false)))

static func charge_days(id: String, s: Dictionary = {}) -> float:
	return 1.0 if st_bits(id, s) > 0 else rc_of(id) / 24.0

static func _build_adj() -> void:
	if not _adj.is_empty(): return
	load_data()
	var g := {}
	for i in SYSK.size():
		var q: Dictionary = SYS[SYSK[i]]; var key := Vector2i(floori(q["x"] / 30.0), floori(q["y"] / 30.0))
		if not g.has(key): g[key] = []
		g[key].append(i)
	_adj.resize(SYSK.size())
	for i in SYSK.size():
		var q: Dictionary = SYS[SYSK[i]]; var gx := floori(q["x"] / 30.0); var gy := floori(q["y"] / 30.0)
		var lst: Array = []
		for a in range(-1, 2):
			for b in range(-1, 2):
				var l: Array = g.get(Vector2i(gx + a, gy + b), [])
				for j in l:
					if j == i: continue
					var o: Dictionary = SYS[SYSK[j]]
					var d := Vector2(o["x"] - q["x"], o["y"] - q["y"]).length()
					if d <= 30.0: lst.append([j, d])
		_adj[i] = lst

static func route_idx(a: String, b: String, s: Dictionary) -> Array:
	_build_adj()
	var n := SYSK.size(); var ia: int = SYS[a]["i"]; var ib: int = SYS[b]["i"]
	var dist := PackedFloat64Array(); dist.resize(n); dist.fill(INF)
	var prev := PackedInt32Array(); prev.resize(n); prev.fill(-1)
	dist[ia] = 0.0
	var heap: Array = [[0.0, ia]]
	while not heap.is_empty():
		var bi := 0
		# cola con extracción lineal acotada: se mantiene pequeña porque el grafo es ralo
		for k in range(1, heap.size()):
			if heap[k][0] < heap[bi][0]: bi = k
		var cur: Array = heap[bi]; heap.remove_at(bi)
		var d: float = cur[0]; var i: int = cur[1]
		if d > dist[i]: continue
		if i == ib: break
		for e in _adj[i]:
			var j: int = e[0]; var w: float = d + 0.5 + e[1] / 100.0 + charge_days(SYSK[j], s)
			if w < dist[j]: dist[j] = w; prev[j] = i; heap.append([w, j])
	if dist[ib] == INF: return []
	var path: Array = []; var c := ib
	while c != -1: path.append(c); c = prev[c]
	path.reverse()
	return path

static func fleet_keys(s: Dictionary) -> Array:
	return [s.get("ds", "LEO")] + s.get("fleet", [])

static func fleet_bays(s: Dictionary = {}) -> int:
	if s.is_empty(): s = GameState.s
	var n := 0
	for k in fleet_keys(s): n += int(GameData.dropships.get(k, {}).get("bays", 0))
	return n

## Equivale a planTrip(a,b,via): {D, straight, jumps, hops, stops, out, inn, days, fee, fuel, cost, via} o {} si no hay ruta.
static func plan_trip(a: String, b: String, via: Array = [], s: Dictionary = {}) -> Dictionary:
	if s.is_empty(): s = GameState.s
	load_data()
	if not SYS.has(a) or not SYS.has(b): return {}
	var ck := "%s|%s|%s|%d|%s|%d" % [a, b, ",".join(via), ei(s), ",".join(fleet_keys(s)), 1 if s.get("js") else 0]
	if _pc.has(ck): return _pc[ck]
	var P: Dictionary = {}
	if a != b or not via.is_empty():
		var hops: Array = [a]; var pts: Array = [a] + via + [b]; var ok := true
		for q in range(1, pts.size()):
			if pts[q - 1] == pts[q]: continue
			var pa := route_idx(pts[q - 1], pts[q], s)
			if pa.is_empty(): ok = false; break
			for i in range(1, pa.size()): hops.append(SYSK[pa[i]])
		if ok and hops.size() > 1:
			var D := 0.0
			for i in range(1, hops.size()): D += hyp(hops[i - 1], hops[i])
			var jumps := hops.size() - 1
			var fk := fleet_keys(s); var gF := 99.0; var tt := 0.0
			for k in fk:
				var dd: Dictionary = GameData.dropships.get(k, {"g": 2, "t": 2000}); gF = minf(gF, float(dd["g"])); tt += float(dd["t"])
			var out := tr_of(a) / sqrt(gF); var inn := tr_of(b) / sqrt(gF)
			var stops: Array = []; var sm := 0.0
			for i in range(1, hops.size() - 1): var cd := charge_days(hops[i], s); stops.append(cd); sm += cd
			var days := int(ceil(out + inn + sm + (0 if s.get("js") else 2)))
			var fee := 0 if s.get("js") else int(roundf(jumps * (25000 + 1500 * D / jumps))) * fk.size()
			var fuel := int(roundf((out + inn) * tt * 3))
			P = {"D": D, "straight": hyp(a, b), "jumps": jumps, "hops": hops, "stops": stops, "out": out, "inn": inn, "days": days, "fee": fee, "fuel": fuel, "cost": fee + fuel, "via": via}
	if _pc.size() > 400: _pc.clear()
	_pc[ck] = P
	return P

## adelanto del contratante del transporte (trAdv)
static func tr_adv(dest: String, P: Dictionary, s: Dictionary = {}) -> int:
	if s.is_empty(): s = GameState.s
	for c in s.get("contracts", []):
		if c.get("id") == s.get("active") and c.get("sys") == dest and not c.get("paid", false) and float(c.get("trans", 0)) > 0 and not P.is_empty():
			return int(roundf(P["cost"] * float(c["trans"]) / 100.0))
	return 0

## Viaje: STUB. world.travel hará encuentros, piratas, días y eventos. Devuelve la lista de eventos para el diario de viaje.
static func travel(dest: String, ids: Array, s: Dictionary = {}) -> Array:
	if s.is_empty(): s = GameState.s
	var P := plan_trip(s["loc"], dest, [], s)
	if P.is_empty(): return []
	s["cb"] = int(s["cb"]) - maxi(0, int(P["cost"]) - tr_adv(dest, P, s))
	s["day"] = int(s["day"]) + int(P["days"])
	s["loc"] = dest
	for m in s.get("mechs", []):
		if m["id"] in ids: m["sys"] = dest
	GameState.s = s
	GameState.jlog("%s · %s" % [date_str(s), UIK.T("Llegas a %s tras %d saltos." % [sys_name(dest), P["jumps"]], "You arrive at %s after %d jumps." % [sys_name(dest), P["jumps"]], "Du erreichst %s nach %d Sprüngen." % [sys_name(dest), P["jumps"]])])
	Hooks.emit("world:traveled", [dest, ids])
	return [{"title": UIK.T("Travesía tranquila", "Uneventful crossing", "Ruhige Überfahrt"), "text": UIK.T("%d saltos, %d días de viaje. Sin incidentes." % [P["jumps"], P["days"]], "%d jumps, %d days in transit. No incidents." % [P["jumps"], P["days"]], "%d Sprünge, %d Tage unterwegs. Keine Zwischenfälle." % [P["jumps"], P["days"]])}]

# ---------- guerras y época ----------
static func month_idx(ym: int) -> int:
	return (ym / 100) * 12 + (ym % 100)

static func is_clan(c: String) -> bool:
	return c in CLANCODES

## ¿Hay un frente en este sistema cerca de la fecha K? Devuelve {} o {prev,nw,ym,dm,clan}
static func war_of(id: String, K: int) -> Dictionary:
	load_data()
	var q: Dictionary = SYS[id]; var ev: Array = q["ev"]
	if ev.is_empty(): return {}
	var km := month_idx(K); var prev: String = q["a0"]; var i := 0
	while i < ev.size():
		var ym := int(ev[i]); var nw: String = "" if int(ev[i + 1]) < 0 else FCODE[int(ev[i + 1])]; var dm := month_idx(ym) - km
		if dm >= -5 and dm <= 3 and prev != "" and nw != "" and prev != nw:
			var pc := is_clan(prev); var nc := is_clan(nw); var np: String = NATION.get(prev, ""); var nn: String = NATION.get(nw, "")
			if pc or nc or (np != "" and nn != "" and np != nn):
				return {"prev": prev, "nw": nw, "ym": ym, "dm": dm, "clan": (prev if pc else (nw if nc else ""))}
		prev = nw
		i += 2
	return {}

static func war_name(K: int) -> String:
	if K >= 302808 and K < 303001: return UIK.T("Cuarta Guerra de Sucesión", "Fourth Succession War", "Vierter Nachfolgekrieg")
	if K >= 303900 and K < 304002: return UIK.T("Guerra de 3039", "War of 3039", "Krieg von 3039")
	if K >= 304908 and K < 305905: return UIK.T("Invasión Clan", "Clan Invasion", "Clan-Invasion")
	if K >= 305905 and K < 306101: return "Operación Bulldog"
	return ""

static func era_name(K: int) -> String:
	if K < 302808: return UIK.T("Paz armada tras la Tercera Guerra de Sucesión", "Armed peace after the Third Succession War", "Bewaffneter Frieden nach dem Dritten Nachfolgekrieg")
	if K < 303001: return UIK.T("Cuarta Guerra de Sucesión", "Fourth Succession War", "Vierter Nachfolgekrieg")
	if K < 303900: return UIK.T("Años de reconstrucción", "Years of rebuilding", "Jahre des Wiederaufbaus")
	if K < 304002: return UIK.T("Guerra de 3039", "War of 3039", "Krieg von 3039")
	if K < 304908: return UIK.T("Mancomunidad Federada: década de paz", "Federated Commonwealth: decade of peace", "Föderiertes Commonwealth: Jahrzehnt des Friedens")
	if K < 305206: return UIK.T("Invasión Clan (Operación Revival)", "Clan Invasion (Operation Revival)", "Clan-Invasion (Operation Revival)")
	if K < 305905: return UIK.T("Tregua de Tukayyid", "Truce of Tukayyid", "Waffenstillstand von Tukayyid")
	if K < 306101: return "Operación Bulldog"
	return UIK.T("Después de la invasión", "After the invasion", "Nach der Invasion")

## Cronología: [{k, t:[es,en,de], b:[es,en,de], yr}] hasta la fecha actual. STUB: world.chronicle() proporcionará el resto.
static func chronicle(s: Dictionary = {}) -> Array:
	var K := dkey(s)
	var all := [
		{"k": 302808, "t": ["Boda de Hanse Davion y Melissa Steiner", "Wedding of Hanse Davion and Melissa Steiner", "Hochzeit von Hanse Davion und Melissa Steiner"], "b": ["Comienza la Cuarta Guerra de Sucesión: la Federación de Soles y la Mancomunidad Lirana atacan Capela y Draconis.", "The Fourth Succession War begins: the Federated Suns and Lyran Commonwealth attack Capella and Draconis.", "Der Vierte Nachfolgekrieg beginnt: Föderierte Sonnen und Lyranisches Commonwealth greifen Capella und Draconis an."]},
		{"k": 303001, "t": ["Termina la Cuarta Guerra de Sucesión", "The Fourth Succession War ends", "Der Vierte Nachfolgekrieg endet"], "b": ["Cese de hostilidades en enero de 3030. Los Dragones de Wolf reciben Outreach.", "Hostilities cease in January 3030. Wolf's Dragoons receive Outreach.", "Ende der Feindseligkeiten im Januar 3030. Wolfs Dragoner erhalten Outreach."]},
		{"k": 303203, "t": ["Outreach abre su sala de contratación", "Outreach opens its hiring hall", "Outreach eröffnet seine Vertragshalle"], "b": ["El centro del negocio mercenario empieza a pasar de Galatea a Outreach.", "The center of the mercenary trade begins to shift from Galatea to Outreach.", "Das Zentrum des Söldnergeschäfts verlagert sich von Galatea nach Outreach."]},
		{"k": 303907, "t": ["Guerra de 3039", "War of 3039", "Krieg von 3039"], "b": ["La Mancomunidad Federada ataca el Condominio de Draconis.", "The Federated Commonwealth attacks the Draconis Combine.", "Das Föderierte Commonwealth greift das Draconis-Kombinat an."]},
		{"k": 304908, "t": ["Aparecen los Clanes", "The Clans appear", "Die Clans erscheinen"], "b": ["En agosto de 3049 los Clanes arrasan reinos de la Periferia, a las puertas de la Esfera Interior.", "In August 3049 the Clans overrun Periphery realms at the gates of the Inner Sphere.", "Im August 3049 überrennen die Clans Reiche der Peripherie vor den Toren der Inneren Sphäre."]},
		{"k": 305205, "t": ["Batalla de Tukayyid", "Battle of Tukayyid", "Schlacht von Tukayyid"], "b": ["Victoria de ComStar: la Tregua de Tukayyid frena a los Clanes quince años.", "ComStar wins: the Truce of Tukayyid halts the Clans for fifteen years.", "ComStar siegt: der Waffenstillstand von Tukayyid stoppt die Clans für fünfzehn Jahre."]},
		{"k": 305207, "t": ["La Junta de Mercenarios se disuelve", "The Mercenary Review Board is dissolved", "Das Söldner-Prüfgremium wird aufgelöst"], "b": ["Nace la Comisión de Revisión y Fianza (MRBC), con sede en Outreach.", "The Mercenary Review and Bonding Commission (MRBC) is born, based on Outreach.", "Die Söldner-Prüf- und Kautionskommission (MRBC) entsteht mit Sitz auf Outreach."]},
	]
	var out: Array = []
	for e in all: if e["k"] <= K: out.append(e)
	out.reverse()
	return out

# ---------- Junta de Revisión (MRB) ----------
static func mrb_name(s: Dictionary = {}) -> String:
	return UIK.T("Comisión de Revisión y Fianza (MRBC)", "Mercenary Review and Bonding Commission (MRBC)", "Söldner-Prüf- und Kautionskommission (MRBC)") if dkey(s) >= 305207 else UIK.T("Junta de Revisión de Mercenarios (MRB)", "Mercenary Review Board (MRB)", "Söldner-Prüfgremium (MRB)")

static func exp_names() -> Array:
	return [UIK.T("Novato", "Green", "Neuling"), UIK.T("Regular", "Regular", "Regulär"), UIK.T("Veterano", "Veteran", "Veteran"), UIK.T("Élite", "Elite", "Elite")]

static func rel_letter(r: float) -> String:
	return "A" if r >= 85 else ("B" if r >= 70 else ("C" if r >= 50 else ("D" if r >= 30 else "F")))

static func exp_level(s: Dictionary = {}) -> int:
	if s.is_empty(): s = GameState.s
	var w: Array = s.get("warriors", [])
	if w.is_empty(): return 0
	var t := 0.0
	for x in w: t += (float(x.get("g", 4)) + float(x.get("p", 5))) / 2.0
	var m := t / w.size()
	return 0 if m >= 5.5 else (1 if m >= 4.5 else (2 if m >= 3.5 else 3))
