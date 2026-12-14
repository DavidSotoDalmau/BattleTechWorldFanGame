#!/usr/bin/env python3
"""STL de bunkers y muros (impresión 3D, Z arriba, milímetros) -> GLB ligeros con color de hormigón por vértice.
Uso: python3 tools/stl-bunkers.py out_dir   (lee /mnt/user-data/uploads; genera bunker-*.glb y wall-pr-*.glb)
Decimado con fast_simplification; origen en el centro, suelo en y=0, +Y arriba (STL (x,y,z)->(x,z,-y))."""
import sys,struct,json,os
import numpy as np,trimesh
import fast_simplification as fs
UP='/mnt/user-data/uploads/'
def noise(p,seed):
    h=np.sin(p@np.array([12.9898,78.233,37.719])+seed)*43758.5453
    return h-np.floor(h)
def color_wreck(m,seed):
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

def color(m,seed,tone):
    n=m.vertex_normals;p=m.vertices;z=(p[:,2]-p[:,2].min())/max(1e-6,np.ptp(p[:,2]))
    up=np.clip(n[:,2],0,1)
    base=np.array(tone);dark=np.array([.12,.12,.12]);moss=np.array([.22,.26,.17])
    r=noise(np.round(p*.9),seed);r2=noise(np.round(p*.25),seed+5)
    c=base[None]*(.78+.3*r[:,None])
    c=c*(1-up[:,None]*.15)+dark[None]*(up[:,None]*.15)
    c=np.where((r2>.8)[:,None],c*.6+moss[None]*.4*(1-z[:,None]),c)   # manchas de humedad en la base
    c=c*(.62+.5*z[:,None])                                            # base más oscura
    return np.clip(c,0,1)
def conv(f,tris,tone,seed):
    m=trimesh.load(UP+f,force='mesh')
    if len(m.faces)>tris:
        v,F=fs.simplify(np.asarray(m.vertices,dtype=np.float32),np.asarray(m.faces,dtype=np.uint32),target_count=tris);m=trimesh.Trimesh(v,F,process=True)
    P=np.asarray(m.vertices,dtype=np.float64);P=P-np.array([(P[:,0].min()+P[:,0].max())/2,(P[:,1].min()+P[:,1].max())/2,P[:,2].min()])
    q=trimesh.Trimesh(np.stack([P[:,0],P[:,2],-P[:,1]],1),m.faces,process=False);q.fix_normals()
    col=color(trimesh.Trimesh(P,q.faces,process=False),seed,tone)
    return q,col
def main():
    out=sys.argv[1];os.makedirs(out,exist_ok=True)
    jobs=[('90e96eb7-bunker-komplete.stl','bunker-1.glb',7000,[.46,.46,.44]),
          ('3fd45664-bunker-main.stl','bunker-open.glb',6000,[.42,.42,.40]),
          ('aba0195e-001-straight.stl','wall-pr-straight.glb',400,[.5,.5,.48]),
          ('973c74eb-003-straight-short.stl','wall-pr-short.glb',300,[.5,.5,.48])]
    for i,(f,name,t,tone) in enumerate(jobs):
        q,col=conv(f,t,tone,i*11+1)
        write(os.path.join(out,name),np.asarray(q.vertices),q.vertex_normals,col,np.asarray(q.faces).reshape(-1))
        print(name,len(q.faces),q.extents.round(1))
main()
