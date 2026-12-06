class_name AirSupport
extends RefCounted
## Apoyo aéreo en combate terrestre (traducción de src/js/ui/39-apoyo-aereo.js): cazas del hangar (GameState.s.aero) que hacen hasta
## 2 pasadas de ataque durante la misión. Sin interfaz: la UI/controlador solo llama a estas funciones.
##   AirSupport.toggle_deploy(id)      elige/descarta caza para la próxima misión (hasta AIRMAX)  (equivale a ACT.depair / DEPA)
##   AirSupport.setup(b, aero_entries)  prepara b.air con los cazas (equivale al wrapper de startBattle); Hooks "battle:started" lo hace solo
##   AirSupport.strip(b, h, dir)       los hexágonos que cubre una pasada sobre `h` con dirección de vuelo 0-5 (vista previa)
##   AirSupport.strike(b, fid, h, dir) ejecuta la pasada y devuelve {ok, lines, hexes, gone, kills}
##   AirSupport.after(b, lines)        pagos, pérdidas y desgaste al terminar la misión (Hooks "battle:air_after")
## Fórmulas y tiradas idénticas a la web (r2 = Rng.r2()).

const AIRMAX := 3
const ARROWS := ["↑", "↗", "↘", "↓", "↙", "↖"]
static var deployed: Array = []      ## DEPA: ids de S.aero elegidos para el despliegue

static func aft() -> Dictionary:
	return EcoData.tab("AFT")

static func air_cost(a: Dictionary) -> int:
	return int(aft()[a.key].t) * 300

## ¿puede esta unidad enemiga disparar al caza? (arma de misiles o de daño >= 5)
static func aa_cap(u: Dictionary) -> bool:
	if u.dead or not Battle.is_alive(u) or Battle.kind_of(u) == "inf": return false
	for p in u.d.get("wp", []):
		var w: Variant = RulesData.wpn.get(p[0])
		if w != null and (w.get("cl", 0) or w.dmg >= 5): return true
	return false

## cazas del hangar aptos para la salida
static func eligible() -> Array:
	var out: Array = []
	for a in GameState.s.get("aero", []):
		if Aero.flyable(a): out.append(a)
	return out

static func toggle_deploy(id: int) -> bool:
	if deployed.has(id):
		deployed.erase(id); return true
	if deployed.size() >= AIRMAX: return false
	for a in GameState.s.get("aero", []):
		if int(a.id) == id and Aero.flyable(a):
			deployed.append(id); return true
	return false

## ---------- montaje ----------
static func make_flyer(a: Dictionary) -> Dictionary:
	var d: Dictionary = aft()[a.key]
	var ar: Dictionary = RulesData.norm((a.st.ar if a.get("st") != null else d.ar).duplicate())
	return {"id": a.id, "a": a, "d": d, "pil": a.pil, "ar": ar, "si": int(a.st.si if a.get("st") != null else d.si), "passes": 0, "used": -1,
		"bombs": int(d.bb), "kills": 0, "w": int(a.pil.w), "gone": false, "fled": false, "pdead": false}

static func setup(b: Battle, entries: Array) -> void:
	b.air = []
	if b.quick: return
	for a in entries: b.air.append(make_flyer(a))
	if not b.air.is_empty():
		b.blog("[b]Apoyo aéreo disponible:[/b] %s." % ", ".join(b.air.map(func(f): return f.d.n)))

## Hook battle:started: toma los cazas elegidos en el despliegue (DEPA) y los vacía
static func on_started(b: Battle) -> void:
	var fl: Array = []
	for id in deployed:
		for a in GameState.s.get("aero", []):
			if int(a.id) == int(id) and Aero.flyable(a): fl.append(a)
	deployed = []
	setup(b, fl)

## ¿se puede ordenar una pasada a este caza ahora?
static func can_strike(b: Battle, f: Dictionary) -> bool:
	return b.phase == "fire" and not f.gone and not f.fled and f.used != b.turn

static func status_text(b: Battle, f: Dictionary) -> String:
	if f.gone: return "Derribado"
	if f.fled: return "Repostando"
	if f.used == b.turn: return "Ya ha atacado este turno"
	return ""

static func integrity(f: Dictionary) -> int:
	return maxi(0, roundi(float(f.si) / float(f.d.si) * 100.0))

## ---------- pasada ----------
static func hit(f: Dictionary, dmg: int) -> void:
	var rem := dmg
	for k in ["N", "L", "R", "A"]:
		var t := mini(int(f.ar[k]), rem)
		f.ar[k] = int(f.ar[k]) - t
		rem -= t
		if rem == 0: break
	if rem > 0:
		f.si = int(f.si) - ceili(rem / 5.0)
		if Rng.r2() >= 11: f.w = mini(5, int(f.w) + 1)
	if f.si <= 0: f.gone = true

## la pasada cubre el hexágono objetivo y los dos contiguos según la dirección de vuelo (0-5)
static func strip(b: Battle, h: Dictionary, dir: int) -> Array:
	var D: Vector2i = Hex.DIRS[((dir % 6) + 6) % 6]
	var out: Array = []
	for x in [{"q": h.q - D.x, "r": h.r - D.y}, {"q": h.q, "r": h.r}, {"q": h.q + D.x, "r": h.r + D.y}]:
		if HexRules.in_map(b.map, x.q, x.r): out.append(x)
	return out

static func find_flyer(b: Battle, fid: Variant) -> Variant:
	for f in b.air:
		if f.id == fid: return f
	return null

## Ejecuta la pasada de ataque de `fid` sobre el hexágono h. Devuelve {ok, lines (BBCode), hexes (marcados), gone, kills}
static func strike(b: Battle, fid: Variant, h: Dictionary, dir: int) -> Dictionary:
	var f: Variant = find_flyer(b, fid)
	if f == null or not HexRules.in_map(b.map, h.q, h.r): return {"ok": false, "lines": [], "hexes": [], "gone": false, "kills": 0}
	var L: Array = []
	var me: String = f.d.n
	var cen := {"q": h.q, "r": h.r}
	var hexes := strip(b, h, dir)
	var fx: Array = hexes.duplicate()
	L.append("[b]%s[/b] inicia la pasada sobre el objetivo." % me)
	## fuego antiaéreo
	var aa: Array = b.units.filter(func(u): return u.side == "e" and aa_cap(u) and HexRules.hdist(u, cen) <= 6).slice(0, 4)
	for u in aa:
		var roll := Rng.r2()
		var ok := roll >= 8
		L.append("%s abre fuego antiaéreo %s" % [u.d.n, "e impacta." if ok else "y falla."])
		if ok: hit(f, 5)
	if f.gone:
		L.append(BattleCore.b_bad("El %s es derribado antes de atacar." % me))
	else:
		var g: int = int(f.pil.g)
		var wk: Array = []
		for w in f.d.wp:
			if w[1] == "N": wk.append(int(Aero.wd(w[0], 1).dmg))
		var tot := 0
		for x in wk: tot += x
		var need := g + 4
		var bneed := g + 2
		var before := {}
		for u in b.units:
			if not Battle.is_alive(u): before[u.id] = true
		var hurt := func(t: Dictionary, d: int, tag: String) -> void:
			var rem := d; var n := 0
			var sd := b.side_of({"q": t.q, "r": t.r + 3}, t)
			while rem > 0:
				var c := mini(5, rem)
				b.hit_at(t, sd, c, true)
				rem -= c; n += c
			if t.side == "p": L.append(BattleCore.b_bad("¡Fuego amigo!"))
			L.append("%s: %s recibe %d puntos de daño." % [tag, t.d.n if t.has("d") else "Edificio", n])
		for hx in hexes:
			var t: Variant = b.unit_at(hx.q, hx.r)
			if t == null: continue
			var roll := Rng.r2()
			if roll >= need: hurt.call(t, tot, "Ametrallado")
			else: L.append("Ametrallado: %s esquiva la pasada." % t.d.n)
		var nb := mini(2, int(f.bombs))
		for i in nb:
			f.bombs = int(f.bombs) - 1
			var roll2 := Rng.r2()
			var tx := cen; var sc := false
			if roll2 < bneed:
				sc = true
				var dd: Vector2i = Rng.pick(Hex.DIRS)
				tx = {"q": h.q + dd.x, "r": h.r + dd.y}
				L.append("Bomba: se desvía a un hexágono vecino.")
			if not HexRules.in_map(b.map, tx.q, tx.r):
				if not sc: L.append("Bomba: cae en un hexágono vacío.")
				continue
			var t2: Variant = b.unit_at(tx.q, tx.r)
			var bt: Variant = RulesData.bld.get(b.map.t.get(HexRules.hk(tx.q, tx.r), ""))
			if t2 != null: hurt.call(t2, 10, "Bomba")
			elif bt != null:
				var px := b.bproxy("b:" + HexRules.hk(tx.q, tx.r))
				b.hit_at(px, "front", 10, true)
				L.append("Bomba: impacta en un edificio.")
			elif not sc: L.append("Bomba: cae en un hexágono vacío.")
			fx.append(tx)
		for u in b.units:
			if u.side == "e" and not Battle.is_alive(u) and not before.has(u.id):
				f.kills = int(f.kills) + 1
				L.append("Baja enemiga: %s." % u.d.n)
	f.used = b.turn; f.passes = int(f.passes) + 1
	if not f.gone and f.passes >= 2:
		f.fled = true
		L.append("%s regresa a repostar." % me)
	if f.gone: L.append(BattleCore.b_bad("El %s es derribado." % me))
	L.append("Integridad del caza: %d %%." % integrity(f))
	b.blog("Apoyo aéreo: %s ataca (%d bajas acumuladas)." % [me, f.kills])
	return {"ok": true, "lines": L, "hexes": fx, "gone": f.gone, "kills": f.kills, "fighter": f}

## Hook battle:air_after (equivale a airAfter(lines)): pagos, pérdidas, desgaste y experiencia al terminar la misión
static func after(b: Battle, lines: Array) -> void:
	if b == null or b.air.is_empty(): return
	var S: Dictionary = GameState.s
	var cost := 0
	var hangar: Array = S.get("aero", [])
	for f in b.air:
		var a: Variant = null
		for z in hangar:
			if int(z.id) == int(f.id): a = z
		if a == null: continue
		cost += air_cost(a)
		if f.gone:
			if Rng.r2() >= 6:
				var p: Dictionary = a.pil
				p.w = mini(2, int(f.w) + 1); p.k = int(p.get("k", 0)) + int(f.kills)
				var pool: Array = S.get("apool", [])
				pool.append(p); S["apool"] = pool
				lines.append(BattleCore.b_bad("Se pierde el %s" % f.d.n) + "; %s se eyecta y sobrevive." % p.name)
			else:
				lines.append(BattleCore.b_bad("%s muere y se pierde el %s." % [a.pil.name, f.d.n]))
			S["aero"] = S.aero.filter(func(z): return not is_same(z, a))
			hangar = S.aero
		else:
			var o: Dictionary = a.st if a.get("st") != null else {}
			a["st"] = {"ar": f.ar.duplicate(), "si": f.si, "eng": o.get("eng", 0), "fc": o.get("fc", 0), "av": o.get("av", 0), "wk": o.get("wk", []), "am": o.get("am", [])}
			a["m"] = int(a.get("m", 0)) + 1
			var p2: Dictionary = a.pil
			p2["m"] = int(p2.get("m", 0)) + 1; p2["k"] = int(p2.get("k", 0)) + int(f.kills); p2["w"] = f.w
			lines.append("%s: %d bajas y estado %d %%." % [f.d.n, f.kills, roundi(Aero.cond(a) * 100.0)])
	if cost > 0:
		S["cb"] = int(S.get("cb", 0)) - cost
		lines.append("Coste de las salidas aéreas: %s C." % U.fmt(cost))
