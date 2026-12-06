class_name EventsDialog
extends RefCounted
## Noticias y eventos (22-eventos.js): cola de S.news mostrada como ventanas narrativas. Elementos: String (id/texto) o {t, b}.
## Para eventos con opciones usa Dialogs.event(titulo, texto, [{text, cb, kind}]).

static func news_text(n: Variant) -> Array:
	if n is Dictionary: return [str(n.get("t", "")), str(n.get("b", ""))]
	var ch: Variant = UILink.chronicle()
	if ch != null and not (n is String):
		var e: Variant = ch.news_entry(n)
		if e is Dictionary: return [str(e.get("t", "")), str(e.get("b", ""))]
	var id := str(n)
	var r: Variant = Hooks.filter("ui:news_text", [id, id])     # los módulos pueden traducir ids de noticia: devolver [titulo, cuerpo]
	if r is Array and r.size() == 2: return r
	if id == "epi": return [UIK.T("Epílogo", "Epilogue", "Epilog"), UIK.T("Tu campaña ha llegado al final de la cronología.", "Your campaign has reached the end of the timeline.", "Deine Kampagne hat das Ende der Zeitleiste erreicht.")]
	return [UIK.T("Noticia", "News", "Nachricht"), id]

static func show_news(hub: Control = null) -> void:
	var s := GameState.s
	var q: Array = s.get("news", [])
	if q.is_empty(): return
	var n: Variant = q.pop_front()
	var tb := news_text(n)
	var box := UIK.vbox(8)
	box.add_child(UIK.label(UITr.t(tb[1]), "", true))
	var more := not q.is_empty()
	AppShell.open_modal(UITr.t(tb[0]), box, {"width": 760, "buttons": [{"text": UIK.T("Siguiente", "Next", "Weiter") if more else UIK.T("Entendido", "Understood", "Verstanden"), "kind": "pri", "cb": func(): if more: show_news(hub)}]})
