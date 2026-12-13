"""Prepare local, display-referred comparison frames. Never used by the site.

Decode the original 10-bit HLG signal without applying the phone rotation twice.
Use the supplied SDR stills directly wherever they exist. The added angles use
one common colour conversion, calibrated with non-reserved frames. The curve
has no spatial dependence, picture content, or relation to browser captures.
"""
from pathlib import Path
import json, subprocess, argparse
import numpy as np
import cv2
from scipy.interpolate import PchipInterpolator
from capture import code
ROOT=Path('private/H206-references/walkthrough')
OUT=Path('private/comparison/source')
CACHE=Path('private/comparison/colour')
def frame(t,width=960):
    dst=CACHE/(code(t)+f'-{width}.npy')
    if dst.exists():return np.load(dst,allow_pickle=False)
    dst.parent.mkdir(exist_ok=True,parents=True)
    name=ROOT/'IMG_4912.MOV'
    vf=f'scale={width}:{round(width*9/16)}:in_color_matrix=bt2020:out_color_matrix=bt2020:flags=lanczos,format=rgb48le'
    cmd=['ffmpeg','-v','error','-ss',str(t),'-noautorotate','-i',str(name),'-frames:v','1','-vf',vf,'-f','rawvideo','pipe:1']
    px=np.frombuffer(subprocess.check_output(cmd),dtype='<u2').reshape(-1,width,3)
    if t<=2:px=np.rot90(px,k=-1)
    np.save(dst,px,allow_pickle=False)
    return px
def supplied(t):
    return ROOT/'stills'/(code(t)+'.jpg')
def photo(t,width=960):
    a=cv2.imread(str(supplied(t)),cv2.IMREAD_COLOR|cv2.IMREAD_IGNORE_ORIENTATION)[:,:,::-1]
    if t==0 and a.shape[1]>a.shape[0]:a=np.rot90(a,k=-1)
    scale=width/max(a.shape[:2])
    return cv2.resize(a,None,fx=scale,fy=scale,interpolation=cv2.INTER_AREA)
def signal(px):
    # HLG inverse OETF, linear BT.2020 primaries into linear BT.709.
    a=.17883277;b=1-4*a;c=.55991073
    e=px.astype('float32')/65535
    rgb=np.where(e<=.5,e*e/3,(np.exp((e-c)/a)+b)/12)
    to709=np.array([[1.66049,-.58764,-.07285],[-.12455,1.13290,-.00835],[-.01815,-.10058,1.11873]],np.float32)
    linear=np.maximum(rgb@to709.T,0)
    # Compress again before the one-dimensional display calibration. Work in
    # code values so the dark end gets enough control points as well.
    return np.where(linear<1/12,np.sqrt(linear*3),a*np.log(np.maximum(12*linear-b,.000001))+c)*255
def curve():
    # Most coordinates agree within one movie frame. Reject edges that would
    # make that timing difference dominate the display transform.
    fit=[4,8,24,28,48,56,81,118,144,184,192,196]
    validate=[41,72,88,109,160]
    xx=[];yy=[]
    for t in fit:
        a=signal(frame(t))
        b=photo(t)
        lum=b.mean(-1).astype(np.float32)
        mask=(cv2.dilate(lum,np.ones((7,7),np.uint8))-cv2.erode(lum,np.ones((7,7),np.uint8)))<11
        xx.append(a[mask][::7].reshape(-1))
        yy.append(b[mask][::7].reshape(-1))
    x,y=np.concatenate(xx),np.concatenate(yy)
    knots=np.arange(4,256,8)
    med=[np.median(y[np.abs(x-i)<4]) if np.count_nonzero(np.abs(x-i)<4)>=50 else np.nan for i in knots]
    valid=np.isfinite(med)
    knots=np.r_[0,knots[valid],255]
    response=np.maximum.accumulate(np.r_[0,np.array(med)[valid],255])
    fn=PchipInterpolator(knots,response)
    out={'calibration':fit,'check':validate,'x':knots.tolist(),'y':response.tolist(),'metrics':{}}
    for t in validate:
        a=convert(t,fn)
        b=photo(t)
        a,b=[cv2.resize(v,(64,36),interpolation=cv2.INTER_AREA).astype(float) for v in [a,b]]
        metric=dict(meanShift=np.round((a-b).mean((0,1)),2).tolist(),
            median=float(np.median(np.abs(a-b))),p90=float(np.percentile(np.abs(a-b),90)))
        out['metrics'][code(t)]=metric
        print(t,metric)
    (CACHE/'response.json').write_text(json.dumps(out,indent=2))
    return fn
def convert(t,fn,w=960):
    return np.round(fn(signal(frame(t,w)).clip(0,255))).clip(0,255).astype('uint8')
def prepare(ts,width=960):
    OUT.mkdir(exist_ok=True,parents=True)
    path=CACHE/'response.json'
    if not path.exists():fn=curve()
    else:
        q=json.loads(path.read_text());fn=PchipInterpolator(q['x'],q['y'])
    for t in ts:
        b=photo(t,width) if supplied(t).exists() else convert(t,fn,width)
        cv2.imwrite(str(OUT/(code(t)+'.jpg')),b[:,:,::-1],[cv2.IMWRITE_JPEG_QUALITY,97])
if __name__=='__main__':
    a=argparse.ArgumentParser()
    a.add_argument('seconds',nargs='*',type=float)
    a.add_argument('--width',type=int,default=960)
    a.add_argument('--fit',action='store_true')
    a.add_argument('--reserved',action='store_true')
    args=a.parse_args()
    if args.fit:curve()
    poses=json.loads(Path('src/poses.json').read_text())
    prepare(args.seconds or [q['t'] for q in poses if args.reserved or not q.get('reserved')],args.width)
