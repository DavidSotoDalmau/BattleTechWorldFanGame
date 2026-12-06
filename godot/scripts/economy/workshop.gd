class_name Workshop
extends RefCounted
## Taller de diseño de mechs propios: reglas de peso y ranuras, coste, y fabricación. Traducción de la lógica de ui/25-taller.js.
## Un diseño D es {id,n,v,clan,t,w,j,hs,dh,ff,ar,wp,am} (id null = nuevo). Los diseños guardados viven en S.customs y se registran en GameData.mechs como 'C'+id.

static func FREE() -> Dictionary: return EcoData.tab("FREE")
static func ARK() -> Array: return EcoData.tab("ARK")
static func wpn(k: String) -> Dictionary: return GameData.weapons[k]

static func ft(t: float) -> String:
	return str(snappedf(t, 0.1)).replace(".", ",") if (snappedf(t, 0.1) != floor(snappedf(t, 0.1))) else str(int(snappedf(t, 0.1)))

static func weapon_list(clan: bool) -> Array:
	var cw: Array = EcoData.tab("CLANW")
	var out := []
	for k in GameData.weapons:
		if Eco.b(wpn(k).get("inf")): continue
		if clan:
			if cw.has(k) or ["MG", "SRM2", "SRM4", "SRM6"].has(k): out.append(k)
		else:
			if not cw.has(k): out.append(k)
	return out

static func max_walk(t) -> int:
	return mini(12, int(floor(400.0 / float(t))))

static func engine_tons(r: float) -> float:
	var ENG: Array = EcoData.tab("ENG")
	for i in range(1, ENG.size()):
		var a: Array = ENG[i - 1]; var b: Array = ENG[i]
		if r <= float(b[0]):
			return floor(((float(a[1]) + (float(b[1]) - float(a[1])) * (r - float(a[0])) / (float(b[0]) - float(a[0]))) * 2) + 0.5) / 2.0
	return 52.5

static func armor_sum(ar: Dictionary) -> float:
	return Eco.sum_vals(ar)

static func max_ar(D: Dictionary, k: String) -> int:
	var iso := EcoRules.is_of(D.t)
	var A: Dictionary = D.ar
	if k == "H": return 9
	if k == "CT": return 2 * int(iso.CT) - int(A.get("CTr", 0))
	if k == "CTr": return 2 * int(iso.CT) - int(A.get("CT", 0))
	if k == "LT": return 2 * int(iso.LT) - int(A.get("LTr", 0))
	if k == "LTr": return 2 * int(iso.LT) - int(A.get("LT", 0))
	if k == "RT": return 2 * int(iso.RT) - int(A.get("RTr", 0))
	if k == "RTr": return 2 * int(iso.RT) - int(A.get("RT", 0))
	return 2 * int(iso[k])

static func fill_armor(D: Dictionary, p: float) -> void:
	var iso := EcoRules.is_of(D.t)
	D.ar = {"H": Eco.jround(9 * p)}
	for l in ["CT", "LT", "RT"]:
		var m: int = 2 * int(iso[l])
		var r: int = Eco.jround(m * 0.25 * p)
		D.ar[l + "r"] = r
		D.ar[l] = maxi(0, Eco.jround(m * p) - r)
	for l in ["LA", "RA", "LL", "RL"]:
		D.ar[l] = Eco.jround(2 * int(iso[l]) * p)

static func clamp_armor(D: Dictionary) -> void:
	for i in 2:
		for kk in ARK():
			var k: String = kk[0]
			D.ar[k] = mini(int(D.ar.get(k, 0)), max_ar(D, k))

static func dstats(D: Dictionary) -> Dictionary:
	var rat: float = float(D.t) * float(D.w)
	var eng := engine_tons(rat)
	var gyro: float = ceil(rat / 100.0)
	var cock := 3.0
	var struct_: float = ceil(float(D.t) / 10.0 * 2) / 2.0
	var hsx: float = maxf(0, float(D.hs) - 10)
	var jj: float = float(D.j) * (0.5 if float(D.t) <= 55 else (1.0 if float(D.t) <= 85 else 2.0))
	var apt: float = (19.2 if Eco.b(D.get("clan")) else 17.92) if Eco.b(D.get("ff")) else 16.0
	var arP: float = armor_sum(D.ar)
	var arT: float = ceil(arP / apt * 2) / 2.0
	var wep := 0.0; var heat := 0.0; var wc := 0.0
	for w in D.wp:
		var W := wpn(w[0])
		wep += float(W.tn); heat += float(W.heat) * (2 if Eco.b(W.get("ultra")) else 1); wc += float(W.c)
	var amm := 0.0
	for a in D.am:
		amm += float(a[2]); wc += float(a[2]) * float(wpn(a[0])["at"])
	var tot: float = eng + gyro + cock + struct_ + hsx + jj + arT + wep + amm
	var used := {}
	for l in EcoRules.LOCS: used[l] = 0
	for w in D.wp: used[w[1]] += int(wpn(w[0]).sl)
	for a in D.am: used[a[1]] += int(a[2])
	var dh: bool = Eco.b(D.get("dh"))
	var base: float = float(D.t) * 400 + 200000 + gyro * 300000 + 5000 * rat * float(D.t) / 75 + float(D.hs) * (6000 if dh else 2000) + arT * (20000 if Eco.b(D.get("ff")) else 10000) + float(D.j) * float(D.j) * float(D.t) * 200
	var cost: int = Eco.jround((base + wc) * (1 + float(D.t) / 100.0) / 1000.0) * 1000
	var errs := []
	if tot > float(D.t) + 1e-9: errs.append("Sobrepeso de " + ft(tot - float(D.t)) + " t")
	if int(D.w) > max_walk(D.t): errs.append("Motor demasiado grande")
	if int(D.hs) < 10: errs.append("Mínimo 10 disipadores")
	var FR := FREE()
	for l in EcoRules.LOCS:
		if used[l] > int(FR[l]): errs.append("Sin ranuras en " + EcoRules.LS[l])
	for kk in ARK():
		if int(D.ar.get(kk[0], 0)) > max_ar(D, kk[0]): errs.append("Blindaje excesivo en " + kk[0])
	if str(D.n).strip_edges() == "": errs.append("Falta el nombre")
	return {"rat": rat, "eng": eng, "gyro": gyro, "cock": cock, "struct": struct_, "hsx": hsx, "jj": jj, "arT": arT, "arP": arP, "wep": wep, "amm": amm, "tot": tot, "used": used, "heat": heat, "cost": cost, "errs": errs, "diss": int(D.hs) * (2 if dh else 1)}

static func empty_design() -> Dictionary:
	var D := {"id": null, "n": "Mi mech", "v": "CUS-1", "clan": false, "t": 50, "w": 4, "j": 0, "hs": 10, "dh": false, "ff": false, "ar": {}, "wp": [], "am": []}
	fill_armor(D, 0.7)
	return D

static func design_from(key: String) -> Dictionary:
	var d: Dictionary = GameData.mechs[key]
	return {"id": null, "n": d.n + " mod.", "v": "CUS-1", "clan": Eco.b(d.get("clan")), "t": d.t, "w": d.w, "j": d.j, "hs": d.hs, "dh": Eco.b(d.get("dh")) or Eco.b(d.get("clan")), "ff": false,
		"ar": EcoRules.fresh_state(key).ar.duplicate(), "wp": d.wp.duplicate(true), "am": d.am.duplicate(true)}

static func design_of_custom(c: Dictionary) -> Dictionary:
	## dedit: carga un diseño guardado en el editor
	return {"id": c.id, "n": c.n, "v": c.v, "clan": c.clan, "t": c.t, "w": c.w, "j": c.j, "hs": c.hs, "dh": Eco.b(c.get("dh")), "ff": Eco.b(c.get("ff")), "ar": c.ar.duplicate(), "wp": c.wp.duplicate(true), "am": c.am.duplicate(true)}

static func reg_customs() -> void:
	for c in GameState.s.get("customs", []):
		var m: Dictionary = c.duplicate(true)
		m["custom"] = true
		GameData.mechs["C" + str(int(c.id))] = m

# --- operaciones del editor (ACT.dset, aset, afill, dwadd, dwdel, daadd, dadel)
static func set_field(D: Dictionary, f: String, v) -> void:
	if f == "clan":
		D.clan = (str(v) == "1" or v == true)
		if D.clan: D.dh = true
		var ok := weapon_list(D.clan)
		D.wp = D.wp.filter(func(x): return ok.has(x[0]))
		D.am = D.am.filter(func(x): return ok.has(x[0]))
	elif f == "t":
		D.t = int(v)
		D.w = mini(int(D.w), max_walk(D.t))
		D.j = mini(int(D.j), int(D.w))
		clamp_armor(D)
	elif f == "w":
		D.w = int(v)
		D.j = mini(int(D.j), int(D.w))
	elif f == "j" or f == "hs":
		D[f] = int(v)
	else:
		D[f] = v

static func set_armor(D: Dictionary, k: String, v) -> void:
	D.ar[k] = Eco.cl(int(v), 0, max_ar(D, k))

static func add_weapon(D: Dictionary, k: String, l: String) -> Dictionary:
	var st := dstats(D)
	if st.used[l] + int(wpn(k).sl) > int(FREE()[l]): return Eco.toast("No caben %d ranuras en %s." % [int(wpn(k).sl), EcoRules.LOCN[l]])
	D.wp.append([k, l])
	return Eco.ok()

static func del_weapon(D: Dictionary, i: int) -> void:
	D.wp.remove_at(i)

static func add_ammo(D: Dictionary, k: String, l: String) -> Dictionary:
	var st := dstats(D)
	if st.used[l] + 1 > int(FREE()[l]): return Eco.toast("No quedan ranuras libres en %s." % EcoRules.LOCN[l])
	var found = null
	for x in D.am:
		if x[0] == k and x[1] == l: found = x; break
	if found != null: found[2] += 1
	else: D.am.append([k, l, 1])
	return Eco.ok()

static func del_ammo(D: Dictionary, i: int) -> void:
	var b: Array = D.am[i]
	b[2] -= 1
	if b[2] <= 0: D.am.remove_at(i)

## dsave: guarda el diseño. Devuelve {ok, rec, new_version} (new_version = ya había mechs fabricados con la versión anterior)
static func save_design(D: Dictionary) -> Dictionary:
	var S := GameState.s
	var st := dstats(D)
	if not st.errs.is_empty(): return {"ok": false, "msg": ", ".join(st.errs)}
	if not S.has("customs") or S.customs == null: S["customs"] = []
	var rec: Dictionary
	var used := false
	if D.id != null:
		for m in S.mechs:
			if m.key == "C" + str(int(D.id)): used = true; break
	if D.id != null and not used:
		for c in S.customs:
			if c.id == D.id: rec = c; break
		EcoRules.clear_layout("C" + str(int(D.id)))
	else:
		rec = {"id": Eco.new_id()}
		S.customs.append(rec)
	rec["n"] = str(D.n).strip_edges()
	rec["v"] = str(D.v).strip_edges() if str(D.v).strip_edges() != "" else "CUS"
	rec["clan"] = D.clan; rec["t"] = D.t; rec["w"] = D.w; rec["j"] = D.j; rec["hs"] = D.hs
	rec["dh"] = Eco.b(D.dh) or Eco.b(D.clan)
	rec["ff"] = D.ff
	rec["ar"] = D.ar.duplicate(); rec["wp"] = D.wp.duplicate(true); rec["am"] = D.am.duplicate(true)
	rec["c"] = st.cost; rec["af"] = st.arP
	reg_customs()
	Eco.save()
	return Eco.ok({"rec": rec, "new_version": used, "msg": "Ya hay mechs fabricados con la versión anterior; se ha guardado como un diseño nuevo." if used else ""})

## dbuild: fabrica un mech de un diseño propio, usando piezas del almacén
static func build(id) -> Dictionary:
	var S := GameState.s
	var c = null
	for x in S.customs:
		if x.id == id: c = x; break
	if c == null: return {"ok": false, "msg": ""}
	var key := "C" + str(int(c.id))
	var stk := Warehouse.wh_stock()
	var q := Warehouse.build_plan(key, stk)
	if q.cost > S.cb: return Eco.toast("Fondos insuficientes.")
	var w := Warehouse.wh()
	w.arm = stk.arm; w.isp = stk.isp; w.loc = stk.loc; w.wep = stk.wep; w.cmp = stk.cmp
	S.cb -= q.cost
	S.mechs.append(Company.mk_mech(key))
	var days: int = maxi(3, int(ceil(float(c.t) / 10.0)))
	Company.add_days(days)
	Company.jlog("Fabricas un %s %s (%d días)." % [c.n, c.v, days])
	Eco.save()
	return Eco.ok({"days": days, "cost": q.cost})

static func delete_design(id) -> Dictionary:
	var S := GameState.s
	var key := "C" + str(int(id))
	for m in S.mechs:
		if m.key == key: return Eco.toast("Hay mechs fabricados con este diseño.")
	S.customs = S.customs.filter(func(c): return c.id != id)
	GameData.mechs.erase(key)
	EcoRules.clear_layout(key)
	Eco.save()
	return Eco.ok()
