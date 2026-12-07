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

## Modelos asignados (data/model_map.json)
Asignación de los glTF de `resources/` a las unidades del juego (mechs, vehículos terrestres, torretas y cazas). Las claves son las de `data/*.json`; el valor es el nombre real del archivo. Si falta el `.glb` se usa el modelo procedural.

| Categoría | Modelo | Unidades |
|---|---|---|
| Mech ligero de pierna de ave | Sentinel_Walker | Locust, Stinger, Spider, Fire Moth (x2), Kit Fox |
| Mech ligero humanoide | 3_story_light_mech (animado) | Wasp, Commando, Jenner, Panther, Valkyrie, Blackjack, Adder |
| Mech medio esbelto | Mecha_Sentinel | Phoenix Hawk, Griffin, Stormcrow, Black Hawk |
| Mech medio achaparrado | Post_Enforcer | Hunchback, Centurion, Trebuchet, Wolverine |
| Mech medio | Olive_Green_Battle_Mech | Shadow Hawk, Dragon, Mad Dog (x2) |
| Mech pesado | ORCA_AC_BLOWHOLE | Rifleman, Thunderbolt, Crusader, Catapult (x2), Hellbringer, Ebon Jaguar |
| Mech pesado | A_battle_mech_with_powerful_weapons | Warhammer, Marauder, Archer, Orion, Summoner, Timber Wolf (x3) |
| Mech pesado/asalto | Iron_Vanguard | Awesome, Victor, Zeus |
| Mech de asalto | Iron_Juggernaut | Atlas |
| Mech de asalto | Nightfall_Colossus | Stalker, Warhawk |
| Mech de asalto | Thunderclap_Colossus | Dire Wolf |
| Torreta | Auto_Turret | TMG, TAC5, TLL, TPPC |
| Torreta | T19_Cluster_Cannon_X / Crimson_Missile_Turret_X | TSRM / TLRM |
| Vehículo oruga | Desert_Sentinel (carro) | Scorpion, Vedette, Manticore, Demolisher |
| Vehículo de ruedas | DROE_Titan_Rover | Transportes SRM y LRM |
| Caza | SC_Attacker | Corsair, Lightning, Shilone, Slayer, Thunderbird, Stuka, Chippewa |

Sin asignar (no encajan): Titanium_Sentinel (cuadrúpedo pesado), a_robot_with_eight_legs, Iron_Hawk_Gunship (helicóptero; el juego solo tiene cazas aeroespaciales), NFauna_fighter (caza orgánico), la peana hexagonal y la copia duplicada de Nightfall_Colossus. Los aerodeslizadores (Saladin, Pegasus, Condor) siguen siendo procedurales.

`ModelLib` (scripts/art/model_lib.gd) normaliza cada modelo: pies en el suelo, centrado, tamaño de juego según tonelaje y frente hacia -Z (`yaw` del mapa: mechs 180°, resto -90° porque esos modelos miran a -X). Para mallas con esqueleto se ignora la escala del `Armature`.

**Instalación:** los `.glb` pesan 10-143 MB (1-3 M de triángulos) y no están en git (`godot/models/` en `.gitignore`). Copia los necesarios con `python tools/install_models.py "C:\\ruta\\resources"` y abre el proyecto en Godot una vez para que los importe. Para el juego conviene reducirlos (decimar a 30-80 k triángulos y texturas de 1-2 K) antes de distribuirlos.
