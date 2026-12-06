class_name EcoUI
extends RefCounted
## Utilidades comunes de las pantallas del módulo economy: textos ES/EN/DE, resultados de acciones, modales que se reconstruyen,
## controles numéricos e informes de tiradas (ev) de los combates espacial, aéreo y de incursión.

static func T(es: String, en := "", de := "") -> String:
	return UIK.T(es, en, de)

static func C(n) -> String:
	return "%s C" % U.fmt(float(n))

static func X(s: String) -> String:
	return UITr.t(s)

static func st() -> Dictionary:
	return GameState.s

## Procesa el resultado {ok,msg} de una acción: aviso, autoguardado y refresco del hub (y del modal, si lo hay).
static func done(r: Dictionary, modal: ModalWindow = null) -> void:
	AppShell.toast_result(r)
	if r.get("ok", false): SaveManager.autosave()
	if modal != null and is_instance_valid(modal): refill(modal)
	AppShell.refresh()

## Modal cuyo contenido se vuelve a construir con refill(). builder(modal) -> Control.
static func live_modal(title: String, builder: Callable, opts := {}) -> ModalWindow:
	var holder := UIK.vbox(10)
	var m := AppShell.open_modal(title, holder, opts)
	var fill := func() -> void:
		UIK.clear(holder)
		holder.add_child(builder.call(m))
	fill.call()
	m.set_meta("fill", fill)
	return m

static func refill(m: ModalWindow) -> void:
	if m == null or not is_instance_valid(m) or not m.has_meta("fill"): return
	var sc: ScrollContainer = m.body.get_parent()
	var keep := sc.scroll_vertical
	(m.get_meta("fill") as Callable).call()
	m.call_deferred("_fit")
	sc.set_deferred("scroll_vertical", keep)

static func spin(v: float, lo: float, hi: float, step := 1.0, w := 96) -> SpinBox:
	var s := SpinBox.new(); s.min_value = lo; s.max_value = maxf(lo, hi); s.step = step; s.value = clampf(v, lo, maxf(lo, hi))
	s.custom_minimum_size = Vector2(w, 0); s.select_all_on_focus = true
	return s

static func section(title: String, sub := "") -> VBoxContainer:
	var v := UIK.vbox(10)
	var h := UIK.hbox(10); h.add_child(UIK.label(title, "H3"))
	if sub != "": h.add_child(UIK.label(sub, "Sub"))
	v.add_child(h)
	return v

static func note(text: String, kind := "Sub") -> Label:
	return UIK.label(text, kind, true)

static func empty_card(text: String) -> Control:
	var c := UIK.card(); UIK.cbox(c).add_child(UIK.label(text, "Sub", true)); return c

static func grid(cols := 2) -> GridContainer:
	var g := GridContainer.new(); g.columns = cols
	g.add_theme_constant_override("h_separation", 12); g.add_theme_constant_override("v_separation", 12)
	g.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	return g

static func thumb(key: String, px := 80) -> TextureRect:
	var tr_ := TextureRect.new(); tr_.texture = UIGfx.mech_thumb(key, px * 2); tr_.custom_minimum_size = Vector2(px, px)
	tr_.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; tr_.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	return tr_

static func portrait(name: String, px := 52) -> TextureRect:
	var tr_ := TextureRect.new(); tr_.texture = UIGfx.portrait(name, px * 2); tr_.custom_minimum_size = Vector2(px, px)
	tr_.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; tr_.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	return tr_

static func mech_def(key: String) -> Dictionary:
	return GameData.mechs.get(key, {"n": key, "v": "", "t": 0, "w": 0, "j": 0, "hs": 10, "c": 0, "wp": [], "am": []})

static func move_str(d: Dictionary) -> String:
	var w := int(d.get("w", 0))
	return "%d/%d%s" % [w, ceili(w * 1.5), ("/%d" % int(d["j"])) if int(d.get("j", 0)) > 0 else ""]

## "2× Láser medio, Autocañón/5"
static func weapon_summary(wp: Array) -> String:
	var cnt := {}
	for w in wp: cnt[w[0]] = int(cnt.get(w[0], 0)) + 1
	var parts: Array = []
	for k in cnt:
		var nm: String = str(GameData.weapons.get(k, {}).get("n", k))
		parts.append(("%d× " % cnt[k] if cnt[k] > 1 else "") + nm)
	return ", ".join(parts)

static func row_btn(text: String, cb: Callable, kind := "sm", icon := "", disabled := false) -> Button:
	var b := UIK.btn(text, cb, kind, icon); b.disabled = disabled; return b

static func confirm(title: String, text: String, on_yes: Callable, danger := true) -> void:
	Dialogs.confirm(title, text, on_yes, danger)

## Mensajes largos (informes): líneas de texto plano de la lógica, traducidas
static func lines_box(lines: Array) -> Control:
	var v := UIK.vbox(6)
	for l in lines:
		var t := X(str(l))
		v.add_child(UIK.rich(t))
	return v

# ---------------------------------------------------------------- informes de tiradas (ev)
const COL_P := "#5d9be0"
const COL_E := "#e0675c"

static func _nm(n: String, side: String) -> String:
	return "[color=%s][b]%s[/b][/color]" % [COL_P if side == "p" else COL_E, n]

static func ev_bbcode(ev: Array, arcn: Dictionary) -> String:
	var out: Array = []
	for e in ev:
		match str(e.get("k", "txt")):
			"sec": out.append("\n[color=#d2b25f][b]%s[/b][/color]" % X(str(e.t)))
			"txt": out.append(X(str(e.t)))
			"atk":
				var parts: Array = []
				for p in e.get("parts", []): parts.append("%s %d" % [X(str(p[0])), int(p[1])])
				var dice: Array = e.get("dice", [])
				out.append("%s → %s · %s · %s %d+ (%s) · %s %s → %s" % [_nm(str(e.a), str(e.get("as", "p"))), _nm(str(e.t), str(e.get("ts", "e"))), X(str(e.w)), T("necesita", "needs", "braucht"), int(e.need), ", ".join(parts), T("2d6", "2d6", "2W6"), "%s=%d" % [str(dice), int(e.roll)], ("[color=#5fb383][b]%s[/b][/color]" % T("IMPACTO", "HIT", "TREFFER")) if e.hit else ("[color=#9fb0bb]%s[/color]" % T("falla", "miss", "daneben"))])
			"sdmg":
				var an: String = X(str(arcn.get(str(e.arc), str(e.arc))))
				out.append("   %s: %s %s −%s · %s %d→%d · %s %d→%d" % [_nm(str(e.u), str(e.get("us", "e"))), T("blindaje", "armor", "Panzerung"), an, U.fmt(float(e.dmg)), T("blindaje", "armor", "Panzerung"), int(e.a0), int(e.a1), T("estructura", "structure", "Struktur"), int(e.s0), int(e.s1)])
			"scrit":
				out.append("   %s: %s %s=%d → %s" % [_nm(str(e.u), str(e.get("us", "e"))), T("crítico", "critical", "Kritisch"), str(e.get("dice", [])), int(e.get("roll", 0)), X(str(e.get("res", T("sin efecto", "no effect", "ohne Wirkung"))))])
			"chk":
				out.append("%s · %s: %s %d+ · %s=%d → %s" % [_nm(str(e.n), str(e.get("side", "p"))), X(str(e.title)), T("necesita", "needs", "braucht"), int(e.need), str(e.get("dice", [])), int(e.roll), X(str(e.okT if e.ok else e.failT))])
			_:
				if e.has("t"): out.append(X(str(e.t)))
	return "\n".join(out)

static func ev_modal(title: String, ev: Array, arcn: Dictionary, btn_text: String, on_close: Callable, lock := true) -> ModalWindow:
	var r := UIK.rich(ev_bbcode(ev, arcn))
	return AppShell.open_modal(title, r, {"lock": lock, "width": 980, "buttons": [{"text": btn_text, "kind": "pri", "cb": on_close}]})

# ---------------------------------------------------------------- resúmenes traducidos
static func _wnames(wp: Array) -> String:
	var cnt := {}
	for w in wp: cnt[w[0]] = int(cnt.get(w[0], 0)) + 1
	var parts: Array = []
	for k in cnt: parts.append(("%d× " % cnt[k] if cnt[k] > 1 else "") + str(GameData.weapons.get(k, {}).get("n", k)))
	return ", ".join(parts)

static func aero_sum(d: Dictionary) -> String:
	return T("%s t · empuje %s/%s · estructura %s · blindaje %d · %s bombas · %s", "%s t · thrust %s/%s · structure %s · armor %d · %s bombs · %s", "%s t · Schub %s/%s · Struktur %s · Panzerung %d · %s Bomben · %s") % [Eco.ns(d.t), Eco.ns(d.ts), Eco.ns(d.tm), Eco.ns(d.si), int(Eco.sum_vals(d.ar)), Eco.ns(d.bb), _wnames(d.wp)]

static func sup_sum(d: Dictionary, kind: String) -> String:
	if kind == "inf":
		return T("%d soldados · mov %s%s · %s", "%d soldiers · move %s%s · %s", "%d Soldaten · Bew. %s%s · %s") % [int(d.n0), Eco.ns(d.w), (" / " + T("salto", "jump", "Sprung") + " " + Eco.ns(d.j)) if Eco.b(d.get("j")) else "", _wnames(d.wp)]
	var mv := T("aerodeslizador", "hover", "Luftkissen") if d.get("mv") == "hv" else T("orugas", "tracked", "Ketten")
	return T("%s t · mov %s (%s) · blindaje %d · %s", "%s t · move %s (%s) · armor %d · %s", "%s t · Bew. %s (%s) · Panzerung %d · %s") % [Eco.ns(d.t), Eco.ns(d.w), mv, int(Eco.sum_vals(d.ar)), _wnames(d.wp)]
