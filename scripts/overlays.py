from pathlib import Path
from PIL import Image, ImageDraw,ImageFont
import json,math
p=Path('private');s=json.loads((p/'qa/shell.json').read_text())
L=s['L']; out=p/'qa'
font=ImageFont.truetype('/System/Library/Fonts/Menlo.ttc',16)
for sheet in L['plans']:
 i=sheet['id'];h=L['levels'][sheet['level']]
 im=Image.open(p/'study'/f'plan{i}.png').convert('RGBA')
 layer=Image.new('RGBA',im.size,(0,0,0,0));d=ImageDraw.Draw(layer)
 def xy(x,z):return (round(sheet['ox']+x*sheet['scale']),round(sheet['oz']+z*sheet['scale']))
 def polygon(b):
  return [xy(b['x']+j*b['a']*b['c']+k*b['b']*b['s'],b['z']-j*b['a']*b['s']+k*b['b']*b['c']) for j,k in [(-1,-1),(1,-1),(1,1),(-1,1)]]
 for b in s['floors']:
  if abs(b['y']-h)<.01 and not b['dy']:d.polygon(polygon(b),fill=(11,175,203,43))
 for a in L['stairs']:
  if h not in [a['y'],a['yEnd']]:continue
  x=(a['x0']+a['x1'])/2
  d.rectangle([xy(a['x0'],a['z0']),xy(a['x1'],a['z1'])],fill=(26,104,192,69))
  for j in range(a["risers"]):
   z=a['z0']+j*a['going'];d.line([xy(a['x0'],z),xy(a['x1'],z)],fill=(3,64,131,140),width=2)
  t=1 if a['y']==h else -1
  z=(a['z0']+a['z1'])/2;side=a['dir']*t
  pen=(3,60,138,255)
  d.line([xy(x,z-.45*side),xy(x,z+.45*side)],width=4,fill=pen)
  d.polygon([xy(x,z+.58*side),xy(x-.13,z+.30*side),xy(x+.13,z+.30*side)],fill=pen)
  d.text(xy(x,2.45),'UP' if t==1 else 'DN',font=font,fill=pen,anchor='mm')
 for b in s['blocks']:
  if b['y']-b['h']<h+1.18<b['y']+b['h']:
   d.polygon(polygon(b),fill=(184,38,58,235) if b.get('door') else (0,125,135,185))
 for a in L['doors'].values():
  if abs(a['y']-h)>.001:continue
  X=a['axis']=='x';hinge=a['hinge'];width=a['w'];sign=a['swing'];xx=a['x'];zz=a['z']
  points=[]
  for j in range(31):
   ang=math.pi*j/60;u=hinge*width*(.5-math.cos(ang));v=sign*width*math.sin(ang)
   points.append(xy(xx+(u if X else v),zz+(v if X else u)))
  points.append(xy(xx+(hinge*width*.5 if X else 0),zz+(0 if X else hinge*width*.5)))
  d.line(points,fill=(187,40,55,210),width=2)
 im=Image.alpha_composite(im,layer).convert('RGB')
 im.save(out/f'UT{i}-registration.png')
