#!/usr/bin/env python3
"""Optimiza un .glb de origen (Meshy, ~12 MB) en dos versiones para el juego:
  full  -> geometría intacta, solo la textura de color a 1536 px JPEG (models/full/*.glb)
  light -> malla decimada (meshoptimizer, con UV), sin normales, textura pequeña (models/light/*.glb, se incrusta en el HTML)
Uso: python3 tools/opt-glb.py origen.glb salida_full.glb salida_light.glb [tris_light=2400] [tex_light=288] [tris_full=0 (0 = intacta)] [tex_full=1536]"""
import sys,struct,json,io
import numpy as np
from PIL import Image
import ctypes
import meshoptimizer.simplifier as _ms
_lib=_ms.lib
_f=_lib.meshopt_simplifyWithAttributes
_f.argtypes=[ctypes.c_void_p,ctypes.c_void_p,ctypes.c_size_t,ctypes.c_void_p,ctypes.c_size_t,ctypes.c_size_t,ctypes.c_void_p,ctypes.c_size_t,ctypes.c_void_p,ctypes.c_size_t,ctypes.c_void_p,ctypes.c_size_t,ctypes.c_float,ctypes.c_uint,ctypes.c_void_p]
_f.restype=ctypes.c_size_t
def simplify(idx,P,A,w,target,err):
    dest=np.zeros(len(idx),dtype=np.uint32);W=np.ascontiguousarray(w,dtype=np.float32)
    n=_f(dest.ctypes.data,idx.ctypes.data,len(idx),P.ctypes.data,len(P),12,A.ctypes.data,8,W.ctypes.data,len(W),None,target,err,0,None)
    return dest[:n]

def load(p):
    d=open(p,'rb').read();off=12;J=B=None
    while off<len(d):
        l,t=struct.unpack('<II',d[off:off+8]);c=d[off+8:off+8+l]
        if t==0x4E4F534A:J=json.loads(c)
        else:B=c
        off+=8+l
    return J,B
CT={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32};NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
def acc(J,B,i):
    a=J['accessors'][i];bv=J['bufferViews'][a['bufferView']];T=CT[a['componentType']];n=NC[a['type']]
    o=bv.get('byteOffset',0)+a.get('byteOffset',0);arr=np.frombuffer(B,dtype=T,count=a['count']*n,offset=o).reshape(a['count'],n)
    return arr.copy()
def jpeg(img,size,q):
    im=img.convert('RGB')
    if max(im.size)>size:im=im.resize((size,size),Image.LANCZOS)
    b=io.BytesIO();im.save(b,'JPEG',quality=q,optimize=True);return b.getvalue()
def write(path,pos,uv,nor,idx,tex,rough,metal,quant=False):
    chunks=[];views=[];accs=[]
    def add(data,target=None):
        while sum(len(c) for c in chunks)%4:chunks.append(b'\0')
        off=sum(len(c) for c in chunks);chunks.append(data);v={'buffer':0,'byteOffset':off,'byteLength':len(data)}
        if target:v['target']=target
        views.append(v);return len(views)-1
    it=np.uint16 if len(pos)<65536 else np.uint32;ci=5123 if it==np.uint16 else 5125
    bi=add(idx.astype(it).tobytes(),34963);accs.append({'bufferView':bi,'componentType':ci,'count':int(idx.size),'type':'SCALAR'})
    node={'name':'geometry_0','mesh':0}
    if quant:   # posiciones int16 normalizadas (relleno a 8 bytes) con escala y traslación en el nodo; UV uint16 normalizados
        c=(pos.max(0)+pos.min(0))/2;h=np.maximum((pos.max(0)-pos.min(0))/2,1e-6);q=np.zeros((len(pos),4),dtype=np.int16);q[:,:3]=np.round((pos-c)/h*32767)
        bp=add(q.tobytes(),34962);views[bp]['byteStride']=8;accs.append({'bufferView':bp,'componentType':5122,'normalized':True,'count':len(pos),'type':'VEC3','min':[-32767]*3,'max':[32767]*3})
        node['translation']=c.astype(float).tolist();node['scale']=h.astype(float).tolist()
        if uv.min()>=-1e-4 and uv.max()<=1+1e-4:bu=add(np.round(np.clip(uv,0,1)*65535).astype(np.uint16).tobytes(),34962);accs.append({'bufferView':bu,'componentType':5123,'count':len(uv),'type':'VEC2'})
        else:bu=add(uv.astype(np.float32).tobytes(),34962);accs.append({'bufferView':bu,'componentType':5126,'count':len(uv),'type':'VEC2'})
    else:
        bp=add(pos.astype(np.float32).tobytes(),34962);accs.append({'bufferView':bp,'componentType':5126,'count':len(pos),'type':'VEC3','min':pos.min(0).tolist(),'max':pos.max(0).tolist()})
        bu=add(uv.astype(np.float32).tobytes(),34962);accs.append({'bufferView':bu,'componentType':5126,'count':len(uv),'type':'VEC2'})
    attrs={'POSITION':1,'TEXCOORD_0':2}
    if nor is not None:
        bn=add(nor.astype(np.float32).tobytes(),34962);accs.append({'bufferView':bn,'componentType':5126,'count':len(nor),'type':'VEC3'});attrs['NORMAL']=3
    bt=add(tex)
    J={'asset':{'version':'2.0','generator':'tools/opt-glb.py'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[node],
       'meshes':[{'name':'geometry_0','primitives':[{'attributes':attrs,'indices':0,'mode':4,'material':0}]}],
       'materials':[{'pbrMetallicRoughness':{'baseColorTexture':{'index':0},'roughnessFactor':rough,'metallicFactor':metal},'doubleSided':False}],
       'textures':[{'source':0}],'images':[{'bufferView':bt,'mimeType':'image/jpeg'}],'accessors':accs,'bufferViews':views}
    bin_=b''.join(chunks);bin_+=b'\0'*((4-len(bin_)%4)%4);J['buffers']=[{'byteLength':len(bin_)}]
    js=json.dumps(J,separators=(',',':')).encode();js+=b' '*((4-len(js)%4)%4)
    open(path,'wb').write(b'glTF'+struct.pack('<II',2,12+8+len(js)+8+len(bin_))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(bin_),0x004E4942)+bin_)
def main():
    src,fo,lo=sys.argv[1:4];tris=int(sys.argv[4]) if len(sys.argv)>4 else 2400;ltex=int(sys.argv[5]) if len(sys.argv)>5 else 288;ftris=int(sys.argv[6]) if len(sys.argv)>6 else 0;ftex=int(sys.argv[7]) if len(sys.argv)>7 else 1536;Q=uv_ok=True
    J,B=load(src);pr=J['meshes'][0]['primitives'][0]
    pos=acc(J,B,pr['attributes']['POSITION']);uv=acc(J,B,pr['attributes']['TEXCOORD_0']);idx=acc(J,B,pr['indices']).reshape(-1).astype(np.uint32)
    nor=acc(J,B,pr['attributes']['NORMAL']) if 'NORMAL' in pr['attributes'] else None
    mat=J['materials'][0]['pbrMetallicRoughness'];ti=J['textures'][mat['baseColorTexture']['index']]['source'];im=J['images'][ti];bv=J['bufferViews'][im['bufferView']]
    o=bv.get('byteOffset',0);img=Image.open(io.BytesIO(B[o:o+bv['byteLength']]));img.load()
    nanu=np.isnan(uv).any(1);uv[nanu]=0
    if ftris:   # versión completa decimada (para modelos de millones de triángulos: edificios, instalaciones)
        P0=np.ascontiguousarray(pos,dtype=np.float32);A0=np.ascontiguousarray(uv,dtype=np.float32);i0=np.ascontiguousarray(idx,dtype=np.uint32)
        nf=simplify(i0,P0,A0,[0.6,0.6],ftris*3,0.3);e=1.0
        while len(nf)>ftris*3*1.3 and e<64:nf=simplify(nf,P0,A0,[0.6,0.6],ftris*3,e);e*=2
        uf,invf=np.unique(nf,return_inverse=True)
        write(fo,P0[uf],A0[uf],None,invf.astype(np.uint32),jpeg(img,ftex,88),1.0,1.0)
    else:write(fo,pos,uv,nor,idx,jpeg(img,1536,88),1.0,1.0)
    # light: decimar con UV
    n0=len(idx)//3
    P=np.ascontiguousarray(pos,dtype=np.float32);A=np.ascontiguousarray(uv,dtype=np.float32);idx=np.ascontiguousarray(idx,dtype=np.uint32)
    ni=simplify(idx,P,A,[0.6,0.6],tris*3,0.5);n=len(ni);e=1.0
    while n>tris*3*1.3 and e<64:ni=simplify(ni,P,A,[0.6,0.6],tris*3,e);n=len(ni);e*=2
    u,inv=np.unique(ni,return_inverse=True)
    write(lo,P[u],A[u],None,inv.astype(np.uint32),jpeg(img,ltex,82),0.7,0.0,quant=bool(Q))
    print(f'{src.split("/")[-1][:26]:26s} {n0} -> {n//3} tris; light verts {len(u)}')
main()
