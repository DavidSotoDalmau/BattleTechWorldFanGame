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

**Archivos:** los 17 modelos están en `godot/models/` ya reducidos (25-40 mil triángulos, texturas de 1-1,5 K en JPEG; 1,2-2,5 MB cada uno, 34 MB en total) con `tools/reduce_models.py`: decimación cuádrica de la malla, nuevo mapa UV (xatlas) y horneado del color y de metal/rugosidad desde el original por vértice más cercano. Se pierden el mapa de normales y la animación del 3_story_light_mech (el juego usa su propia animación). Los originales de 10-143 MB no están en git.

Para regenerarlos desde otra carpeta de originales: `pip install pymeshlab trimesh xatlas scipy pillow numpy` y `python tools/reduce_models.py "C:\\ruta\\resources"`. `tools/install_models.py` solo copia los archivos tal cual (sin reducir) y ya no hace falta.

## DropShips con animaciones (leopard.glb, union.glb, overlord.glb)
Modelos ya preparados (en metros, sin texturas: materiales propios, 1-3,5 MB) que sustituyen a los procedurales `LEO`, `UNI` y `OVL` (`model_map.json` → `"ships"`). Cada uno trae cuatro animaciones: `Aterrizaje`, `Despegue` (patas, compuertas y propulsores auxiliares), `Abrir_Rampa` y `Cerrar_Rampa`. La pose por defecto es la de posado con la rampa cerrada. El casco no se mueve en las animaciones: el desplazamiento vertical lo pone el juego.

API en `UnitRig` (no-op y devuelve 0.0 en los DropShips procedurales, así que se puede llamar siempre): `land()`, `takeoff()`, `open_ramp()`, `close_ramp()` (aceptan `speed`) devuelven la duración en segundos; también `play_anim(nombre, speed, backwards)`, `has_anim(nombre)` y `anim_player`. Las rampas miran a -Z (`yaw_key` del mapa gira Union y Overlord 180°). `ModelLib.add_ship_extras` añade 4 llamas bajo el casco y las 6 bocas de torreta que usan los efectos.
