# API del módulo art (modelos, terreno, entorno, efectos)

Todo es procedural (sin ficheros de arte) y está pensado para **Forward+** con degradación a `gl_compatibility`. Código en `scripts/art/`, shaders en `shaders/`, pruebas en `tests/art/` (`godot/tools/gtest.sh art res://tests/art/run.tscn`). Galería de revisión: `scenes/art_gallery.tscn`. Capturas: `SHOT_MODE=mech|grid|vehicles|infantry|aero|ships|buildings|terrain|vfx SHOT_KEY=... SHOT_BIOME=... godot/tools/art-shot.sh salida.png [ancho alto]`.

## Mechs
```gdscript
var rig: MechRig = MechBuilder.build("AS7D", "steiner", seed)   # clave de data/mechs.json, paleta (ArtMats.PAL), semilla
add_child(rig)               # origen en el suelo, mira hacia -Z; altura: rig.height (m de juego)
```
- Paletas: `desert forest urban snow steel kurita davion steiner liao marik clan_jf clan_gb clan_cw merc pirate` (`MechBuilder.PALETTES[k]` = `[color1, color2, estilo]`).
- Silueta por chasis en `art/mech_profiles.gd` (pierna humana o de ave, torso std/bird/box/wide/low/hunch, cabeza visor/dome/skull/canopy/wedge/low, brazos std/gun/pod/stub...). Chasis desconocido: plantilla genérica por tonelaje.
- Armas reales según `wp` (láser SL/ML/LL, PPC, AC/UAC/LB, Gauss, LRM/SRM por nº de tubos, MG), colocadas por localización (LA, RA, LT, RT, CT, H). Una boca por arma.
- LOD: la malla fina (`detail`, pistones, cables, rejillas) solo se ve a menos de 18 m de la cámara.
- Modelos propios: ver `assets/README.md`.

### MechRig (API)
| Miembro | Descripción |
|---|---|
| `walking`, `running`, `jumping` | estado; la marcha tiene peso (cadera baja sobre la pierna de apoyo, balanceo y contragiro del torso, brazos opuestos) y transición suave |
| `twist_to(rad)` / `twist_now(rad)` | giro de torso (±90°), suavizado salvo `smooth_twist=false` |
| `fire(loc := "", kind := "") -> int` | reculada + fogonazo (`Vfx.muzzle`) en las bocas de ese lugar (`""` = todas) |
| `muzzle_for(loc, idx := 0) -> Node3D` | Marker3D de la boca (−Z = dirección de tiro; meta `kind`, `loc`, `key`, `destroyed`) |
| `muzzle_nodes` / `muzzles` | todas las bocas |
| `hit(dir_world, fuerza)` | sacudida por impacto |
| `set_jumping(bool)` | llamas y luz de propulsores, piernas recogidas; al aterrizar: amortigua y levanta polvo; señal `landed` |
| `fall(forward := true)` / `stand_up()` | caída y levantarse; señal `fell` |
| `die(forward := true)` | explosión, caída, chamuscado, humo/fuego; `dead` |
| `set_damage(0..1)` | humo (≥0.3) y fuego (≥0.65) en el torso |
| `destroy_location("LA"/"RA"/"LL"/"RL"/"H"/...)`, `is_lost(loc)` | miembro destruido (desaparece con chispas; pierna → cojea) |
| `footstep(pos, heavy)` | señal al pisar (con `auto_fx`, polvo automático) |
| `auto_fx` | `true` (por defecto): el rig llama a `Vfx` solo (pasos, aterrizaje, disparos, muerte) |
| `height`, `tons`, `palette`, `tri_estimate`, `jet_flames` | datos |

Llama a `_process` por sí solo; en pruebas sin árbol puedes llamarlo a mano con `rig._process(dt)`.

## Otras unidades (devuelven `UnitRig`)
```gdscript
VehicleBuilder.build("DEMO", palette, seed)   # data/vehicles.json: oruga (tr), hover (hv), torreta fija (tu); CRG/GEN/TWR/COM/DEP -> BuildingBuilder; DSH -> ShipBuilder
InfantryBuilder.build("ELEM", ...)             # data/infantry.json: pelotón de 3-7 soldados animados, motorizada con camión, elementales
AeroBuilder.build("CSR", ...)                  # cazas (economy_aero.json AFT): AeroBuilder.keys()
ShipBuilder.build("UNI", ...)                  # DropShips (dropships.json), patas, toberas, 6 torretas
BuildingBuilder.build("bm", "urban", seed)     # bl/bm/bh/bx (fachada con ventanas) o instalaciones
```
`UnitRig`: `moving` (orugas/ruedas giran, hover oscila, infantería camina), `turret` + `twist_to(rad)`, `fire(loc,kind)`, `muzzle_nodes`, `muzzle_for()`, `hit()`, `set_damage()`, `die()`, `set_engines(bool)` (llamas de caza/nave), `height`, `kind` (`vehicle|infantry|aero|ship|building`).

## Terreno y entorno
```gdscript
var t := HexTerrain.new(); add_child(t); t.generate(9, "des", seed)   # biomas: tem des arc vol pan alt (data/biomes.json)
t.height_at(hex)         # altura de la meseta del hex
t.height_world(Vector3)  # altura de la superficie suavizada (para colocar objetos)
t.heights / t.kinds / t.palette() / t.set_grid_visible(bool)
```
Malla continua con mesetas por hexágono y pendientes entre niveles, shader por capas (hierba/arena/nieve/ceniza/barro + roca por pendiente + tierra de bosque, orilla y espuma, rejilla hexagonal opcional), agua animada (lava en `vol`), y vegetación/rocas con MultiMesh (`Scatter.populate`): frondosos, pinos, cactus, árboles muertos, cipreses, arbustos, rocas y pinchos volcánicos según bioma.

```gdscript
ArtEnv.apply(root, "tem", "day")        # tod: dawn | day | dusk | night | overcast -> {env, sun, fill, sky_mat, world_env}
ArtEnv.add_ambient(root, "arc", extent) # polen/arena/nieve/brasas/neblina (CPUParticles3D)
ArtEnv.build_scene(root, "vol", "dusk", 9, seed) -> HexTerrain   # todo junto
```
Forward+: SSAO, SSR, SSIL, glow, niebla volumétrica, ACES, sombras PSSM de 4 divisiones. En `gl_compatibility` se omiten SSAO/SSR/SSIL/niebla volumétrica y se usa sombra ortogonal (`ArtEnv.is_compat()`).

`OrbitCamera`: igual que antes (`target`, `yaw`, `pitch`, `dist`) más suavizado, `focus(pos, dist)`, `shake(amount)`, `bounds`, teclas de flechas.

## Efectos: `Vfx` (static, reciben el nodo raíz donde se crean; se liberan solos)
Todas devuelven el nodo creado, o `null` si `root` no está en el árbol.
| Función | Uso |
|---|---|
| `Vfx.muzzle(root, pos, dir, kind)` | fogonazo y luz de boca; `kind`: `laser ppc cannon ac mg gauss lrm srm` o clave de arma (`"AC10"`, `"CERML"`) |
| `Vfx.beam(root, from, to, kind, life := 0.22, width := 0.05)` | rayo láser/PPC con núcleo, halo, luz e impacto |
| `Vfx.tracer(root, from, to, kind := "mg", shots := 6, dur := 0.3)` | ráfaga de trazadores (AC/MG) con impactos |
| `Vfx.missile(root, from, to, arc := 1.0, speed := 14.0, on_hit := Callable())` | misil con estela de humo; explota al llegar |
| `Vfx.impact(root, pos, normal, kind)` | `armor energy mg ground structure` |
| `Vfx.explosion(root, pos, size := 1.0)` | bola de fuego, onda, chispas, humo y luz (1 = mech, 3 = DropShip) |
| `Vfx.sparks / smoke_puff(root, pos, size)` | chispas / bocanada de humo |
| `Vfx.smoke_on(node)` / `Vfx.fire_on(node)` | humo / fuego persistente (devuelven el emisor; `amount_ratio` regula la intensidad) |
| `Vfx.footstep(root, pos, tons)` / `Vfx.landing(root, pos, tons)` | polvo de pasos / aterrizaje y caída |
| `Vfx.crater(root, pos, size)` | cráter quemado |
| `Vfx.airstrike(root, center, radius, n, size)` | bombardeo: n bombas que caen y explotan escalonadas, con cráteres |
| `Vfx.kind_color(kind)` | color del tipo de arma |

Ejemplo de ataque: `rig.fire("RA"); Vfx.beam(self, rig.muzzle_for("RA").global_position, target_pos, "ppc"); target.hit(dir, 1.0)`.

## Texturas y materiales (internos)
`TexGen` genera con caché: chapa de blindaje (paneles, remaches, bordes pelados, suciedad, óxido, camuflaje; albedo + normal + rugosidad/metal), capas de suelo, normal de agua, lava, fachadas, números (7 segmentos), escudos y sprites de partículas. `ArtMats` crea los StandardMaterial3D PBR (`hull_set(paleta)`, `glass`, `emissive`, `glow` aditivo, `decal`, `scorch`). `Geo` ofrece cajas con bisel real, cilindros, esferas, bloques irregulares y tubos en lotes que se funden en un único `ArrayMesh` con UV y tangentes.
