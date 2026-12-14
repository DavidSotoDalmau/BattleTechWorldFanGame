#!/usr/bin/env python3
"""STL de terreno «Knee Deep in the Dead Mechs» (3 hexágonos con restos cada uno) -> montones de chatarra sueltos en GLB ligero con color por vértice.
Uso: python3 tools/stl-wrecks.py out_dir stl1 [stl2 ...]   (genera wreck-<n><a|b|c>.glb; imprime los nombres)
Pasos: k-means (k=3) de las caras altas -> una pila por hexágono; se descarta la base; decimado con fast_simplification; color quemado calculado
por normal, altura y ruido (hollín, metal, óxido). Origen en el centro de la pila, suelo en y=0, +Y arriba."""
import sys,struct,json,os
import numpy as np,trimesh
from scipy.cluster.vq import kmeans2
import fast_simplification as fs
def piles(m):
    v=m.vertices;F=m.faces;cen=v[F].mean(1)
    # la cara superior de la base: caras casi horizontales y grandes a la altura más frecuente; se descartan
    fl=m.face_normals[:,2]>.9;zs=cen[fl&(m.area_faces>.5),2];zb=np.median(zs[zs<4]) if (zs<4).any() else 2.0
    base=fl&(np.abs(cen[:,2]-zb)<.35)&(m.area_faces>.15)
    hi=(cen[:,2]>zb-.2)&~base
    pts=cen[hi][:,:2]
    best=None
    for seed in range(8):
        np.random.seed(seed);c,l=kmeans2(pts,3,minit='++')
        inertia=((pts-c[l])**2).sum()
        if best is None or inertia<best[0]:best=(inertia,c)
    C=best[1];d=((cen[:,None,:2]-C[None])**2).sum(2);a=d.argmin(1);out=[]
    for k in range(3):
        sel=hi&(a==k)
        if sel.sum()<200:continue
        sub=trimesh.Trimesh(v,F[sel],process=True);sub.remove_unreferenced_vertices()
        comps=sub.split(only_watertight=False);comps=[c for c in comps if len(c.faces)>40]
        if comps:sub=trimesh.util.concatenate(comps)
        out.append(sub)
    return out
def noise(p,seed):
    h=np.sin(p@np.array([12.9898,78.233,37.719])+seed)*43758.5453
    return h-np.floor(h)
def color(m,seed):
    n=m.vertex_normals;p=m.vertices;z=(p[:,2]-p[:,2].min())/max(1e-6,np.ptp(p[:,2]))
    up=np.clip(n[:,2],0,1)
    base=np.array([.30,.29,.27]);soot=np.array([.09,.08,.07]);rust=np.array([.42,.22,.10]);steel=np.array([.46,.47,.48])
    r=noise(np.round(p*1.7),seed);r2=noise(np.round(p*.5),seed+3)
    c=base[None]*(.55+.65*z[:,None])
    c=c*(1-up[:,None]*.25)+soot[None]*(up[:,None]*.25)           # hollín en lo que mira arriba
    c=np.where((r2>.72)[:,None],rust[None]*(.7+.5*r[:,None]),c)   # manchas de óxido
    c=np.where((r>.93)[:,None],steel[None],c)                     # destellos de metal desnudo
    c=np.where((z<.18)[:,None],c*.55,c)                           # base más oscura
    return np.clip(c,0,1)
def write(path,pos,nor,col,idx):
    chunks=[];views=[];accs=[]
    def add(data,target):
        while sum(len(c) for c in chunks)%4:chunks.append(b'\0')
        off=sum(len(c) for c in chunks);chunks.append(data);views.append({'buffer':0,'byteOffset':off,'byteLength':len(data),'target':target});return len(views)-1
    bi=add(idx.astype(np.uint32).tobytes(),34963);accs.append({'bufferView':bi,'componentType':5125,'count':int(idx.size),'type':'SCALAR'})
    bp=add(pos.astype(np.float32).tobytes(),34962);accs.append({'bufferView':bp,'componentType':5126,'count':len(pos),'type':'VEC3','min':pos.min(0).tolist(),'max':pos.max(0).tolist()})
    bn=add(nor.astype(np.float32).tobytes(),34962);accs.append({'bufferView':bn,'componentType':5126,'count':len(nor),'type':'VEC3'})
    c4=np.concatenate([np.round(col*255),np.full((len(col),1),255)],1).astype(np.uint8)
    bc=add(c4.tobytes(),34962);accs.append({'bufferView':bc,'componentType':5121,'normalized':True,'count':len(c4),'type':'VEC4'})
    J={'asset':{'version':'2.0','generator':'tools/stl-wrecks.py'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'name':'wreck','mesh':0}],
       'meshes':[{'primitives':[{'attributes':{'POSITION':1,'NORMAL':2,'COLOR_0':3},'indices':0,'mode':4,'material':0}]}],
       'materials':[{'pbrMetallicRoughness':{'baseColorFactor':[1,1,1,1],'roughnessFactor':.85,'metallicFactor':.25},'doubleSided':True}],'accessors':accs,'bufferViews':views}
    b=b''.join(chunks);b+=b'\0'*((4-len(b)%4)%4);J['buffers']=[{'byteLength':len(b)}]
    js=json.dumps(J,separators=(',',':')).encode();js+=b' '*((4-len(js)%4)%4)
    open(path,'wb').write(b'glTF'+struct.pack('<II',2,12+8+len(js)+8+len(b))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(b),0x004E4942)+b)
def main():
    out=sys.argv[1];os.makedirs(out,exist_ok=True);names=[];TRIS=int(os.environ.get('TRIS','3200'))
    for si,f in enumerate(sys.argv[2:],1):
        m=trimesh.load(f)
        for k,p in enumerate(piles(m)):
            v,F=fs.simplify(np.asarray(p.vertices,dtype=np.float32),np.asarray(p.faces,dtype=np.uint32),target_count=TRIS) if len(p.faces)>TRIS else (p.vertices,p.faces)
            q=trimesh.Trimesh(v,F,process=True)
            # STL: Z arriba. glTF: Y arriba -> (x,y,z)->(x,z,-y); centrar y apoyar en el suelo
            P=np.asarray(q.vertices,dtype=np.float64);P=P-np.array([(P[:,0].min()+P[:,0].max())/2,(P[:,1].min()+P[:,1].max())/2,P[:,2].min()])
            q=trimesh.Trimesh(np.stack([P[:,0],P[:,2],-P[:,1]],1),np.asarray(q.faces)[:,::-1] if False else q.faces,process=False)
            q.fix_normals()
            col=color(trimesh.Trimesh(P,q.faces,process=False),si*7+k)
            name='wreck-%d%s.glb'%(si,'abc'[k]);write(os.path.join(out,name),np.asarray(q.vertices),q.vertex_normals,col,np.asarray(q.faces).reshape(-1))
            names.append((name,len(q.faces),round(float(np.ptp(q.vertices[:,0])),1),round(float(np.ptp(q.vertices[:,2])),1),round(float(np.ptp(q.vertices[:,1])),1)));print(names[-1])
main()
