class_name Company
extends RefCounted
## Compañía: personajes (caminos de vida y habilidades), funciones, mercado de mechs, contratos, calendario y nómina,
## y la lógica de compraventa del hub. Traducción de core/14-mechwarrior-rpg.js, core/14b-pruebas.js y de las acciones de ui/20-hub.js / ui/22 / ui/26.
## Todo opera sobre GameState.s. Las acciones devuelven {ok,msg,...}; los toasts de la web salen por Hooks "toast".

static func tab(n: String): return EcoData.tab(n)

# ---------------------------------------------------------------- personajes (RPG)
static func rpg_blank() -> Dictionary:
	return {"at": {"BOD": 5, "DEX": 5, "RFL": 5, "INT": 5, "WIL": 5, "CHA": 5, "EDG": 6}, "sk": {}, "tr": [], "life": []}

static func rpg_path(c: Dictionary, path: Dictionary, label: String) -> void:
	for k in path.get("at", {}): c.at[k] = Eco.cl(c.at[k] + path.at[k], 2, 10)
	for k in path.get("sk", {}): c.sk[k] = c.sk.get(k, 0) + path.sk[k]
	if path.has("tr") and not c.tr.has(path.tr): c.tr.append(path.tr)
	c.life.append(label + ": " + path.n)

static func rpg_event(c: Dictionary, roll: int, sk_key: String) -> void:
	var e: Dictionary = tab("EVT")[str(roll)]
	for k in e.get("at", {}): c.at[k] = Eco.cl(c.at[k] + e.at[k], 2, 10)
	if e.has("tr") and not c.tr.has(e.tr): c.tr.append(e.tr)
	if e.has("sk"): c.sk[sk_key] = c.sk.get(sk_key, 0) + 1
	c.life.append("Suceso (%d): %s%s" % [roll, e.t, (" (+1 %s)" % tab("SKL")[sk_key][0]) if e.has("sk") else ""])

static func edge_max(w: Dictionary) -> int:
	return int(ceil(float(w.at.EDG) / 3.0))

static func rpg_derive(c: Dictionary, npc: bool) -> Dictionary:
	var gl: int = mini(5, int(c.sk.get("gun", 0)))
	var pl: int = mini(5, int(c.sk.get("pil", 0)))
	c.sk.erase("gun"); c.sk.erase("pil")
	c.g = Eco.cl(7 - gl, 3 if npc else 2, 6)
	c.p = Eco.cl(8 - pl, 4 if npc else 3, 6)
	c.xp = 0; c.w = 0; c.k = 0; c.m = 0
	c.edge = edge_max(c)
	return c

static func skeys() -> Array:
	var r := []
	for k in tab("SKL"):
		if k != "gun" and k != "pil": r.append(k)
	return r

static func rpg_gen(npc := true) -> Dictionary:
	var c := rpg_blank()
	for st in tab("STAGES"):
		var path: Dictionary = Rng.pick(tab("PATHS")[st[0]])
		rpg_path(c, path, st[1])
		var roll: int = Rng.r2()
		rpg_event(c, roll, Rng.pick(skeys()))
	c.name = str(Rng.pick(tab("FIRST"))) + " " + str(Rng.pick(tab("LAST")))
	c.id = Eco.new_id()
	return rpg_derive(c, npc)

static func skill_level(w: Dictionary, k: String) -> int:
	if k == "gun": return Eco.cl(7 - int(w.g), 0, 7)
	if k == "pil": return Eco.cl(8 - int(w.p), 0, 7)
	return int(w.get("sk", {}).get(k, 0))

static func attr_bonus(w: Dictionary, a: String) -> int:
	var v = w.get("at", {}).get(a, 5)
	return int(floor((float(v) - 5.0) / 2.0))

static func trait_mod(w: Dictionary, k: String) -> int:
	var t := 0
	var T: Dictionary = tab("TRAITS")
	for x in w.get("tr", []):
		if T.has(x): t += int(T[x].mod.get(k, 0))
	return t

static func rpg_check(w: Dictionary, sk: String, diff = 0) -> Dictionary:
	var a: String = tab("SKL")[sk][1]
	var L := skill_level(w, sk); var ab := attr_bonus(w, a); var tm := trait_mod(w, sk)
	var md := L + ab + tm
	var tn: int = 8 + int(diff if diff != null else 0)
	var need: int = Eco.cl(tn - md, 2, 13)
	return {"sk": sk, "tn": tn, "mod": md, "need": need, "p": U.p2(need),
		"parts": "nivel %d%s%s" % [L, (", %s%d %s" % ["+" if ab > 0 else "", ab, a]) if ab != 0 else "", (", rasgos %s%d" % ["+" if tm > 0 else "", tm]) if tm != 0 else ""]}

static func rpg_roll(w: Dictionary, c: Dictionary) -> Dictionary:
	var roll: int = Rng.r2()
	var dice: Array = Rng.last_dice.duplicate()
	return {"k": "rpg", "n": w.name, "skill": tab("SKL")[c.sk][0], "tn": c.tn, "mod": c.mod, "need": c.need, "dice": dice, "roll": roll, "ok": roll >= c.need}

# ---------------------------------------------------------------- funciones en la compañía
static func pc_w():
	for w in GameState.s.get("warriors", []):
		if Eco.b(w.get("pc")): return w
	return null

static func mech_name(m: Dictionary) -> String:
	return EcoRules.mech_name(m)

static func pc_mech():
	var w = pc_w()
	if w == null: return null
	for m in GameState.s.mechs:
		if m.get("pilot") == w.id: return m
	return null

static func warrior_by_id(id):
	for w in GameState.s.get("warriors", []):
		if w.id == id: return w
	return null

static func ensure_pc() -> void:
	var S := GameState.s
	if not S.has("warriors") or S.warriors.is_empty(): return
	var w = pc_w()
	if w == null:
		var m = null
		for x in S.mechs:
			if Eco.b(x.get("pilot")) and warrior_by_id(x.pilot) != null: m = x; break
		w = warrior_by_id(m.pilot) if m != null else S.warriors[0]
		if w == null: return
		w["pc"] = true
	S.pcId = w.id
	var has_mech := false
	for m in S.mechs:
		if m.get("pilot") == w.id: has_mech = true; break
	if not has_mech:
		for f in S.mechs:
			if not Eco.b(f.get("pilot")) and f.get("sys") == S.get("loc"):
				f.pilot = w.id
				jlog("%s toma el mando de %s." % [w.name, mech_name(f)])
				break
	if not S.has("roles") or S.roles == null: S["roles"] = {}
	S.roles["cmd"] = w.id

static func role_w(r: String):
	var id = (GameState.s.get("roles", {}) if GameState.s.get("roles") != null else {}).get(r)
	for x in GameState.s.get("warriors", []):
		if x.id == id: return x
	return null

static func role_lvl(r: String, k: String) -> int:
	var S := GameState.s
	if not S.has("warriors"): return 0
	var w = role_w(r)
	return skill_level(w, k) if w != null else 0

static func auto_roles(force := false, cmd_id = null) -> void:
	var S := GameState.s
	if not S.has("roles") or S.roles == null: S["roles"] = {}
	for rr in tab("ROLES"):
		var r: String = rr[0]; var k: String = rr[2]
		var cur = null
		for x in S.warriors:
			if x.id == S.roles.get(r): cur = x; break
		if cur != null and not force: continue
		if r == "cmd" and (Eco.b(S.get("pcId")) or cmd_id != null):
			S.roles[r] = S.pcId if Eco.b(S.get("pcId")) else cmd_id
			continue
		var best = null
		for w in S.warriors:
			var l: int = skill_level(w, k) + attr_bonus(w, tab("SKL")[k][1])
			if best == null or l > best.l: best = {"w": w, "l": l}
		S.roles[r] = best.w.id if best != null else null

static func init_bonus() -> int:
	var w = role_w("cmd")
	var B = GameState.battle
	var t := 0
	if w != null: t = (1 if skill_level(w, "ldr") >= 3 else 0) + (1 if skill_level(w, "tac") >= 4 else 0)
	if B != null and int(B.get("turn", 0)) == 1: t += int(B.get("prepInit", 0))
	return t

static func nav_factor() -> float:
	return 1.0 - 0.05 * mini(6, role_lvl("nav", "spc"))

static func tech_disc() -> float:
	return 1.0 - 0.03 * role_lvl("tec", "tec")

static func med_lvl() -> int:
	return role_lvl("med", "med")

static func recruit_cost(w: Dictionary) -> int:
	var skt := 0
	for v in w.get("sk", {}).values(): skt += int(v)
	return Eco.jround((8000.0 * (12 - int(w.g) - int(w.p)) + 10000 + 1500.0 * skt) * (0.6 if Eco.b(w.get("disc")) else 1.0))

# ---------------------------------------------------------------- calendario y registro
static func date_str() -> String:
	var S := GameState.s
	var d: int = int(S.get("day", 0))
	return "%d/%d/%d" % [1 + d % 30, 1 + (d / 360) % 12, int(S.get("era", 3025)) + d / 360]

static func jlog(m: String) -> void:
	var S := GameState.s
	if not S.has("log"): S["log"] = []
	S.log.push_front("%s · %s" % [date_str(), m])
	if S.log.size() > 60: S.log.resize(60)

static func mk_warrior() -> Dictionary:
	return rpg_gen(true)

static func mk_mech(key: String, used := false) -> Dictionary:
	var st := EcoRules.fresh_state(key)
	if used:
		for l in EcoRules.LOCS:
			var f: float = 0.5 + Eco.rf() * 0.4
			st.ar[l] = Eco.jround(st.ar[l] * f)
			if st.ar.has(l + "r"): st.ar[l + "r"] = Eco.jround(st.ar[l + "r"] * f)
		if Eco.rf() < 0.5:
			var d: Dictionary = GameData.mechs[key]
			var i: int = Rng.rnd(d.wp.size())
			var loc: String = d.wp[i][1]
			var L: Array = EcoRules.layout(key)[loc]
			var s := -1
			for j in L.size():
				if L[j].t == "w" and L[j].i == i: s = j; break
			if s >= 0: st.crit[loc] = [s]
	return {"id": Eco.new_id(), "key": key, "pilot": null, "sys": GameState.s.get("loc"), "st": st}

static func start_campaign(pk, name := "", custom = null, era := "3025", cmdr = null) -> Dictionary:
	## startCampaign: crea GameState.s. custom = {mechs:[claves], cb}. No hace save/show.
	var P: Dictionary = custom if custom != null else tab("PACKS")[pk]
	var E: String = "3050" if era == "3050" else "3025"
	var S := {"v": 2, "name": name if name != "" else "Los Lobos Grises", "era": E, "loc": "outreach" if E == "3050" else "galatea", "ds": "LEO" if P.mechs.size() <= 4 else "UNI", "js": null, "sel": null,
		"day": 0, "cb": int(P.cb), "rep": 40, "techs": 2, "nid": 0, "mechs": [], "warriors": [], "contracts": [], "active": null, "market": [], "recruits": [], "log": [], "mday": 0, "customs": [], "news": [],
		"specials": [], "tlk": null, "roles": {}, "cityDay": -1}
	GameState.s = S
	GameState.battle = null
	var i := 0
	for k in P.mechs:
		var m := mk_mech(k)
		var w: Dictionary
		if i == 0 and cmdr != null:
			w = cmdr; w.id = Eco.new_id()
		else:
			w = mk_warrior()
		S.warriors.append(w)
		m.pilot = w.id
		S.mechs.append(m)
		i += 1
	S.pcId = S.warriors[0].id
	S.warriors[0]["pc"] = true
	if cmdr != null and cmdr.has("call"): S.warriors[0]["call"] = cmdr.call
	auto_roles(true, S.pcId)
	S["mrb"] = {"rel": S.rep, "exp": EcoWorld.exp_level(), "rev": 0, "ok": 0, "bad": 0}
	S.tlk = GameState.dkey()
	gen_market()
	gen_contracts()
	jlog("Nace la compañía %s (año %s), con base en %s." % [S.name, E, EcoWorld.sys_name(S.loc)])
	Eco.save()
	return S

# ---------------------------------------------------------------- mercado de mechs
static func gen_market() -> void:
	var S := GameState.s
	S.mday = S.day
	var keys := []; var ckeys := []
	for k in GameData.mechs:
		var d: Dictionary = GameData.mechs[k]
		if Eco.b(d.get("custom")): continue
		if not Eco.b(d.get("clan")): keys.append(k)
		elif float(d.c) <= 12000000: ckeys.append(k)
	S.market = []
	for i in 6:
		var k: String
		if GameState.dkey() >= 305101 and Eco.rf() < 0.14: k = Rng.pick(ckeys)
		else: k = Rng.pick(keys)
		var used: bool = Eco.rf() < 0.5
		var m := mk_mech(k, used)
		var d: Dictionary = GameData.mechs[k]
		S.market.append({"m": m, "price": Eco.jround(float(d.c) * (0.65 if used else 1.15) * (1.5 if Eco.b(d.get("clan")) else 1.0))})
	S.recruits = [mk_warrior(), mk_warrior(), mk_warrior()]

static func comp_rating() -> int:
	var r := []
	for m in GameState.s.mechs: r.append(EcoRules.rating(m.key))
	r.sort_custom(func(a, b): return a > b)
	var t := 0
	for i in mini(4, r.size()): t += r[i]
	return t if t != 0 else 200

static func heavy_lance() -> bool:
	var t := []
	for m in GameState.s.get("mechs", []):
		t.append(float(GameData.mechs[m.key].t) if GameData.mechs.has(m.key) else 0.0)
	t.sort_custom(func(a, b): return a > b)
	return t.size() >= 4 and t[3] >= 70

static func mtype_ok(t: Dictionary) -> bool:
	if not t.has("req"): return true
	match t.req:
		"never": return false
		"heavy_lance": return heavy_lance()
	return true

static func mtype(id: String):
	for t in tab("MTYPES"):
		if t.id == id: return t
	return null

# ---------------------------------------------------------------- contratos
static func gen_contracts() -> void:
	if Hooks.first("company:gen_contracts"): return   ## integration: world/Contracts.gen_contracts (todas las capas de la web)
	var S := GameState.s
	var K: int = GameState.dkey()
	var km: int = EcoWorld.month_idx(K)
	S.contracts = []
	var ref: int = comp_rating()
	var EMPN: Dictionary = tab("EMPN")
	var pool := []
	for k in EcoWorld.sysk():
		if EcoWorld.inhab(k):
			var o = EcoWorld.own(k)
			if o != null and EMPN.has(o) and EcoWorld.pop(k) >= 2e6: pool.append(k)
	var used := {}
	var wars := []
	for id in EcoWorld.sysk():
		var w = EcoWorld.war_of(id, K)
		if w != null and EcoWorld.pop(id) > 0: wars.append({"id": id, "w": w})
	var DIFF: Array = tab("DIFF")
	var choose := func(list: Array) -> String:
		for t in 90:
			var k = Rng.pick(list)
			if used.has(k): continue
			var roll: bool = Eco.rf() < exp(-EcoWorld.hyp(S.loc, k) / 220.0)
			if roll or t > 80:
				used[k] = true
				return k
		return Rng.pick(list)
	var n_war: int = mini(wars.size(), 3 if Eco.rf() < 0.7 else 2)
	var mk := func(sys: String, w) -> Dictionary:
		var dfi: int = mini(3, Rng.rnd(4))
		var df: Dictionary = DIFF[dfi]
		var n: int = 1 + Rng.rnd(3)
		var urb: bool = Eco.rf() < EcoWorld.urb_p(sys)
		var types := []
		for i in n:
			var cand := []
			for t in tab("MTYPES"):
				if Eco.b(t.get("urban")) == urb and mtype_ok(t): cand.append(t)
			types.append(Rng.pick(cand).id)
		var own = EcoWorld.own(sys)
		var foe := "is"; var cl = null; var ctx := ""; var emp: String; var ef = "PIR"
		if w != null:
			if w.clan != null:
				foe = "clan"; cl = w.clan; ef = w.clan
				var isf = w.nw if EcoWorld.is_clan(w.prev) else w.prev
				emp = EcoWorld.emp_of(isf)
				var wn: String = EcoWorld.war_name(K)
				ctx = (wn if wn != "" else "Guerra Clan") + (": liberación frente al " if EcoWorld.is_clan(w.prev) else ": defensa frente al ") + EcoWorld.fac_name(cl)
			else:
				var att = w.nw; var def = w.prev
				var side = def if Eco.rf() < 0.5 else att
				emp = EcoWorld.emp_of(side)
				ef = def if side == att else att
				var wn2: String = EcoWorld.war_name(K)
				ctx = (wn2 if wn2 != "" else "Conflicto") + ": " + EcoWorld.fac_name(def) + " y " + EcoWorld.fac_name(att) + " se disputan el sistema"
		else:
			emp = EcoWorld.emp_of(own)
		var id: int = Eco.new_id()
		var salv: int = Rng.pick([20, 30, 40, 50, 60])
		var trans: int = Rng.pick([100, 100, 100, 100, 75, 75, 50])
		return {"id": id, "sys": sys, "emp": emp, "df": dfi, "types": types, "done": 0, "salv": salv, "foe": foe, "cl": cl, "ef": ef, "ctx": ctx, "trans": trans, "tv2": 1,
			"est": Eco.jround(ref * float(df.f) * 1200 * float(df.p) * EcoWorld.rep_mul() * (1.25 if foe == "clan" else 1.0) / 1000.0) * 1000}
	var picks: Array = Eco.shuffled(wars)
	for x in picks:
		if S.contracts.size() >= n_war: break
		if used.has(x.id): continue
		used[x.id] = true
		S.contracts.append(mk.call(x.id, x.w))
	while S.contracts.size() < 5:
		S.contracts.append(mk.call(choose.call(pool), null))
	var sp_keep := []
	for sp in S.get("specials", []):
		if km <= int(sp.exp): sp_keep.append(sp)
	S.specials = sp_keep
	for sp in S.specials:
		var present := false
		for x in S.contracts:
			if x.id == sp.id: present = true; break
		if not present and not Eco.b(sp.get("gone")): S.contracts.push_front(sp)

# ---------------------------------------------------------------- tiempo y nómina
static func monthly_cost() -> int:
	## coste mensual de nómina y mantenimiento (el que addDays descuenta cada 30 días)
	var S := GameState.s
	var car: bool = Eco.b(S.get("career")) and not Eco.b(S.career.get("indep"))
	var cost := 0.0
	if car:
		var nw := 0
		for w in S.warriors:
			if not Eco.b(w.get("loan")): nw += 1
		cost = nw * 1500 + maxi(0, int(S.techs) - 2) * 1000
		for m in S.mechs:
			if not Eco.b(m.get("loan")): cost += float(GameData.mechs[m.key].t) * 250
	else:
		cost = S.warriors.size() * 1500 + int(S.techs) * 1000
		for m in S.mechs: cost += float(GameData.mechs[m.key].t) * 250
		cost += Fleet.ship_monthly()
	cost += Support.monthly() + Aero.monthly() + Warships.monthly()
	return int(cost)

static func add_days(n: int) -> void:
	var S := GameState.s
	for i in n:
		S.day += 1
		Hooks.emit("tl:tick", [])
		if S.day % 7 == 0:
			for w in S.warriors:
				if w.w > 0: w.w -= 1
				if w.w > 1 and med_lvl() >= 3: w.w -= 1
			for a in S.get("aero", []):
				if a.get("pil") != null and a.pil.w > 0: a.pil.w -= 1
			for q in S.get("apool", []):
				if q.w > 0: q.w -= 1
		if S.day % 30 == 0:
			for w in S.warriors:
				if w.get("edge") == null: w.edge = edge_max(w)
				if w.edge < edge_max(w): w.edge += 1
				if w.get("tr", []).has("deuda"): S.cb -= 2000
			var car: bool = Eco.b(S.get("career")) and not Eco.b(S.career.get("indep"))
			var cost := monthly_cost()
			S.cb -= cost
			if car: Hooks.emit("career:pay", [])
			Hooks.emit("sol:month", [])
			jlog("Nómina y mantenimiento mensuales: -%s C." % U.fmt(cost))
	if S.day - S.mday >= 30: gen_market()
	Hooks.emit("days", [n])

# ---------------------------------------------------------------- pruebas de habilidad (14b)
static func best_for(sk: String, diff = 0):
	var b = null
	for w in GameState.s.warriors:
		if w.w >= 3: continue
		var c := rpg_check(w, sk, diff)
		if b == null or c.need < b.c.need: b = {"w": w, "c": c}
	return b

static func skill_test(sk: String, diff = 0):
	var b = best_for(sk, diff)
	if b == null: return null
	var r := rpg_roll(b.w, b.c)
	b.w.xp = int(b.w.get("xp", 0)) + (2 if r.ok else 1)
	return {"w": b.w, "sk": sk, "r": r, "margin": r.roll - r.need, "ok": r.ok}

static func test_line(t: Dictionary) -> String:
	return "%s · %s: %d = %d (necesita %d) → %s" % [t.w.name, tab("SKL")[t.sk][0], t.r.dice[0] + t.r.dice[1], t.r.roll, t.r.need, "éxito" if t.ok else "fallo"]

static func battle_prep(mt: Dictionary, map: Dictionary) -> Array:
	## battlePrep: tiradas previas al combate. Opera sobre GameState.battle (B). Devuelve las filas {t,x}.
	var B: Dictionary = GameState.battle
	var rows := []
	var mechs := []
	for u in B.units:
		if u.side == "p" and not Eco.b(u.get("kind")): mechs.append(u)
	var harsh: bool = not Eco.b(mt.get("urban")) and ["vol", "arc", "des", "pan"].has(map.get("biome"))
	B["prepInit"] = 0
	var pr = skill_test("prc", 1 if mt.id == "amb" else 0)
	if pr != null:
		if pr.ok:
			B.prepInit = 3 if pr.margin >= 3 else 2
			rows.append({"t": pr, "x": "Detectas al enemigo antes de que te vea: +%d a la iniciativa del primer turno." % B.prepInit})
		else:
			B.prepInit = -3 if mt.id == "amb" else -2
			rows.append({"t": pr, "x": "Te pillan desprevenido: %d a la iniciativa del primer turno." % B.prepInit})
	if harsh or mt.id == "sur":
		var sv = skill_test("sur", 1 if mt.id == "sur" else 0)
		if sv != null:
			if sv.ok:
				rows.append({"t": sv, "x": "Conoces el terreno y mantienes a la compañía a salvo."})
			else:
				var n: int = mini(mechs.size(), 1 + (1 if sv.margin <= -3 else 0) + (1 if sv.margin <= -6 else 0))
				var hit: Array = Eco.shuffled(mechs).slice(0, n)
				var heat: bool = map.biome == "vol" or map.biome == "des"
				var names := []
				for u in hit:
					names.append(EcoRules.uname(u))
					if heat:
						u.heat = maxi(int(u.heat), 6)
					else:
						var ls := []
						for l in u.ar:
							if u.ar[l] > 0: ls.append(l)
						if not ls.is_empty():
							var l: String = Rng.pick(ls)
							u.ar[l] = maxi(0, u.ar[l] - 6)
				rows.append({"t": sv, "x": ("El ambiente os castiga: %s empieza con 6 de calor." if heat else "El terreno os castiga: %s empieza con daños en el blindaje.") % ", ".join(names)})
	B["prep"] = rows
	var lg: Array = B.get("log", [])
	for r in rows: lg.append(test_line(r.t) + " — " + r.x)
	return rows

# ---------------------------------------------------------------- compraventa y personal (hub)
static func buy_mech(i: int) -> Dictionary:
	var S := GameState.s
	if i < 0 or i >= S.market.size(): return {"ok": false, "msg": ""}
	var e: Dictionary = S.market[i]
	if e.price > S.cb: return Eco.toast("Fondos insuficientes.")
	e.m.sys = S.loc
	S.cb -= e.price
	S.mechs.append(e.m)
	S.market.remove_at(i)
	jlog("Compras %s por %s C en %s." % [mech_name(e.m), U.fmt(e.price), EcoWorld.sys_name(S.loc)])
	Eco.save()
	return Eco.ok()

static func sell_price(m: Dictionary) -> int:
	return Eco.jround(float(GameData.mechs[m.key].c) * 0.5 * maxf(0.4, EcoRules.st_hp(m.st, m.key)))

static func sell_mech(id) -> Dictionary:
	var S := GameState.s
	var m = null
	for x in S.mechs:
		if x.id == id: m = x; break
	if m == null: return {"ok": false, "msg": ""}
	var pm = pc_mech()
	if pm != null and pm.id == m.id: return Eco.toast("No puedes vender el mech de tu comandante.")
	var p := sell_price(m)
	S.cb += p
	S.mechs.erase(m)
	jlog("Vendes %s por %s C." % [mech_name(m), U.fmt(p)])
	Eco.save()
	return Eco.ok({"p": p})

static func hire_tech() -> Dictionary:
	var S := GameState.s
	if S.cb < 30000: return Eco.toast("Fondos insuficientes.")
	S.cb -= 30000
	S.techs += 1
	Eco.save()
	return Eco.ok()

static func hire(id) -> Dictionary:
	var S := GameState.s
	var w = null
	for x in S.recruits:
		if x.id == id: w = x; break
	if w == null: return {"ok": false, "msg": ""}
	var c := recruit_cost(w)
	if c > S.cb: return Eco.toast("Fondos insuficientes.")
	S.cb -= c
	w.erase("disc")
	S.warriors.append(w)
	S.recruits.erase(w)
	auto_roles(false)
	jlog("Contratas a %s." % w.name)
	Eco.save()
	return Eco.ok()

static func set_role(r: String, id) -> Dictionary:
	if r == "cmd": return Eco.toast("El comandante eres tú: el protagonista no se puede relevar.")
	var S := GameState.s
	if not S.has("roles") or S.roles == null: S["roles"] = {}
	S.roles[r] = id
	Eco.save()
	return Eco.ok()

static func assign_pilot(mech_id, pilot_id) -> void:
	## asignación de piloto de la bahía de mechs (si el piloto ya llevaba otro mech, se intercambian)
	var S := GameState.s
	var m = null
	for x in S.mechs:
		if x.id == mech_id: m = x; break
	if m == null: return
	if pilot_id == null:
		m.pilot = null
		return
	for o in S.mechs:
		if o != m and o.get("pilot") == pilot_id: o.pilot = m.get("pilot")
	m.pilot = pilot_id

static func repair(id) -> Dictionary:
	return Warehouse.do_repair([id])

static func repair_all(only_here := true) -> Dictionary:
	var S := GameState.s
	var ids := []
	for m in S.mechs:
		if not only_here or m.get("sys") == S.loc: ids.append(m.id)
	return Warehouse.do_repair(ids)

static func search_contracts() -> void:
	## ACT.newc (ui/26): nuevas ofertas; sin espera en la sede de la Junta, 3 días en otro sitio
	var S := GameState.s
	gen_contracts()
	add_days(0 if S.loc == EcoWorld.hub() else 3)
	Eco.save()

static func wait_days(n: int) -> void:
	var S := GameState.s
	n = maxi(1, mini(30, n))
	add_days(n)
	jlog("La compañía espera %d día%s en %s." % [n, "s" if n > 1 else "", EcoWorld.sys_name(S.loc)])
	Eco.save()

static func mrb_review() -> Dictionary:
	## ACT.mrbrev: revisión de la Junta (solo en la sede, 20.000 C)
	var S := GameState.s
	if S.loc != EcoWorld.hub(): return {"ok": false, "msg": ""}
	if S.cb < 20000: return Eco.toast("Fondos insuficientes.")
	S.cb -= 20000
	var m: Dictionary = S.mrb
	m.rel = S.rep
	m.exp = EcoWorld.exp_level()
	m.rev = S.day
	jlog("Revisión de la Junta: %s, fiabilidad %s." % [["Novato", "Regular", "Veterano", "Élite"][m.exp], rel_letter(m.rel)])
	Eco.save()
	return Eco.ok()

static func rel_letter(r) -> String:
	return "A" if r >= 85 else ("B" if r >= 70 else ("C" if r >= 50 else ("D" if r >= 30 else "F")))
