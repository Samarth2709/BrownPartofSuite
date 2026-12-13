from pathlib import Path
import sys,os,json
sys.path.insert(0,str(Path(__file__).parent.parent.resolve()))
from capture import launch,load,shot,code,sheet
from playwright.sync_api import sync_playwright
poses=[
  ('Reader from kitchen',[2.315,1.409,1.781],[128,-18],0),
  ('Reader with laptop',[1.491,1.278,3.263],[9,-12],0),
  ('Reader from doorway',[1.996,1.299,1.897],[127,-14],0),
  ('A at the doorway',[10.21,.14,1.96],[-36,-18],0),
  ('A at the foot of bed',[12.03,-.035,1.577],[35,-17],0),
  ('A from beside the desk',[12.66,.022,1.323],[64,-18],0),
  ('F · tabby',[3.513,4.06,3.96],[183,-23],0),
  ('F · head',[3.441,3.96,4.218],[182,-22],0),
  ('F · at foot of bed',[2.701,4.332,4.076],[-137,-30],0),
  ('Tuxedo at play',[4.856,.283,2.170],[-145,-11],0),
  ('Socks and tail',[5.916,.411,2.36],[122,-19],0),
  ('Seen from above',[5.72,1.6,2.38],[137,-68],0),
]
def run(out,n,query):
 with sync_playwright() as p:
  b=launch(p)
  try:
   pg=load(b,'?inspect&'+query,n,round(n*9/16))
   info=[]
   for i,(title,pos,angles,t) in enumerate(poses):
    pg.evaluate('([q,p,t])=>{h206.life.reset();h206.life.update(t,{x:0,y:-3,z:0});h206.camera(q,p)}',[pos,angles,t])
    shot(out/(code(i)+'.png'),pg);info.append({'title':title,'t':i})
   for j,t in enumerate([2.7,3.33,3.97,6.86,11.2,16.22,19.84,26.3,32,36,41.6,44.31]):
    i=j+len(poses)
    pos=pg.evaluate('''(t)=>{const a=h206.life;a.reset();const eye={x:8.4,y:1.65,z:0};a.update(0,eye);for(let i=0;i<t*60;i++)a.update(1/60,eye);
     const p=a.cat.root.position,r=a.cat.root.rotation.y,off=0.96,A=r+off;
     let angle=A,d=.705
     for(let j=0;j<24;j++){
       const th=A+j*.40* (j%2?1:-1)
       if([.24,.44,.705].every(s=>h206.canStand(p.x+Math.sin(th)*s,0,p.z+Math.cos(th)*s))){angle=th;break}
     }
     h206.camera([p.x+Math.sin(angle)*d,.437,p.z+Math.cos(angle)*d],[angle*180/Math.PI,-20])
     return p.toArray()}''',t)
    shot(out/(code(i)+'.png'),pg);info.append({'title':'%.2fs at %.2f, %.2f'%(t,pos[0],pos[2]),'t':i})
   sheet(out,info,w=345,col=3)
  finally:b.close()
if __name__=='__main__':
 out=Path('private')/(sys.argv[1] if len(sys.argv)>1 else 'residents')
 out.mkdir(exist_ok=True,parents=True)
 run(out,848,sys.argv[2]if len(sys.argv)>2 else '')
