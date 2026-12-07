class_name UnitRig
extends Node3D
## Control común de vehículos, infantería, cazas, naves y edificios generados por art/*.gd.
## moving: avanza (orugas/ruedas giran, hover oscila, infantería camina, caza con motor). turret: Node3D giratorio.
signal destroyed
var kind := "vehicle"              ## vehicle | infantry | aero | ship | building
var moving := false
var tons := 0.0
var height := 1.0
var turret: Node3D
var muzzle_nodes: Array = []
var muzzles: Array = []
var wheels: Array = []             ## nodos que giran sobre X al avanzar (radio en meta "r")
var hovers: Array = []             ## nodos que oscilan (hover/ventiladores)
var walkers: Array = []            ## figuras de infantería: {root, leg_a, leg_b, arm}
var flames: Array = []             ## llamas de motor/propulsor
var spinners: Array = []           ## hélices/ventiladores/radar: giran siempre sobre eje Y
var dead := false
var auto_fx := true
var tri_estimate := 0
var _t := 0.0
var _phase := 0.0
var _recoil := 0.0
var _flinch := 0.0
var _turret_target := 0.0
var _smoke: Node3D
var damage := 0.0
var engines_on := false
var anim_player: AnimationPlayer   ## modelos externos con animaciones (DropShips): Aterrizaje, Despegue, Abrir_Rampa, Cerrar_Rampa

func twist_to(angle: float) -> void:
	_turret_target = angle
	if turret != null and (not is_inside_tree() or not is_processing()): turret.rotation.y = angle

func set_engines(on: bool) -> void:
	engines_on = on
	for f in flames: (f as Node3D).visible = on

func fire(loc := "", kind_f := "") -> int:
	var n := 0
	for m in muzzle_nodes:
		var mm := m as Node3D
		if kind_f != "" and String(mm.get_meta("kind", "")) != kind_f: continue
		n += 1; _recoil = minf(1.5, _recoil + 0.5)
		if auto_fx and is_inside_tree(): Vfx.muzzle(get_parent(), mm.global_position, -mm.global_transform.basis.z, String(mm.get_meta("kind", "laser")))
	return n

func muzzle_for(_loc := "", idx := 0) -> Node3D:
	if muzzle_nodes.is_empty(): return null
	return muzzle_nodes[idx % muzzle_nodes.size()]

func hit(_dir := Vector3.BACK, strength := 1.0) -> void:
	_flinch = minf(1.0, _flinch + 0.4 * strength)

func set_damage(frac: float) -> void:
	damage = clampf(frac, 0.0, 1.0)
	if damage >= 0.3 and _smoke == null and is_inside_tree(): _smoke = Vfx.smoke_on(self)
	if _smoke != null: _smoke.set("amount_ratio", clampf(damage, 0.2, 1.0))

func die() -> void:
	if dead: return
	dead = true; moving = false
	for mi in find_children("*", "MeshInstance3D", true, false):
		var m := mi as MeshInstance3D
		if m.name == "mesh" or m.name == "detail": m.material_overlay = ArtMats.scorch()
	for f in flames: (f as Node3D).visible = false
	if is_inside_tree():
		Vfx.explosion(get_parent(), global_position + Vector3(0, height * 0.5, 0), clampf(1.0 + height * 0.5, 1.0, 4.0))
		Vfx.fire_on(self)
		set_damage(1.0)
	destroyed.emit()

func _process(delta: float) -> void:
	delta = minf(delta, 0.1); _t += delta
	if dead: return
	if moving: _phase += delta * 7.0
	for w in wheels:
		var n := w as Node3D
		n.rotation.x += delta * (9.0 if moving else 0.0) / maxf(0.05, float(n.get_meta("r", 0.1))) * 0.25
	for h in hovers:
		var n := h as Node3D
		var base: float = n.get_meta("y0", 0.0)
		n.position.y = base + sin(_t * 3.0 + float(n.get_meta("ph", 0.0))) * 0.012 * (1.5 if moving else 1.0)
		n.rotation.z = sin(_t * 1.7) * 0.012 + (0.02 if moving else 0.0)
	for s in spinners: (s as Node3D).rotate_y(delta * float(( s as Node3D).get_meta("spd", 12.0)))
	for w in walkers:
		var d: Dictionary = w
		var a: float = sin(_phase + float(d["ph"])) * (0.6 if moving else 0.0)
		(d["leg_a"] as Node3D).rotation.x = a; (d["leg_b"] as Node3D).rotation.x = -a
		if d.has("arm") and d["arm"] != null: (d["arm"] as Node3D).rotation.x = -a * 0.3
		(d["root"] as Node3D).position.y = absf(sin(_phase + float(d["ph"]))) * 0.012 * (1.0 if moving else 0.0)
	if turret != null:
		turret.rotation.y = lerp_angle(turret.rotation.y, _turret_target, minf(1.0, delta * 8.0))
		turret.position.z = lerpf(turret.position.z, 0.0, minf(1.0, delta * 6.0)) + _recoil * 0.004
	_recoil = move_toward(_recoil, 0.0, delta * 3.0)
	_flinch = move_toward(_flinch, 0.0, delta * 3.0)
	rotation.z = sin(_t * 60.0) * 0.01 * _flinch
	for i in flames.size():
		var f := flames[i] as Node3D
		if f.visible:
			var fl := 0.85 + 0.2 * sin(_t * 41.0 + i * 1.3)
			f.scale = Vector3(fl, fl * (1.0 + 0.3 * sin(_t * 29.0 + i)), fl)

## ---------------------------------------------------------------- animaciones de modelos externos (no-op en los procedurales)
func bind_anims() -> void:
	var l := find_children("*", "AnimationPlayer", true, false)
	anim_player = l[0] as AnimationPlayer if l.size() > 0 else null

func has_anim(nm: String) -> bool:
	return anim_player != null and anim_player.has_animation(nm)

## Reproduce la animación y devuelve su duración en segundos (0.0 si no existe). backwards: de atrás hacia delante.
func play_anim(nm: String, speed := 1.0, backwards := false) -> float:
	if not has_anim(nm): return 0.0
	var len_s := anim_player.get_animation(nm).length
	if backwards: anim_player.play(nm, -1, -absf(speed), true)
	else: anim_player.play(nm, -1, absf(speed))
	return len_s / maxf(absf(speed), 0.01)

func takeoff(speed := 1.0) -> float: return play_anim("Despegue", speed)
func land(speed := 1.0) -> float: return play_anim("Aterrizaje", speed)
func open_ramp(speed := 1.0) -> float: return play_anim("Abrir_Rampa", speed)
func close_ramp(speed := 1.0) -> float: return play_anim("Cerrar_Rampa", speed)
