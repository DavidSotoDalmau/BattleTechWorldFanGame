class_name RulesAdapter
extends RefCounted
## ADAPTADOR del módulo `rules` (fichas de mech, estado fresco, inicio de combate). STUB hasta que scripts/rules/ sea estable
## (docs/rules-api.md). La ficha usa los mismos campos que `st` del juego web: ar{H,CT,LT,RT,LA,RA,LL,RL,CTr,LTr,RTr}, is{...}, gone, crit, ammo.

const LOCS := ["H", "CT", "LT", "RT", "LA", "RA", "LL", "RL"]
const LOC_SHORT := {"H": "CAB", "CT": "TC", "LT": "TI", "RT": "TD", "LA": "BI", "RA": "BD", "LL": "PI", "RL": "PD"}
# estructura interna por tonelaje: cabeza, torso central, torso lateral, brazo, pierna
const IS_TABLE := {20: [3, 6, 5, 3, 4], 25: [3, 8, 6, 4, 6], 30: [3, 10, 7, 5, 7], 35: [3, 11, 8, 6, 8], 40: [3, 12, 10, 6, 10], 45: [3, 14, 11, 7, 11], 50: [3, 16, 12, 8, 12], 55: [3, 18, 13, 9, 13], 60: [3, 20, 14, 10, 14], 65: [3, 21, 15, 10, 15], 70: [3, 22, 15, 11, 15], 75: [3, 23, 16, 12, 16], 80: [3, 25, 17, 13, 17], 85: [3, 27, 18, 14, 18], 90: [3, 29, 19, 15, 19], 95: [3, 30, 20, 16, 20], 100: [3, 31, 21, 17, 21]}

static func mech_data(key: String) -> Dictionary:
	return GameData.mechs.get(key, {})

static func mech_name(m: Dictionary) -> String:
	var d := mech_data(m.get("key", ""))
	return "%s %s" % [d.get("n", "?"), d.get("v", "")]

static func fresh_state(key: String) -> Dictionary:
	var u: Variant = UILink.rules_data()
	if u != null and GameData.mechs.has(key):
		var r: Variant = u.fresh_state(key)
		if r is Dictionary: return r
	var d := mech_data(key)
	var t := int(d.get("t", 50)); var row: Array = IS_TABLE.get(clampi(roundi(t / 5.0) * 5, 20, 100), IS_TABLE[50])
	var isd := {"H": row[0], "CT": row[1], "LT": row[2], "RT": row[2], "LA": row[3], "RA": row[3], "LL": row[4], "RL": row[4]}
	var af := int(d.get("af", t * 3))
	var ar := {}
	var head := mini(9, af / 10 + 1)
	var rest := af - head
	var shares := {"CT": 0.20, "LT": 0.15, "RT": 0.15, "LA": 0.10, "RA": 0.10, "LL": 0.15, "RL": 0.15}
	for l in shares: ar[l] = int(rest * shares[l])
	ar["H"] = head
	for l in ["CT", "LT", "RT"]:
		var rear := int(ar[l] * 0.25); ar[l] -= rear; ar[l + "r"] = rear
	var ammo: Array = []
	for a in d.get("am", []): ammo.append(int(a[2]) * 10)
	return {"ar": ar, "is": isd, "gone": {}, "crit": {}, "ammo": ammo}

static func total_pips(st: Dictionary) -> int:
	var n := 0
	for k in st["ar"]: n += int(st["ar"][k])
	for k in st["is"]: n += int(st["is"][k])
	return n

## fracción de integridad 0..1 (equivale a stHp)
static func st_hp(st: Dictionary, key: String) -> float:
	var f := fresh_state(key)
	var mx := total_pips(f)
	return clampf(float(total_pips(st)) / maxf(1.0, float(mx)), 0.0, 1.0)

static func rating(key: String) -> float:
	var u: Variant = UILink.rules_data()
	if u != null and GameData.mechs.has(key): return float(u.rating(key))
	var d := mech_data(key); return float(d.get("t", 50)) * (1.0 + float(d.get("w", 4)) / 10.0) + float(d.get("c", 1000000)) / 100000.0

## Arranque del combate. La escena de combate (módulo battle) escucha Hooks "ui:start_battle" [ids]. Devuelve false si nadie lo atiende.
static func start_battle(ids: Array) -> bool:
	var r: Variant = Hooks.first("ui:start_battle", [ids])
	return bool(r)
