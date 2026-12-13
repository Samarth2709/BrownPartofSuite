"""Recover orthogonal walls from fitted poses with a robust line-direction fit."""
from pathlib import Path
import pycolmap as c, cv2, numpy as np,sys
from scipy.spatial.transform import Rotation
from scipy.optimize import least_squares
from scipy.signal import find_peaks
from PIL import Image,ImageDraw
root=Path('private/calibration')
def summary(q,tol=.035):
    edges=np.arange(-24,24+tol,tol)
    h,b=np.histogram(q,bins=edges)
    peaks=find_peaks(h,distance=2)[0]; peaks=peaks[h[peaks].argsort()[::-1][:18]]
    print(' '.join(f'{b[p]+tol/2:6.3f}({h[p]})' for p in peaks))
def align(run,model,ref,face):
    out=root/run
    m=c.Reconstruction(str(out/'models'/str(model)))
    cam=m.cameras[1]
    images=sorted(m.images.values(),key=lambda x:x.name)
    refimg=min(images,key=lambda im: abs(int(im.name[:4])/4-float(ref)))
    forward={'w':[-1.,0,0],'e':[1.,0,0],'n':[0,0,-1.],'s':[0,0,1.]}[face]
    down=[0,-1.,0];right=np.cross(down,forward)
    Q=np.array([right,down,forward]).T@refimg.cam_from_world().rotation.matrix()
    mat=[];weights=[]; det=cv2.createLineSegmentDetector(cv2.LSD_REFINE_STD)
    cv2.setNumThreads(2)
    for im in images[::max(1,len(images)//55)]:
        H=im.cam_from_world().rotation.matrix()
        gray=cv2.imread(str(root/'video'/im.name),0)
        seg=det.detect(gray)[0]
        if seg is None:continue
        l=seg.reshape(-1,4);delta=l[:,:2]-l[:,2:]
        lengths=np.linalg.norm(delta,axis=1);l=l[lengths>34];lengths=lengths[lengths>34]
        if not len(l):continue
        v=cam.cam_from_img(l.reshape(-1,2).astype(np.float64));v=np.c_[v,np.ones(len(v))]
        normal=np.cross(v[0::2],v[1::2]);normal/=np.linalg.norm(normal,axis=1)[:,None]
        mat.extend(normal@H);weights.extend(np.sqrt(lengths/100))
    def fun(y):
        ns=np.asarray(mat)@Q.T@Rotation.from_rotvec(y).as_matrix().T
        return ns[np.arange(len(ns)),np.argmin(np.abs(ns),axis=1)]*weights
    r=np.zeros(3)
    for sc in [.12,.08,.04,.02,.01,.005]:
        r=least_squares(fun,r,f_scale=sc,loss='cauchy',max_nfev=60).x
    print('Model',run,model,'roll pitch yaw adjustment',np.round(np.rad2deg(r),2),'inlier %',round(100*(np.abs(fun(r))<.01).mean(),1))
    Q=Rotation.from_rotvec(r).as_matrix()@Q
    poses={int(im.name[:4])/4: [Q@im.projection_center(), im.cam_from_world().rotation.matrix()@Q.T] for im in images}
    pts=[v for v in m.points3D.values() if v.error<2 and v.track.length()>=3]
    P=np.array([v.xyz for v in pts])@Q.T;C=np.array([v.color for v in pts])
    np.savez(out/f'align{model}',points=P,colors=C,names=np.array(sorted(poses)),cams=np.stack([v[0] for v in poses.values()]),R=np.stack([v[1] for v in poses.values()]),q=Q)
    print('F',cam.params,'number of points',len(P))
    for row in P.T:summary(row)
    for t,(pos,rot) in poses.items():
        if t%2==0 or t in [49,51,53,55,67,69,73,79,81,97,99,101,103,105]:print(t,pos.round(3),rot[2].round(3))
if __name__=='__main__':align(*sys.argv[1:])
