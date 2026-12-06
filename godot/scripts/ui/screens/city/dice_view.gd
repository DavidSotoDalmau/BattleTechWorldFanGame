class_name DiceView
extends Control
## Dos dados 2d6 que ruedan y se asientan en el resultado (animación de 40-tiradas). `DiceView.fast = true` (pruebas) los muestra ya asentados.
static var fast := false
var dice: Array = [1, 1]
var good := false
var t := 1.0          # 0 = rodando, 1 = asentado
var _shown: Array = [1, 1]
var _on_done: Callable
var _acc := 0.0
var _rg := RandomNumberGenerator.new()   # propio: la animación no consume el Rng de la partida

func setup(d: Array, ok: bool, on_done: Callable = Callable()) -> void:
	dice = d if d.size() >= 2 else [1, 1]
	good = ok; _on_done = on_done
	if fast:
		t = 1.0; _shown = dice.duplicate(); queue_redraw()
		if _on_done.is_valid(): _on_done.call_deferred()
		return
	t = 0.0
	var tw := create_tween()
	tw.tween_property(self, "t", 1.0, 0.85).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_OUT)
	tw.tween_callback(func():
		_shown = dice.duplicate(); queue_redraw()
		if _on_done.is_valid(): _on_done.call())

func _process(dt: float) -> void:
	if t < 1.0:
		_acc += dt
		if _acc > 0.06 - 0.04 * t:
			_acc = 0.0
			_shown = [_rg.randi_range(1, 6), _rg.randi_range(1, 6)]
		queue_redraw()

func _draw() -> void:
	var sz := 64.0
	var cx := size.x * 0.5
	var cy := size.y * 0.5
	var shown := _shown if t < 1.0 else dice
	for i in 2:
		var off := (i - 0.5) * (sz + 26)
		var jig := (1.0 - t)
		var c := Vector2(cx + off + sin(Time.get_ticks_msec() * 0.03 + i * 2.0) * 14.0 * jig, cy - absf(sin(Time.get_ticks_msec() * 0.012 + i)) * 12.0 * jig)
		var rot := (1.0 - t) * (Time.get_ticks_msec() * 0.01 * (1 if i == 0 else -1))
		draw_set_transform(c, rot, Vector2.ONE)
		var rect := Rect2(-sz / 2, -sz / 2, sz, sz)
		var col := UITheme.INK if t < 1.0 else (Color("dfe9d9") if good else Color("efd9d6"))
		var sb := UITheme.box(col, UITheme.BRASS_D if t >= 1.0 else UITheme.LINE, 2, 10, Vector4(0, 0, 0, 0))
		draw_style_box(sb, rect)
		var pips: Array = _pips(int(shown[i]))
		for p in pips:
			draw_circle(Vector2(p.x, p.y) * sz * 0.27, sz * 0.075, Color("1a2630"))
	draw_set_transform(Vector2.ZERO, 0.0, Vector2.ONE)

func _pips(n: int) -> Array:
	var a := Vector2(-1, -1); var b := Vector2(1, -1); var c := Vector2(-1, 0); var d := Vector2(0, 0); var e := Vector2(1, 0); var f := Vector2(-1, 1); var g := Vector2(1, 1)
	match n:
		1: return [d]
		2: return [a, g]
		3: return [a, d, g]
		4: return [a, b, f, g]
		5: return [a, b, d, f, g]
	return [a, b, c, e, f, g]
