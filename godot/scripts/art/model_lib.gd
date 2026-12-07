class_name ModelLib
extends RefCounted
## Modelos glTF propios asignados a unidades (data/model_map.json). Si el archivo no existe se usa el modelo procedural.
## Busca cada archivo en las carpetas "dirs" del mapa (res://models/..., user://models/...), lo normaliza (suelo en y=0,
## centrado, tamaño de juego, mirando a -Z) y lo devuelve envuelto en un Node3D. Los .glb pesados NO están en el repositorio
## (godot/models/ está en .gitignore): cópialos con tools/install_models.py.
const MAP_PATH := "res://data/model_map.json"
static var _map := {}
static var enabled := true   ## las pruebas de modelos procedurales lo desactivan
static var _tpl := {}   ## ruta -> Node3D plantilla (sin árbol)

static func map() -> Dictionary:
	if _map.is_empty():
		var f := FileAccess.open(MAP_PATH, FileAccess.READ)
		if f != null:
			var v: Variant = JSON.parse_string(f.get_as_text())
			if v is Dictionary: _map = v
	return _map

## categoría: mechs | vehicles | turrets | aero
static func file_for(category: String, key: String) -> String:
	var c: Variant = map().get(category, {})
	return String((c as Dictionary).get(key, "")) if c is Dictionary else ""

static func find_path(file: String) -> String:
	if file == "": return ""
	for dir in map().get("dirs", ["res://models/"]):
		var p: String = String(dir) + file
		if ResourceLoader.exists(p) or FileAccess.file_exists(p): return p
	return ""

static func _raw(path: String) -> Node3D:
	if _tpl.has(path): return (_tpl[path] as Node3D).duplicate() as Node3D
	var root: Node3D = null
	if ResourceLoader.exists(path):
		var s: Resource = load(path)
		if s is PackedScene: root = (s as PackedScene).instantiate() as Node3D
	if root == null:
		var doc := GLTFDocument.new(); var st := GLTFState.new()
		if doc.append_from_file(ProjectSettings.globalize_path(path), st) == OK:
			root = doc.generate_scene(st) as Node3D
	if root == null: return null
	_tpl[path] = root
	return root.duplicate() as Node3D

## Para mallas con esqueleto la escala del nodo "Armature" se compensa con la de los huesos (cm vs m): se ignora todo lo que hay por encima del Skeleton3D.
static func _aabb(n: Node3D, xf: Transform3D, base := Transform3D.IDENTITY, skel_reset := false) -> AABB:
	if skel_reset and n is Skeleton3D: xf = base * (n as Skeleton3D).transform
	var r := AABB(); var has := false
	if n is MeshInstance3D and (n as MeshInstance3D).mesh != null:
		r = xf * (n as MeshInstance3D).get_aabb(); has = true
	for c in n.get_children():
		if c is Node3D:
			var a := _aabb(c as Node3D, xf * (c as Node3D).transform, base, skel_reset)
			if a.size != Vector3.ZERO or a.position != Vector3.ZERO:
				r = a if not has else r.merge(a); has = true
	return r

## Normaliza `root` y lo devuelve envuelto. fit: "height" (altura = target) | "length" (largo en Z = target) | "max" (mayor dimensión = target).
static func normalize(root: Node3D, yaw_deg: float, fit: String, target: float) -> Node3D:
	var wrap := Node3D.new(); wrap.name = "Model"
	var rot := Transform3D(Basis(Vector3.UP, deg_to_rad(yaw_deg)), Vector3.ZERO)
	var bb := _aabb(root, rot * root.transform, rot * root.transform, true)
	var dim := bb.size.y
	if fit == "length": dim = bb.size.z
	elif fit == "max": dim = maxf(bb.size.x, maxf(bb.size.y, bb.size.z))
	var s := target / dim if dim > 0.0001 else 1.0
	var pivot := Node3D.new(); pivot.name = "Fit"; wrap.add_child(pivot)
	pivot.scale = Vector3.ONE * s
	pivot.position = Vector3(-(bb.position.x + bb.size.x * 0.5) * s, -bb.position.y * s, -(bb.position.z + bb.size.z * 0.5) * s)
	var yawn := Node3D.new(); yawn.name = "Yaw"; pivot.add_child(yawn); yawn.rotation.y = deg_to_rad(yaw_deg)
	yawn.add_child(root)
	wrap.set_meta("height", bb.size.y * s)
	wrap.set_meta("size", bb.size * s)
	return wrap

## Devuelve el modelo ya normalizado para esa unidad, o null si no hay modelo asignado o falta el archivo.
static func make(category: String, key: String, fit_target: float) -> Node3D:
	if not enabled: return null
	var path := find_path(file_for(category, key))
	if path == "": return null
	var raw := _raw(path)
	if raw == null: return null
	var yaws: Dictionary = map().get("yaw", {})
	var yk: Dictionary = map().get("yaw_key", {})
	var yaw := float(yk.get(category + ":" + key, yaws.get(category, 0.0)))
	var fit := "height" if category == "mechs" else ("max" if category in ["turrets", "ships"] else "length")
	return normalize(raw, yaw, fit, fit_target)

const _FX := {"LA": -0.42, "LT": -0.22, "CT": 0.0, "RT": 0.22, "RA": 0.42, "H": 0.0, "L": -0.35, "R": 0.35}
const _FY := {"LA": 0.55, "RA": 0.55, "LT": 0.62, "RT": 0.62, "CT": 0.62, "H": 0.9}

## Los modelos externos no traen bocas de fuego: crea un Marker3D por arma en el frente del modelo (-Z) con meta kind/loc/key.
static func add_muzzles(model: Node3D, wps: Array, out: Array) -> void:
	if model == null or not model.has_meta("size"): return
	var sz: Vector3 = model.get_meta("size")
	for i in maxi(1, wps.size()):
		var key := "ML"; var loc := "CT"
		if i < wps.size(): key = String(wps[i][0]); loc = String(wps[i][1])
		var m := Marker3D.new(); m.name = "muz_%s_%d" % [loc, i]
		m.position = Vector3(float(_FX.get(loc, 0.0)) * sz.x + float((i % 3) - 1) * 0.06 * sz.x, float(_FY.get(loc, 0.55)) * sz.y, -sz.z * 0.5)
		m.set_meta("kind", MechBuilder.weapon_kind(key)); m.set_meta("loc", loc); m.set_meta("key", key)
		model.add_child(m); out.append(m)

## DropShips con modelo: 4 llamas bajo el casco y 6 bocas de torreta repartidas alrededor (como los procedurales).
static func add_ship_extras(model: Node3D, flames: Array, muzzles: Array) -> void:
	if model == null or not model.has_meta("size"): return
	var sz: Vector3 = model.get_meta("size")
	var r := maxf(sz.x, sz.z) * 0.5
	for i in 4:
		var a := TAU * i / 4.0 + PI * 0.25
		var fl := MeshInstance3D.new(); var cm := CylinderMesh.new(); cm.top_radius = r * 0.08; cm.bottom_radius = 0.0; cm.height = sz.y * 0.4
		fl.mesh = cm; fl.material_override = ArtMats.glow(Color(0.5, 0.7, 1.0, 0.8), null, 2.0)
		fl.position = Vector3(cos(a) * r * 0.3, -cm.height * 0.5 + sz.y * 0.05, sin(a) * r * 0.3); fl.visible = false
		fl.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; model.add_child(fl); flames.append(fl)
	for i in 6:
		var a2 := TAU * (i + 0.5) / 6.0
		var dir := Vector3(cos(a2), 0, sin(a2))
		var m := Marker3D.new(); m.name = "muz_%d" % i
		m.transform = Transform3D(Basis.looking_at(dir, Vector3.UP), Vector3(dir.x * r * 0.95, sz.y * (0.32 + float(i % 2) * 0.25), dir.z * r * 0.95))
		m.set_meta("kind", "ppc" if i % 3 == 0 else "laser"); m.set_meta("loc", "T")
		model.add_child(m); muzzles.append(m)
