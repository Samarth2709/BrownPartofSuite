"""Play real inputs in Chrome's own frame loop. Keep recordings separate from benchmarks."""
import argparse,base64,json,math,os,subprocess,sys,time
from pathlib import Path
from capture import launch,load,describe,sync_playwright,validate
def run(browser,args):
  name=args.name
  qa=Path("private/qa");qa.mkdir(parents=True,exist_ok=True)
  doorData=json.loads(subprocess.check_output(['node','--input-type=module','-e',"import {doors} from './src/layout.js';console.log(JSON.stringify(doors))"]))
  controller=Path("scripts/route.mjs").read_text().replace('export function createWalk','function createWalk')
  start=time.perf_counter()
  page=load(browser,'?inspect&'+args.query,args.width,round(args.width*9/16))
  stats=describe(page)
  boot=time.perf_counter()-start
  print('Chrome',browser.version,stats['renderer'],stats['size'],'Bake',stats['stats']['signature'],'Load',round(boot,2),'s',flush=True)
  assert stats['stats']['baked'] and stats['stats']['maskedShadows']
  if args.diagnose:
    # Sparse CPU evidence only. Keep Chrome's heavy timeline recorder off.
    profiler=page.context.new_cdp_session(page)
    events=[]
    def trace(chunk):
      for e in chunk['value']:
        if e['name'].startswith('h206-walk') or (e['ph']=='X' and e.get('dur',0)>=1750 and ('GC' in e['name'] or 'Compile' in e['name'] or 'Scavenge' in e['name'])):
          events.append((e['ts'],e.get('dur',0),e['name'],e['pid'],e['tid']))
    profiler.on('Tracing.dataCollected',trace)
    profiler.send('Tracing.start',{'categories':'-*,v8,v8.gc,disabled-by-default-v8.gc,blink.user_timing','transferMode':'ReportEvents'})
  if args.record:
    movie=open(qa/(name+'.webm'),'wb')
    page.expose_function('onChunk',lambda s: movie.write(base64.b64decode(s.split(',',1)[1])))
  page.on('console',lambda x:print(x.text,flush=True) if x.text.startswith('Walk ') else None)
  page.set_default_timeout(430000)
  try:
    result=page.evaluate("""async ({doors,record,limit,diagnose})=>{
    """+controller+"""
    const h=h206,w=h.walker;
    const motion=createWalk(doors,w)
    const canvas=h.renderer.domElement
    const measurement={frames:[],zones:[],trace:motion.trace,visits:motion.visits,uses:motion.uses}
    const frames=measurement.frames,zones=measurement.zones
    // Save main-thread work independently from the browser's presentation clock.
    // Chromium can miss a compositor tick without reporting a long JS task.
    const stalls=measurement.stalls=[],busy=measurement.busy=[]
    const longDetails=diagnose?(measurement.longDetails=[]):null
    const longFrames=PerformanceObserver.supportedEntryTypes.includes('long-animation-frame')
    const obs=new PerformanceObserver(list=>{
      for(const e of list.getEntries()){
        busy.push([Math.round(e.startTime*10)/10,
          Math.round(e.duration*10)/10,Math.round(e.blockingDuration||0),
          ...(e.scripts||[]).slice(0,3).map(s=>[s.sourceFunctionName,Math.round(s.duration)])])
        if(longDetails)longDetails.push({at:e.startTime,duration:e.duration,blocking:e.blockingDuration,
          render:e.renderStart,layout:e.styleAndLayoutStart,end:e.paintTime,present:e.presentationTime,
          scripts:(e.scripts||[]).map(s=>[s.sourceFunctionName,s.startTime,s.duration,s.pauseDuration])})
      }
    })
    obs.observe({type:longFrames?'long-animation-frame':'longtask'})
    // Count first-use WebGL allocations separately from the ongoing resident
    // bone texture updates. This mode is for diagnosis only, never the FPS run.
    const gl=h.renderer.getContext(), original={},uploads=[],resources=[]
    // Check the previous frame's fence without waiting for the GPU. This
    // runs only in diagnostic mode, never in a benchmark or the shipped app.
    let fence=null,previousFence=null,lastIssue=0
    const pendingGPU=diagnose?(measurement.pendingGPU=[]):null
    let lastInfo=''
    if(diagnose){
      measurement.uploads=uploads;measurement.resources=resources
      for(const key of ['bufferData','texImage2D','texStorage2D','texStorage3D','texSubImage2D','texSubImage3D','linkProgram','compileShader','generateMipmap','createVertexArray']){
        const fn=original[key]=gl[key]
        gl[key]=function(...args){
          const start=performance.now(),r=fn.apply(this,args),end=performance.now()
          const size=key==='bufferData'?(args[1]?.byteLength??args[1]):(key.startsWith('tex')?(args[0]===gl.TEXTURE_2D?'2D':'3D'):'')
          if(key==='bufferData'||key.startsWith('texStorage')||key==='linkProgram'||key==='compileShader'||end-start>.8)
            uploads.push([Math.round(start),frames.length,key,size,Math.round(100*(end-start))/100])
          return r
        }
      }
      measurement.traceTime=performance.mark('h206-walk-start').startTime
    }
    let rec,stop,pending=Promise.resolve()
    if(record){
      const mime=['video/webm;codecs=vp9','video/webm;codecs=vp8'].find(x=>MediaRecorder.isTypeSupported(x))
      rec=new MediaRecorder(canvas.captureStream(30),{mimeType:mime,videoBitsPerSecond:record*1000000})
      rec.ondataavailable=e=>{
        if(!e.data.size)return
        pending=pending.then(()=>new Promise((resolve,reject)=>{
          const r=new FileReader()
          r.onerror=reject
          r.onload=()=>resolve(onChunk(r.result))
          r.readAsDataURL(e.data)
        }))
      }
      stop=new Promise(resolve=>rec.onstop=resolve)
      rec.start(2000)
    }
    await new Promise(requestAnimationFrame)
    let last=null,zone='',lastCPU=0
    await new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(Error('Walk exceeded time limit at '+motion.index)),395000)
      h.state.pilot=(dt,t)=>{
        try{
          if(motion.label!==zone){
            zone=motion.label
            zones.push([frames.length,motion.index,zone])
            console.log('Walk '+Math.round(motion.elapsed)+'s · '+zone+' · '+Math.round(w.distance*10)/10+'m')
          }
          if(diagnose){
            const info=h.renderer.info
            const n=info.memory.geometries*100000+info.memory.textures*100+info.programs.length
            if(lastInfo!==n||frames.length%30===0){
              resources.push([Math.round(t),frames.length,info.memory.geometries,info.memory.textures,info.programs.length,Math.round((performance.memory?.usedJSHeapSize||0)/1048576)])
              lastInfo=n
            }
          }
          const d=h.drawInfo
          const before=performance.now()
          if(diagnose&&fence){
            const state=gl.clientWaitSync(fence,0,0)
            previousFence=state===gl.TIMEOUT_EXPIRED?'pending':state===gl.WAIT_FAILED?'failed':'complete'
            if(previousFence!=='complete')pendingGPU.push([frames.length,Math.round(t),motion.index])
            gl.deleteSync(fence)
            fence=null
          }
          if(last!==null){
            const span=t-last
            frames.push([Math.round(span*100)/100,motion.index,d.calls,d.triangles,d.reflectPasses,Math.round(w.distance*1000)])
            if(span>20)stalls.push({t:Math.round(t),elapsed:Math.round(motion.elapsed*1000),zone,
              span:Math.round(span*10)/10,dispatch:Math.round((before-t)*10)/10,
              cpu:Math.round(lastCPU*10)/10,position:[w.x,w.y,w.z].map(v=>Math.round(v*100)/100),
              calls:d.calls,triangles:d.triangles,...(diagnose?{previousFence,
                previousIssued:Math.round(lastIssue),priorReflections:d.reflectPasses}:{} )})
          }
          else measurement.firstFrame=Math.round(t)
          queueMicrotask(()=>{
            lastCPU=performance.now()-before
            if(diagnose&&!motion.done&&!(limit&&motion.elapsed>=limit)){
              lastIssue=performance.now()
              fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)
            }
          })
          last=t
          if(motion.done||limit&&motion.elapsed>=limit){
            clearTimeout(timer);h.state.pilot=null;resolve()
            return [0,0]
          }
          return motion.control(dt)
        }catch(e){clearTimeout(timer);reject(e);return [0,0]}
      }
      h.enter()
      if(!h.state.walking)reject(Error('Could not start walk'))
    })
    h.pause()
    if(rec){rec.stop();await stop;await pending}
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
    obs.disconnect()
    if(diagnose)for(const [k,v] of Object.entries(original))gl[k]=v
    measurement.final=h.position()
    measurement.complete=motion.done
    measurement.simulationTime=motion.elapsed
    measurement.exposure=h.film.measured||null
    measurement.residents=h.life?.visible
    measurement.gpuMemory=h.renderer.info.memory
    return measurement
    }""",dict(doors=doorData,record=args.record,limit=args.limit,diagnose=args.diagnose))
    validate(page)
    if args.diagnose:
      complete=[]
      profiler.once('Tracing.tracingComplete',lambda e:complete.append(e))
      profiler.send('Tracing.end')
      deadline=time.perf_counter()+20
      while not complete and time.perf_counter()<deadline:
        page.wait_for_timeout(40)
      assert complete, 'Chrome did not finish the diagnostic trace'
      mark=next((e for e in events if e[2]=='h206-walk-start'),None)
      if mark:result['gc']=[[round((ts-mark[0])/1000+result['traceTime'],1),round(dur/1000,2),name] for ts,dur,name,pid,tid in events if pid==mark[3] and tid==mark[4] and ts>=mark[0] and dur>=1750]
      profiler.detach()
  finally:
    if args.record:movie.close()
  def summarize(frames):
    ints=sorted(q[0] for q in frames)
    if not ints:return None
    n=len(ints)
    return dict(frames=n,seconds=round(sum(ints)*.001,3),fps=round(1000*n/sum(ints),3),medianMs=ints[n//2],p95Ms=ints[math.ceil(.95*n)-1],p99Ms=ints[math.ceil(.99*n)-1],worstMs=max(ints),over20ms=sum(x>20 for x in ints),over35ms=sum(x>35 for x in ints),peakCalls=max(i[2] for i in frames),peakTriangles=max(i[3] for i in frames),reflectionFrames=sum(i[4]>0 for i in frames))
  frames=result.pop('frames')
  zones=result.pop('zones')
  groups={q[2]:summarize(frames[q[0]:end[0]])for q,end in zip(zones,zones[1:]+[[len(frames)]]) if q[0]<end[0]}
  meta=dict(version=browser.version,description=stats,loadSeconds=round(boot,3),recorded=bool(args.record),overall=summarize(frames),groups=groups,**result)
  (qa/(name+'-intervals.json')).write_text(json.dumps(frames,separators=(',',':')))
  (qa/(name+'.json')).write_text(json.dumps(meta,indent=2))
  print(meta['overall'],meta['final'],flush=True)
  if not args.limit:
    assert result['complete'] and len(result['visits'])==26
    assert not any(result['final']['doors'].values()) and len(result['uses'])==26
    assert abs(result['final']['y']+2.80)<.002
    assert result['residents'] or 'life=0' in args.query
    assert len(frames)>1000
  return meta
if __name__=='__main__':
  parser=argparse.ArgumentParser()
  parser.add_argument('name')
  parser.add_argument('--record',type=float,default=0,help='Optional WebM recording bitrate in Mbps. Do not use in performance runs.')
  parser.add_argument('--width',type=int,default=1920)
  parser.add_argument('--limit',type=float,default=0)
  parser.add_argument('--query',default='')
  parser.add_argument('--diagnose',action='store_true',help='Collect slow GL uploads, GC and compilation intervals separately from benchmark runs.')
  args=parser.parse_args()
  with sync_playwright() as pw:
    browser=launch(pw)
    try:run(browser,args)
    finally:browser.close()
