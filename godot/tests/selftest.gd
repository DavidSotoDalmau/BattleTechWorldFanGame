extends Node
## Pruebas sin ventana: godot --headless --path godot res://tests/selftest.tscn
var fails := 0
func ok(c: bool, label: String) -> void:
	print(("  ✓ " if c else "  ✗ ") + label)
	if not c: fails += 1

func _ready() -> void:
	var gd = GameData
	print("datos")
	ok(gd.mechs.size() >= 40, "mechs cargados (%d)" % gd.mechs.size())
	ok(gd.weapons.has("ML") and gd.biomes.has("des"), "armas y biomas cargados")
	print("hexágonos")
	var good := true
	for h in Hex.disc(6):
		if Hex.from_world(Hex.to_world(h)) != h: good = false
	ok(good, "ida y vuelta mundo↔hex en un disco de radio 6")
	ok(Hex.distance(Vector2i(0, 0), Vector2i(3, -3)) == 3 and Hex.disc(3).size() == 37, "distancia y tamaño del disco")
	ok(Hex.neighbors(Vector2i(2, 2)).size() == 6, "seis vecinos")
	print("mechs procedurales")
	var all := true; var meshes := 0
	for k in gd.mechs:
		var rig = MechBuilder.build(k, "steel")
		if rig == null or rig.find_child("torso", true, false) == null or rig.find_child("hip_l", true, false) == null: all = false
		else: meshes += rig.find_children("*", "MeshInstance3D", true, false).size()
		if rig: rig.free()
	ok(all, "se generan los %d mechs con torso y piernas articuladas" % gd.mechs.size())
	ok(meshes > gd.mechs.size() * 30, "detalle suficiente (%d mallas)" % meshes)
	print("armas")
	ok(MechBuilder.weapon_kind("CERPPC") == "ppc" and MechBuilder.weapon_kind("AC10") == "cannon" and MechBuilder.weapon_kind("MG") == "mg" and MechBuilder.weapon_kind("LRM20") == "lrm" and MechBuilder.weapon_kind("ML") == "laser", "clasificación de armas")
	print("terreno")
	var t := HexTerrain.new(); add_child(t); t.generate(6, "des", 42)
	ok(t.heights.size() == Hex.disc(6).size(), "una altura por hexágono")
	ok(t.find_child("Ground", true, false) != null and (t.find_child("Ground", true, false) as MeshInstance3D).mesh.get_surface_count() == 1, "malla de suelo generada")
	print("%d fallos" % fails if fails else "TODO OK")
	get_tree().quit(1 if fails else 0)
