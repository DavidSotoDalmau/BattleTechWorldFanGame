#!/usr/bin/env python3
"""Extrae los mapas de las arenas de Solaris del PDF de Catalyst (XTRO Royal Fantasy) a tools/arenas.json.
Cada hexágono impreso lleva su número (CCRR) y, debajo, texto: LEVEL n, SUB-LEVEL n, LIGHT/HEAVY (bosque), WATER DEPTH n, ROUGH, RUBBLE, CF n (edificio), ACID.
Uso: python3 tools/extract-arenas.py ruta.pdf"""
import re,subprocess,sys,json,statistics
pdf=sys.argv[1]
PAGES={64:'boreal',74:'jungle',75:'coliseum',76:'hartford',77:'kingmt',78:'mudpit',79:'pool',80:'scrapyard'}
out={}
for p,name in PAGES.items():
    t=subprocess.run(['pdftotext','-f',str(p),'-l',str(p),'-bbox',pdf,'-'],capture_output=True,text=True).stdout
    words=[(float(a),float(b),float(c),float(d),w) for a,b,c,d,w in re.findall(r'<word xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">([^<]*)</word>',t)]
    ids={}
    for x0,y0,x1,y1,w in words:
        if re.fullmatch(r'\d{4}',w):ids[(int(w[:2]),int(w[2:]))]=((x0+x1)/2,y0)
    cols=max(c for c,r in ids);rows=max(r for c,r in ids)
    dys=[ids[(c,r+1)][1]-ids[(c,r)][1] for (c,r) in ids if (c,r+1) in ids]
    dy=statistics.median(dys)
    cen={k:(v[0],v[1]+dy*.46) for k,v in ids.items()}
    labels={k:[] for k in ids}
    for x0,y0,x1,y1,w in words:
        if re.fullmatch(r'\d{4}',w) or w.startswith('©') : continue
        cx,cy=(x0+x1)/2,(y0+y1)/2
        best=min(cen,key=lambda k:(cen[k][0]-cx)**2+((cen[k][1]-cy)*1.0)**2)
        if (cen[best][0]-cx)**2+(cen[best][1]-cy)**2<(dy*.9)**2:labels[best].append((cy,cx,w))
    cells={}
    for k,ws in labels.items():
        ws.sort();toks=[w for _,_,w in ws];s=' '.join(toks)
        d={}
        m=re.search(r'SUB-? ?LEVEL (\d)',s);
        if m:d['sub']=int(m.group(1))
        else:
            m=re.search(r'LEVEL (\d)',s)
            if m:d['lv']=int(m.group(1))
        if 'LIGHT' in toks:d['t']='lw'
        if 'HEAVY' in toks:d['t']='hw'
        m=re.search(r'WATER DEPTH (\d)',s)
        if m:d['t']='wa';d['dp']=int(m.group(1))
        elif 'WATER' in toks:d['t']='wa'
        if 'ROUGH' in toks:d['t']='ro'
        if 'RUBBLE' in toks:d['t']='ru'
        if 'ACID' in toks:d['t']='acid'
        m=re.search(r'CF (\d+)',s)
        if m:d['cf']=int(m.group(1))
        if d:cells[f'{k[0]},{k[1]}']=d
    out[name]={'page':p,'W':cols,'H':rows,'cells':cells}
    from collections import Counter
    print(name,cols,rows,len(cells),Counter(d.get('t','-') for d in cells.values()),Counter((d.get('lv'),d.get('sub')) for d in cells.values()).most_common(8))
json.dump(out,open(__file__.replace('extract-arenas.py','arenas.json'),'w'),separators=(',',':'))

META={'boreal':('Alcance Boreal','Boreal Reach','Boreal Reach','arc','ic','ro'),
 'jungle':('La Jungla','The Jungle','Der Dschungel','pan','c','sw'),
 'coliseum':('El Coliseo','The Coliseum','Das Kolosseum','des','c','ro'),
 'hartford':('Jardines de Hartford','Hartford Gardens','Hartford-Gärten','tem','c','ro'),
 'kingmt':('Rey de la Montaña','King of the Mountain','König des Berges','alt','c','ro'),
 'mudpit':('El Pozo de Barro','The Mud Pit','Die Schlammgrube','pan','c','sw'),
 'pool':('La Piscina','The Pool','Der Pool','des','c','ro'),
 'scrapyard':('El Desguace','The Scrapyard','Der Schrottplatz','vol','c','ro')}
js='/* Mapas de las arenas de Solaris VII (Catalyst, XTRO Royal Fantasy). GENERADO por tools/extract-arenas.py: no editar a mano.\n   cells["col,fila"] = {lv:nivel, sub:profundidad, t:terreno, cf:edificio} (col y fila empiezan en 1, como los números impresos). */\nconst SOLMAPS={'
for k,m in META.items():
    a=out[k];js+=f'{k}:{{n:{json.dumps(list(m[:3]),ensure_ascii=False)},bio:"{m[3]}",base:"{m[4]}",sub:"{m[5]}",W:{a["W"]},H:{a["H"]},cells:{json.dumps(a["cells"],separators=(",",":"))}}},\n'
js+='};\n'
open(__file__.replace('tools/extract-arenas.py','src/js/ui/78-arenas-datos.js'),'w').write(js)
