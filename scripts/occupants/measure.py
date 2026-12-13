"""Inspect a public-domain glTF asset as three labelled orthographic cuts."""
from pathlib import Path
import struct, json,io,sys
import numpy as np
from PIL import Image, ImageDraw,ImageFont
root=Path('private/assets')
def read(name):
 b=(root/(name+'.glb')).read_bytes()
 s=struct.unpack('<I',b[12:16])[0];d=json.loads(b[20:20+s]);b=b[28+s:]
 def data(i):
  v=d['bufferViews'][i]
  k=v.get('byteOffset',0)
  return b[k:k+v['byteLength']]
 def buf(i):
  a=d['accessors'][i];v=data(a['bufferView'])
  return np.frombuffer(v,{5123:'<u2',5125:'<u4',5126:'<f4',5121:'u1'}[a['componentType']],count=a['count']*{'VEC3':3,'VEC2':2,'SCALAR':1}[a['type']],offset=a.get('byteOffset',0)).reshape(a['count'],-1)
 def image(m):
  if 'baseColorTexture' not in m:return np.array([[np.array(m.get('baseColorFactor',[.5]*3))[:3]*255]])
  return np.asarray(Image.open(io.BytesIO(data(d['images'][d['textures'][m['baseColorTexture']['index']]['source']]['bufferView']))).convert('RGB'))
 for k,q in enumerate(d['meshes']):
  for p in q['primitives']:
   a=p['attributes'];xyz=buf(a['POSITION']);uv=buf(a['TEXCOORD_0']);ii=buf(p['indices']).reshape(-1,3)
   t=d['materials'][p['material']]['pbrMetallicRoughness']
   yield k,xyz,uv,ii,image(t)
def plot(name,w=427):
 out=Image.new('RGB',(w*3,w),'#e6e1db');draw=ImageDraw.Draw(out)
 font=ImageFont.truetype('/System/Library/Fonts/Menlo.ttc',9)
 size=1.1
 xy=np.array([0,0,0])
 if name=='seated':size=.79;xy=np.array([0,.66,.204])
 for i,(a,b,c) in enumerate([(0,1,2),(2,1,0),(0,2,1)]):
  scale=w/(2*size)
  def tx(a):return int((i+.5)*w+a*scale)
  def ty(b):return int(w*.5-b*scale)
  items=[]
  for k,v,u,idx,tex in read(name):
   if name=='seated' and k not in [0,20,21,22]:continue
   pos=v-xy
   h,t,_=tex.shape
   color=tex[(u[:,1]*h).astype(int)%h,(u[:,0]*t).astype(int)%t]
   face=pos[idx];cm=color[idx].mean(1);depth=face[:,:,c].mean(1)
   items.extend([(float(dep),[(tx(p[a]),ty(p[b]))for p in j],tuple(s.astype('uint8')))for dep,j,s in zip(depth,face,cm)])
  for d,f,rgb in sorted(items):draw.polygon(f,fill=rgb)
  for j in range(-10,11):
   step=.1 if name!='seated' else .1
   u=j*step-xy[a];v=j*step-xy[b]
   if abs(u)<size-.01:
    x=tx(u)
    draw.line((x,0,x,11),fill='#000000')
    for y in range(14,w,9):draw.point((x,y),fill='#777777')
    if j%2==0:draw.text((x-7,10),'%.1f'%(j*step),font=font,fill='black')
   if abs(v)<size-.01:
    y=ty(v)
    for x in range(i*w,(i+1)*w,9):draw.point((x,y),fill='#777777')
    draw.text((i*w+1,y-6),'%.1f'%(j*step),fill='black',font=font)
  draw.text((i*w+18,w-17),name+'   '+'XYZ'[a]+' / '+'XYZ'[b],fill='black',font=font)
 out.save(root/(name+'-diag.jpg'),quality=94)
if __name__=='__main__':
 for name in sys.argv[1:]:plot(name)
