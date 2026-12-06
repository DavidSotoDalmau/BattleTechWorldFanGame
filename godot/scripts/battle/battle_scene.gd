extends Node
## Escena independiente de combate (pruebas, capturas y modo libre): monta una escaramuza y abre BattleScreen.
## Variables de entorno: BT_SEED, BT_BIOME, BT_URBAN=1, BT_AIR=1 (cazas de apoyo).
func _ready() -> void:
	RulesData.ensure()
	BattleRegister.install()
	var seed_v := int(OS.get_environment("BT_SEED")) if OS.get_environment("BT_SEED") != "" else 7
	Rng.seed_with(seed_v)
	var biome := OS.get_environment("BT_BIOME") if OS.get_environment("BT_BIOME") != "" else "tem"
	var mission := "urb" if OS.get_environment("BT_URBAN") == "1" else "raid"
	var b: Battle
	if GameState.battle != null: b = GameState.battle
	else:
		GameState.new_empty()
		b = Battle.skirmish(["AS7D", "WHM6R", "HBK4G", "LCT1V"], ["TDR5S", "CPLTC1", {"k": "SCRP", "kind": "veh"}, "PNT9R"], {"biome": biome, "mission": mission, "quick": false})
	if OS.get_environment("BT_AIR") == "1":
		GameState.s["aero"] = [{"id": 1, "key": "CSR", "pil": {"name": "As Rivera", "g": 3, "p": 4, "w": 0, "k": 0, "m": 0}, "st": null, "m": 0}]
		AirSupport.setup(b, GameState.s.aero)
	BattleScreen.open(b, {"go_hub": false})
