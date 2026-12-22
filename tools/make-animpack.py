#!/usr/bin/env python3
"""Extrae del pack Universal Animation Library (Quaternius, CC0) las animaciones de cuerpo y las guarda como
src/js/ui/83d-anim-cc0-data.js (rotaciones locales int16 a 20 fps + reposo del esqueleto origen).
Uso: python3 tools/make-animpack.py <UAL1_Standard.glb> """
import json,struct,sys,base64,numpy as np
from scipy.spatial.transform import Rotation as R, Slerp
f=sys.argv[1];b=open(f,'rb').read();jl=struct.unpack('<I',b[12:16])[0];J=json.loads(b[20:20+jl]);BIN=b[20+jl+8:]
N=J['nodes'];par={}
for i,n in enumerate(N):
    for c in n.get('children',[]):par[c]=i
nm={n['name']:i for i,n in enumerate(N)}
BODY=['pelvis','spine_01','spine_02','spine_03','neck_01','Head']
for s in 'lr':BODY+=['clavicle_'+s,'upperarm_'+s,'lowerarm_'+s,'hand_'+s,'thigh_'+s,'calf_'+s,'foot_'+s,'ball_'+s]
EXTRA=['middle_01_l','middle_01_r','ball_leaf_l','ball_leaf_r']
need=set()
for k in BODY+EXTRA:
    i=nm[k]
    while i is not None:need.add(i);i=par.get(i)
order=sorted(need,key=lambda i:(len(chain:=[]) or 0,i))
def depth(i):
    d=0
    while i in par:i=par[i];d+=1
    return d
order=sorted(need,key=lambda i:(depth(i),i));idx={i:k for k,i in enumerate(order)}
def acc(a):
    A=J['accessors'][a];bv=J['bufferViews'][A['bufferView']];n={'SCALAR':1,'VEC3':3,'VEC4':4}[A['type']];o=bv.get('byteOffset',0)+A.get('byteOffset',0)
    return np.frombuffer(BIN,dtype='<f4',count=A['count']*n,offset=o).reshape(A['count'],n)
bones=[]
for i in order:
    n=N[i];bones.append({'n':n['name'],'p':idx[par[i]] if i in par and par[i] in idx else -1,'q':[round(x,6) for x in n.get('rotation',[0,0,0,1])],'t':[round(x,6) for x in n.get('translation',[0,0,0])],'s':[round(x,6) for x in n.get('scale',[1,1,1])]})
KEEP={'Idle_Loop':'idle','Idle_Talking_Loop':'talk','Walk_Loop':'walk','Walk_Formal_Loop':'walkf','Jog_Fwd_Loop':'jog','Sprint_Loop':'sprint','Sitting_Idle_Loop':'sit','Sitting_Talking_Loop':'sittalk','Crouch_Idle_Loop':'crouch','Dance_Loop':'dance','Interact':'interact','Hit_Chest':'hit','Pistol_Idle_Loop':'pistol','Idle_Torch_Loop':'torch','Death01':'death'}
FPS=20;blobs=[];clips=[]
animated=[nm[k] for k in BODY]
for a in J['animations']:
    if a['name'] not in KEEP:continue
    ch={}
    for c in a['channels']:
        t=c['target'];
        if t['node'] in animated and t['path'] in('rotation','translation'):ch[(t['node'],t['path'])]=a['samplers'][c['sampler']]
    dur=max(acc(s['input']).max() for s in ch.values());nf=max(2,int(round(dur*FPS))+1);ts=np.minimum(np.arange(nf)/FPS,dur)
    q=np.zeros((nf,len(animated),4),dtype=np.float32);q[...,3]=1;pelvis=None
    for k,ni in enumerate(animated):
        s=ch.get((ni,'rotation'))
        if s is not None:
            T=acc(s['input'])[:,0];Q=acc(s['output']);Rr=R.from_quat(Q);q[:,k,:]=Slerp(T,Rr)(np.clip(ts,T[0],T[-1])).as_quat()
        else:q[:,k,:]=N[ni].get('rotation',[0,0,0,1])
    s=ch.get((nm['pelvis'],'translation'))
    P=np.tile(np.array(N[nm['pelvis']].get('translation',[0,0,0]),dtype=np.float32),(nf,1))
    if s is not None:
        T=acc(s['input'])[:,0];V=acc(s['output']);P=np.stack([np.interp(ts,T,V[:,j]) for j in range(3)],1).astype(np.float32)
    # continuidad de signo
    for k in range(len(animated)):
        for f_ in range(1,nf):
            if np.dot(q[f_,k],q[f_-1,k])<0:q[f_,k]*=-1
    blobs.append((np.round(q*32767).astype('<i2').tobytes(),np.round(P*4000).astype('<i2').tobytes()))
    clips.append({'name':KEEP[a['name']],'dur':round(float(dur),4),'nf':nf})
data=b''.join(x+y for x,y in blobs)
meta={'fps':FPS,'bones':bones,'animated':[idx[i] for i in animated],'clips':clips}
out=sys.argv[2] if len(sys.argv)>2 else 'src/js/ui/83d-anim-cc0-data.js'
open(out,'w').write('/* Animaciones CC0: Universal Animation Library de Quaternius (https://quaternius.itch.io/universal-animation-library). Generado por tools/make-animpack.py */\nconst CC0A='+json.dumps({'meta':meta,'b64':base64.b64encode(data).decode()},separators=(',',':'))+';\n')
print(len(data)//1024,'KB',[ (c['name'],c['nf']) for c in clips])
