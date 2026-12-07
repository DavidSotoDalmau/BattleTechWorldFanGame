#!/usr/bin/env python3
"""Reduce los glTF de data/model_map.json: decima, reparametriza (xatlas) y hornea color y metal/rugosidad. Requiere pymeshlab, trimesh, xatlas, scipy, pillow."""
import sys,io,os,time,numpy as np,trimesh,pymeshlab,xatlas
from PIL import Image
from scipy.spatial import cKDTree
from scipy import ndimage
def sample(img,uv):
    a=np.asarray(img.convert('RGB'),dtype=np.float32);h,w=a.shape[:2]
    x=(uv[:,0]%1.0)*(w-1);y=((1-uv[:,1])%1.0)*(h-1)
    x0=np.floor(x).astype(int);y0=np.floor(y).astype(int);x1=np.minimum(x0+1,w-1);y1=np.minimum(y0+1,h-1);fx=(x-x0)[:,None];fy=(y-y0)[:,None]
    return (a[y0,x0]*(1-fx)*(1-fy)+a[y0,x1]*fx*(1-fy)+a[y1,x0]*(1-fx)*fy+a[y1,x1]*fx*fy)
def reduce(src,dst,faces,tex=1024,log=print):
    t0=time.time()
    sc=trimesh.load(src,force='scene');m=sc.dump(concatenate=True)
    V=np.asarray(m.vertices,dtype=np.float64);F=np.asarray(m.faces,dtype=np.int32);uv0=np.asarray(m.visual.uv,dtype=np.float64);mat=m.visual.material
    bc=getattr(mat,'baseColorTexture',None);mr=getattr(mat,'metallicRoughnessTexture',None)
    log(f'cargado {F.shape[0]} caras {time.time()-t0:.0f}s')
    ms=pymeshlab.MeshSet();ms.add_mesh(pymeshlab.Mesh(vertex_matrix=V,face_matrix=F))
    ms.apply_filter('meshing_merge_close_vertices',threshold=pymeshlab.PercentageValue(0.0005))
    ms.apply_filter('meshing_remove_duplicate_faces');ms.apply_filter('meshing_remove_unreferenced_vertices')
    ms.apply_filter('meshing_decimation_quadric_edge_collapse',targetfacenum=faces,qualitythr=0.5,preserveboundary=True,boundaryweight=1.0,preservenormal=True,preservetopology=False,optimalplacement=True,planarquadric=True,autoclean=True)
    cm=ms.current_mesh();DV=cm.vertex_matrix().astype(np.float32);DF=cm.face_matrix().astype(np.uint32)
    log(f'decimado {DF.shape[0]} caras {time.time()-t0:.0f}s')
    # UV nuevas
    vm,idx,uv=xatlas.parametrize(DV,DF)
    NV=DV[vm];NF=idx.astype(np.int64);NUV=uv.astype(np.float64)
    log(f'atlas {NV.shape[0]} vértices {time.time()-t0:.0f}s')
    # bake a textura por nearest-vertex en el original
    S=tex;tri=NUV[NF]*S  # (F,3,2)
    pos_img=np.zeros((S,S,3),np.float32);cov=np.zeros((S,S),bool)
    P3=NV[NF]  # (F,3,3)
    for f in range(NF.shape[0]):
        t=tri[f];mn=np.floor(t.min(0)).astype(int);mx=np.ceil(t.max(0)).astype(int)
        x0,y0=np.maximum(mn,0);x1,y1=np.minimum(mx,S-1)
        if x1<x0 or y1<y0:continue
        xs,ys=np.meshgrid(np.arange(x0,x1+1),np.arange(y0,y1+1))
        px=xs.ravel()+0.5;py=ys.ravel()+0.5
        a,b,c=t;den=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
        if abs(den)<1e-12:continue
        l1=((b[1]-c[1])*(px-c[0])+(c[0]-b[0])*(py-c[1]))/den;l2=((c[1]-a[1])*(px-c[0])+(a[0]-c[0])*(py-c[1]))/den;l3=1-l1-l2
        ok=(l1>=-0.02)&(l2>=-0.02)&(l3>=-0.02)
        if not ok.any():continue
        p=l1[ok,None]*P3[f,0]+l2[ok,None]*P3[f,1]+l3[ok,None]*P3[f,2]
        ix=xs.ravel()[ok];iy=ys.ravel()[ok];pos_img[iy,ix]=p;cov[iy,ix]=True
    log(f'raster {time.time()-t0:.0f}s')
    tree=cKDTree(V);pts=pos_img[cov];_,nn=tree.query(pts,workers=2)
    ouv=uv0[nn]
    out_bc=np.zeros((S,S,3),np.float32);out_mr=np.zeros((S,S,3),np.float32)
    if bc is not None:out_bc[cov]=sample(bc,ouv)
    else:out_bc[cov]=200
    if mr is not None:out_mr[cov]=sample(mr,ouv)
    # relleno de bordes (padding) por vecino más cercano
    inv=~cov;_,(iy,ix)=ndimage.distance_transform_edt(inv,return_indices=True)
    out_bc=out_bc[iy,ix];out_mr=out_mr[iy,ix]
    log(f'bake {time.time()-t0:.0f}s')
    def jpg(a,q):
        im=Image.fromarray(np.clip(a,0,255).astype(np.uint8));b=io.BytesIO();im.save(b,'JPEG',quality=q);return Image.open(io.BytesIO(b.getvalue()))
    # imagen invertida en V: la textura se muestrea con v hacia arriba (convención glTF: v hacia abajo) -> guardamos uv con v'=1-v y filas en orden de pixel
    NUV2=NUV.copy();NUV2[:,1]=1-NUV2[:,1]
    # nuestra imagen fila 0 = v=0 (arriba en uv trimesh→glTF espera v hacia abajo): tras NUV2, v'=0 corresponde a fila 0
    # normales suaves
    _,pinv=np.unique(np.round(NV,5),axis=0,return_inverse=True);pinv=pinv.reshape(-1)
    a,b,c=NV[NF[:,0]],NV[NF[:,1]],NV[NF[:,2]];fn=np.cross(b-a,c-a);acc=np.zeros((pinv.max()+1,3))
    for k in range(3):np.add.at(acc,pinv[NF[:,k]],fn)
    nn_=acc[pinv];nn_=nn_/np.maximum(np.linalg.norm(nn_,axis=1,keepdims=True),1e-12)
    pm=trimesh.visual.material.PBRMaterial(baseColorTexture=jpg(out_bc,88),metallicRoughnessTexture=jpg(out_mr,85) if mr is not None else None,metallicFactor=1.0 if mr is not None else 0.0,roughnessFactor=1.0 if mr is not None else 0.7)
    outm=trimesh.Trimesh(vertices=NV,faces=NF,vertex_normals=nn_,visual=trimesh.visual.TextureVisuals(uv=NUV2,material=pm),process=False)
    data=trimesh.Scene(outm).export(file_type='glb');open(dst,'wb').write(data)
    log(f'listo {len(data)/1e6:.1f} MB {time.time()-t0:.0f}s')
    return DF.shape[0],len(data)
if __name__=='__main__':
    # Uso: python tools/reduce_models.py <carpeta con los .glb originales>  (escribe en godot/models/)
    here=os.path.dirname(os.path.abspath(__file__));root=os.path.dirname(here)
    src=sys.argv[1] if len(sys.argv)>1 else sys.exit('uso: reduce_models.py <carpeta originales>')
    import json
    mp=json.load(open(os.path.join(root,'data','model_map.json'),encoding='utf8'))
    cats={'mechs':(40000,1536),'turrets':(30000,1024),'vehicles':(30000,1024),'aero':(25000,1024)}
    dst=os.path.join(root,'models');os.makedirs(dst,exist_ok=True);done=set()
    for c,(faces,tex) in cats.items():
        for f in sorted(set(mp[c].values())):
            if f in done:continue
            done.add(f);p=os.path.join(src,f)
            if not os.path.isfile(p):print('FALTA',f);continue
            print(f);reduce(p,os.path.join(dst,f),faces,tex)
