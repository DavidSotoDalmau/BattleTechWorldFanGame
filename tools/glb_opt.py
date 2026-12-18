#!/usr/bin/env python3
"""Reduce un GLB animado (personaje) reescalando sus texturas. Uso: glb_opt.py entrada.glb salida.glb [base=1024] [normal=512] [otros=256]"""
import json,struct,io,sys
from PIL import Image
src,dst=sys.argv[1],sys.argv[2];b0,b1,b2=[int(x) for x in (sys.argv[3:6]+['1024','512','256'][len(sys.argv[3:6]):])]
f=open(src,'rb').read();l=struct.unpack('<I',f[12:16])[0];j=json.loads(f[20:20+l]);o=20+l;bl=struct.unpack('<I',f[o:o+4])[0];BIN=f[o+8:o+8+bl]
bv=j['bufferViews'];role={}
for m in j['materials']:
    p=m.get('pbrMetallicRoughness',{})
    if 'baseColorTexture' in p:role[j['textures'][p['baseColorTexture']['index']]['source']]=b0
    if 'normalTexture' in m:role[j['textures'][m['normalTexture']['index']]['source']]=b1
out=bytearray();nbv=[]
def pad():
    while len(out)%4:out.append(0)
img={im['bufferView']:(k,im) for k,im in enumerate(j['images'])}
for i,v in enumerate(bv):
    pad();st=len(out);d=BIN[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']]
    if i in img:
        k,im=img[i];im_=Image.open(io.BytesIO(d)).convert('RGB');sz=role.get(k,b2);im_.thumbnail((sz,sz),Image.LANCZOS);b=io.BytesIO();im_.save(b,'JPEG',quality=84);d=b.getvalue();im['mimeType']='image/jpeg'
    out+=d;nv=dict(v);nv['byteOffset']=st;nv['byteLength']=len(d);nbv.append(nv)
pad();j['bufferViews']=nbv;j['buffers']=[{'byteLength':len(out)}]
js=json.dumps(j,separators=(',',':')).encode()
while len(js)%4:js+=b' '
open(dst,'wb').write(struct.pack('<III',0x46546C67,2,12+8+len(js)+8+len(out))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(out),0x004E4942)+bytes(out))
print(dst,(12+16+len(js)+len(out))//1024,'KB')
