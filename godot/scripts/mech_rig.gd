class_name MechRig
extends Node3D
## Control de un mech: marcha con peso, balanceo del torso, reculada al disparar, salto con propulsores,
## caída, muerte, impactos y miembros destruidos. API pública previa: tons, walking, twist_to(), muzzles, bind().
signal footstep(pos: Vector3, heavy: bool)
signal fell
signal landed

var tons := 50.0
var height := 1.8
var palette := "steel"
var external := false
var tri_estimate := 0
var muzzles: Array = []            ## (compat) Marker3D de cada arma
var muzzle_nodes: Array = []       ## Marker3D por arma: meta kind/loc/key; -Z = dirección de disparo
var jet_flames: Array = []
var jet_light: OmniLight3D
var walking := false
var running := false
var jumping := false
var auto_fx := true                ## genera polvo/destellos solos (Vfx) al pisar o disparar
var smooth_twist := true
var phase := 0.0
var state := "stand"               ## stand | fallen | dead
var dead := false
var hip_l: Node3D; var hip_r: Node3D; var knee_l: Node3D; var knee_r: Node3D; var ankle_l: Node3D; var ankle_r: Node3D
var torso: Node3D; var head: Node3D; var body: Node3D
var shoulder_l: Node3D; var shoulder_r: Node3D; var elbow_l: Node3D; var elbow_r: Node3D
var sway := 0.0

var _t := 0.0
var _blend := 0.0                  ## 0 = quieto, 1 = marcha completa
var _twist_target := 0.0
var _recoil := {}                  ## loc -> impulso
var _flinch := Vector2.ZERO
var _fall := 0.0
var _fall_target := 0.0
var _fall_dir := -1.0
var _land := 0.0
var _jump_amt := 0.0
var _lost := {}
var _rest := {}                    ## nodo -> rotación x de reposo
var _smoke: Node3D
var _fire: Node3D
var _stride := 0
var _phase_seed := 0.0
var _smoothed_hip_y := 0.0
var damage := 0.0

func bind() -> void:
	hip_l = find_child("hip_l", true, false); hip_r = find_child("hip_r", true, false)
	knee_l = find_child("knee_l", true, false); knee_r = find_child("knee_r", true, false)
	ankle_l = find_child("ankle_l", true, false); ankle_r = find_child("ankle_r", true, false)
	torso = find_child("torso", true, false); head = find_child("head", true, false); body = find_child("Body", true, false)
	shoulder_l = find_child("shoulder_l", true, false); shoulder_r = find_child("shoulder_r", true, false)
	elbow_l = find_child("elbow_l", true, false); elbow_r = find_child("elbow_r", true, false)
	for n in [elbow_l, elbow_r, shoulder_l, shoulder_r]:
		if n != null: _rest[n] = (n as Node3D).rotation.x
	_phase_seed = float(hash(name) % 100) / 10.0
	if muzzles.is_empty() and not muzzle_nodes.is_empty(): muzzles = muzzle_nodes.duplicate()

## ---------------------------------------------------------------- API de control
func twist_to(angle: float) -> void:
	_twist_target = clampf(angle, -deg_to_rad(90), deg_to_rad(90))
	if torso != null and (not smooth_twist or not is_inside_tree() or not is_processing()):
		torso.rotation.y = _twist_target

func twist_now(angle: float) -> void:
	_twist_target = clampf(angle, -deg_to_rad(90), deg_to_rad(90))
	if torso != null: torso.rotation.y = _twist_target

func set_jumping(on: bool) -> void:
	if jumping and not on:
		_land = 1.0
		landed.emit()
		if auto_fx and is_inside_tree(): Vfx.landing(get_parent(), global_position, tons)
	jumping = on
	for f in jet_flames: (f as Node3D).visible = on
	if jet_light != null: jet_light.light_energy = 2.5 if on else 0.0

## Reculada y fogonazo. loc: "LA","RA","LT","RT","CT","H" o "" para todas. Devuelve nº de bocas que dispararon.
func fire(loc := "", kind := "") -> int:
	var n := 0
	for m in muzzle_nodes:
		var mm := m as Node3D
		if mm == null or bool(mm.get_meta("destroyed", false)): continue
		if loc != "" and String(mm.get_meta("loc", "")) != loc: continue
		if kind != "" and String(mm.get_meta("kind", "")) != kind: continue
		n += 1
		var l := String(mm.get_meta("loc", ""))
		_recoil[l] = minf(1.5, float(_recoil.get(l, 0.0)) + 0.55 * (1.0 if String(mm.get_meta("kind", "")) in ["cannon", "gauss", "ppc"] else 0.35))
		if auto_fx and is_inside_tree():
			Vfx.muzzle(get_parent(), mm.global_position, -mm.global_transform.basis.z, String(mm.get_meta("kind", "laser")))
	return n

## Primera boca de un lugar (o la n-ésima); null si no hay.
func muzzle_for(loc: String, idx := 0) -> Node3D:
	var c := 0
	for m in muzzle_nodes:
		if String((m as Node3D).get_meta("loc", "")) == loc:
			if c == idx: return m
			c += 1
	return null

func hit(dir := Vector3.BACK, strength := 1.0) -> void:
	var local := global_transform.basis.inverse() * dir
	_flinch += Vector2(local.z, local.x) * strength * 0.06

func fall(forward := true) -> void:
	if state != "stand": return
	state = "fallen"; _fall_target = 1.0; _fall_dir = -1.0 if forward else 1.0

func stand_up() -> void:
	if state == "fallen": _fall_target = 0.0

func die(forward := true) -> void:
	if dead: return
	dead = true; state = "dead"; walking = false; _fall_target = 1.0; _fall_dir = -1.0 if forward else 1.0
	set_jumping(false)
	for mi in find_children("*", "MeshInstance3D", true, false):
		if (mi as MeshInstance3D).name == "mesh" or (mi as MeshInstance3D).name == "detail":
			(mi as MeshInstance3D).material_overlay = ArtMats.scorch()
	if is_inside_tree():
		Vfx.explosion(get_parent(), global_position + Vector3(0, height * 0.55, 0), 1.0 + tons / 50.0)
		set_damage(1.0)

## fracción de estructura perdida (0..1): humo desde 0.3, fuego desde 0.65.
func set_damage(frac: float) -> void:
	damage = clampf(frac, 0.0, 1.0)
	if torso == null or not is_inside_tree(): return
	if damage >= 0.3 and _smoke == null: _smoke = Vfx.smoke_on(torso)
	if _smoke != null: _smoke.set("amount_ratio", clampf(damage, 0.2, 1.0))
	if damage >= 0.65 and _fire == null: _fire = Vfx.fire_on(torso)
	if _fire != null: _fire.set("amount_ratio", clampf((damage - 0.5) * 2.0, 0.2, 1.0))

## Extremidad destruida: LA/RA desaparecen con chispas; LL/RL cojea; H pierde la cabeza; torso chamuscado.
func destroy_location(loc: String) -> void:
	if _lost.has(loc): return
	_lost[loc] = true
	for m in muzzle_nodes:
		if String((m as Node3D).get_meta("loc", "")) == loc: (m as Node3D).set_meta("destroyed", true)
	var node: Node3D = null
	match loc:
		"LA": node = shoulder_l
		"RA": node = shoulder_r
		"LL": node = hip_l
		"RL": node = hip_r
		"H": node = head
	if node != null:
		if is_inside_tree(): Vfx.sparks(get_parent(), node.global_position, 1.0); Vfx.smoke_puff(get_parent(), node.global_position, 1.0)
		if loc == "LL" or loc == "RL":
			node.rotation.x = 0.0
		node.visible = false
	elif torso != null:
		for mi in torso.find_children("mesh", "MeshInstance3D", false, false): (mi as MeshInstance3D).material_overlay = ArtMats.scorch()
		if is_inside_tree(): Vfx.sparks(get_parent(), torso.global_position + Vector3(0, height * 0.2, 0), 1.0)
	set_damage(maxf(damage, 0.35))

func is_lost(loc: String) -> bool:
	return _lost.has(loc)

## ---------------------------------------------------------------- animación
func _process(delta: float) -> void:
	if external or hip_l == null: return
	delta = minf(delta, 0.1)
	_t += delta
	var heavy := clampf(tons / 60.0, 0.5, 1.8)
	var speed := 1.0 / maxf(0.6, sqrt(tons / 50.0))
	# transición quieto/marcha
	var want := 1.0 if (walking and state == "stand" and not jumping) else 0.0
	_blend = move_toward(_blend, want, delta * 3.5)
	if _blend > 0.001:
		phase += delta * 5.4 * speed * (1.45 if running else 1.0)
	var digi := false
	if has_meta("profile"): digi = String((get_meta("profile") as Dictionary).get("leg", "human")) == "digi"
	var A := (0.5 if digi else 0.44) * _blend * (1.25 if running else 1.0)
	var K := (0.95 if digi else 0.75) * _blend
	var sl := sin(phase); var sr := sin(phase + PI)
	var kl := maxf(0.0, cos(phase)); var kr := maxf(0.0, cos(phase + PI))
	var land := _land * (0.5 + 0.1 * heavy)
	var ja := _jump_amt
	_jump_amt = move_toward(_jump_amt, 1.0 if jumping else 0.0, delta * 5.0)
	_land = move_toward(_land, 0.0, delta * 2.4)
	var lim_l := _lost.has("LL"); var lim_r := _lost.has("RL")
	# --- piernas
	if not lim_l:
		hip_l.rotation.x = A * sl + ja * 0.45 + land * 0.2
		knee_l.rotation.x = -K * kl * kl - ja * 0.95 - land * 0.5
	if not lim_r:
		hip_r.rotation.x = A * sr + ja * 0.2 + land * 0.2
		knee_r.rotation.x = -K * kr * kr - ja * 0.5 - land * 0.5
	# pies planos: compensan cadera+rodilla; despegue del talón al empujar
	if ankle_l != null:
		ankle_l.rotation.x = -(hip_l.rotation.x + knee_l.rotation.x) - 0.3 * maxf(0.0, -sl) * _blend + ja * 0.5
		ankle_r.rotation.x = -(hip_r.rotation.x + knee_r.rotation.x) - 0.3 * maxf(0.0, -sr) * _blend + ja * 0.3
	# --- pelvis: la pierna de apoyo baja la cadera; vaivén lateral y guiñada
	var hy := (body.get_child_count() * 0.0)
	var hipy := absf(hip_l.position.y)
	var drop := -hipy * (1.0 - cos(A * absf(sin(phase)))) * 1.2
	var breathe := sin(_t * 1.4 + _phase_seed) * 0.0035 * height * (1.0 - _blend)
	var limp := (-0.07 * height if (lim_l or lim_r) else 0.0)
	var target_y := drop + breathe + limp - land * 0.07 * height + ja * 0.0
	_smoothed_hip_y = lerpf(_smoothed_hip_y, target_y, minf(1.0, delta * 18.0))
	body.position.y = _smoothed_hip_y
	body.position.x = sin(phase) * 0.018 * height * heavy * _blend
	body.rotation.y = sin(phase) * 0.05 * _blend
	body.rotation.z = -sin(phase) * 0.02 * heavy * _blend
	# --- torso: contragiro, balanceo, reculada y sacudida por impactos
	var rec_x := 0.0
	for k in _recoil.keys():
		var v: float = _recoil[k]
		_recoil[k] = move_toward(v, 0.0, delta * 3.0)
		if k in ["LT", "RT", "CT", "H"]: rec_x += v * 0.035 / heavy
	_flinch = _flinch.lerp(Vector2.ZERO, minf(1.0, delta * 6.0))
	if torso != null:
		var tw_goal := _twist_target if (state == "stand") else 0.0
		var step := 1.0 if not smooth_twist else minf(1.0, delta * 9.0)
		torso.rotation.y = lerpf(torso.rotation.y, tw_goal + (-sin(phase) * 0.09 * _blend), step)
		torso.rotation.z = -sin(phase) * 0.035 * heavy * _blend + _flinch.y + sin(_t * 0.9 + _phase_seed) * 0.004
		torso.rotation.x = rec_x + _flinch.x + (0.03 * _blend) + ja * -0.08 + land * 0.12 + sin(_t * 1.4 + _phase_seed) * 0.004
	if head != null:
		head.rotation.y = lerpf(head.rotation.y, -(torso.rotation.y if torso else 0.0) * 0.35 + sin(_t * 0.37 + _phase_seed) * 0.12 * (1.0 - _blend), minf(1.0, delta * 4.0))
		head.rotation.x = -rec_x * 0.8 + sin(phase * 2.0) * 0.015 * _blend
	# --- brazos: balanceo opuesto a las piernas; con armas casi quietos
	_arm_pose(shoulder_l, elbow_l, -sl, "LA", delta, ja)
	_arm_pose(shoulder_r, elbow_r, -sr, "RA", delta, ja)
	# --- propulsores
	if jumping:
		for i in jet_flames.size():
			var f := jet_flames[i] as Node3D
			var fl := 0.85 + 0.25 * sin(_t * 47.0 + i * 1.7) + randf() * 0.1
			f.scale = Vector3(fl * 0.9, fl * (1.0 + 0.4 * sin(_t * 31.0 + i)), fl * 0.9)
	# --- caída
	_fall = move_toward(_fall, _fall_target, delta * (1.6 if _fall_target > _fall else 0.7))
	if _fall > 0.001 or _fall_target > 0.0 or (state == "fallen" and not dead):
		var e := _fall * _fall * (3.0 - 2.0 * _fall)
		rotation.x = _fall_dir * e * deg_to_rad(88.0)
		position.y = lerpf(position.y, position.y, 1.0)
		if torso != null: torso.position.y = lerpf(torso.position.y, torso.position.y, 1.0)
		for n in [hip_l, hip_r]:
			if n != null and n.visible: n.rotation.x = lerpf(n.rotation.x, _fall_dir * -0.25 * e, 0.2)
		if _fall >= 0.999 and state == "fallen" and _fall_target >= 1.0 and not has_meta("fall_notified"):
			set_meta("fall_notified", true); fell.emit()
			if auto_fx and is_inside_tree(): Vfx.landing(get_parent(), global_position, tons * 1.5)
		if _fall <= 0.001 and _fall_target <= 0.0:
			state = "stand"; remove_meta("fall_notified")
	# --- pasos
	var st := int(floor((phase - PI * 0.5) / PI))
	if _blend > 0.5 and st != _stride:
		_stride = st
		var foot := (ankle_l if st % 2 == 0 else ankle_r)
		if foot != null:
			var p := foot.global_position; p.y = global_position.y
			footstep.emit(p, tons >= 60.0)
			if auto_fx and is_inside_tree(): Vfx.footstep(get_parent(), p, tons)

func _arm_pose(sh: Node3D, el: Node3D, swing: float, loc: String, delta: float, ja: float) -> void:
	if sh == null or not sh.visible: return
	var armed := muzzle_for(loc) != null
	var k := 0.22 if armed else 0.5
	var rest_sh: float = _rest.get(sh, 0.0); var rest_el: float = _rest.get(el, 0.0)
	var rec := float(_recoil.get(loc, 0.0))
	sh.rotation.x = lerpf(sh.rotation.x, rest_sh + swing * k * _blend + rec * 0.28 + ja * -0.45 + sin(_t * 1.1 + _phase_seed + (1.0 if loc == "RA" else 0.0)) * 0.01, minf(1.0, delta * 14.0))
	el.rotation.x = lerpf(el.rotation.x, rest_el + maxf(0.0, swing) * 0.35 * _blend + ja * 0.3 + (0.8 if state != "stand" else 0.0) * _fall, minf(1.0, delta * 12.0))
