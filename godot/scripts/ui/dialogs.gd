class_name Dialogs
extends RefCounted
## Atajos de ventanas modales: info, confirmación, evento con opciones, texto largo. Requieren AppShell.instance.

static func info(title: String, text: String) -> ModalWindow:
	return AppShell.open_modal(title, UIK.label(text, "", true))

static func confirm(title: String, text: String, on_yes: Callable, danger := false) -> ModalWindow:
	return AppShell.open_modal(title, UIK.label(text, "", true), {"buttons": [
		{"text": UIK.T("Cancelar", "Cancel", "Abbrechen"), "cb": Callable()},
		{"text": UIK.T("Confirmar", "Confirm", "Bestätigen"), "cb": on_yes, "kind": "dan" if danger else "pri"}]})

## Evento narrativo con opciones: choices = [{text, cb, kind}]
static func event(title: String, body: String, choices: Array, lock := true) -> ModalWindow:
	var box := UIK.vbox(12)
	var l := UIK.label(body, "", true); box.add_child(l)
	return AppShell.open_modal(title, box, {"lock": lock, "buttons": choices, "width": 820})
