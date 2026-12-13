"""Capture the actual WebGL framebuffer in installed Chrome. Local files only."""
import argparse,os,json,sys,traceback
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image,ImageDraw,ImageFont
base='http://127.0.0.1:'+os.getenv('PORT','4206')+'/'
def launch(p):
 return p.chromium.launch(channel='chrome',headless=True,args=['--enable-gpu','--use-gl=angle','--use-angle=metal','--ignore-gpu-blocklist','--no-first-run','--disable-background-timer-throttling','--disable-renderer-backgrounding'])
def validate(pg):
 if pg.render_errors:raise RuntimeError(pg.render_errors[0])
 if pg.evaluate('''()=>{const gl=window.h206?.renderer.getContext();return gl&&(gl.isContextLost()||gl.getError()!==gl.NO_ERROR)}'''):
  raise RuntimeError('WebGL error during capture')
def load(b,query,w,h):
 pg=b.new_page(viewport={'width':w,'height':h},device_scale_factor=1)
 pg.render_errors=[]
 def failure(message):
  if not pg.render_errors:print(message,flush=True)
  pg.render_errors.append(message)
 def console(v):
  if v.type=='error' or 'WebGL: INVALID_' in v.text:failure(v.text[:1400])
  elif v.type=='warning':print(v.type,v.text[:1400])
 pg.on('pageerror',lambda e:failure('Browser exception '+str(e)))
 pg.on('console',console)
 pg.on('response',lambda r:failure('HTTP '+str(r.status)+' '+r.url) if r.status>=400 else None)
 pg.goto(base+query,wait_until='networkidle',timeout=120000)
 pg.locator("html[data-ready=true], #fault:not([hidden])").first.wait_for(state="attached",timeout=120000)
 if pg.locator('#fault').is_visible():raise RuntimeError(pg.locator('#fault').inner_text())
 validate(pg)
 return pg
def describe(pg):
 return pg.evaluate('''()=>{const a=h206,r=a.renderer,g=r.getContext(),e=g.getExtension('WEBGL_debug_renderer_info');return {renderer:g.getParameter(e.UNMASKED_RENDERER_WEBGL),size:[g.drawingBufferWidth,g.drawingBufferHeight],render:{...a.drawInfo},geom:r.info.memory,stats:a.lighting.stats}}''')
def shot(filename,pg):
 pg.evaluate('()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())))')
 validate(pg)
 pg.screenshot(path=str(filename),timeout=60000)
def sheet(out,poses,w=418,col=3):
 rows=(len(poses)+col-1)//col
 h=round(w*9/16);sh=Image.new('RGB',(w*col,(h+21)*rows),'#121617');draw=ImageDraw.Draw(sh)
 fnt=ImageFont.truetype('/System/Library/Fonts/Menlo.ttc',12)
 for j,v in enumerate(poses):
  name=code(v['t']);x=j%col*w;y=j//col*(h+21)
  img=Image.open(out/(name+'.png')).convert('RGB')
  img.thumbnail((w,h),Image.Resampling.LANCZOS)
  sh.paste(img,(x+(w-img.width)//2,y+(h-img.height)//2));draw.text((x+4,y+h+3),name+'  '+v['title'],fill='white',font=fnt)
 sh.save(out/'sheet.jpg',quality=93)
def code(t):return f'{int(t//60):02}-{int(t%60):02}'+(str(t%1)[1:] if t%1 else '')
if __name__=='__main__':
 a=argparse.ArgumentParser();a.add_argument('out');a.add_argument('times',nargs='*',type=float);a.add_argument('--query',default='');a.add_argument('--width',type=int,default=1280);a.add_argument('--height',type=int);a.add_argument('--draft',action='store_true');a.add_argument('--bounce',action='store_true');a.add_argument('--skip-reserved',action='store_true')
 v=a.parse_args();out=Path('private')/v.out;out.mkdir(parents=True,exist_ok=True)
 with sync_playwright() as p:
  b=launch(p)
  try:
   pg=load(b,'?inspect&'+v.query,v.width,v.height or round(v.width*9/16))
   poses=pg.evaluate('h206.poses');stats={'chrome':b.version,**describe(pg)}
   (out/'stats.json').write_text(json.dumps(stats,indent=2));print(str(stats)[:550],flush=True)
   poses=[a for a in poses if (not v.times or a['t'] in v.times) and not(v.skip_reserved and a.get('reserved'))]
   (out/'poses.json').write_text(json.dumps(poses,indent=2))
   for q in poses:
    t=q['t']
    dims={'width':v.width,'height':v.height or round(v.width*9/16)}
    if t==0 and not v.height:dims={'width':dims['height'],'height':dims['width']}
    if pg.viewport_size!=dims:pg.set_viewport_size(dims)
    pg.evaluate('(t)=>h206.pose(t)',t)
    shot(out/(code(t)+'.png'),pg)
    if v.bounce:
     pg.evaluate('h206.setIndirect(false)')
     shot(out/(code(t)+'-direct.png'),pg)
     pg.evaluate('h206.setIndirect(true)')
    print(t,end=' ',flush=True)
   print()
   sheet(out,poses,376 if v.draft else 460)
  finally:b.close()
