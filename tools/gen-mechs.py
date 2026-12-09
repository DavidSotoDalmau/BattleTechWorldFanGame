#!/usr/bin/env python3
"""Genera src/js/core/02b-mechs-extra.js a partir de los .mtf de MegaMek (mm-data, CC BY-NC-SA 4.0).
Uso: python3 tools/gen-mechs.py <ruta a mm-data>/data/mekfiles/meks  [salida.js]
Un chasis = una variante representativa (la más antigua y estándar). Las armas se aproximan a las del juego."""
import os,re,sys,json,collections
SRC=sys.argv[1];OUT=sys.argv[2] if len(sys.argv)>2 else os.path.join(os.path.dirname(__file__),'..','src','js','core','02b-mechs-extra.js')
UNARMED={'Chaffee','Exo'}   # chasis industriales con modelo 3D propio y sin variante armada
BAD=('Videogame (Apocryphal)','RS Unique','Dossiers')
LOC={'Head':'H','Center Torso':'CT','Left Torso':'LT','Right Torso':'RT','Left Arm':'LA','Right Arm':'RA','Left Leg':'LL','Right Leg':'RL','Front Left Leg':'LA','Front Right Leg':'RA','Rear Left Leg':'LL','Rear Right Leg':'RL','Center Leg':'RL'}
def wkey(n,clan):
    s=n.strip();l=s.lower()
    if re.search(r'\b(tag|ams|anti-missile|c3|narc|inarc|b-pod|m-pod|mortar|taser|sniper|arrow|tsemp|fluid|nail|grenade|pods|probe|ecm|apollo|laser ams|lrm\s*\(|sensor|artemis|\(os\)|\(i-os\)|\(os |one-shot|pulse laser, light)',l):return None
    if 'protomech' in l or 'array' in l:return None
    m=re.search(r'(lrm|lrt|srm|srt|mml|atm|mrm|rocket launcher|thunderbolt|streak lrm|streak srm|extended lrm|enhanced lrm|improved atm)\s*-?(\d+)',l)
    if m:
        k=m.group(1);n_=int(m.group(2))
        if 'streak srm' in l:return 'CSSRM%d'%n_ if n_ in(2,4,6) else 'SRM6'
        if k in('srm','srt'):return 'SRM%d'%{1:2,2:2,3:4,4:4,5:6,6:6}.get(n_,6) if n_<=6 else 'SRM6'
        if k=='rocket launcher':return 'SRM4' if n_<=10 else 'SRM6'
        if k=='mrm':return 'SRM6' if n_<=10 else 'LRM15' if n_<=20 else 'LRM20'
        if k in('mml',):return 'LRM5' if n_<=5 else 'LRM10'
        if k=='thunderbolt':return 'LRM10' if n_<=10 else 'LRM15' if n_<=15 else 'LRM20'
        if k=='atm':n_={3:5,6:10,9:15,12:20}.get(n_,10)
        else:n_={1:5,2:5,3:5,4:5,5:5,6:5,7:10,8:10,9:10,10:10,15:15,20:20}.get(n_,10)
        n_=min([5,10,15,20],key=lambda x:abs(x-n_))
        if clan and n_>=10 and k in('lrm','atm','streak lrm','extended lrm','enhanced lrm','improved atm'):return 'CLRM%d'%n_
        return 'LRM%d'%n_
    if 'rotary ac/2' in l:return 'AC5'
    if 'rotary ac/5' in l:return 'AC10'
    if 'hag/' in l or 'gauss' in l:return 'AC2' if 'ap gauss' in l else 'CGAUSS'
    if 'ultra ac/10' in l or 'hvac/10' in l:return 'CUAC10'
    if re.search(r'lb 10-x',l):return 'CLB10X'
    m=re.search(r'(?:ac|lb)[ /]?(\d+)',l)
    if m and ('ac' in l):
        n_=int(m.group(1));return {2:'AC2',4:'AC5',5:'AC5',8:'AC10',10:'AC10',20:'AC20'}.get(n_,'AC5')
    if 'micro' in l:return 'SL'
    if re.search(r'(blazer|bombast|hyper laser|plasma|heavy ppc|enhanced ppc|er ppc)',l) or 'heavy large laser' in l:return 'CERPPC'
    if 'ppc' in l:return 'PPC'
    if 'small' in l and 'laser' in l:return 'CERSL' if 'er ' in l and 'pulse' not in l else 'SL'
    if 'heavy medium' in l:return 'LL'
    if 'medium' in l and 'laser' in l:
        if 'pulse' in l or 'x-pulse' in l or 'vsp' in l:return 'CMPL'
        return 'CERML' if 'er ' in l else 'ML'
    if 'large' in l and 'laser' in l:
        if any(x in l for x in('pulse','vsp')):return 'CERLL' if not clan or True else 'LL'
        return 'CERLL' if 'er ' in l else 'LL'
    if 'flamer' in l or 'machine gun' in l or 'magshot' in l or 'mg ' in l:return 'MG'
    return None
def ammokey(n,clan):
    l=re.sub(r'\b(ammo|is|clan|artemis-capable|cluster|inferno|swarm|full|half|standard|narc-capable)\b|\(omnipod\)|-\s*$','',n.lower())
    l=re.sub(r'\s+',' ',l).strip()
    if 'isammo' in n.lower().replace(' ',''):pass
    return wkey(l,clan) if l else None
def parse(p):
    d={};cr={};sec=None;W=[]
    t=open(p,encoding='utf8',errors='ignore').read().split('\n');i=0
    HDR=re.compile(r'^(Head|Center Torso|Left Torso|Right Torso|Left Arm|Right Arm|Left Leg|Right Leg|Front Left Leg|Front Right Leg|Rear Left Leg|Rear Right Leg|Center Leg):$')
    while i<len(t):
        l=t[i].strip();i+=1
        if l.startswith('Weapons:'):
            n=int(l.split(':')[1] or 0)
            for _ in range(n):
                if i<len(t):
                    x=t[i].strip();i+=1;a,_,b=x.rpartition(',');W.append((a.strip(),b.strip()))
            continue
        m=HDR.match(l)
        if m:sec=m.group(1);cr.setdefault(sec,[]);continue
        if sec is not None:
            if l=='' :continue
            if ':' in l and not l.startswith('IS ') and not l.startswith('Clan '):sec=None
            else:cr[sec].append(l);continue
        if ':' in l and not l.startswith('#'):
            k,v=l.split(':',1);k=k.strip().lower()
            if k not in d:d[k]=v.strip()
    d['_w']=W;d['_c']=cr;return d
def num(s,default=0):
    m=re.search(r'-?\d+',s or '');return int(m.group()) if m else default
rows=[]
for dp,_,fs in os.walk(SRC):
    top=os.path.relpath(dp,SRC).split(os.sep)[0]
    if top in BAD:continue
    for f in fs:
        if not f.endswith('.mtf'):continue
        d=parse(os.path.join(dp,f))
        if 'Franken' in d.get('config',''):continue
        d['_f']=f;d['_top']=top;rows.append(d)
by=collections.defaultdict(list)
for d in rows:by[d.get('chassis','?').strip()].append(d)
out={};used=set()
for ch,L in sorted(by.items()):
    mass=collections.Counter(num(x.get('mass')) for x in L).most_common(1)[0][0]
    L=[x for x in L if num(x.get('mass'))==mass]
    clan=collections.Counter(('Clan' in x.get('techbase','') and 'IS Chassis' not in x.get('techbase','')) for x in L).most_common(1)[0][0]
    L=[x for x in L if ('Clan' in x.get('techbase','') and 'IS Chassis' not in x.get('techbase',''))==clan]
    mapped=lambda x:sum(1 for n,l in x['_w'] if wkey(n,clan) and LOC.get(l.strip()))
    L.sort(key=lambda x:(mapped(x)==0,"'" in x.get('model',''),num(x.get('era'),9999),num(x.get('rules level'),9),len(x.get('model',''))))
    d=L[0];wp=[];wk=[]
    for n,loc in d['_w']:
        k=wkey(n,clan);lc=LOC.get(loc.strip())
        if k and lc:wp.append([k,lc])
    if not wp:
        if ch not in UNARMED:continue
        wp=[['MG','CT']]   # mech industrial sin variante armada en los datos: se le monta una ametralladora improvisada
    am=collections.OrderedDict()
    for sec,ls in d['_c'].items():
        lc=LOC.get(sec)
        for x in ls:
            if 'ammo' in x.lower() and 'empty' not in x.lower():
                k=ammokey(x,clan)
                if k and any(w[0]==k for w in wp):am[(k,lc)]=am.get((k,lc),0)+1
    NEEDS={'MG','AC2','AC5','AC10','AC20','LRM5','LRM10','LRM15','LRM20','SRM2','SRM4','SRM6','CLRM10','CLRM15','CLRM20','CSSRM2','CSSRM4','CSSRM6','CUAC10','CGAUSS','CLB10X'}
    for k_,l_ in wp:
        if k_ in NEEDS and not any(a_[0]==k_ for a_ in am):am[(k_,'CT' if l_ in('H','CT') else l_)]=1
    arm=sum(num(v) for k,v in d.items() if k.endswith(' armor') and k!='armor')
    hs=d.get('heat sinks','10 Single');intro=num(d.get('era'),3025);lvl=num(d.get('rules level'),1)
    y=max(intro,3050) if clan else (intro if intro>=3025 else (3025 if lvl<=1 else 3050))
    key=re.sub(r'[^A-Z0-9]','',(ch+d.get('model','')).upper())[:14] or 'X'
    n_=2;kk=key
    while kk in used:kk=key[:12]+str(n_);n_+=1
    used.add(kk)
    e={'n':ch.strip("'"),'v':d.get('model','').strip(),'t':max(20,mass),'w':num(d.get('walk mp'),4),'j':num(d.get('jump mp')),'af':arm,'hs':num(hs,10),'wp':wp,'am':[[k,l,n] for (k,l),n in am.items()],'y':y}
    eg=d.get('engine','').lower()
    en='XX' if 'xxl' in eg else ('CX' if 'xl' in eg and 'clan' in eg else 'XL' if 'xl' in eg else 'LT' if 'light' in eg else 'CP' if 'compact' in eg else 'IC' if 'ice' in eg else 'FC' if 'fuel cell' in eg else '')
    if en:e['en']=en
    if 'Double' in hs or 'DHS' in hs:e['dh']=1
    if clan:e['clan']=1;e['dh']=1
    if d.get('config','').startswith('Quad'):e['quad']=1
    out[kk]=e
# coste: ajuste lineal con los mechs que ya existen en el juego (se pasa por stdin si existe) o fórmula estimada
def dmg(k):return {'SL':3,'ML':5,'LL':8,'PPC':10,'MG':2,'AC2':2,'AC5':5,'AC10':10,'AC20':20,'LRM5':5,'LRM10':10,'LRM15':15,'LRM20':20,'SRM2':4,'SRM4':8,'SRM6':12,'CERSL':5,'CERML':7,'CERLL':10,'CERPPC':15,'CMPL':7,'CLRM10':10,'CLRM15':15,'CLRM20':20,'CSSRM2':4,'CSSRM4':8,'CSSRM6':12,'CUAC10':14,'CGAUSS':15,'CLB10X':10}.get(k,5)
for e in out.values():
    wv=sum(dmg(w[0]) for w in e['wp'])
    c=e['af']*21700+wv*84200   # ajuste por mínimos cuadrados con los 47 mechs del juego (r=0,87)
    e['c']=int(max(500000,round(c/100000)*100000))
js="/* GENERADO por tools/gen-mechs.py a partir de MegaMek mm-data (CC BY-NC-SA 4.0): un chasis, una variante representativa.\n   y = año desde el que existe en el juego; las armas se aproximan a las del juego. No editar a mano. */\n{const X="+json.dumps(out,ensure_ascii=False,separators=(',',':'))+";\n   const have=new Set(Object.values(MECHS).map(m=>m.n+(m.clan?'*':'')));   // los chasis que el juego ya tiene se conservan tal cual\n   for(const k in X)if(!MECHS[k]&&!have.has(X[k].n+(X[k].clan?'*':'')))MECHS[k]=X[k];}\n"
open(OUT,'w',encoding='utf8').write(js)
print(len(out),'chasis',len(js)//1024,'KB');print(collections.Counter(e['y']//10*10 for e in out.values()).most_common(30))
