class_name CityHooks
extends RefCounted
## Engancha el módulo city al bus Hooks (los eventos que emiten economy, rules/battle y world). Llamar a CityHooks.install() una vez al arrancar
## (tras cargar los autoloads); es idempotente. Hooks.clear_all() lo deshace: volver a llamar con install(true).
##
## Escucha:
##   career:pay          -> Career.career_pay()            (Company.add_days, cada 30 días con carrera)
##   sol:month           -> Solaris.sol_month()            (Company.add_days, cada 30 días)
##   battle:career_after -> Career.career_after(res, c, lines, ps)
##   battle:ord_cadet    -> true si eres cadete (rango 0): no hay órdenes permanentes
##   battle:ord_locked   -> true si eres cadete y la unidad no es tu mech (no puedes retomar su mando)
##   city:eq_of          -> LocalJobs.eq_of(w) (equipo de un piloto, para guardar el botiquín tras un combate a pie)
##   raid:foot_fight     -> LocalJobs.fc_start(plan.job, plan.ids) (incursión: combate a pie)
## Emite (lo escucha quien lo necesite):
##   fc:finish [res, why, fc]  -> Hooks.first: si algún oyente devuelve true, city NO cierra el trabajo (lo cierra el dueño: incursiones)
static var installed := false

static func install(force: bool = false) -> void:
	if installed and not force: return
	installed = true
	Hooks.on("career:pay", func(): Career.career_pay())
	Hooks.on("sol:month", func(): Solaris.sol_month())
	Hooks.on("battle:career_after", func(res, c, lines, ps): Career.career_after(str(res), c, lines, ps))
	Hooks.on("battle:ord_cadet", func():
		var k: Variant = Career.cr()
		return k != null and Career.cr_rank(k) == 0)
	Hooks.on("battle:ord_locked", func(u):
		var k: Variant = Career.cr()
		if k == null or Career.cr_rank(k) != 0: return false
		var pm: Variant = Fichas.pc_mech()
		return not (u.get("mech") != null and pm != null and is_same(u["mech"], pm)))
	Hooks.on("city:eq_of", func(w): return LocalJobs.eq_of(w))
	Hooks.on("raid:foot_fight", func(plan): LocalJobs.fc_start(plan["job"], plan["ids"]))
