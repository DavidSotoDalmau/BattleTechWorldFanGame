class_name Balance
extends RefCounted
## Equilibrio de fuerzas: lo que hace el jugador prevalece sobre la historia. Traducción de ui/54-equilibrio.js.
## S.bal = {inf:{sistema:{casa:puntos}}, ovr:{sistema:{o,at,until,why,from}}}.
## Victoria de la Casa que te contrata en un mundo ajeno: influencia; al llegar al umbral el mundo pasa a su bando para siempre.
## Victoria de la Casa dueña (defensa): el mundo queda protegido de cambios históricos BALLOCK meses. Derrota: influencia al enemigo.

static func lock() -> int:
	WorldData.ensure()
	return int(WorldData.C["BALLOCK"])

static func bal_s() -> Dictionary:
	var s := GameState.s
	if not (s.get("bal") is Dictionary): s["bal"] = {"inf": {}, "ovr": {}}
	return s["bal"]

static func thr(id: String) -> int:
	var p := Universe.pop(id)
	return 4 if p < 2e5 else (6 if p < 1e6 else (9 if p < 4e6 else 13))

## balActive: el override vigente del sistema en la fecha K, o null.
static func active(id: String, K: int) -> Variant:
	var s := GameState.s
	var b = s.get("bal")
	if not (b is Dictionary): return null
	var o = b["ovr"].get(id)
	if o == null or K < int(o["at"]): return null
	if o.get("until") != null and Universe.month_idx(K) > int(o["until"]): return null
	return o

static func ym(i: int) -> String:
	var m := (i - 1) % 12 + 1
	var y := (i - 1) / 12
	return "%02d/%d" % [m, y]

static func name_(c: String) -> String:
	return Politics.pol_name(c)

static func holds(c: String) -> bool:
	return c != "" and c != "PIR" and c != "IND" and (Universe.empn().has(c) or Universe.is_clan(c)) and WorldData.FAC.has(c)

## balInfo: instantánea de un contrato para aplicar el resultado después.
static func info(c: Dictionary) -> Dictionary:
	return {"sys": c["sys"], "E": Politics.code_of(c), "ef": c.get("ef"), "df": int(c.get("df", 0)), "n": (c["types"] as Array).size() if c.get("types") != null else 1, "pl": 1 if Universe.truthy(c.get("pl")) else 0}

## balApply(i, win): suma influencia / protege / cambia de dueño. Devuelve líneas de informe.
static func apply(i: Dictionary, win: bool) -> Array:
	var id: String = i["sys"]
	var out: Array = []
	if not WorldData.SYS.has(id) or not Universe.inhab(id): return out
	var O := Universe.own(id)
	if O == "" or O == "REALM": return out
	var gain: String = i["E"] if win else str(i["ef"] if i["ef"] != null else "")
	if not holds(gain): return out
	var B0 := bal_s()
	var w := 1 + int(i["df"]) + (1 if int(i["n"]) > 1 else 0) + (5 if int(i["pl"]) != 0 else 0)
	var sn := Universe.sys_name(id)
	var K := Universe.dkey()
	if gain == O:
		var ex = B0["ovr"].get(id)
		if not (ex != null and ex.get("until") == null and ex["o"] == O):
			B0["ovr"][id] = {"o": O, "at": K, "until": Universe.month_idx(K) + lock(), "why": "def"}
			var bn := name_(O)
			out.append(Universe.tx("Tu victoria afianza %s en %s: el mundo queda protegido de cambios históricos durante %d meses." % [bn, sn, lock()], "Your victory secures %s on %s: the world is protected from historical changes for %d months." % [bn, sn, lock()], "Dein Sieg sichert %s auf %s: die Welt ist %d Monate vor historischen Änderungen geschützt." % [bn, sn, lock()]))
		B0["inf"][id] = {}
	else:
		if not B0["inf"].has(id) or B0["inf"][id] == null: B0["inf"][id] = {}
		var t: Dictionary = B0["inf"][id]
		t[gain] = int(t.get(gain, 0)) + w
		var th := thr(id)
		var gn := name_(gain)
		if int(t[gain]) >= th:
			B0["ovr"][id] = {"o": gain, "at": K, "until": null, "why": "flip", "from": O}
			B0["inf"][id] = {}
			out.append(Universe.tx("[b]%s toma %s[/b] gracias a tu intervención. A partir de ahora la historia no cambiará su dueño." % [gn, sn], "[b]%s takes %s[/b] thanks to your intervention. From now on history will not change its owner." % [gn, sn], "[b]%s übernimmt %s[/b] dank deines Eingreifens. Die Geschichte ändert den Besitzer nicht mehr." % [gn, sn]))
			Universe.jlog("%s toma %s gracias a tu intervención." % [gn, sn])
		else:
			out.append(Universe.tx("Influencia de %s en %s: %d/%d." % [gn, sn, int(t[gain]), th], "Influence of %s on %s: %d/%d." % [gn, sn, int(t[gain]), th], "Einfluss von %s auf %s: %d/%d." % [gn, sn, int(t[gain]), th]))
	Fronts.invalidate()
	return out

## Texto informativo del sistema (mapInfo): protección e influencia. Devuelve líneas BBCode.
static func line(id: String) -> Array:
	var s := GameState.s
	var b = s.get("bal")
	var out: Array = []
	if not (b is Dictionary): return out
	var o = active(id, Universe.dkey())
	var t: Dictionary = b["inf"].get(id, {})
	var top := ""
	var keys := t.keys()
	keys.sort_custom(func(x, y): return t[x] > t[y])
	if not keys.is_empty(): top = keys[0]
	if o != null:
		if o["why"] == "flip": out.append(Universe.ok_(Universe.tx("Tu intervención fijó el dueño del mundo.", "Your intervention fixed the owner of this world.", "Dein Eingreifen hat den Besitzer festgelegt.")))
		else: out.append(Universe.ok_(Universe.tx("Mundo protegido por tu defensa hasta ", "World protected by your defence until ", "Welt durch deine Verteidigung geschützt bis ") + ym(int(o["until"]))))
	if top != "": out.append("%s: %s %d/%d" % [Universe.tx("Influencia", "Influence", "Einfluss"), name_(top), int(t[top]), thr(id)])
	return out

## balCounter: contraofensivas sobre mundos que cambiaron de manos por tu intervención (nunca de forma automática).
static func counter() -> void:
	var s := GameState.s
	var b = s.get("bal")
	if not (b is Dictionary) or (s["contracts"] as Array).is_empty(): return
	var K := Universe.dkey()
	var n := 0
	var tpl: Variant = null
	for x in s["contracts"]:
		if Contracts.plain(x): tpl = x; break
	if tpl == null: return
	var E := Universe.empn()
	var RIV: Dictionary = WorldData.C["POLRIV"]
	for id in b["ovr"].keys():
		var o: Dictionary = b["ovr"][id]
		if o["why"] != "flip" or active(id, K) == null or n >= 2: continue
		var has_c := false
		for c in s["contracts"]:
			if c["sys"] == id: has_c = true
		if has_c or Rng.r.randf() > .5: continue
		var cur: String = o["o"]
		var cand: Array = []
		var src: Array = [o["from"]]
		src.append_array(RIV.get(cur, []))
		for f in src:
			if f != null and f != cur and E.has(f) and WorldData.FAC.has(f) and not (f in cand) and Politics.val(f) > -30: cand.append(f)
		if cand.is_empty(): continue
		var F: String = cand[0] if (cand[0] == o["from"] and Rng.r.randf() < .6) else Rng.pick(cand)
		var urb := Rng.r.randf() < Universe.urb_p(id)
		var tp := Contracts.mtype_pool(urb)
		var types: Array = []
		for i in 1 + Rng.rnd(3): types.append(Rng.pick(tp)["id"])
		var c2: Dictionary = (tpl as Dictionary).duplicate()
		var fn := name_(F); var cn := name_(cur); var sn := Universe.sys_name(id)
		c2.merge({"id": Universe.nid(), "sys": id, "emp": E[F], "fc": F, "fx": 1, "bal": 1, "ef": cur, "foe": "is", "cl": null, "done": 0, "types": types,
			"ctx": Universe.tx("Contraofensiva: %s quiere recuperar %s de manos de %s" % [fn, sn, cn], "Counter-offensive: %s wants to retake %s from %s" % [fn, sn, cn], "Gegenoffensive: %s will %s von %s zurückerobern" % [fn, sn, cn])}, true)
		s["contracts"].append(c2)
		n += 1
