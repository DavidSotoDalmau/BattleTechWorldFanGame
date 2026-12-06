class_name MechProfiles
extends RefCounted
## Plantillas de silueta por chasis. Campos (todos opcionales, relativos a la base):
## leg: human|digi (pierna de ave) · legl/legw/hipw: largo/grosor/separación de piernas · foot: tamaño del pie
## torso: std|bird|low|wide|box|hunch · tw/th/td: ancho/alto/fondo del torso · lean: inclinación hacia delante (grados)
## head: visor|dome|skull|canopy|wedge|low|slit · hs: tamaño de cabeza
## arm: std|gun|stub|pod · armw/arml: grosor/largo · sh: tamaño de hombrera · hump: ""|"l"|"r" (joroba con arma)
## pack: tamaño de mochila · fins: aletas en la espalda · antenna: nº de antenas · shield: "l"|"r"|"" (escudo/antebrazo acorazado)
const BASE := {
	"leg": "human", "legl": 1.0, "legw": 1.0, "hipw": 1.0, "foot": 1.0,
	"torso": "std", "tw": 1.0, "th": 1.0, "td": 1.0, "lean": 0.0,
	"head": "visor", "hs": 1.0, "arm": "std", "armw": 1.0, "arml": 1.0, "sh": 1.0,
	"hump": "", "pack": 1.0, "fins": false, "antenna": 1, "shield": "", "family": "",
}

const BY_NAME := {
	# ---- ligeros ----
	"Locust": {"leg": "digi", "legl": 1.0, "legw": 0.75, "torso": "bird", "tw": 0.8, "th": 0.8, "td": 1.0, "head": "canopy", "arm": "stub", "armw": 0.8, "sh": 0.6, "pack": 0.5, "foot": 1.0, "family": "Locust"},
	"Stinger": {"leg": "digi", "legl": 0.95, "legw": 0.8, "torso": "bird", "tw": 0.9, "th": 0.85, "td": 0.9, "head": "dome", "hs": 1.2, "arm": "stub", "sh": 0.6, "pack": 0.6, "family": "Stinger"},
	"Wasp": {"leg": "digi", "legl": 0.95, "legw": 0.85, "torso": "box", "tw": 0.95, "th": 0.9, "head": "visor", "hs": 0.9, "arm": "std", "armw": 0.8, "arml": 0.85, "sh": 0.8, "pack": 0.9, "family": "Wasp"},
	"Commando": {"leg": "human", "legl": 0.9, "legw": 0.9, "torso": "wide", "tw": 1.05, "th": 0.85, "head": "canopy", "hs": 0.9, "arm": "std", "armw": 0.85, "arml": 0.85, "sh": 0.8, "pack": 0.7, "family": "Commando"},
	"Jenner": {"leg": "digi", "legl": 1.05, "legw": 0.9, "torso": "std", "tw": 0.82, "th": 0.9, "head": "canopy", "hs": 1.1, "arm": "gun", "armw": 0.8, "arml": 0.9, "sh": 0.8, "pack": 0.9, "fins": true, "family": "Jenner"},
	"Spider": {"leg": "digi", "legl": 1.15, "legw": 0.65, "torso": "bird", "tw": 0.7, "th": 0.8, "td": 0.8, "head": "dome", "hs": 1.1, "arm": "stub", "armw": 0.7, "sh": 0.5, "pack": 0.5, "family": "Spider"},
	"Valkyrie": {"leg": "human", "legl": 1.0, "legw": 0.8, "torso": "std", "tw": 0.85, "th": 0.95, "lean": 8.0, "head": "canopy", "hs": 0.95, "arm": "std", "armw": 0.75, "arml": 0.9, "sh": 0.75, "family": "Valkyrie"},
	# ---- medios ----
	"Phoenix Hawk": {"leg": "human", "legl": 1.02, "legw": 0.85, "torso": "std", "tw": 0.9, "th": 1.0, "head": "visor", "arm": "std", "armw": 0.85, "sh": 1.0, "pack": 1.0, "family": "PhoenixHawk"},
	"Panther": {"leg": "human", "legl": 0.95, "legw": 0.95, "torso": "box", "tw": 0.95, "head": "visor", "arm": "std", "armw": 0.9, "sh": 0.85, "family": "Panther"},
	"Wolverine": {"leg": "human", "legl": 0.98, "legw": 1.05, "torso": "box", "tw": 1.08, "th": 0.95, "head": "visor", "hs": 0.9, "arm": "std", "armw": 1.0, "sh": 1.1, "pack": 1.1, "family": "Wolverine"},
	"Shadow Hawk": {"leg": "human", "legl": 1.0, "legw": 1.0, "torso": "std", "tw": 1.0, "th": 1.0, "head": "visor", "hs": 0.95, "arm": "std", "armw": 0.95, "sh": 1.05, "pack": 1.0, "family": "ShadowHawk"},
	"Griffin": {"leg": "human", "legl": 1.05, "legw": 0.9, "torso": "std", "tw": 0.9, "th": 1.0, "head": "dome", "hs": 0.95, "arm": "std", "armw": 0.9, "sh": 0.9, "pack": 0.9, "antenna": 2, "family": "Griffin"},
	"Hunchback": {"leg": "human", "legl": 0.92, "legw": 1.05, "torso": "hunch", "tw": 1.1, "th": 1.05, "head": "low", "hs": 0.9, "arm": "std", "armw": 0.95, "sh": 1.0, "hump": "r", "family": "Hunchback"},
	"Centurion": {"leg": "human", "legl": 0.95, "legw": 1.05, "torso": "box", "tw": 1.05, "th": 0.95, "head": "visor", "arm": "std", "armw": 1.0, "sh": 1.05, "shield": "l", "family": "Centurion"},
	"Trebuchet": {"leg": "digi", "legl": 1.0, "legw": 0.95, "torso": "wide", "tw": 1.0, "th": 0.95, "head": "canopy", "arm": "std", "armw": 0.85, "sh": 0.9, "family": "Trebuchet"},
	"Blackjack": {"leg": "digi", "legl": 1.05, "legw": 0.9, "torso": "std", "tw": 0.85, "th": 0.95, "head": "canopy", "hs": 1.0, "arm": "gun", "armw": 0.85, "arml": 0.95, "sh": 0.85, "fins": true, "family": "Blackjack"},
	"Rifleman": {"leg": "human", "legl": 1.1, "legw": 0.75, "torso": "std", "tw": 1.0, "th": 1.1, "head": "visor", "hs": 0.9, "arm": "gun", "armw": 1.0, "arml": 1.0, "sh": 1.2, "antenna": 2, "family": "Rifleman"},
	# ---- pesados ----
	"Thunderbolt": {"leg": "human", "legl": 0.95, "legw": 1.1, "torso": "wide", "tw": 1.15, "th": 1.0, "head": "low", "hs": 1.0, "arm": "std", "armw": 1.1, "sh": 1.2, "pack": 1.1, "family": "Thunderbolt"},
	"Warhammer": {"leg": "human", "legl": 1.0, "legw": 1.05, "torso": "box", "tw": 1.05, "th": 1.0, "head": "wedge", "arm": "pod", "armw": 1.05, "sh": 1.1, "pack": 1.1, "family": "Warhammer"},
	"Marauder": {"leg": "digi", "legl": 1.0, "legw": 1.1, "torso": "low", "tw": 1.15, "th": 1.0, "head": "low", "hs": 0.9, "arm": "pod", "armw": 1.1, "sh": 1.3, "pack": 1.0, "family": "Marauder"},
	"Archer": {"leg": "human", "legl": 0.95, "legw": 1.1, "torso": "wide", "tw": 1.2, "th": 1.05, "head": "box", "arm": "std", "armw": 1.0, "sh": 1.2, "pack": 1.2, "family": "Archer"},
	"Catapult": {"leg": "digi", "legl": 1.0, "legw": 1.1, "torso": "wide", "tw": 1.25, "th": 1.0, "td": 1.1, "head": "canopy", "hs": 1.1, "arm": "stub", "armw": 1.1, "sh": 0.9, "pack": 1.0, "family": "Catapult"},
	"Dragon": {"leg": "digi", "legl": 1.0, "legw": 1.1, "torso": "hunch", "tw": 1.05, "th": 1.0, "lean": 10.0, "head": "low", "arm": "pod", "armw": 1.0, "sh": 1.1, "family": "Dragon"},
	"Crusader": {"leg": "human", "legl": 0.95, "legw": 1.1, "torso": "box", "tw": 1.15, "th": 1.0, "head": "box", "hs": 0.9, "arm": "gun", "armw": 1.15, "sh": 1.2, "pack": 1.1, "family": "Crusader"},
	# ---- asalto / pesados altos ----
	"Awesome": {"leg": "human", "legl": 0.85, "legw": 1.2, "hipw": 1.15, "torso": "wide", "tw": 1.35, "th": 1.0, "td": 1.1, "head": "low", "hs": 0.8, "arm": "pod", "armw": 1.1, "sh": 1.2, "pack": 1.2, "family": "Awesome"},
	"Atlas": {"leg": "human", "legl": 1.0, "legw": 1.15, "hipw": 1.1, "torso": "std", "tw": 1.15, "th": 1.05, "td": 1.1, "head": "skull", "hs": 1.1, "arm": "std", "armw": 1.15, "sh": 1.35, "pack": 1.2, "antenna": 2, "family": "Atlas"},
	"Orion": {"leg": "human", "legl": 1.02, "legw": 1.0, "torso": "std", "tw": 1.1, "th": 1.05, "head": "visor", "arm": "std", "armw": 1.05, "sh": 1.15, "shield": "l", "family": "Orion"},
	"Stalker": {"leg": "digi", "legl": 0.85, "legw": 1.15, "hipw": 1.1, "torso": "wide", "tw": 1.3, "th": 1.15, "td": 1.1, "head": "low", "hs": 0.85, "arm": "gun", "armw": 1.15, "sh": 1.2, "pack": 1.2, "family": "Stalker"},
	"Victor": {"leg": "human", "legl": 1.05, "legw": 1.0, "torso": "std", "tw": 1.05, "th": 1.05, "head": "dome", "hs": 0.95, "arm": "std", "armw": 1.1, "sh": 1.2, "pack": 1.0, "fins": true, "family": "Victor"},
	"Zeus": {"leg": "human", "legl": 1.0, "legw": 1.1, "torso": "wide", "tw": 1.2, "th": 1.05, "head": "box", "arm": "std", "armw": 1.1, "sh": 1.2, "pack": 1.1, "family": "Zeus"},
	# ---- Clan ----
	"Fire Moth": {"leg": "digi", "legl": 1.05, "legw": 0.75, "torso": "bird", "tw": 0.75, "th": 0.8, "head": "canopy", "arm": "stub", "armw": 0.8, "sh": 0.6, "pack": 0.5, "family": "FireMoth"},
	"Kit Fox": {"leg": "digi", "legl": 1.0, "legw": 0.85, "torso": "wide", "tw": 1.0, "th": 0.8, "head": "canopy", "arm": "pod", "armw": 0.85, "sh": 0.8, "family": "KitFox"},
	"Adder": {"leg": "digi", "legl": 1.0, "legw": 0.9, "torso": "box", "tw": 0.85, "th": 0.95, "head": "wedge", "arm": "pod", "armw": 0.85, "sh": 0.85, "family": "Adder"},
	"Mad Dog": {"leg": "digi", "legl": 1.05, "legw": 1.0, "torso": "bird", "tw": 1.05, "th": 1.0, "td": 1.1, "head": "canopy", "arm": "pod", "armw": 0.95, "sh": 1.0, "pack": 1.0, "family": "MadDog"},
	"Hellbringer": {"leg": "digi", "legl": 1.0, "legw": 1.0, "torso": "wide", "tw": 1.05, "th": 0.95, "head": "wedge", "arm": "pod", "armw": 0.95, "sh": 1.0, "family": "Hellbringer"},
	"Ebon Jaguar": {"leg": "human", "legl": 1.0, "legw": 1.0, "torso": "box", "tw": 1.0, "th": 1.0, "head": "wedge", "arm": "pod", "armw": 1.0, "sh": 1.05, "family": "EbonJaguar"},
	"Stormcrow": {"leg": "digi", "legl": 1.02, "legw": 0.95, "torso": "std", "tw": 0.95, "th": 1.0, "head": "canopy", "arm": "pod", "armw": 0.95, "sh": 1.0, "family": "Stormcrow"},
	"Black Hawk": {"leg": "human", "legl": 1.0, "legw": 0.95, "torso": "std", "tw": 0.9, "th": 1.0, "head": "dome", "hs": 1.2, "arm": "pod", "armw": 0.9, "sh": 0.95, "family": "BlackHawk"},
	"Summoner": {"leg": "human", "legl": 1.0, "legw": 1.0, "torso": "wide", "tw": 1.1, "th": 1.0, "head": "dome", "arm": "pod", "armw": 1.05, "sh": 1.15, "pack": 1.1, "family": "Summoner"},
	"Timber Wolf": {"leg": "digi", "legl": 1.0, "legw": 1.05, "torso": "bird", "tw": 1.15, "th": 1.05, "td": 1.15, "head": "canopy", "hs": 1.05, "arm": "pod", "armw": 1.05, "sh": 1.1, "pack": 1.1, "family": "TimberWolf"},
	"Warhawk": {"leg": "human", "legl": 1.0, "legw": 1.1, "torso": "wide", "tw": 1.2, "th": 1.05, "head": "visor", "arm": "pod", "armw": 1.15, "sh": 1.25, "pack": 1.1, "family": "Warhawk"},
	"Dire Wolf": {"leg": "digi", "legl": 0.95, "legw": 1.2, "hipw": 1.1, "torso": "wide", "tw": 1.3, "th": 1.05, "td": 1.15, "head": "wedge", "arm": "pod", "armw": 1.25, "sh": 1.3, "pack": 1.2, "family": "DireWolf"},
}

## Perfil completo (BASE + plantilla del chasis, o genérico por tonelaje).
static func get_profile(mech_name: String, tons: float) -> Dictionary:
	var p: Dictionary = BASE.duplicate()
	var base_name := mech_name
	if BY_NAME.has(base_name):
		for k in BY_NAME[base_name]: p[k] = BY_NAME[base_name][k]
	else:
		# genérico por clase de peso
		if tons <= 35: p["leg"] = "digi"; p["torso"] = "bird"; p["head"] = "canopy"; p["arm"] = "stub"
		elif tons >= 80: p["torso"] = "wide"; p["tw"] = 1.25; p["head"] = "low"; p["arm"] = "pod"; p["sh"] = 1.2; p["legw"] = 1.15
	return p

static func known_names() -> Array:
	return BY_NAME.keys()
