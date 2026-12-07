#!/usr/bin/env python3
"""Copia los .glb asignados en data/model_map.json desde una carpeta de origen a godot/models/.
Uso: python tools/install_models.py "C:\\Users\\tu\\Downloads\\resources"
Los .glb no se suben al repositorio (godot/models/ está en .gitignore)."""
import json, os, shutil, sys
here = os.path.dirname(os.path.abspath(__file__)); root = os.path.dirname(here)
src = sys.argv[1] if len(sys.argv) > 1 else sys.exit(__doc__)
m = json.load(open(os.path.join(root, 'data', 'model_map.json'), encoding='utf8'))
need = sorted({f for c in ('mechs', 'vehicles', 'turrets', 'aero') for f in m[c].values()})
dst = os.path.join(root, 'models'); os.makedirs(dst, exist_ok=True)
ok = miss = 0
for f in need:
    p = os.path.join(src, f)
    if os.path.isfile(p):
        shutil.copy2(p, os.path.join(dst, f)); ok += 1; print('copiado', f)
    else:
        miss += 1; print('FALTA  ', f)
print(f'{ok} copiados, {miss} faltan. Abre el proyecto en Godot una vez para que los importe.')
