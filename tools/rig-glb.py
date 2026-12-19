#!/usr/bin/env python3
"""Pone esqueleto (Mixamo) a una persona en T-pose reducida con bake-glb.py, reutilizando el esqueleto y las animaciones de otro personaje.
La malla se escala a la altura de ese personaje, se calculan pesos por cercanía a los huesos y se baja los brazos de T a A para que coincida con la pose de enlace del esqueleto.
Uso: python3 tools/rig-glb.py persona_baked.glb esqueleto_ref.glb salida.glb"""
import sys,numpy as np,pygltflib as G
src,ref,out=sys.argv[1:4]
s=G.GLTF2().load(src);r=G.GLTF2().load(ref)
def acc(g,i):
    a=g.accessors[i];v=g.bufferViews[a.bufferView];b=g.binary_blob();n={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a.type]
    dt=np.dtype({5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32}[a.componentType]);st=v.byteStride or n*dt.itemsize
    o=(v.byteOffset or 0)+(a.byteOffset or 0);d=np.stack([np.frombuffer(b,dtype=dt,count=n,offset=o+j*st) for j in range(a.count)]) if st!=n*dt.itemsize else np.frombuffer(b,dtype=dt,count=a.count*n,offset=o).reshape(a.count,n)
    return d.astype(np.float64)/np.iinfo(dt).max if a.normalized else d
p=s.meshes[0].primitives[0];nd=s.nodes[0]
P=acc(s,p.attributes.POSITION)*np.array(nd.scale or [1,1,1])+np.array(nd.translation or [0,0,0])
UV=acc(s,p.attributes.TEXCOORD_0).astype(np.float64)
if s.accessors[p.attributes.TEXCOORD_0].componentType==5123:UV/=65535.0   # opt-glb.py guarda los UV como uint16 normalizados
IDX=acc(s,p.indices).astype(np.int64).ravel()
iv=s.bufferViews[s.images[0].bufferView];jpg=bytes(s.binary_blob()[iv.byteOffset or 0:(iv.byteOffset or 0)+iv.byteLength])
# --- esqueleto de referencia (posiciones de reposo)
def loc(n):
    if n.matrix:return np.array(n.matrix).reshape(4,4).T
    T=np.eye(4);T[:3,3]=n.translation or [0,0,0];x,y,z,w=n.rotation or [0,0,0,1]
    R=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
    M=np.eye(4);M[:3,:3]=R;return T@M@np.diag(list(n.scale or [1,1,1])+[1])
par={c:i for i,n in enumerate(r.nodes) for c in (n.children or [])}
def world(i):
    m=loc(r.nodes[i])
    while i in par:i=par[i];m=loc(r.nodes[i])@m
    return m
sk=r.skins[0];J=sk.joints;name=[r.nodes[j].name.replace('mixamorig:','') for j in J];pos={name[k]:world(J[k])[:3,3] for k in range(len(J))}
# --- colocar la persona: pies en y=0, centrada, escala para que los brazos queden a la altura del esqueleto
ymin=P[:,1].min();H=P[:,1].max()-ymin;xm=np.abs(P[:,0]).max()
arm=(np.abs(P[:,0])>.75*xm)&(P[:,1]<ymin+.85*H);yA=P[arm,1].mean()
k=pos['LeftArm'][1]/(yA-ymin);P=(P-[0,ymin,0])*k;P[:,0]-=(P[:,0].max()+P[:,0].min())/2
hip=(P[:,1]>.45*P[:,1].max())&(P[:,1]<.6*P[:,1].max());P[:,2]+=pos['Hips'][2]-P[hip,2].mean()
H=P[:,1].max();XM=np.abs(P[:,0]).max()
# --- esqueleto en T
T=dict(pos)
for sd,sg in(('Left',1),('Right',-1)):
    pv=np.array([sg*max(abs(pos[sd+'Arm'][0]),.19),pos[sd+'Arm'][1],pos[sd+'Arm'][2]]);L=XM-abs(pv[0])
    T[sd+'Arm']=pv;T[sd+'ForeArm']=pv+[sg*.40*L,0,0];T[sd+'Hand']=pv+[sg*.80*L,0,0];T[sd+'Tip']=pv+[sg*L*1.02,0,0]
T['HeadTop']=np.array([0,H,pos['Head'][2]]);T['ToeEnd']={}
segs=[('Hips','Hips','Spine'),('Spine','Spine','Spine1'),('Spine1','Spine1','Spine2'),('Spine2','Spine2','Neck'),('Neck','Neck','Head'),('Head','Head','HeadTop')]
for sd in('Left','Right'):
    segs+=[(sd+'Shoulder',sd+'Shoulder',sd+'Arm'),(sd+'Arm',sd+'Arm',sd+'ForeArm'),(sd+'ForeArm',sd+'ForeArm',sd+'Hand'),(sd+'Hand',sd+'Hand',sd+'Tip'),
           (sd+'UpLeg',sd+'UpLeg',sd+'Leg'),(sd+'Leg',sd+'Leg',sd+'Foot'),(sd+'Foot',sd+'Foot',sd+'ToeBase')]
    T[sd+'ToeEnd']=pos[sd+'ToeBase']+[0,0,.08];segs.append((sd+'ToeBase',sd+'ToeBase',sd+'ToeEnd'))
def dseg(Pn,a,b):
    ab=b-a;t=np.clip(((Pn-a)@ab)/(ab@ab),0,1);return np.linalg.norm(Pn-(a+t[:,None]*ab),axis=1)
names=[x[0] for x in segs];D=np.stack([dseg(P,T[a],T[b]) for _,a,b in segs],1)
# la malla está en T: lado según x
W=1/(D+.012)**3
ordr=np.argsort(-W,1)[:,:4];Wt=np.take_along_axis(W,ordr,1);Wt/=Wt.sum(1,keepdims=True)
# --- bajar los brazos de T a A (ángulo del esqueleto de referencia)
dA=pos['LeftForeArm']-pos['LeftArm'];th=np.arctan2(-dA[1],dA[0])
def rot(pv,phi):
    c,s_=np.cos(phi),np.sin(phi);M=np.eye(4);M[:2,:2]=[[c,-s_],[s_,c]];Tm=np.eye(4);Tm[:3,3]=pv;Ti=np.eye(4);Ti[:3,3]=-pv;return Tm@M@Ti
BM=[np.eye(4) for _ in names]
for sd,phi in(('Left',-th),('Right',th)):
    for b in('Arm','ForeArm','Hand'):BM[names.index(sd+b)]=rot(T[sd+'Arm'],phi)
Ph=np.c_[P,np.ones(len(P))];Pn=np.zeros_like(P)
for c in range(4):
    Mc=np.stack([BM[i] for i in ordr[:,c]]);Pn+=Wt[:,c:c+1]*np.einsum('nij,nj->ni',Mc,Ph)[:,:3]
P=Pn
# normales
N=np.zeros_like(P);t=IDX.reshape(-1,3);fn=np.cross(P[t[:,1]]-P[t[:,0]],P[t[:,2]]-P[t[:,0]])
for i in range(3):np.add.at(N,t[:,i],fn)
N/=np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-12)
jn={nm:i for i,nm in enumerate(name)};JI=np.zeros((len(P),4),np.uint16)
for c in range(4):JI[:,c]=[jn[names[i]] for i in ordr[:,c]]
print('altura',round(H,3),'brazos θ',round(np.degrees(th),1),'verts',len(P))
# --- escribir: esqueleto+animaciones del de referencia, malla y textura nuevas
blob=bytearray();views=[];accs=[]
def view(data,target=None):
    while len(blob)%4:blob.append(0)
    views.append(G.BufferView(buffer=0,byteOffset=len(blob),byteLength=len(data),target=target));blob.extend(data);return len(views)-1
def raw(i):
    a=r.accessors[i];v=r.bufferViews[a.bufferView];n={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a.type];cs={5126:4,5123:2,5121:1,5125:4,5122:2,5120:1}[a.componentType]
    o=(v.byteOffset or 0)+(a.byteOffset or 0);return bytes(r.binary_blob()[o:o+a.count*n*cs]),a
newacc={}
def copy(i):
    if i in newacc:return newacc[i]
    b,a=raw(i);accs.append(G.Accessor(bufferView=view(b),componentType=a.componentType,count=a.count,type=a.type,min=a.min,max=a.max,normalized=a.normalized or None));newacc[i]=len(accs)-1;return newacc[i]
sk.inverseBindMatrices=copy(sk.inverseBindMatrices)
for an in r.animations:
    for sm in an.samplers:sm.input=copy(sm.input);sm.output=copy(sm.output)
def add(arr,ct,ty,target,mm=False):
    arr=np.ascontiguousarray(arr);accs.append(G.Accessor(bufferView=view(arr.tobytes(),target),componentType=ct,count=len(arr),type=ty,min=arr.min(0).tolist() if mm else None,max=arr.max(0).tolist() if mm else None));return len(accs)-1
aP=add(P.astype(np.float32),5126,'VEC3',34962,True);aN=add(N.astype(np.float32),5126,'VEC3',34962);aU=add(UV.astype(np.float32),5126,'VEC2',34962)
aJ=add(JI,5123,'VEC4',34962);aW=add(Wt.astype(np.float32),5126,'VEC4',34962);aI=add(IDX.astype(np.uint32).reshape(-1,1),5125,'SCALAR',34963)
img=view(jpg)
r.meshes[0].primitives=[G.Primitive(attributes=G.Attributes(POSITION=aP,NORMAL=aN,TEXCOORD_0=aU,JOINTS_0=aJ,WEIGHTS_0=aW),indices=aI,material=0)]
r.materials=[G.Material(pbrMetallicRoughness=G.PbrMetallicRoughness(baseColorFactor=[1,1,1,1],metallicFactor=0,roughnessFactor=.85,baseColorTexture=G.TextureInfo(index=0)),doubleSided=True)]
r.images=[G.Image(mimeType='image/jpeg',bufferView=img)];r.textures=[G.Texture(source=0,sampler=0 if r.samplers else None)]
r.accessors=accs;r.bufferViews=views;r.buffers=[G.Buffer(byteLength=len(blob))];r.set_binary_blob(bytes(blob));r.save_binary(out)
print('ok',out,len(blob)//1024,'KB')
