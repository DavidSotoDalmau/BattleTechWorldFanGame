#!/usr/bin/env python3
"""Reduce un .glb de millones de triángulos (edificios, instalaciones de Meshy) a una malla ligera con textura nueva:
  1) suelda los vértices por posición y decima con meshoptimizer (sin atributos);
  2) desenvuelve la malla resultante con xatlas (UV nuevos);
  3) "hornea" la textura: cada texel del atlas nuevo toma el color del punto más cercano del modelo original.
Uso: python3 tools/bake-glb.py origen.glb salida.glb [tris=12000] [tex=512]
Requiere: numpy, scipy, Pillow, xatlas, meshoptimizer (pip)."""
import sys,io,types,time
import numpy as np
from PIL import Image
from scipy.spatial import cKDTree
from scipy.ndimage import distance_transform_edt
import xatlas
o=types.ModuleType('o');exec(open(__file__.rsplit('/',1)[0]+'/opt-glb.py').read().rsplit('main()',1)[0],o.__dict__)

def raster(uv2,tri,pos2,W):
    """posición 3D de cada texel cubierto por algún triángulo -> (px, py, xyz)"""
    PX=[];PY=[];XYZ=[]
    a=uv2[tri[:,0]]*W;b=uv2[tri[:,1]]*W;c=uv2[tri[:,2]]*W
    for i in range(len(tri)):
        A,Bq,C=a[i],b[i],c[i]
        x0=max(int(np.floor(min(A[0],Bq[0],C[0]))),0);x1=min(int(np.ceil(max(A[0],Bq[0],C[0]))),W-1)
        y0=max(int(np.floor(min(A[1],Bq[1],C[1]))),0);y1=min(int(np.ceil(max(A[1],Bq[1],C[1]))),W-1)
        if x1<x0 or y1<y0:continue
        gx,gy=np.meshgrid(np.arange(x0,x1+1)+.5,np.arange(y0,y1+1)+.5);gx=gx.ravel();gy=gy.ravel()
        d=(Bq[1]-C[1])*(A[0]-C[0])+(C[0]-Bq[0])*(A[1]-C[1])
        if abs(d)<1e-12:continue
        l0=((Bq[1]-C[1])*(gx-C[0])+(C[0]-Bq[0])*(gy-C[1]))/d;l1=((C[1]-A[1])*(gx-C[0])+(A[0]-C[0])*(gy-C[1]))/d;l2=1-l0-l1
        m=(l0>=-.02)&(l1>=-.02)&(l2>=-.02)   # un poco de margen para no dejar huecos en los bordes
        if not m.any():continue
        l0=l0[m,None];l1=l1[m,None];l2=l2[m,None]
        PX.append(gx[m].astype(int));PY.append(gy[m].astype(int))
        XYZ.append(l0*pos2[tri[i,0]]+l1*pos2[tri[i,1]]+l2*pos2[tri[i,2]])
    return np.concatenate(PX),np.concatenate(PY),np.concatenate(XYZ)

def main():
    src,dst=sys.argv[1:3];tris=int(sys.argv[3]) if len(sys.argv)>3 else 12000;W=int(sys.argv[4]) if len(sys.argv)>4 else 512
    t0=time.time();J,B=o.load(src);pr=J['meshes'][0]['primitives'][0]
    pos=o.acc(J,B,pr['attributes']['POSITION']).astype(np.float32);uv=o.acc(J,B,pr['attributes']['TEXCOORD_0']).astype(np.float32);idx=o.acc(J,B,pr['indices']).reshape(-1).astype(np.uint32)
    nanu=np.isnan(uv).any(1);uv[nanu]=0
    mat=J['materials'][0]['pbrMetallicRoughness'];ti=J['textures'][mat['baseColorTexture']['index']]['source'];im=J['images'][ti];bv=J['bufferViews'][im['bufferView']]
    off=bv.get('byteOffset',0);img=Image.open(io.BytesIO(B[off:off+bv['byteLength']])).convert('RGB');img.load();IMG=np.asarray(img);ih,iw=IMG.shape[:2]
    # 1) soldar por posición y decimar
    key=np.round(pos/1e-5).astype(np.int64);_,first,inv=np.unique(key,axis=0,return_index=True,return_inverse=True);inv=inv.reshape(-1)
    wp=np.ascontiguousarray(pos[first],dtype=np.float32);wi=inv[idx].astype(np.uint32).reshape(-1,3)
    wi=wi[(wi[:,0]!=wi[:,1])&(wi[:,1]!=wi[:,2])&(wi[:,0]!=wi[:,2])].reshape(-1).copy()
    A0=np.zeros((len(wp),2),dtype=np.float32);ni=o.simplify(np.ascontiguousarray(wi),wp,A0,[0,0],tris*3,1.0)
    if len(ni)//3>tris*1.5:   # mallas muy fragmentadas: el simplificador normal se atasca, se usa el agresivo
        import ctypes,meshoptimizer.simplifier as ms
        f=ms.lib.meshopt_simplifySloppy;f.argtypes=[ctypes.c_void_p,ctypes.c_void_p,ctypes.c_size_t,ctypes.c_void_p,ctypes.c_size_t,ctypes.c_size_t,ctypes.c_size_t,ctypes.c_float,ctypes.c_void_p];f.restype=ctypes.c_size_t
        d=np.zeros(len(wi),dtype=np.uint32);n=f(d.ctypes.data,np.ascontiguousarray(wi).ctypes.data,len(wi),wp.ctypes.data,len(wp),12,tris*3,1.0,None);ni=d[:n]
    u,inv2=np.unique(ni,return_inverse=True);p1=wp[u];t1=inv2.reshape(-1,3).astype(np.uint32)
    # 2) UV nuevos
    vm,tri,uv2=xatlas.parametrize(p1,t1);pos2=p1[vm].astype(np.float32);tri=tri.reshape(-1,3).astype(np.int64)
    # 3) hornear
    px,py,xyz=raster(uv2,tri,pos2,W)
    tree=cKDTree(pos);_,nn=tree.query(xyz.astype(np.float32),workers=-1)
    su=np.clip((uv[nn,0]*iw).astype(int),0,iw-1);sv=np.clip((uv[nn,1]*ih).astype(int),0,ih-1)
    out=np.zeros((W,W,3),dtype=np.uint8);cov=np.zeros((W,W),dtype=bool)
    # promedio de 3x3 alrededor del texel de origen para suavizar el ruido del vecino más cercano
    acc=np.zeros((len(nn),3),dtype=np.float32)
    for dx in(-2,0,2):
        for dy in(-2,0,2):acc+=IMG[np.clip(sv+dy,0,ih-1),np.clip(su+dx,0,iw-1)]
    out[py,px]=(acc/9).astype(np.uint8);cov[py,px]=True
    _,(iy,ix)=distance_transform_edt(~cov,return_indices=True);out=out[iy,ix]   # relleno de los bordes (evita costuras negras)
    jb=io.BytesIO();Image.fromarray(out).save(jb,'JPEG',quality=85,optimize=True)
    o.write(dst,pos2,uv2.astype(np.float32),None,tri.reshape(-1).astype(np.uint32),jb.getvalue(),0.85,0.0,quant=True)
    print(f'{src.split("/")[-1][:28]:28s} {len(idx)//3} -> {len(tri)} tris, {len(pos2)} verts, tex {W}, {time.time()-t0:.0f}s, {len(open(dst,"rb").read())//1024} KB')
main()
