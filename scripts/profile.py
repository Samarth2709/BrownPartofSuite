"""Small deterministic camera sweeps benchmark. The long route is measured separately."""
from capture import *
import statistics,time
def bench(pg,t=48,n=90):
 return pg.evaluate('''async ([t,n])=>{
 const a=h206;
 a.pose(t)
 const saved=a.cam.rotation.y
 const el=[],cpu=[],draw=[],tri=[]
 for(let i=0;i<n+23;i++){
  const x=await new Promise(requestAnimationFrame)
  a.cam.rotation.y=saved+.39*Math.sin(i*.031)
  const t0=performance.now()
  a.life?.update(.01667,a.cam.position)
  a.render()
  cpu.push(performance.now()-t0); el.push(x);draw.push(a.drawInfo.calls);tri.push(a.drawInfo.triangles)
 }
 const ms=el.slice(23).map((x,i)=>x-el[i+22]).sort((a,b)=>a-b);
 const qt=a=>a[Math.floor((a.length-1)*.95)]
 return {t,fps:Math.round(1000*n/(el[n+22]-el[22])*10)/10,intervals:ms.filter(x=>x>22).length,
  med:ms[Math.floor(n/2)].toFixed(1),p95:qt(ms).toFixed(1),p99:ms[Math.floor(.99*n)].toFixed(1),
  cpu:qt(cpu.slice(23).sort((a,b)=>a-b)).toFixed(2),calls:Math.max(...draw),tris:Math.max(...tri),gpu:a.renderer.info.memory}
 }''',[t,n])
if __name__=='__main__':
 r=argparse.ArgumentParser();r.add_argument('name');r.add_argument('times',nargs='*',type=float)
 r.add_argument('--width',type=int,default=1920);r.add_argument('--n',type=int,default=110);r.add_argument('--query',default='')
 o=r.parse_args()
 with sync_playwright() as p:
  b=launch(p)
  try:
   start=time.perf_counter();pg=load(b,'?inspect&'+o.query,o.width,round(o.width*9/16));print('Startup s',time.perf_counter()-start,flush=True)
   a={'version':b.version,'description':describe(pg),'samples':[]}
   for t in o.times or [4,24,48,56,72,81,98,114,160,184]:
    row=bench(pg,t,o.n);a['samples'].append(row);print(row,flush=True)
   (Path('private/qa')/(o.name+'.json')).write_text(json.dumps(a,indent=2))
  finally:b.close()
