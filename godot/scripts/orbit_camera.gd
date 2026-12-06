class_name OrbitCamera
extends Camera3D
## Cámara orbital: botón derecho gira, central desplaza, rueda acerca.
var target := Vector3.ZERO
var yaw := deg_to_rad(35.0)
var pitch := deg_to_rad(52.0)
var dist := 14.0
var _rot := false
var _pan := false

func _ready() -> void:
	fov = 45.0; near = 0.05; far = 400.0
	_apply()

func _apply() -> void:
	pitch = clampf(pitch, deg_to_rad(12), deg_to_rad(85)); dist = clampf(dist, 3.0, 40.0)
	var off := Vector3(0, sin(pitch), cos(pitch)).rotated(Vector3.UP, yaw) * dist
	global_position = target + off
	look_at(target, Vector3.UP)

func _unhandled_input(e: InputEvent) -> void:
	if e is InputEventMouseButton:
		match e.button_index:
			MOUSE_BUTTON_RIGHT: _rot = e.pressed
			MOUSE_BUTTON_MIDDLE: _pan = e.pressed
			MOUSE_BUTTON_WHEEL_UP: dist *= 0.9; _apply()
			MOUSE_BUTTON_WHEEL_DOWN: dist *= 1.1; _apply()
	elif e is InputEventMouseMotion:
		if _rot: yaw -= e.relative.x * 0.005; pitch += e.relative.y * 0.004; _apply()
		elif _pan:
			var right := global_transform.basis.x; var fwd := Vector3(-global_transform.basis.z.x, 0, -global_transform.basis.z.z).normalized()
			target += (-right * e.relative.x + fwd * e.relative.y) * dist * 0.0016; _apply()
