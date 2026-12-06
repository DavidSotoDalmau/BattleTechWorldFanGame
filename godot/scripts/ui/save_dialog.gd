class_name SaveDialog
extends RefCounted
## Gestor de partidas: guardar/cargar/borrar en huecos, exportar JSON y importar una partida web (pegando JSON o desde archivo).

static func open(hub: Control = null) -> ModalWindow:
	var box := UIK.vbox(10)
	var in_game := not GameState.s.is_empty() and hub != null
	for sl in SaveManager.SLOTS:
		var info := SaveManager.info(sl)
		var card := UIK.card(); var cb := UIK.cbox(card)
		var title := UIK.T("Autoguardado", "Autosave", "Automatisch") if sl == "auto" else UIK.T("Hueco %s", "Slot %s", "Platz %s") % sl.trim_prefix("slot")
		var h := UIK.hbox(12)
		var v := UIK.vbox(0); v.add_child(UIK.label(title, "Brass"))
		v.add_child(UIK.label("%s · %s · %s C · %d mechs" % [info["name"], info["date"], U.fmt(info["cb"]), info["mechs"]] if not info.is_empty() else UIK.T("Vacío", "Empty", "Leer"), "Sub"))
		h.add_child(v); h.get_child(0).size_flags_horizontal = Control.SIZE_EXPAND_FILL
		if in_game and sl != "auto": h.add_child(UIK.btn(UIK.T("Guardar", "Save", "Speichern"), func(): _save(sl, hub), "sm", "save"))
		var ld := UIK.btn(UIK.T("Cargar", "Load", "Laden"), func(): _load(sl), "sm", "load"); ld.disabled = info.is_empty(); h.add_child(ld)
		var dl := UIK.btn("", func(): SaveManager.delete_slot(sl); _reopen(hub), "sm", "close"); dl.disabled = info.is_empty(); h.add_child(dl)
		cb.add_child(h); box.add_child(card)
	box.add_child(UIK.hsep())
	box.add_child(UIK.label(UIK.T("Importar una partida de la versión web", "Import a save from the web version", "Spielstand der Webversion importieren"), "H3"))
	box.add_child(UIK.label(UIK.T("Pega el JSON de la partida (en la web: localStorage «bt_fasa_campaign_v1») o elige un archivo .json.", "Paste the save JSON (on the web: localStorage \"bt_fasa_campaign_v1\") or pick a .json file.", "Füge das JSON des Spielstands ein (im Web: localStorage „bt_fasa_campaign_v1“) oder wähle eine .json-Datei."), "Sub", true))
	var te := TextEdit.new(); te.custom_minimum_size = Vector2(0, 120); te.placeholder_text = "{\"mechs\": [...], \"cb\": ..., \"day\": ...}"; te.name = "ImportText"; box.add_child(te)
	var row := UIK.hbox(10)
	row.add_child(UIK.btn(UIK.T("Importar JSON pegado", "Import pasted JSON", "Eingefügtes JSON importieren"), func(): _import(te.text), "smpri", "import"))
	row.add_child(UIK.btn(UIK.T("Elegir archivo…", "Pick file…", "Datei wählen…"), func(): _pick_file(), "sm", "load"))
	if in_game:
		row.add_child(UIK.btn(UIK.T("Exportar al portapapeles", "Export to clipboard", "In Zwischenablage exportieren"), func(): DisplayServer.clipboard_set(SaveManager.export_json()); AppShell.toast(UIK.T("Partida copiada.", "Save copied.", "Spielstand kopiert."), "ok"), "sm"))
	box.add_child(row)
	return AppShell.open_modal(UIK.T("Partidas", "Saves", "Spielstände"), box, {"width": 900})

static func _reopen(hub: Control) -> void:
	AppShell.close_modals(); open(hub)

static func _save(sl: String, hub: Control) -> void:
	if SaveManager.save(sl): AppShell.toast(UIK.T("Partida guardada.", "Game saved.", "Spiel gespeichert."), "ok")
	_reopen(hub)

static func _load(sl: String) -> void:
	if SaveManager.load_slot(sl):
		AppShell.close_modals(); AppShell.instance.show_hub("company")
	else: AppShell.toast(UIK.T("No se pudo cargar.", "Could not load.", "Laden fehlgeschlagen."), "bad")

static func _import(text: String) -> void:
	var r := SaveManager.import_json(text)
	AppShell.toast_result(r)
	if r["ok"]:
		SaveManager.autosave(); AppShell.close_modals(); AppShell.instance.show_hub("company")

static func _pick_file() -> void:
	var fd := FileDialog.new(); fd.file_mode = FileDialog.FILE_MODE_OPEN_FILE; fd.access = FileDialog.ACCESS_FILESYSTEM
	fd.filters = PackedStringArray(["*.json ; JSON"]); fd.use_native_dialog = true; fd.title = UIK.T("Importar partida", "Import save", "Spielstand importieren")
	fd.file_selected.connect(func(p: String): _import_path(p); fd.queue_free())
	fd.canceled.connect(func(): fd.queue_free())
	AppShell.instance.add_child(fd)
	fd.popup_centered_ratio(0.6)

static func _import_path(p: String) -> void:
	var r := SaveManager.import_file(p)
	AppShell.toast_result(r)
	if r["ok"]:
		SaveManager.autosave(); AppShell.close_modals(); AppShell.instance.show_hub("company")
