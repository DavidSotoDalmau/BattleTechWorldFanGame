# Assets y modelos propios

El juego genera todos los modelos por código (`scripts/art/`). Puedes sustituir cualquier modelo por uno glTF propio sin tocar el código.

## Mechs
Coloca un `.glb` o `.gltf` en una de estas carpetas (la primera que exista gana):
- `res://models/mechs/`
- `res://assets/models/mechs/`

Nombre del fichero (cualquiera de estos): la clave de `data/mechs.json` (`AS7D.glb`), el nombre del chasis con guiones bajos (`Shadow_Hawk.glb`) o sin espacios (`ShadowHawk.glb`).

`MechBuilder.build(key, palette, seed)` lo envuelve en un `MechRig` con `external = true`: se desactiva la animación procedural y se mantienen `tons`, `height`, `walking`, `twist_to`, etc. (no tendrán efecto visual). Convenciones del modelo:
- Origen en el suelo, centrado entre los pies; mira hacia **-Z**; escala en metros de juego (un Atlas ≈ 2.2 de alto).
- Para animación propia, nombra nodos `hip_l, hip_r, knee_l, knee_r, ankle_l, ankle_r, torso, head, shoulder_l, shoulder_r, elbow_l, elbow_r` dentro de un nodo `Body`: `MechRig.bind()` los localiza y la marcha procedural los usará (pon `rig.external = false` tras instanciar).
- Para las armas, añade `Marker3D` llamados `muz_<LOC>_<n>` (LA, RA, LT, RT, CT, H) con -Z hacia delante y mete el nodo en `rig.muzzle_nodes` si quieres que `fire()` y `Vfx` los usen.

## Otras unidades
Mismo principio puede aplicarse a vehículos/infantería/naves: crea en tu escena un wrapper propio y pásalo donde se espera un `UnitRig` (`UnitRig.new()` + `add_child(modelo)`).

## Texturas
No hay texturas en disco: todo se genera en `scripts/art/tex_gen.gd` y se cachea. Para usar texturas propias en un material, crea tu `StandardMaterial3D` y asígnalo como `material_override`. Los materiales de casco son `ArtMats.hull_set(paleta)`; para añadir una paleta nueva, añade una entrada en `ArtMats.PAL` (`[color1, color2, "camo"|"solid"]`).

## Shaders
`godot/shaders/terrain.gdshader` (capas + rejilla), `water.gdshader` (agua/lava), `sky.gdshader` (cielo, nubes, estrellas). Todos funcionan en Forward+ y `gl_compatibility` (no usan textura de pantalla ni de profundidad).
