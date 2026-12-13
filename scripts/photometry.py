"""Compare pre-curve linear colour to independent local SDR stills.
Only summary settings are considered. No spatial images or lookup tables
are used by the renderer. Variation in views is treated as uncertainty.
"""
from capture import *
from scipy.optimize import least_squares
import base64,numpy as np
out=Path('private/photometry');out.mkdir(exist_ok=True)
times=[4,24,41,48,56,72,81,88]
def get_hdr():
 with sync_playwright() as p:
  b=launch(p)
  try:
   pg=load(b,'?inspect',768,432)
   for t in times:
    encoded=pg.evaluate('''t=>{const a=h206; a.pose(t);
      const target=a.film.hdr,buf=new Uint16Array(4*target.width*target.height);
      a.renderer.readRenderTargetPixels(target,0,0,target.width,target.height,buf);
      let s='',bits=new Uint8Array(buf.buffer);
      for(let i=0;i<bits.length;i+=32768)s+=String.fromCharCode(...bits.subarray(i,i+32768))
      return btoa(s)
    }''',t)
    raw=np.frombuffer(base64.b64decode(encoded),dtype='<f2').reshape(432,768,4)[::-1,:,:3].astype('float32')
    np.save(out/f'{t}.npy',np.minimum(np.nan_to_num(raw),14))
  finally:b.close()
def assess():
 import cv2
 obs=[]
 for t in times:
  raw=np.load(out/f'{t}.npy')
  ref=np.array(Image.open(Path('private/study/ref')/(code(t)+'.jpg')).convert('RGB').resize((768,432)),dtype=float)/255
  block=lambda a:cv2.resize(a,(48,27),interpolation=cv2.INTER_AREA).reshape(-1,3)
  veil=0
  for j,k in enumerate([4,16,64]):
   sm=cv2.resize(raw,(round(768/k),round(432/k)),interpolation=cv2.INTER_AREA)
   veil+=cv2.resize(sm,(768,432),interpolation=cv2.INTER_LINEAR)*[.29,.41,.30][j]
  obs.append((t,block(raw).astype('float64'),block(veil).astype('float64'),block(ref)))
 def response(v,o,base=.019,cl=1.027):
  R,G,B=v;_,C,V,target=o
  x=((1-base)*C+base*V)*[R,G,B]
  y=(x*(x+.207))/(x*(x+.387)+.131)
  y+=.0016*(1-y)
  y=.955*y+.045*y.mean(1)[:,None]
  return np.clip(1.055*np.power(np.maximum(y,1e-6),cl/2.4)-.055,0,1)
 for t,C,V,target in obs:
  def err(v):
   y=response(v,(t,C,V,target))
   residuals=(y-target).flatten()
   # Weigh corresponding pixels, neutral colour balance and the middle tones.
   return np.r_[residuals,.8*(np.sort(y,axis=0)-np.sort(target,axis=0)).flatten(),v[0]-v[1],v[1]-v[2]]
  v=least_squares(err,[1,1,1],loss='soft_l1',f_scale=.056,bounds=(.25,4.5)).x
  print(t,'EV multiplier',round(v[1],3),'WB',np.round(v/v[1],3),'residual',round(abs(err(v)).mean()*255,1))
if __name__=='__main__':
 if 'from-disk' not in sys.argv:get_hdr()
 assess()
