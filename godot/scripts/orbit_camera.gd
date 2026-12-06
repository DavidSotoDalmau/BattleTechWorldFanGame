class_name OrbitCamera
extends Camera3D
## Cámara orbital con suavizado: botón derecho gira, central desplaza, rueda acerca. API: target, yaw, pitch, dist,
## focus(pos), shake(amount), limits(). Teclas WASD/flechas desplazan si pan_keys.
var target := Vector3.ZERO
var yaw := deg_to_rad(35.0)
var pitch := deg_to_rad(52.0)
var dist := 14.0
var smooth := true
var pan_keys := true
var min_dist := 3.0
var max_dist := 40.0
var bounds := 16.0
var _rot := false
var _pan := false
var _t_target := Vector3.ZERO
var _yaw_t := 0.0
var _pitch_t := 0.0
var _dist_t := 0.0
var _shake := 0.0
var _last := [Vector3.ZERO, 0.0, 0.0, 0.0]

func _ready() -> void:
	fov = 45.0; near = 0.05; far = 400.0
	_t_target = target; _yaw_t = yaw; _pitch_t = pitch; _dist_t = dist
	_apply()

func _apply() -> void:
	pitch = clampf(pitch, deg_to_rad(12), deg_to_rad(85)); dist = clampf(dist, min_dist, max_dist)
	_pitch_t = clampf(_pitch_t, deg_to_rad(12), deg_to_rad(85)); _dist_t = clampf(_dist_t, min_dist, max_dist)
	var off := Vector3(0, sin(pitch), cos(pitch)).rotated(Vector3.UP, yaw) * dist
	var sh := Vector3(randf() - 0.5, randf() - 0.5, randf() - 0.5) * _shake
	global_position = target + off + sh
	look_at(target + sh * 0.3, Vector3.UP)

func focus(pos: Vector3, d := -1.0) -> void:
	_t_target = pos
	if d > 0.0: _dist_t = d
	if not smooth: target = pos; dist = _dist_t; _apply()

func shake(amount := 0.3) -> void:
	_shake = maxf(_shake, amount)

func _process(delta: float) -> void:
	# cambios externos (cam.target = ..., cam.yaw = ...) pasan a ser el objetivo del suavizado
	if target != _last[0]: _t_target = target
	if yaw != _last[1]: _yaw_t = yaw
	if pitch != _last[2]: _pitch_t = pitch
	if dist != _last[3]: _dist_t = dist
	if pan_keys and is_inside_tree():
		var v := Vector2(Input.get_action_strength("ui_right") - Input.get_action_strength("ui_left"), Input.get_action_strength("ui_down") - Input.get_action_strength("ui_up"))
		if v != Vector2.ZERO:
			var right := global_transform.basis.x; var fwd := Vector3(-global_transform.basis.z.x, 0, -global_transform.basis.z.z).normalized()
			_t_target += (right * v.x - fwd * v.y) * dist * delta * 0.9
	_t_target.x = clampf(_t_target.x, -bounds * 1.5, bounds * 1.5); _t_target.z = clampf(_t_target.z, -bounds * 1.7, bounds * 1.7)
	var k := 1.0 - exp(-delta * 10.0) if smooth else 1.0
	target = target.lerp(_t_target, k); yaw = lerp_angle(yaw, _yaw_t, k); pitch = lerpf(pitch, _pitch_t, k); dist = lerpf(dist, _dist_t, k)
	_shake = move_toward(_shake, 0.0, delta * 1.5)
	_apply()
	_last = [target, yaw, pitch, dist]

func _unhandled_input(e: InputEvent) -> void:
	if e is InputEventMouseButton:
		match e.button_index:
			MOUSE_BUTTON_RIGHT: _rot = e.pressed
			MOUSE_BUTTON_MIDDLE: _pan = e.pressed
			MOUSE_BUTTON_WHEEL_UP: _dist_t *= 0.9
			MOUSE_BUTTON_WHEEL_DOWN: _dist_t *= 1.1
		if not smooth: dist = _dist_t; _apply()
	elif e is InputEventMouseMotion:
		if _rot:
			_yaw_t -= e.relative.x * 0.005; _pitch_t += e.relative.y * 0.004
		elif _pan:
			var right := global_transform.basis.x; var fwd := Vector3(-global_transform.basis.z.x, 0, -global_transform.basis.z.z).normalized()
			_t_target += (-right * e.relative.x + fwd * e.relative.y) * dist * 0.0016
		if not smooth:
			yaw = _yaw_t; pitch = _pitch_t; target = _t_target; _apply()
