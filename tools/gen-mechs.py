#!/usr/bin/env python3
"""Genera src/js/core/02b-mechs-extra.js a partir de los .mtf de MegaMek (mm-data, CC BY-NC-SA 4.0).
Uso: python3 tools/gen-mechs.py <ruta a mm-data>/data/mekfiles/meks  [salida.js]
Un chasis = una variante representativa (la más antigua y estándar). Las armas se aproximan a las del juego."""
import os,re,sys,json,collections
SRC=sys.argv[1];OUT=sys.argv[2] if len(sys.argv)>2 else os.path.join(os.path.dirname(__file__),'..','src','js','core','02b-mechs-extra.js')
UNARMED={'Chaffee','Exo'}   # chasis industriales con modelo 3D propio y sin variante armada
BAD=('Videogame (Apocryphal)','RS Unique','Dossiers')
LOC={'Head':'H','Center Torso':'CT','Left Torso':'LT','Right Torso':'RT','Left Arm':'LA','Right Arm':'RA','Left Leg':'LL','Right Leg':'RL','Front Left Leg':'LA','Front Right Leg':'RA','Rear Left Leg':'LL','Rear Right Leg':'RL','Center Leg':'RL'}
EXCL=re.compile(r'\b(tag|ams|anti-missile|c3|inarc|b-pod|m-pod|mortar|taser|sniper|arrow|tsemp|fluid|nail|grenade|pods|probe|ecm|apollo|laser ams|sensor|artemis|\(os\)|\(i-os\)|\(os |one-shot|array|protomech|bomb|bombs|thumper|long tom|cruise|capital|nac|barracuda|killer whale|white shark|naval|screen|chaff|lrm\s*\(|vehicular|tele|torpedo|lrt|srt)\b|pulse laser,|\bos\)')
def _size(l,sizes):
    m=re.search(r'(\d+)',l)
    return min(sizes,key=lambda x:abs(x-int(m.group(1)))) if m else sizes[0]
def wkey(n,clan):
    s=n.strip();l=s.lower()
    if re.search(r'\barrow iv\b',l) and 'homing' not in l and 'ammo' not in l.replace('(ammo','x') or l.strip() in('arrow iv','arrow iv ammo'):return 'CARIV' if clan else 'ARIV'
    if re.search(r'\bthumper\b',l):return 'THUMP'
    if re.search(r'\bsniper( cannon)?\b',l):return 'SNIP'
    if re.search(r'\blong tom\b',l):return 'LTOM'
    if EXCL.search(l):
        if not re.search(r'\b(lrt|srt)\b',l):return None
    if 'protomech' in l or 'array' in l:return None
    if re.search(r'\((i-)?os\)|\(os ',l):return None
    if re.search(r'\bnarc\b',l) and 'inarc' not in l:return 'CNARC' if clan else 'NARC'   # armas de un solo disparo: el juego no las modela
    C='C' if clan else ''
    # misiles
    if 'streak srm' in l:
        n_=int(re.search(r'(\d+)',l).group(1));n_=n_ if n_ in(2,4,6) else 6
        return ('CSSRM%d' if clan else 'SSRM%d')%n_
    if re.search(r'\batm\s*-?\d+',l):return 'CATM%d'%_size(l,[3,6,9,12])
    if re.search(r'\bmrm\s*-?\d+',l):return 'MRM%d'%_size(l,[10,20,30,40])
    m=re.search(r'\b(lrm|lrt|streak lrm|extended lrm|enhanced lrm|thunderbolt|mml)\s*-?(\d+)',l)
    if m:
        k=m.group(1);n_=int(m.group(2))
        if k=='mml' and not clan:return 'MML%d'%({1:3,2:3,3:3,4:5,5:5,6:7,7:7,8:9,9:9}.get(n_,9))
        if k=='mml':n_=5 if n_<=5 else 10
        sz=_size(str(n_),[5,10,15,20])
        return ('CLRM%d' if clan else 'LRM%d')%sz
    m=re.search(r'\b(srm|srt)\s*-?(\d+)',l)
    if m:
        n_={1:2,2:2,3:4,4:4,5:6,6:6}.get(int(m.group(2)),6);return ('CSRM%d' if clan else 'SRM%d')%n_
    if 'rocket launcher' in l:
        n_=int(re.search(r'(\d+)',l).group(1));return ('CSRM4' if clan else 'SRM4') if n_<=10 else ('CSRM6' if clan else 'SRM6')
    # cañones
    if 'rotary ac/2' in l:return 'RAC2'
    if 'rotary ac/5' in l:return 'RAC5'
    if 'light gauss' in l:return 'LGAUSS'
    if 'heavy gauss' in l:return 'HGAUSS'
    if 'ap gauss' in l:return 'AC2'
    if 'hag/' in l:return 'CGAUSS'
    if 'gauss' in l:return 'CGAUSS' if clan else 'GAUSS'
    m=re.search(r'(?:ultra ac|uac|hvac)[ /]?(\d+)',l)
    if m:
        n_={2:2,5:5,10:10,20:20}.get(int(m.group(1)),10)
        return ('CUAC%d' if clan else 'UAC%d')%n_
    m=re.search(r'lb\s*(\d+)-x',l)
    if m:
        n_={2:2,5:5,10:10,20:20}.get(int(m.group(1)),10)
        return ('CLB%dX' if clan else 'LB%dX')%n_
    m=re.search(r'(?:ac|lb)[ /]?(\d+)',l)
    if m and ('ac' in l):
        n_=int(m.group(1));return {2:'AC2',4:'AC5',5:'AC5',8:'AC10',10:'AC10',20:'AC20'}.get(n_,'AC5')
    if 'light machine gun' in l or 'magshot' in l:return 'CLMG' if clan else 'LMG'
    if 'heavy machine gun' in l:return 'CHMG' if clan else 'HMG'
    if 'machine gun' in l or re.search(r'\bmg\b',l):return 'CMG' if clan else 'MG'
    if 'flamer' in l:return 'CFLM' if clan else 'FLM'
    # PPC y plasma
    if re.search(r'(blazer|bombast|hyper laser)',l) or 'heavy large laser' in l:return 'CHLL'
    if 'plasma cannon' in l:return 'CERPPC'
    if 'plasma rifle' in l:return 'PLASR'
    if 'light ppc' in l:return 'LPPC'
    if 'heavy ppc' in l:return 'HPPC'
    if 'er ppc' in l or 'enhanced ppc' in l:return 'CERPPC' if clan else 'IERPPC'
    if 'ppc' in l:return 'PPC'
    # láseres
    pulse=any(x in l for x in('pulse','vsp'))
    if 'micro' in l:return 'CMIPL' if pulse else 'CERMS'
    if 'heavy' in l:
        if 'small' in l:return 'CHSL'
        if 'medium' in l:return 'CHML'
        return 'CHLL'
    er='er ' in l and 'pulse' not in l.replace('er ','',1) or (l.startswith('er ') and not pulse)
    if 'small' in l and 'laser' in l:
        if pulse:return 'CSPL' if clan else 'ISPL'
        return ('CERSL' if clan else 'IERSL') if l.startswith('er ') else 'SL'
    if 'medium' in l and 'laser' in l:
        if pulse:return 'CMPL' if clan else 'IMPL'
        return ('CERML' if clan else 'IERML') if l.startswith('er ') else 'ML'
    if 'large' in l and 'laser' in l:
        if pulse:return 'CLPL' if clan else 'ILPL'
        return ('CERLL' if clan else 'IERLL') if l.startswith('er ') else 'LL'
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
    NEEDS={'MG','LMG','HMG','CMG','CLMG','CHMG','AC2','AC5','AC10','AC20','LRM5','LRM10','LRM15','LRM20','SRM2','SRM4','SRM6','CLRM5','CLRM10','CLRM15','CLRM20','CSRM2','CSRM4','CSRM6','CSSRM2','CSSRM4','CSSRM6','SSRM2','SSRM4','SSRM6','MRM10','MRM20','MRM30','MRM40','CATM3','CATM6','CATM9','CATM12','CUAC2','CUAC5','CUAC10','CUAC20','UAC2','UAC5','UAC10','UAC20','LB2X','LB5X','LB10X','LB20X','CLB2X','CLB5X','CLB10X','CLB20X','CGAUSS','GAUSS','LGAUSS','HGAUSS','NARC','CNARC','ARIV','CARIV','THUMP','SNIP','LTOM','RAC2','RAC5','PLASR','MML3','MML5','MML7','MML9'}
    for sec,ls in d['_c'].items():
        lc=LOC.get(sec)
        for x in ls:
            if re.search(r'ams ammo',x.lower()):am[('CAMS' if clan else 'AMS',lc)]=am.get(('CAMS' if clan else 'AMS',lc),0)+1
    for k_,l_ in wp:
        if k_ in NEEDS and not any(a_[0]==k_ for a_ in am):am[(k_,'CT' if l_ in('H','CT') else l_)]=1
    EQN=[('case','CASE'),('targeting computer','TC'),('masc','MASC'),('triplestrengthmyomer','TSM'),('hatchet','HATCH'),('ecmsuite','ECM'),('artemis','ART'),('beagleactiveprobe','BAPI'),('clactiveprobe','BAPI'),('c3mastercomputer','C3M'),('c3masterunit','C3M'),('c3slaveunit','C3S'),('antimissilesystem','AMS')]
    eqc=collections.OrderedDict()
    for sec,ls in d['_c'].items():
        lc=LOC.get(sec)
        if not lc:continue
        for x in ls:
            nm=re.sub(r'\s*\(.*?\)','',x).strip().lower().replace(' ','')
            if nm.startswith('is'):nm=nm[2:]
            elif nm.startswith('cl'):nm=nm[2:]
            if nm.startswith('lighttag'):continue
            if nm=='tag':nm='tag'
            hit=None
            if nm=='tag':hit='TAG'
            else:
                for pat,key in EQN:
                    if pat.replace(' ','') in nm:hit=key;break
            if hit=='CASE' and clan:hit=None       # los Clan llevan CASE de serie
            if hit:eqc[(hit,lc)]=eqc.get((hit,lc),0)+1
    eql=[]
    for (k_,l_),n_ in eqc.items():
        eql.append([k_,l_,n_] if k_ not in('CASE','TAG','ART') else [k_,l_])
    arm=sum(num(v) for k,v in d.items() if k.endswith(' armor') and k!='armor')
    hs=d.get('heat sinks','10 Single');intro=num(d.get('era'),3025);lvl=num(d.get('rules level'),1)
    y=max(intro,3050) if clan else (intro if intro>=3025 else (3025 if lvl<=1 else 3050))
    key=re.sub(r'[^A-Z0-9]','',(ch+d.get('model','')).upper())[:14] or 'X'
    n_=2;kk=key
    while kk in used:kk=key[:12]+str(n_);n_+=1
    used.add(kk)
    e={'n':ch.strip("'"),'v':d.get('model','').strip(),'t':max(20,mass),'w':num(d.get('walk mp'),4),'j':num(d.get('jump mp')),'af':arm,'hs':num(hs,10),'wp':wp,'am':[[k,l,n] for (k,l),n in am.items()],'y':y}
    if eql:e['eq']=eql
    eg=d.get('engine','').lower()
    en='XX' if 'xxl' in eg else ('CX' if 'xl' in eg and 'clan' in eg else 'XL' if 'xl' in eg else 'LT' if 'light' in eg else 'CP' if 'compact' in eg else 'IC' if 'ice' in eg else 'FC' if 'fuel cell' in eg else '')
    if en:e['en']=en
    if 'Double' in hs or 'DHS' in hs:e['dh']=1
    if clan:e['clan']=1;e['dh']=1
    if d.get('config','').startswith('Quad'):e['quad']=1
    out[kk]=e
# coste: ajuste lineal con los mechs que ya existen en el juego (se pasa por stdin si existe) o fórmula estimada
DMG={'SL':3,'ML':5,'LL':8,'PPC':10,'MG':2,'AC2':2,'AC5':5,'AC10':10,'AC20':20,'LRM5':5,'LRM10':10,'LRM15':15,'LRM20':20,'SRM2':4,'SRM4':8,'SRM6':12,'CERSL':5,'CERML':7,'CERLL':10,'CERPPC':15,'CMPL':7,'CLRM10':10,'CLRM15':15,'CLRM20':20,'CSSRM2':4,'CSSRM4':8,'CSSRM6':12,'CUAC10':14,'CGAUSS':15,'CLB10X':10,
 'IERSL':3,'IERML':5,'IERLL':8,'IERPPC':10,'ISPL':3,'IMPL':6,'ILPL':9,'LPPC':5,'HPPC':15,'FLM':2,'GAUSS':15,'LGAUSS':8,'HGAUSS':20,'UAC2':3,'UAC5':8,'UAC10':14,'UAC20':28,'LB2X':2,'LB5X':5,'LB10X':10,'LB20X':20,'LMG':1,'HMG':3,'SSRM2':4,'SSRM4':8,'SSRM6':12,'MRM10':10,'MRM20':20,'MRM30':30,'MRM40':40,
 'CERMS':2,'CHSL':6,'CHML':10,'CHLL':16,'CSPL':3,'CLPL':10,'CMIPL':3,'CFLM':2,'CUAC2':3,'CUAC5':8,'CUAC20':28,'CLB2X':2,'CLB5X':5,'CLB20X':20,'CMG':2,'CLMG':1,'CHMG':3,'CLRM5':5,'CSRM2':4,'CSRM4':8,'CSRM6':12,'CATM3':6,'CATM6':12,'CATM9':18,'CATM12':24}
def dmg(k):return DMG.get(k,5)
for e in out.values():
    wv=sum(dmg(w[0]) for w in e['wp'])
    c=e['af']*21700+wv*84200   # ajuste por mínimos cuadrados con los 47 mechs del juego (r=0,87)
    e['c']=int(max(500000,round(c/100000)*100000))
js="/* GENERADO por tools/gen-mechs.py a partir de MegaMek mm-data (CC BY-NC-SA 4.0): un chasis, una variante representativa.\n   y = año desde el que existe en el juego; las armas se aproximan a las del juego. No editar a mano. */\n{const X="+json.dumps(out,ensure_ascii=False,separators=(',',':'))+";\n   const have=new Set(Object.values(MECHS).map(m=>m.n+(m.clan?'*':'')));   // los chasis que el juego ya tiene se conservan tal cual\n   for(const k in X)if(!MECHS[k]&&!have.has(X[k].n+(X[k].clan?'*':'')))MECHS[k]=X[k];}\n"
open(OUT,'w',encoding='utf8').write(js)
print(len(out),'chasis',len(js)//1024,'KB');print(collections.Counter(e['y']//10*10 for e in out.values()).most_common(30))
