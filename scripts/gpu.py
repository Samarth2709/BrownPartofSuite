"""Compare per-stage GPU time in the local production player. Requires EXT_disjoint_timer_query_webgl2."""
from capture import *
def stages(pg,t,yaw=0,n=28):
 return pg.evaluate('''async ([time,yaw,n])=>{
 const a=h206,r=a.renderer,gl=r.getContext()
 const timer=gl.getExtension('EXT_disjoint_timer_query_webgl2')
 if(!timer)throw new Error('No WebGL GPU timer extension')
 const next=()=>new Promise(requestAnimationFrame)
 a.pose(time)
 a.cam.rotation.y+=yaw
 for(let i=0;i<12;i++){await next();a.life.update(.01667,a.cam.position);a.render()}
 let samples=[],frame,original=r.render
 gl.getParameter(timer.GPU_DISJOINT_EXT)
 const size=(cam,d)=>cam===a.cam?'world':
   !d?'response':d.width===1024&&d.height===768?'actors':d.width+'x'+d.height
 r.render=function(scene,camera){
   const d=r.getRenderTarget(),k=size(camera,d),q=gl.createQuery()
   gl.beginQuery(timer.TIME_ELAPSED_EXT,q)
   try { return original.call(r,scene,camera) }
   finally {gl.endQuery(timer.TIME_ELAPSED_EXT);frame.push([k,q,r.info.render.calls,r.info.render.triangles,d?.viewport.toArray()])}
 }
 try{
   for(let i=0;i<n;i++){
     await next();frame=[];samples.push(frame);a.life.update(.01667,a.cam.position);a.render()
   }
 }finally{r.render=original}
 const last=samples.at(-1).at(-1)[1]
 for(let k=0;k<256&&!gl.getQueryParameter(last,gl.QUERY_RESULT_AVAILABLE);k++)await next()
 const valid=!gl.getParameter(timer.GPU_DISJOINT_EXT)
 function read(q){const ready=gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE),v=ready?gl.getQueryParameter(q,gl.QUERY_RESULT):null;gl.deleteQuery(q);return ready?v*.000001:null}
 return {t:time,yaw,valid,samples:samples.map(f=>f.map(([k,q,c,t,b])=>[k,read(q),c,t,b]))}
 }''',[t,yaw,n])
if __name__=='__main__':
 import statistics
 from collections import defaultdict
 cli=argparse.ArgumentParser()
 cli.add_argument('out');cli.add_argument('poses',nargs='+')
 cli.add_argument('--query',default='');cli.add_argument('--n',type=int,default=28)
 opt=cli.parse_args()
 with sync_playwright() as p:
  b=launch(p);pg=load(b,'?inspect&'+opt.query,1920,1080);rows=[]
  try:
   for s in opt.poses:
    t,_,yaw=s.partition('@')
    r=stages(pg,float(t),float(yaw or 0),opt.n)
    rows.append(r)
    (Path('private/qa')/(opt.out+'.json')).write_text(json.dumps(rows))
    values=defaultdict(list);counts={}
    for frame in r['samples']:
     by=defaultdict(float)
     for name,v,c,n,extent in frame:
      by[name]+=v or 0
      if n>2:counts[name]=[c,n]
     for k,v in by.items():values[k].append(v)
     values['sum'].append(sum(by.values()))
    print(s,r['valid'],{k:round(statistics.median(v),3)for k,v in values.items()},counts,flush=True)
  finally:b.close()
