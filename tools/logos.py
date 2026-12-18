#!/usr/bin/env python3
"""Genera src/js/ui/75a-logos.js (logos de facción embebidos en base64) a partir de src/assets/logos/*.webp.
Uso: python3 tools/logos.py   (los originales se reducen con --import <dir>)"""
import base64, os, sys, json
from PIL import Image
ROOT=os.path.join(os.path.dirname(__file__),'..'); D=os.path.join(ROOT,'src','assets','logos')
# archivo -> código de facción del juego (o clave propia si no hay facción equivalente)
MAP=json.load(open(os.path.join(D,'map.json')))
if len(sys.argv)>2 and sys.argv[1]=='--import':
    src=sys.argv[2]
    for code,f in MAP['src'].items():
        im=Image.open(os.path.join(src,f)).convert('RGBA'); im.thumbnail((176,176),Image.LANCZOS)
        im.save(os.path.join(D,code+'.webp'),'WEBP',quality=80,method=6)
out={}
for code in MAP['src']:
    p=os.path.join(D,code+'.webp'); im=Image.open(p)
    out[code]=[im.width,im.height,'data:image/webp;base64,'+base64.b64encode(open(p,'rb').read()).decode()]
js='/* generado por tools/logos.py: logos de facción [ancho,alto,dataURI] */\nconst LOGOS='+json.dumps(out,separators=(',',':'))+';\n'
open(os.path.join(ROOT,'src','js','ui','75a-logos.js'),'w').write(js)
print('OK',len(out),'logos',round(len(js)/1024),'KB')
