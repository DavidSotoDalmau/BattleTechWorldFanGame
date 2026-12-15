#!/usr/bin/env python3
"""Árbol en llamas Meshy (5,4 M tris, textura) -> GLB con color por vértice (muestreado de la textura), altura 1, base en y=0.
Uso: python3 tools/tree-fire.py origen.glb salida_full.glb salida_light.glb [tris_full=9000] [tris_light=2500]"""
import sys,numpy as np,trimesh,fast_simplification as fs
from scipy.spatial import cKDTree
sys.path.insert(0,__file__.rsplit('/',1)[0])
import importlib.util
sp=importlib.util.spec_from_file_location('stlb',__file__.rsplit('/',1)[0]+'/stl-bunkers.py');
src,fo,lo=sys.argv[1:4];tf=int(sys.argv[4]) if len(sys.argv)>4 else 9000;tl=int(sys.argv[5]) if len(sys.argv)>5 else 2500
sc=trimesh.load(src);m=list(sc.geometry.values())[0] if hasattr(sc,'geometry') else sc
col=np.asarray(m.visual.to_color().vertex_colors)[:,:3]/255.0
P=np.asarray(m.vertices,dtype=np.float32);F=np.asarray(m.faces,dtype=np.uint32)
tree=cKDTree(P)
import json,struct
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
    J={'asset':{'version':'2.0','generator':'tools/tree-fire.py'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'name':'fx','mesh':0}],
       'meshes':[{'primitives':[{'attributes':{'POSITION':1,'NORMAL':2,'COLOR_0':3},'indices':0,'mode':4,'material':0}]}],
       'materials':[{'pbrMetallicRoughness':{'baseColorFactor':[1,1,1,1],'roughnessFactor':.8,'metallicFactor':0},'emissiveFactor':[.25,.12,.03],'doubleSided':True}],'accessors':accs,'bufferViews':views}
    b=b''.join(chunks);b+=b'\0'*((4-len(b)%4)%4);J['buffers']=[{'byteLength':len(b)}]
    js=json.dumps(J,separators=(',',':')).encode();js+=b' '*((4-len(js)%4)%4)
    open(path,'wb').write(b'glTF'+struct.pack('<II',2,12+8+len(js)+8+len(b))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(b),0x004E4942)+b)
def out(path,n):
    # agrupación por vértices en rejilla (la malla es una nube de fragmentos que el decimador cuadrático no puede colapsar)
    lo_,hi_=P.min(0),P.max(0);lo_=lo_.astype(np.float64)
    def clus(cell):
        k=np.floor((P-lo_)/cell).astype(np.int64);key=k[:,0]*1000003+k[:,1]*1009+k[:,2];u,inv,cnt=np.unique(key,return_inverse=True,return_counts=True)
        nv=np.zeros((len(u),3));np.add.at(nv,inv,P);nv/=cnt[:,None];ff=inv[F];ok=(ff[:,0]!=ff[:,1])&(ff[:,1]!=ff[:,2])&(ff[:,0]!=ff[:,2]);ff=ff[ok]
        srt=np.sort(ff,1);_,ui=np.unique(srt,axis=0,return_index=True);return nv,ff[ui]
    h0=hi_[1]-lo_[1];a,b=h0/400,h0/8
    for _ in range(18):
        c=(a*b)**.5;v,f=clus(c)
        if len(f)>n:a=c
        else:b=c
    v,f=clus(b);q=trimesh.Trimesh(v,f,process=True)
    V=np.asarray(q.vertices,dtype=np.float64);h=V[:,1].max()-V[:,1].min();V=V-np.array([(V[:,0].min()+V[:,0].max())/2,V[:,1].min(),(V[:,2].min()+V[:,2].max())/2]);V/=h
    q2=trimesh.Trimesh(V,q.faces,process=False);_,ix=tree.query(np.asarray(q.vertices),k=4);c=col[ix].mean(1)
    write(path,V,np.asarray(q2.vertex_normals),c,np.asarray(q2.faces).reshape(-1));print(path,len(q2.faces),'tris')
out(fo,tf);out(lo,tl)
