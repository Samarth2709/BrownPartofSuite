"""Pack only the visible parts of the two licensed models.

All coordinates for the student are in metres. The cat keeps its local bind
space for the procedural skeleton. Images for the body and head of the reader
are deliberately omitted, only wrist and collar vertex colours survive.
"""
from measure import read,root,np,Image,Path,struct,io,json
from hashlib import sha256
from urllib.request import urlopen
import sys
base='https://mint.gg/free-3d-models/download/'
sources={
 'seated':'https://www.innerscene.com/api/library/seated-reading-3d-person-seated-a5ebe9b3/download',
 'tuxedo-cat':base+'tuxedo-cat',
}
# The fitting code below depends on the exact topology, mesh order and UVs.
# A changed source needs a new fit before it can be packed.
digests={
 'seated':'c9ed856243aa926e2762a850155b7fa7dbcb11fff4154d84fb2938efec961f5c',
 'tuxedo-cat':'374d1acff92d40029b4289dba1f7d164283e41a0aadcf9852b3517caf243af2f',
}
out=Path('public/life');out.mkdir(exist_ok=True,parents=True)
root.mkdir(exist_ok=True,parents=True)
for key,url in sources.items():
 src=root/(key+'.glb')
 if src.is_file():
  data=src.read_bytes()
 else:
  with urlopen(url,timeout=45)as h:data=h.read()
 digest=sha256(data).hexdigest()
 if digest!=digests[key]:
  raise ValueError(f'{key} has changed ({digest}). Check the source and vertex layout before repacking.')
 if not src.is_file():src.write_bytes(data)
 print(key,digest)

def tex(name,index):
 b=(root/(name+'.glb')).read_bytes();s=struct.unpack('<I',b[12:16])[0]
 d=json.loads(b[20:20+s]);b=b[28+s:]
 v=d['bufferViews'][d['images'][index]['bufferView']]
 k=v.get('byteOffset',0)
 return b[k:k+v['byteLength']]
def maps(key,name,col,nrm):
 for suf,i in [('',col),('-n',nrm)]:
  source=tex(key,i)
  if source[:2]==b'\xff\xd8':
   (out/(name+suf+'.jpg')).write_bytes(source)
  else:
   im=Image.open(io.BytesIO(source)).convert('RGB')
   im.thumbnail((1536,1536),Image.Resampling.LANCZOS)
   im.save(out/(name+suf+'.jpg'),quality=93 if not suf else 87,subsampling=0,optimize=True)
def smooth(a,b,v):
 t=np.clip((v-a)/(b-a),0,1);return t*t*(3-2*t)
def save(name,v,u,ind,colors=None):
 # Buffer layout is two uint32 counts, xyz, uv, linear tint, triangle indices.
 if colors is None:colors=np.ones_like(v)
 used,idx=np.unique(ind.ravel(),return_inverse=True)
 a=np.concatenate((v,u,colors),1)[used]
 assert len(used)<65535 and np.isfinite(a).all()
 buff=struct.pack('<II',len(a),len(idx))+a.astype('<f4').tobytes()+idx.astype('<u2').tobytes()
 (out/(name+'.mesh')).write_bytes(buff)
 print(name,len(a),len(idx)//3,'vertices, triangles')
def get_rgb(tex,u):
 h,w=tex.shape[:2]
 return tex[(u[:,1]*h).astype(int)%h,(u[:,0]*w).astype(int)%w].astype(float)/255
def reader():
 for k,p,u,f,im in read('seated'):
  if k not in (0,20,21):continue
  x,y,z=p.T
  # Keep the open collar and real hands. No face, head, eye or other skin texture.
  if k==0:
   f=f[np.all((y[f]<1.038)&((z[f]>.24)|((np.abs(x[f])<.131)&(z[f]<.15))),1)]
  v=p.copy()
  # Bent arms rest just over the table, above the keyboard. Hip contact at .458.
  arm=smooth(.633,.678,y)*smooth(.97,.808,y)*smooth(.024,.243,z)*smooth(.108,.181,np.abs(x)+np.maximum(0,z-.2))
  v[:,1]=y+.0037+.015*smooth(.102,.45,y)+arm*.122
  v[:,0]=x*(1-.07*smooth(.636,.69,y))
  v[:,2]+= .044*smooth(.661,1.01,y)*smooth(.238,.051,z)
  if k==0:
   # Same neutral treatment on collar and hands. Strip all texture coordinates.
   col=np.power(get_rgb(im,u),2.2)*[.85,.68,.568]
   save('wrists',v,u*0,f,col)
  if k==20:
   boost=np.array([4.51,3.12,1.946])
   shirt=np.array([.388,.416,.504])
   col=shirt+(boost-shirt)*smooth(.607,.571,y)[:,None]
   save('sweater',v,u,f,col)
   maps('seated','sweater',11,10)
  if k==21:
   save('trainers',v,u,f,np.ones_like(v)*[.1,.19,.29])
   maps('seated','trainers',13,12)
reader()
for k,v,u,f,im in read('tuxedo-cat'):
 col=np.ones_like(v)
 rgb=get_rgb(im,u)
 jacket=smooth(.44,.107,rgb.mean(1))
 col+=jacket[:,None]*[2.78,2.61,2.74]
 save('poppy',v,u,f,col)
 maps('tuxedo-cat','poppy',0,2)
