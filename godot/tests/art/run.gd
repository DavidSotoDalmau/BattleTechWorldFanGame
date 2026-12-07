extends Node
## Pruebas del módulo art: godot/tools/gtest.sh art res://tests/art/run.tscn
var fails := 0
var total := 0

func ok(cond: bool, msg: String) -> void:
	total += 1
	if cond: print("  ✓ ", msg)
	else:
		fails += 1; print("  ✗ ", msg)

func _mesh_stats(n: Node) -> Dictionary:
	var meshes := 0; var tris := 0; var no_mat := 0; var bad := 0
	for mi in n.find_children("*", "MeshInstance3D", true, false):
		var m := (mi as MeshInstance3D).mesh
		if m == null: continue
		meshes += 1
		if mi.get("material_override") == null:
			for si in m.get_surface_count():
				if m.surface_get_material(si) == null: no_mat += 1
		var arr := m.surface_get_arrays(0) if m.get_surface_count() > 0 else []
		if m is ArrayMesh and arr.size() > 0 and arr[Mesh.ARRAY_VERTEX] != null:
			var v: PackedVector3Array = arr[Mesh.ARRAY_VERTEX]
			tris += v.size() / 3 if arr[Mesh.ARRAY_INDEX] == null else (arr[Mesh.ARRAY_INDEX] as PackedInt32Array).size() / 3
			for p in v:
				if is_nan(p.x) or is_nan(p.y) or is_nan(p.z): bad += 1
	return {"meshes": meshes, "tris": tris, "no_mat": no_mat, "bad": bad}

func _ready() -> void:
	await get_tree().process_frame
	var gd: Node = get_node_or_null("/root/GameData")
	if gd != null and GameData.mechs.is_empty(): gd._ready()
	print("== art ==")
	ModelLib.enabled = false   ## las pruebas de generación procedural no deben depender de los .glb instalados
	_t_tex(); _t_geo(); _t_mats()
	_t_mechs()
	_t_rig()
	_t_units()
	_t_terrain()
	_t_env()
	await _t_vfx()
	_t_misc()
	ModelLib.enabled = true
	_t_models()
	print("\n%d pruebas, %d fallos" % [total, fails])
	get_tree().quit(fails)

func _t_tex() -> void:
	print("-- TexGen")
	var h := TexGen.hull("steel", Color("#8c939b"), Color("#4a4f55"))
	ok(h.has("albedo") and h.has("normal") and h.has("orm"), "hull devuelve albedo/normal/orm")
	ok((h["albedo"] as ImageTexture).get_width() == TexGen.N, "textura del tamaño esperado")
	ok(TexGen.hull("steel", Color.RED, Color.BLUE) == h, "caché: misma clave devuelve el mismo conjunto")
	var cam := TexGen.hull("desert", Color("#b79a63"), Color("#6b5a3a"), "camo")
	ok(cam["albedo"] != h["albedo"], "paletas distintas, albedo distinto")
	for k in ["grass", "sand", "snow", "rock", "ash", "mud", "dirt"]:
		var g := TexGen.ground(k)
		ok(g["albedo"] is ImageTexture and g["normal"] is ImageTexture, "capa de suelo " + k)
	ok(TexGen.water_normal() is ImageTexture and TexGen.lava_tex() is ImageTexture, "agua y lava")
	ok(TexGen.number("42").get_width() > 20, "decal de número")
	for i in 6: ok(TexGen.emblem(i, Color.WHITE, Color.BLACK).get_width() == 96, "escudo %d" % i)
	for k in ["dot", "puff", "smoke", "spark", "ring", "flare"]: ok(TexGen.particle(k).get_width() == 128, "partícula " + k)
	ok(TexGen.windows()["emission"] is ImageTexture, "fachada con ventanas")
	var img: Image = (TexGen.ground("grass")["albedo"] as ImageTexture).get_image()
	var avg := 0.0
	for i in 16: avg += img.get_pixel(i * 16, i * 16).get_luminance()
	ok(avg / 16.0 > 0.15 and avg / 16.0 < 0.85, "suelo neutro (luminancia media razonable)")

func _t_geo() -> void:
	print("-- Geo")
	var b := Geo.Batch.new(); var m := StandardMaterial3D.new()
	b.box(m, Geo.xf(), Vector3(1, 2, 3), 0.1)
	var mesh := b.build_mesh()
	ok(mesh != null and mesh.get_surface_count() == 1, "caja biselada -> 1 superficie")
	var bb := mesh.get_aabb()
	ok(absf(bb.size.x - 1.0) < 0.01 and absf(bb.size.y - 2.0) < 0.01 and absf(bb.size.z - 3.0) < 0.01, "AABB de la caja = tamaño pedido")
	ok(b.tri_count > 12, "el bisel añade triángulos (%d)" % b.tri_count)
	var arr := mesh.surface_get_arrays(0)
	ok(arr[Mesh.ARRAY_TANGENT] != null and arr[Mesh.ARRAY_TEX_UV] != null, "tangentes y UV generadas")
	var n: PackedVector3Array = arr[Mesh.ARRAY_NORMAL]; var v: PackedVector3Array = arr[Mesh.ARRAY_VERTEX]
	var outward := 0
	for i in v.size(): if n[i].dot(v[i]) > -0.001: outward += 1
	ok(outward >= v.size() * 0.98, "normales hacia fuera")
	var c := Geo.Batch.new(); c.cyl(m, Geo.xf(), 0.5, 0.5, 1.0, 12, 0.05); c.sphere(m, Geo.xf(), 0.5, 10); c.pipe(m, Vector3.ZERO, Vector3(0, 1, 0), 0.1)
	c.blob(m, Geo.xf(), 0.3, RandomNumberGenerator.new())
	ok(c.build_mesh() != null and c.tri_count > 100, "cilindro, esfera, tubo y bloque")
	ok(Geo.Batch.new().build_mesh() == null, "lote vacío -> null")

func _t_mats() -> void:
	print("-- ArtMats")
	for p in ArtMats.PAL:
		var s := ArtMats.hull_set(p)
		ok(s["hull"] is StandardMaterial3D and s["trim"] != null, "juego de materiales " + p)
	ok(ArtMats.hull_set("steel")["hull"] == ArtMats.hull_set("steel")["hull"], "caché de materiales")
	ok(ArtMats.glow(Color.RED).blend_mode == BaseMaterial3D.BLEND_MODE_ADD, "glow aditivo")

func _t_mechs() -> void:
	print("-- Mechs (%d)" % GameData.mechs.size())
	ok(GameData.mechs.size() == 47, "47 mechs en datos")
	var worst := 0; var total_tris := 0; var all_ok := true
	var names_ok := true
	for k in GameData.mechs:
		var d: Dictionary = GameData.mechs[k]
		if not MechProfiles.BY_NAME.has(String(d["n"])): names_ok = false; print("    sin perfil: ", d["n"])
		var r := MechBuilder.build(k, "steel", 0) as MechRig
		var st := _mesh_stats(r)
		var joints := r.hip_l != null and r.hip_r != null and r.knee_l != null and r.knee_r != null and r.ankle_l != null and r.torso != null and r.head != null and r.shoulder_l != null and r.elbow_r != null
		var wcount := (d["wp"] as Array).size()
		var good: bool = joints and st["meshes"] > 10 and st["no_mat"] == 0 and st["bad"] == 0 and r.muzzle_nodes.size() == wcount and r.height > 1.0
		if not good:
			all_ok = false
			print("    ✗ %s joints=%s meshes=%d nomat=%d bad=%d muz=%d/%d" % [k, joints, st["meshes"], st["no_mat"], st["bad"], r.muzzle_nodes.size(), wcount])
		worst = maxi(worst, int(st["tris"])); total_tris += int(st["tris"])
		r.free()
	ok(names_ok, "todos los chasis tienen plantilla de silueta")
	ok(all_ok, "los 47 mechs: mallas, materiales, articulaciones y una boca por arma")
	ok(worst < 60000, "máx. triángulos por mech razonable (%d)" % worst)
	ok(total_tris / 47 > 2000, "detalle medio suficiente (%d tris/mech)" % (total_tris / 47))
	# paletas y semillas
	var a := MechBuilder.build("AS7D", "kurita", 1); var b := MechBuilder.build("AS7D", "davion", 1)
	ok(a != null and b != null, "paletas distintas construyen")
	a.free(); b.free()
	# siluetas distintas: la altura crece con el tonelaje
	var l := MechBuilder.build("LCT1V") as MechRig; var h := MechBuilder.build("AS7D") as MechRig
	ok(l.height < h.height, "Locust más bajo que Atlas")
	var lb := _bbox(l); var hb := _bbox(h)
	ok(lb.size.y < hb.size.y and lb.size.x < hb.size.x, "Locust más pequeño que Atlas en la malla real")
	ok(String((MechProfiles.get_profile("Locust", 20))["leg"]) == "digi" and String((MechProfiles.get_profile("Atlas", 100))["head"]) == "skull", "familias: Locust pierna de ave, Atlas cabeza de calavera")
	ok(String((MechProfiles.get_profile("Zzz", 20))["torso"]) == "bird" and String((MechProfiles.get_profile("Zzz", 90))["arm"]) == "pod", "perfil genérico por tonelaje")
	ok(MechBuilder.weapon_kind("CERPPC") == "ppc" and MechBuilder.weapon_kind("CLB10X") == "cannon" and MechBuilder.weapon_kind("CSSRM4") == "srm" and MechBuilder.weapon_kind("MG") == "mg", "weapon_kind")
	l.free(); h.free()

func _bbox(n: Node3D) -> AABB:
	var bb := AABB(); var first := true
	for mi in n.find_children("*", "MeshInstance3D", true, false):
		var m := mi as MeshInstance3D
		if m.mesh == null: continue
		var t := n.global_transform.affine_inverse() * m.global_transform if m.is_inside_tree() else m.transform
		var cur := t * m.mesh.get_aabb() if m.get_parent() == n or not m.is_inside_tree() else m.mesh.get_aabb()
		bb = cur if first else bb.merge(cur); first = false
	return bb

func _t_rig() -> void:
	print("-- MechRig")
	var r := MechBuilder.build("WHM6R", "steiner", 3) as MechRig
	r.auto_fx = false
	add_child(r)
	ok(r.tons == 70.0, "tons")
	r.walking = true
	var y0 := r.body.position.y; var mn := 0.0; var mx := 0.0; var hip_min := 9.0; var hip_max := -9.0
	for i in 120:
		r._process(0.033)
		mn = minf(mn, r.body.position.y); mx = maxf(mx, r.body.position.y)
		hip_min = minf(hip_min, r.hip_l.rotation.x); hip_max = maxf(hip_max, r.hip_l.rotation.x)
	ok(hip_max > 0.25 and hip_min < -0.25, "marcha: la cadera oscila (%.2f..%.2f)" % [hip_min, hip_max])
	ok(mx - mn > 0.003, "marcha con peso: el cuerpo sube y baja")
	ok(absf(r.torso.rotation.z) < 0.2 and not is_nan(r.torso.rotation.y), "balanceo del torso acotado")
	r.walking = false
	for i in 60: r._process(0.033)
	ok(absf(r.hip_l.rotation.x) < 0.05, "al parar vuelve a la posición de reposo")
	r.twist_to(deg_to_rad(120))
	for i in 40: r._process(0.033)
	ok(absf(r.torso.rotation.y - deg_to_rad(90)) < 0.05, "twist_to limita a ±90° y gira suave")
	var sig := [0]
	r.footstep.connect(func(_p, _h): sig[0] += 1)
	r.walking = true
	for i in 200: r._process(0.033)
	ok(sig[0] >= 4, "señal footstep al pisar (%d)" % sig[0])
	r.walking = false
	var before := r.torso.rotation.x
	var n := r.fire("RA")
	ok(n >= 1, "fire(RA) encuentra bocas (%d)" % n)
	r._process(0.03)
	ok(r.fire("") == r.muzzle_nodes.size(), "fire() sin filtro dispara todas")
	ok(r.muzzle_for("RA") != null and r.muzzle_for("ZZ") == null, "muzzle_for")
	r.hit(Vector3.BACK, 1.0); r._process(0.03)
	# salto
	var mj := MechBuilder.build("PXH1", "steel", 1) as MechRig; mj.auto_fx = false; add_child(mj)
	ok(mj.jet_flames.size() >= 2, "Phoenix Hawk tiene propulsores")
	mj.set_jumping(true); for i in 20: mj._process(0.05)
	ok((mj.jet_flames[0] as Node3D).visible and mj.knee_l.rotation.x < -0.3, "salto: llamas y piernas recogidas")
	mj.set_jumping(false)
	ok(not (mj.jet_flames[0] as Node3D).visible, "aterrizaje apaga propulsores")
	var m0 := MechBuilder.build("AS7D", "steel", 1) as MechRig
	ok(m0.jet_flames.is_empty(), "Atlas sin propulsores")
	m0.free()
	# caída y muerte
	r.fall(true)
	for i in 120: r._process(0.05)
	ok(r.state == "fallen" and absf(r.rotation.x) > 1.3, "caída: tumbado en el suelo")
	r.stand_up()
	for i in 200: r._process(0.05)
	ok(r.state == "stand" and absf(r.rotation.x) < 0.05, "se levanta")
	r.destroy_location("LA")
	ok(r.is_lost("LA") and not r.shoulder_l.visible, "brazo izquierdo destruido desaparece")
	ok(r.muzzle_for("LA") != null and bool(r.muzzle_for("LA").get_meta("destroyed", false)), "bocas del brazo marcadas destruidas")
	r.destroy_location("RL")
	for i in 5: r._process(0.05)
	ok(not r.hip_r.visible, "pierna destruida oculta")
	r.die(false)
	ok(r.dead and r.state == "dead", "muerte")
	var scorched := 0
	for mi in r.find_children("mesh", "MeshInstance3D", true, false): if (mi as MeshInstance3D).material_overlay != null: scorched += 1
	ok(scorched > 5, "mech muerto chamuscado (%d mallas)" % scorched)
	for i in 100: r._process(0.05)
	ok(not is_nan(r.rotation.x), "sin NaN tras morir")
	r.queue_free(); mj.queue_free()

func _t_units() -> void:
	print("-- Vehículos, infantería, cazas, naves y edificios")
	var all_ok := true; var cnt := 0
	for k in GameData.vehicles:
		var v := VehicleBuilder.build(k, "steel", 0) as UnitRig
		var st := _mesh_stats(v); cnt += 1
		var good: bool = v != null and st["meshes"] >= 1 and st["no_mat"] == 0 and st["bad"] == 0
		if not good: all_ok = false; print("    ✗ vehículo ", k, st)
		var wp: Array = GameData.vehicles[k].get("wp", [])
		if k not in VehicleBuilder.INSTALLATIONS and k != "DSH" and v.muzzle_nodes.size() != wp.size(): all_ok = false; print("    ✗ bocas ", k, " ", v.muzzle_nodes.size(), "/", wp.size())
		v.free()
	ok(all_ok, "%d vehículos/instalaciones construidos con bocas por arma" % cnt)
	var tr := VehicleBuilder.build("DEMO") as UnitRig; add_child(tr)
	ok(tr.turret != null and tr.wheels.size() >= 6, "oruga: torreta y ruedas de rodadura")
	tr.moving = true; var r0 := (tr.wheels[0] as Node3D).rotation.x
	for i in 10: tr._process(0.05)
	ok((tr.wheels[0] as Node3D).rotation.x != r0, "las ruedas giran al avanzar")
	tr.twist_to(1.0); for i in 60: tr._process(0.05)
	ok(absf(tr.turret.rotation.y - 1.0) < 0.05, "torreta gira")
	tr.auto_fx = false; ok(tr.fire() == 2, "DEMO dispara 2 AC/20")
	tr.die(); ok(tr.dead, "vehículo destruido")
	tr.queue_free()
	var hv := VehicleBuilder.build("SALD") as UnitRig
	ok(hv.hovers.size() >= 1 and hv.spinners.size() == 2, "hover: oscila y tiene ventiladores")
	hv.free()
	var inf_ok := true
	for k in GameData.infantry:
		var u := InfantryBuilder.build(k, "steel", 0) as UnitRig
		if u.walkers.size() < 3 or _mesh_stats(u)["meshes"] < 6: inf_ok = false
		u.free()
	ok(inf_ok, "%d tipos de infantería con ≥3 soldados animados" % GameData.infantry.size())
	var el := InfantryBuilder.build("ELEM") as UnitRig; var fo := InfantryBuilder.build("IRFP") as UnitRig
	ok(el.height > fo.height, "elementales más altos que fusileros")
	el.free(); fo.free()
	ok(AeroBuilder.keys().size() == 7, "7 cazas en datos")
	var ae_ok := true
	for k in AeroBuilder.keys():
		var a := AeroBuilder.build(k, "steel", 0) as UnitRig
		if a.flames.size() != 2 or a.muzzle_nodes.is_empty() or _mesh_stats(a)["no_mat"] > 0: ae_ok = false
		a.free()
	ok(ae_ok, "cazas: llamas de motor, armas y materiales")
	var sh_ok := true
	for k in GameData.dropships:
		var s := ShipBuilder.build(k, "steel", 0) as UnitRig
		if s.flames.size() != 4 or s.muzzle_nodes.size() != 6 or s.height < 1.0: sh_ok = false
		s.free()
	ok(sh_ok, "%d DropShips con toberas, torretas y patas" % GameData.dropships.size())
	var l := ShipBuilder.build("LEO") as UnitRig; var o := ShipBuilder.build("OVL") as UnitRig
	ok(l.height < o.height, "Overlord mayor que Leopard")
	l.free(); o.free()
	var b_ok := true
	for k in GameData.buildings:
		var b := BuildingBuilder.build(k, "urban", 0) as UnitRig
		if _mesh_stats(b)["meshes"] < 1: b_ok = false
		b.free()
	ok(b_ok, "%d tipos de edificio" % GameData.buildings.size())
	var b1 := BuildingBuilder.build("bl") as UnitRig; var b3 := BuildingBuilder.build("bh") as UnitRig
	ok(b1.height < b3.height, "edificio pesado más alto que ligero")
	b1.free(); b3.free()

func _t_terrain() -> void:
	print("-- Terreno")
	var allk := {}
	for bk in GameData.biomes:
		var t := HexTerrain.new(); add_child(t)
		t.generate(7, bk, 11)
		ok(t.heights.size() == Hex.disc(7).size() and t.kinds.size() == t.heights.size(), "%s: heights/kinds por hexágono" % bk)
		ok(t.find_child("Ground", false, false) != null and t.find_child("Water", false, false) != null and t.scatter_node != null, "%s: suelo, agua y vegetación" % bk)
		var mesh := (t.find_child("Ground", false, false) as MeshInstance3D).mesh
		ok(mesh.get_surface_count() >= 1 and mesh.get_aabb().size.x > 10.0, "%s: malla continua" % bk)
		var y := t.height_world(Hex.to_world(Vector2i(1, 1)))
		ok(not is_nan(y) and y > -3.0 and y < 3.0, "%s: height_world finito" % bk)
		ok(absf(t.height_world(Hex.to_world(Vector2i(0, 0))) - t.height_at(Vector2i(0, 0))) < 0.08, "%s: la meseta del hex coincide con height_at" % bk)
		for k in t.kinds.values(): allk[k] = true
		var sc_inst := 0
		for mm in t.scatter_node.get_children(): sc_inst += (mm as MultiMeshInstance3D).multimesh.instance_count
		ok(sc_inst > 20, "%s: %d objetos de vegetación/rocas" % [bk, sc_inst])
		ok((t.ground_mat as ShaderMaterial).shader != null, "%s: material de terreno con shader" % bk)
		t.queue_free()
	ok(allk.has("water") and allk.has("rock") and allk.has("open"), "aparecen varios tipos de terreno")
	var t2 := HexTerrain.new(); add_child(t2); t2.generate(5, "tem", 3)
	var t3 := HexTerrain.new(); add_child(t3); t3.generate(5, "tem", 3)
	ok(t2.heights == t3.heights, "misma semilla, mismo terreno")
	t2.set_grid_visible(false); ok(float(t2.ground_mat.get_shader_parameter("grid_strength")) == 0.0, "rejilla conmutable")
	for k in Scatter.KINDS:
		var m := Scatter.make_mesh(k, 0)
		ok(m.get_surface_count() >= 1 and m.get_aabb().size.length() > 0.05, "malla de %s" % k)
	t2.queue_free(); t3.queue_free()

func _t_env() -> void:
	print("-- Entorno")
	for bk in ArtEnv.BIOME:
		for tod in ArtEnv.TODS:
			var root := Node3D.new(); add_child(root)
			var e := ArtEnv.apply(root, bk, tod)
			var env: Environment = e["env"]
			if bk == "tem" or tod == "night":
				ok(env.sky != null and env.tonemap_mode == Environment.TONE_MAPPER_ACES and e["sun"] is DirectionalLight3D, "%s/%s: cielo, ACES y Sol" % [bk, tod])
			root.queue_free()
	var root2 := Node3D.new(); add_child(root2)
	var night: Dictionary = ArtEnv.apply(root2, "tem", "night"); var day: Dictionary = ArtEnv.apply(root2, "tem", "day")
	ok((night["sun"] as Light3D).light_energy < (day["sun"] as Light3D).light_energy and night["fill"] != null, "noche: Sol apagado y luna")
	ok(ArtEnv.add_ambient(root2, "arc", 8.0).get_child_count() == 1, "partículas ambientales")
	for bk in ArtEnv.BIOME: ok(ArtEnv.add_ambient(root2, bk, 5.0) != null, "ambiente " + bk)
	var sc := Node3D.new(); add_child(sc)
	var ter := ArtEnv.build_scene(sc, "des", "dusk", 5, 2)
	ok(ter != null and sc.find_child("WorldEnvironment", true, false) != null, "build_scene completa")
	ok(ArtEnv.is_compat() == (RenderingServer.get_current_rendering_method() == "gl_compatibility"), "detección de renderizador")
	root2.queue_free(); sc.queue_free()

func _t_vfx() -> void:
	print("-- Vfx")
	var root := Node3D.new(); add_child(root)
	var p := Vector3(0, 1, 0); var q := Vector3(4, 1, 1)
	ok(Vfx.muzzle(root, p, Vector3.FORWARD, "laser") != null, "muzzle laser")
	for k in ["ppc", "cannon", "ac", "mg", "gauss", "lrm", "srm", "AC10", "CERML", "claser"]:
		ok(Vfx.muzzle(root, p, Vector3(1, 0, 0), k) != null, "muzzle " + k)
	for k in ["laser", "ppc", "CERLL"]:
		ok(Vfx.beam(root, p, q, k) != null, "beam " + k)
	ok(Vfx.beam(root, p, p) == null, "beam de longitud 0 -> null")
	ok(Vfx.tracer(root, p, q, "mg") != null and Vfx.tracer(root, p, q, "cannon", 3) != null, "tracer")
	ok(Vfx.missile(root, p, q) != null, "missile")
	for k in ["armor", "energy", "mg", "ground", "structure"]:
		ok(Vfx.impact(root, q, Vector3.UP, k) != null, "impact " + k)
	ok(Vfx.explosion(root, q, 1.0) != null and Vfx.explosion(root, q, 3.0) != null, "explosion")
	ok(Vfx.sparks(root, q) != null and Vfx.smoke_puff(root, q) != null, "sparks y smoke_puff")
	ok(Vfx.crater(root, Vector3.ZERO, 1.0) != null, "crater")
	var host := Node3D.new(); root.add_child(host)
	var sm := Vfx.smoke_on(host); var fi := Vfx.fire_on(host)
	ok(sm != null and fi != null, "smoke_on y fire_on")
	ok(Vfx.footstep(root, p, 80.0) != null and Vfx.landing(root, p, 60.0) != null, "footstep y landing")
	ok(Vfx.airstrike(root, p, 2.0, 4) != null, "airstrike")
	var n0 := root.get_child_count()
	ok(n0 > 30, "los efectos cuelgan de la raíz (%d nodos)" % n0)
	ok(Vfx.muzzle(null, p, p) == null and Vfx.explosion(Node3D.new(), p) == null, "raíz nula o fuera del árbol -> null sin error")
	ok(Vfx.kind_color("ppc") != Vfx.kind_color("laser"), "colores por tipo")
	# se liberan solos
	await get_tree().create_timer(6.5).timeout
	var left := 0
	for c in root.get_children():
		if not (c == host): left += 1
	ok(left < n0 - 10, "efectos temporales se liberan solos (%d -> %d)" % [n0, left])
	root.queue_free()
	# mech con efectos automáticos
	var r := MechBuilder.build("MAD3R", "steel", 0) as MechRig
	var rt := Node3D.new(); add_child(rt); rt.add_child(r)
	r.fire("RA"); r.set_damage(0.8); r.destroy_location("LA")
	ok(r._smoke != null and r._fire != null, "set_damage crea humo y fuego en el mech")
	r.die()
	ok(rt.get_child_count() > 3, "die() lanza explosión")
	rt.queue_free()

func _t_misc() -> void:
	print("-- Cámara y galería")
	var cam := OrbitCamera.new(); add_child(cam)
	cam.focus(Vector3(3, 0, 2)); cam.shake(0.2)
	for i in 80: cam._process(0.05)
	ok(cam.target.distance_to(Vector3(3, 0, 2)) < 0.1, "focus suaviza hasta el objetivo")
	cam.target = Vector3(-4, 0, 1); for i in 80: cam._process(0.05)
	ok(cam.target.distance_to(Vector3(-4, 0, 1)) < 0.1, "asignar target sigue funcionando")
	cam.queue_free()
	var g: Node = load("res://scenes/art_gallery.tscn").instantiate()
	g.set("mode", "mech"); g.set("keys", "AS7D")
	add_child(g)
	ok(g.find_children("*", "MechRig", true, false).size() == 1, "escena de galería instancia el mech")
	g.queue_free()
	ok(FileAccess.file_exists("res://shaders/terrain.gdshader") and FileAccess.file_exists("res://shaders/water.gdshader") and FileAccess.file_exists("res://shaders/sky.gdshader"), "shaders presentes")
	ok(load("res://shaders/water.gdshader") is Shader and load("res://shaders/sky.gdshader") is Shader and load("res://shaders/terrain.gdshader") is Shader, "shaders cargan")

func _t_models() -> void:
	print("-- Modelos glTF asignados")
	var mp := ModelLib.map()
	var n := 0; var bad := 0
	for cat in ["mechs", "vehicles", "turrets", "aero"]:
		for k in (mp[cat] as Dictionary):
			n += 1
			var known: bool = (cat == "mechs" and GameData.mechs.has(k)) or (cat in ["vehicles", "turrets"] and GameData.vehicles.has(k)) or (cat == "aero" and AeroBuilder.keys().has(k))
			if not known or not String(mp[cat][k]).ends_with(".glb"): bad += 1
	ok(n >= 40 and bad == 0, "model_map.json: %d asignaciones, todas con clave válida" % n)
	ok(ModelLib.file_for("mechs", "AS7D") != "" and ModelLib.file_for("turrets", "TPPC") != "" and ModelLib.file_for("vehicles", "SRMC") != "" and ModelLib.file_for("aero", "CSR") != "", "hay modelo para mech, torreta, vehículo y caza")
	ok(GameData.mechs.keys().all(func(k): return ModelLib.file_for("mechs", k) != ""), "todos los mechs tienen modelo asignado")
	ok(ModelLib.make("mechs", "AS7D", 2.2) == null or ModelLib.find_path(ModelLib.file_for("mechs", "AS7D")) != "", "sin archivo .glb se usa el modelo procedural")
	for sk in ["LEO", "UNI", "OVL"]:
		var sr := ShipBuilder.build(sk) as UnitRig
		ok(sr.has_anim("Despegue") and sr.has_anim("Aterrizaje") and sr.has_anim("Abrir_Rampa") and sr.has_anim("Cerrar_Rampa"), "%s: animaciones de despegue, aterrizaje y rampa" % sk)
		ok(sr.takeoff() > 3.5 and sr.land() > 3.5 and sr.open_ramp() > 3.5 and sr.close_ramp() > 3.5, "%s: despegue, aterrizaje y rampa devuelven su duración" % sk)
		ok(sr.flames.size() == 4 and sr.muzzle_nodes.size() == 6 and sr.height > 0.5, "%s: 4 llamas, 6 bocas y altura" % sk)
		sr.free()
	var sp := ShipBuilder._procedural("LEO") as UnitRig
	ok(not sp.has_anim("Despegue") and sp.takeoff() == 0.0, "el DropShip procedural ignora las animaciones sin error")
	sp.free()
	for spec in [["mechs", "WSP1A", 1.5], ["aero", "CSR", 2.0], ["vehicles", "SCRP", 1.0]]:
		if ModelLib.find_path(ModelLib.file_for(spec[0], spec[1])) == "":
			print("    (sin ", ModelLib.file_for(spec[0], spec[1]), " instalado: se omite la prueba real)"); continue
		var rig: Node3D = (MechBuilder.build(spec[1]) if spec[0] == "mechs" else (AeroBuilder.build(spec[1]) if spec[0] == "aero" else VehicleBuilder.build(spec[1])))
		var mz: Array = rig.get("muzzle_nodes")
		var wpn: Array = (GameData.mechs.get(spec[1], {}) if spec[0] == "mechs" else GameData.vehicles.get(spec[1], {})).get("wp", AeroBuilder.data_for(spec[1]).get("wp", []))
		ok(rig.find_children("*", "MeshInstance3D", true, false).size() > 0 and mz.size() == wpn.size() and float(rig.get("height")) > 0.1, "%s con modelo real: malla, una boca por arma y altura" % spec[1])
		rig.free()
	var raw := Node3D.new(); var mi := MeshInstance3D.new(); mi.mesh = BoxMesh.new(); (mi.mesh as BoxMesh).size = Vector3(2, 4, 1); raw.add_child(mi); mi.position = Vector3(5, 7, -3)
	var w := ModelLib.normalize(raw, 180.0, "height", 2.0)
	add_child(w); var bb := ModelLib._aabb(w, Transform3D.IDENTITY); 
	ok(absf(bb.size.y - 2.0) < 0.01 and absf(bb.position.y) < 0.01 and absf(bb.position.x + bb.size.x * 0.5) < 0.01 and absf(bb.position.z + bb.size.z * 0.5) < 0.01, "normalizar: altura de juego, pies en el suelo y centrado")
	ok(float(w.get_meta("height", 0)) > 1.99, "se guarda la altura del modelo")
	w.queue_free()
	var rb := Node3D.new(); var mj := MeshInstance3D.new(); mj.mesh = BoxMesh.new(); (mj.mesh as BoxMesh).size = Vector3(3, 1, 1); rb.add_child(mj)
	var wl := ModelLib.normalize(rb, -90.0, "length", 2.0); add_child(wl)
	var lb := ModelLib._aabb(wl, Transform3D.IDENTITY)
	ok(absf(lb.size.z - 2.0) < 0.01 and absf(lb.size.x - 0.667) < 0.01, "el yaw de -90° pone el eje largo (X) a lo largo de Z")
	wl.queue_free()
