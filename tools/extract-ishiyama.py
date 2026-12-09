#!/usr/bin/env python3
"""Extrae los 8 sub-mapas de Ishiyama (XTRO Royal Fantasy, págs. 66-73, son imágenes) a tools/ishiyama.json y src/js/ui/80-ishiyama-datos.js.
Uso: extract-ishiyama.py <pdf>. Necesita pdftoppm, tesseract, opencv y numpy. Cada página es un sub-mapa de 14x8 casillas."""
import sys,os,re,json,math,subprocess,tempfile
import cv2,numpy as np,pytesseract
pdf=sys.argv[1];tmp=tempfile.mkdtemp()
subprocess.run(['pdftoppm','-r','200','-f','66','-l','73','-png',pdf,tmp+'/h'],stderr=subprocess.DEVNULL)
PAGES={66:(3,1),67:(3,10),68:(17,1),69:(17,10),70:(31,1),71:(31,10),72:(45,1),73:(45,10)}
NC,NR=14,8
def fnd(p):
    f=[x for x in os.listdir(tmp) if x.endswith('-%d.png'%p)][0];return cv2.imread(tmp+'/'+f)
def ocr(im):
    m=(im.min(axis=2)>205).astype(np.uint8)*255;m=cv2.dilate(m,np.ones((2,2),np.uint8))
    d=pytesseract.image_to_data(255-m,config='--psm 11',output_type=pytesseract.Output.DICT)
    return [(d['text'][i].strip(),d['left'][i]+d['width'][i]/2,d['top'][i]+d['height'][i]/2,d['width'][i],d['height'][i]) for i in range(len(d['text'])) if d['text'][i].strip()],m
out={}
for p,(c0,r0) in PAGES.items():
    im=fnd(p);H,W=im.shape[:2];ws,m=ocr(im)
    ids=[]
    for t,x,y,w,h in ws:
        s=re.sub(r'\D','',t)
        if len(s) in(3,4) and w>55 and h<40:
            s=s.zfill(4);c,r=int(s[:2]),int(s[2:])
            if c0<=c<c0+NC and r0<=r<r0+NR:ids.append((c,r,x,y))
    A=np.array([[1,c,r,c%2] for c,r,x,y in ids],float);X=np.array([i[2] for i in ids]);Y=np.array([i[3] for i in ids])
    keep=np.ones(len(ids),bool)
    for _ in range(4):
        px=np.linalg.lstsq(A[keep],X[keep],rcond=None)[0];py=np.linalg.lstsq(A[keep],Y[keep],rcond=None)[0]
        res=np.hypot(A@px-X,A@py-Y);keep=res<25
    cen=lambda c,r:(float(np.array([1,c,r,c%2])@px),float(np.array([1,c,r,c%2])@py)+0.415*py[2])
    dy=py[2];stats={}
    gg=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY).astype(float);lo,hi=int(W*.4),int(W*.6);dif=np.abs(np.diff(gg[:,lo:hi],axis=1)).mean(axis=0);gx=lo+int(np.argmax(np.convolve(dif,np.ones(9)/9,'same')))
    print('gutter',gx)
    print(p,len(ids),keep.sum(),'dy',round(dy),'dx',round(px[1]))
    for c in range(c0,c0+NC):
        for r in range(r0,r0+NR):
            cx,cy=cen(c,r)
            if not(0<=cx<W and 0<=cy<H):stats[(c,r)]=None;continue
            R=int(dy*.28);x0,x1,y0,y1=int(max(0,cx-R)),int(min(W,cx+R)),int(max(0,cy-R)),int(min(H,cy+R))
            sub=im[y0:y1,x0:x1];xs=np.arange(x0,x1)
            if abs(cx-gx)<R+60:sub=sub[:,np.abs(xs-gx)>42]
            reg=sub.reshape(-1,3).astype(float);reg=reg[reg.min(axis=1)<190]
            if len(reg)<50:stats[(c,r)]=None;continue
            b,g,rr=np.median(reg,axis=0);v=max(b,g,rr)
            red=float(np.mean((reg[:,2]>95)&(reg[:,1]<reg[:,2]*.42)&(reg[:,0]<reg[:,2]*.5)))
            stats[(c,r)]=(float(v),float(b-rr),red)
    out[p]={'c0':c0,'r0':r0,'stats':stats,'cen':{k:cen(*k) for k in stats},'ws':ws,'dy':float(dy),'m':m,'gx':gx}
vs=[s[0] for o in out.values() for s in o['stats'].values() if s]
print('V pct',np.percentile(vs,[5,25,50,75,95]))
import pickle;pickle.dump(out,open('/tmp/ish/out.pkl','wb'))

# ---------- logos, texto de terreno y clasificación ----------
tpl=None
def ocr_digit(m,x,y):
    c=255-m[int(max(0,y-20)):int(y+20),int(max(0,x-18)):int(x+18)]
    if c.size==0:return None
    c=cv2.resize(c,None,fx=3,fy=3);c=cv2.copyMakeBorder(c,20,20,20,20,cv2.BORDER_CONSTANT,value=255)
    t=pytesseract.image_to_string(c,config='--psm 10 -c tessedit_char_whitelist=123456').strip()
    return int(t[0]) if t and t[0].isdigit() else None
TPL=os.environ.get('ISH_TPL',os.path.join(os.path.dirname(os.path.abspath(__file__)),'ishiyama-logo.png'))
tpl=cv2.imread(TPL,0)
res={}
for p,o in out.items():
    c0,r0=o['c0'],o['r0'];im=fnd(p);g=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY);m=o['m'];ws=o['ws']
    # logos
    r=cv2.matchTemplate(g,tpl,cv2.TM_CCOEFF_NORMED);logos=[]
    for _ in range(40):
        _,mv,_,ml=cv2.minMaxLoc(r)
        if mv<.55:break
        logos.append((ml[0]+55,ml[1]+55));cv2.circle(r,ml,70,-1,-1)
    cen=o['cen'];keys=list(cen.keys())
    def near(x,y):
        return min(keys,key=lambda k:(cen[k][0]-x)**2+(cen[k][1]-y)**2)
    info={k:{'lv':None,'depth':None,'rough':False,'logo':False} for k in keys}
    for (x,y) in logos:info[near(x,y)]['logo']=True
    words=[w for w in ws if not re.fullmatch(r'\W*\d{3,4}\W*',w[0])]
    kws=[w for w in words if re.search(r'(?i)^[\W_\[]*(LEVEL|EVEL|EEVEL|DEPTH|EPTH|PTH|ROUGH|FIUGH|ROUG)',w[0])]
    subs=[w for w in words if re.search(r'(?i)SUB',w[0])]
    for t,x,y,w,h in kws:
        T=t.upper();k=near(x,y-100)
        if 'ROUG' in T or 'FIUGH' in T:info[k]['rough']=True;continue
        # dígito cercano
        dg=None
        for t2,x2,y2,w2,h2 in words:
            if re.fullmatch(r'[1-6]',t2) and ((abs(y2-y)<20 and 0<x2-x<w/2+60) or (0<y2-y<70 and abs(x2-x)<40)):dg=int(t2);break
        if dg is None:
            dg=ocr_digit(m,x+w/2+22,y) or ocr_digit(m,x,y+36)
        if 'PTH' in T:info[k]['depth']=dg or 1
        else:
            sub=any(abs(x2-x)<90 and -70<y-y2<70 and (y2<=y+10) for t2,x2,y2,w2,h2 in subs)
            info[k]['lv']=-(dg or 1) if sub else (dg or 1)
    rows=[]
    for r_ in range(r0,r0+NR):
        row=[]
        for c_ in range(c0,c0+NC):
            s=o['stats'][(c_,r_)];i=info[(c_,r_)];tx=i['lv'] is not None or i['depth'] is not None or i['rough']
            if s is None:tok='#'
            else:
                v,bd,_=s
                if i['depth'] is not None:tok='w%d'%i['depth']
                elif i['lv'] is not None and i['lv']<0:tok='-%d'%(-i['lv'])
                elif v<100 and not tx and not i['logo']:tok='#'
                elif bd>8 and v>=95:tok='w1'
                elif i['rough']:tok='r'+(str(i['lv']) if i['lv'] else '')
                elif i['lv']:tok='.%d'%i['lv']
                else:tok='.'
            if i['logo'] and tok!='#':tok+='*'
            row.append(tok)
        rows.append(row)
    res[p]=rows
    print('== page',p,'logos',len(logos))
    for row in res[p]:print(' '.join(t.ljust(3) for t in row))
json.dump({str(p):res[p] for p in res},open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'ishiyama.json'),'w'))
# ---------- datos para el juego ----------
js='/* Sub-mapas de Ishiyama (XTRO Royal Fantasy, págs. 66-73). GENERADO por tools/extract-ishiyama.py: no editar a mano.\n   Cada sub-mapa son 8 filas de 14 casillas: # muro, . suelo, .n nivel n, rN rugoso, -n foso de n niveles, wn agua de profundidad n, * logo Kurita. */\nconst ISHI=['
js+=','.join('\n ['+','.join('"'+' '.join(r)+'"' for r in res[p])+']' for p in sorted(res))+'\n];\n'
open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','src','js','ui','80-ishiyama-datos.js'),'w').write(js)
