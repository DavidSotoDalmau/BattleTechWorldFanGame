class_name SWC
extends RefCounted
## Ayudas comunes de las pantallas de world y city: ventanas con contenido que se reconstruye, texto de la lógica traducido, tirada de dados,
## selección de actor, refresco del hub. Todo con `static func` salvo `Win`.

static func T(es: String, en: String = "", de: String = "") -> String:
	return I18n.tx(es, en, de)

## Texto en español de la lógica (puede llevar BBCode) -> RichTextLabel traducido
static func rich(text: String) -> RichTextLabel:
	return UIK.rich(UITr.t(text))

static func lines_box(lines: Array) -> Control:
	var v := UIK.vbox(4)
	for l in lines: v.add_child(rich(str(l)))
	return v

static func plain(text: String) -> String:
	## quita BBCode (para pruebas y tooltips)
	var re := RegEx.create_from_string("\\[/?[a-z]+(=[^\\]]*)?\\]")
	return re.sub(text, "", true)

static func fmt(n: Variant) -> String:
	return U.fmt(float(n))

static func refresh_hub() -> void:
	AppShell.refresh()

static func save() -> void:
	SaveManager.autosave()

static func toast(text: String, kind := "info") -> void:
	AppShell.toast(UITr.t(text), kind)

## Cierra todas las ventanas de modal
static func close_all() -> void:
	AppShell.close_modals()

## Ventana con contenido que se reconstruye entero: `build.call(win)` rellena `win.box`. `win.refresh()` repite.
class Win extends RefCounted:
	var modal: ModalWindow
	var box: VBoxContainer
	var build: Callable
	var data: Dictionary = {}
	func open(title: String, builder: Callable, opts: Dictionary = {}) -> Win:
		build = builder
		box = UIK.vbox(10)
		var o := opts.duplicate(); o["buttons"] = opts.get("buttons", []); o["close_button"] = opts.get("close_button", false)
		modal = AppShell.open_modal(title, box, o)
		build.call(self)
		return self
	func refresh() -> void:
		if not is_instance_valid(box): return
		UIK.clear(box)
		build.call(self)
		if is_instance_valid(modal): modal.call_deferred("_fit")
	func close() -> void:
		if is_instance_valid(modal): modal.close()
	func set_title(t: String) -> void:
		if is_instance_valid(modal): modal.title_label.text = t

static func win(title: String, builder: Callable, opts: Dictionary = {}) -> Win:
	return Win.new().open(title, builder, opts)

## Selector de piloto con las probabilidades; cb recibe el id
static func warrior_picker(sel: Variant, cb: Callable) -> OptionButton:
	var items: Array = []
	for w in GameState.s.get("warriors", []): items.append([w["id"], w["name"] + (" ★" if w.get("pc", false) else "")])
	return UIK.option(items, sel, cb)

## Descripción corta de una tirada: "2d6 = 9 (necesitas 8+) · éxito"
static func roll_text(ev: Dictionary) -> String:
	var d: Array = ev.get("dice", [])
	var ds := " + ".join(d.map(func(x): return str(x))) if d.size() > 0 else ""
	return "%s %s = %d · %s %d+ · %s" % ["2d6", ("(" + ds + ")") if ds != "" else "", int(ev.get("roll", 0)), T("necesitas", "needs", "nötig"), int(ev.get("need", 0)),
		T("ÉXITO", "SUCCESS", "ERFOLG") if ev.get("ok", false) else T("FALLO", "FAILURE", "FEHLSCHLAG")]

## Caja con la animación de dados y el resultado. `on_done` se llama al terminar la animación.
static func dice_box(ev: Dictionary, on_done: Callable = Callable()) -> Control:
	var v := UIK.vbox(6)
	var dv := DiceView.new(); dv.custom_minimum_size = Vector2(0, 92); dv.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	v.add_child(dv)
	var l := UIK.label(roll_text(ev), "Ok" if ev.get("ok", false) else "Bad", true); l.visible = false; l.name = "RollText"
	v.add_child(l)
	dv.setup(ev.get("dice", [1, 1]), bool(ev.get("ok", false)), func():
		l.visible = true
		if on_done.is_valid(): on_done.call())
	return v

static func ask_name(title: String, label: String, default_text: String, on_ok: Callable) -> void:
	var box := UIK.vbox(10)
	box.add_child(UIK.label(label, "Sub", true))
	var e := LineEdit.new(); e.text = default_text; e.max_length = 28; e.name = "NameEdit"; box.add_child(e)
	AppShell.open_modal(title, box, {"buttons": [{"text": T("Cancelar", "Cancel", "Abbrechen")}, {"text": T("Aceptar", "OK", "OK"), "kind": "pri", "cb": func(): on_ok.call(e.text)}]})
