class_name MechRig
extends Node3D
## Control de un mech: ciclo de marcha, giro de torso y retroceso al disparar.
var tons := 50.0
var external := false
var muzzles: Array = []
var walking := false
var phase := 0.0
var hip_l: Node3D; var hip_r: Node3D; var knee_l: Node3D; var knee_r: Node3D; var torso: Node3D
var sway := 0.0

func bind() -> void:
	hip_l = find_child("hip_l", true, false); hip_r = find_child("hip_r", true, false)
	knee_l = find_child("knee_l", true, false); knee_r = find_child("knee_r", true, false)
	torso = find_child("torso", true, false)

func _process(delta: float) -> void:
	if external or hip_l == null: return
	var speed := 1.0 / maxf(0.5, tons / 50.0)
	if walking:
		phase += delta * 5.5 * speed
		var a := sin(phase) * 0.55; var b := sin(phase + PI) * 0.55
		hip_l.rotation.x = a; hip_r.rotation.x = b
		knee_l.rotation.x = maxf(0.0, -cos(phase)) * 0.7; knee_r.rotation.x = maxf(0.0, cos(phase)) * 0.7
		torso.rotation.z = sin(phase) * 0.035
		get_child(0).position.y = absf(sin(phase)) * 0.035 * (tons / 50.0)
	else:
		for n in [hip_l, hip_r, knee_l, knee_r]: n.rotation.x = lerpf(n.rotation.x, 0.0, minf(1.0, delta * 8.0))
		torso.rotation.z = lerpf(torso.rotation.z, 0.0, minf(1.0, delta * 8.0))
		get_child(0).position.y = lerpf(get_child(0).position.y, 0.0, minf(1.0, delta * 8.0))

func twist_to(angle: float) -> void:
	if torso != null: torso.rotation.y = clampf(angle, -deg_to_rad(90), deg_to_rad(90))
