"""Exercise the public controls with mouse/keyboard input, then check pose handoff."""
from capture import *
from io import BytesIO
from PIL import ImageChops,ImageStat
import math
import cv2
import numpy as np
import time

def delta(a,b):
    d=ImageStat.Stat(ImageChops.difference(a,b))
    return round(sum(d.mean)/len(d.mean),3)

def capture_ui(browser,out):
    # No diagnostic options in this session.
    pg=load(browser,'',1440,810)
    errors=[];pg.on('pageerror',lambda e:errors.append(str(e)))
    pg.on('console',lambda e:errors.append(e.text[:480]) if e.type=='error' else None)
    def frame(name=''):
        pg.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r())))')
        data=pg.screenshot()
        if name:(out/(name+'.png')).write_bytes(data)
        return Image.open(BytesIO(data)).convert('RGB')
    def key(key,duration=0):
        if duration:
            pg.keyboard.down(key)
            pg.wait_for_timeout(1000*duration)
            pg.keyboard.up(key)
            pg.wait_for_timeout(220)
        else:pg.keyboard.press(key)
    menu=pg.locator('#menu')
    enter=pg.locator('#enter');hint=pg.locator('#hint')
    first=frame('start')
    assert menu.is_visible() and enter.is_enabled()
    enter.click()
    hint.wait_for(state='visible')
    menu.wait_for(state='hidden')
    print('Entry prompt',repr(hint.inner_text()),flush=True)
    assert 'open door' in hint.inner_text().lower() and not menu.is_visible()
    status={'doorOnEntry':hint.inner_text(),'pointerLock':pg.evaluate('document.pointerLockElement===document.querySelector("#view")')}
    print(status,flush=True)
    closed=frame('closed')
    key('w',.94)
    atDoor=frame('at-door')
    key('w',.36)
    after=frame('after')
    status['wallContact']=delta(atDoor,after)
    # Moving at a slight angle slides the capsule sideways along the door.
    # Match the width of the plaque after correcting this translation. The
    # shortcut hint is a fixed overlay so it is excluded from the template.
    def planar(im):return cv2.cvtColor(np.array(im),cv2.COLOR_RGB2GRAY)
    plate=planar(atDoor)[185:580,300:1050]
    area=planar(after)[120:655,125:1230]
    scores=[]
    for percent in range(90,111):
        k=percent/100
        patch=cv2.resize(plate,None,fx=k,fy=k,interpolation=cv2.INTER_LINEAR)
        _,score,_,(x,y)=cv2.minMaxLoc(cv2.matchTemplate(area,patch,cv2.TM_CCOEFF_NORMED))
        scores.append((round(score,5),k,x-175,y-65))
    result=max(scores)
    status['wallMatch']=result
    print('Plaque correlation, scale, movement',result,flush=True)
    assert result[0]>.975 and abs(result[1]-1)<.015 and abs(result[2])<100
    assert 'open door' in hint.inner_text().lower()
    key('s',.47)
    key('e')
    pg.wait_for_timeout(825)
    opened=frame('open')
    assert 'close door' in hint.inner_text().lower()
    status['openDelta']=delta(closed,opened)
    assert status['openDelta']>5
    key('w',1.22)
    inside=frame('inside')
    status['walkDelta']=delta(opened,inside)
    assert status['walkDelta']>7
    steps=[]
    for move in ['d','a','s','w']:
        key(move,.141)
        new=frame();steps.append(delta(inside,new));inside=new
    status['moveDelta']=steps
    assert min(steps)>2
    if not status['pointerLock']:pg.mouse.down()
    pg.mouse.move(559,367,steps=6)
    pg.mouse.move(823,424,steps=6)
    if not status['pointerLock']:pg.mouse.up()
    looked=frame('turn')
    status['lookDelta']=delta(inside,looked)
    assert status['lookDelta']>4
    key('r')
    pg.wait_for_timeout(900)
    reset=frame('reset')
    status['resetDelta']=delta(closed,reset)
    assert status['resetDelta']<1 and 'open door' in hint.inner_text().lower()
    key('Escape')
    menu.wait_for(state='visible')
    assert enter.inner_text()=='Resume'
    pg.locator('#shots').select_option(value='48')
    pg.wait_for_timeout(300)
    occupants=frame('selected')
    assert pg.locator('#picklabel').inner_text()=='0:48'
    key('l')
    empty=frame('empty')
    key('l')
    again=frame('restored')
    status['occupantDelta']=delta(occupants,empty)
    status['restoredDelta']=delta(occupants,again)
    assert status['occupantDelta']>.01 and status['restoredDelta']<.02
    bounce=pg.locator('#bounce')
    residents=pg.locator('#residents')
    assert bounce.is_enabled() and bounce.get_attribute('aria-pressed')=='true'
    assert residents.is_enabled() and residents.get_attribute('aria-pressed')=='true'
    key('b')
    unlit=frame('direct')
    assert bounce.get_attribute('aria-pressed')=='false'
    key('b')
    relit=frame('indirect')
    assert bounce.get_attribute('aria-pressed')=='true'
    status['bounceDelta']=delta(unlit,occupants)
    status['relitDelta']=delta(relit,occupants)
    assert status['bounceDelta']>2 and status['relitDelta']<.02
    key('Enter')
    menu.wait_for(state='hidden')
    key('Escape');menu.wait_for(state='visible')
    for item in [residents,bounce]:
        item.click()
        assert item.get_attribute('aria-pressed')=='false'
        item.click()
        assert item.get_attribute('aria-pressed')=='true'
    pg.locator('#shots').select_option(value='B26')
    assert pg.locator('#picklabel').inner_text()=='B · 0:26'
    portrait=pg.locator('#view').bounding_box()
    assert abs(portrait['width']/portrait['height']-9/16)<.004,portrait
    frame('portrait')
    key('Enter')
    menu.wait_for(state='hidden')
    fullscreen=pg.locator('#view').bounding_box()
    assert abs(fullscreen['width']/fullscreen['height']-16/9)<.004,fullscreen
    frame('walk-from-B')
    key('Escape')
    menu.wait_for(state='visible')
    pg.locator('#home').click()
    pg.wait_for_timeout(300)
    assert pg.locator('#shots').input_value()==''
    status.update(errors=errors)
    print(status,flush=True)
    assert not errors
    pg.close()
    return status

def handoff(browser):
    pg=load(browser,'?inspect',960,540)
    points=pg.evaluate('''() => [...h206.poses,...h206.posesB].map(q=>{
      const a=h206;a.pose(q);a.settle()
      const p=a.position()
      const b=q.clip==='B'
      return {t:b?'B'+q.t:q.t,x:p.x,y:p.y,z:p.z,
        safe:a.canStand(p.x,p.y,p.z)&&(!b||(Math.abs(p.y+1.4)<.001&&Math.abs(a.cam.fov-62.553)<.001)),
        offset: Math.hypot(q.position[0]-p.x,q.position[2]-p.z)}
    })''')
    print('View handoffs',len(points),'max offset',round(max(q['offset']for q in points),3),flush=True)
    print('Unsafe placements',[r for r in points if not r['safe']],flush=True)
    assert all(q['safe'] for q in points)
    pg.close()
    return points
if __name__=='__main__':
  o=Path('private/qa')/(sys.argv[1] if len(sys.argv)>1 else 'controls')
  o.mkdir(parents=True,exist_ok=True)
  with sync_playwright() as p:
    browser=launch(p)
    try:
      result={'chrome':browser.version,'public':capture_ui(browser,o),'handoff':handoff(browser)}
      (o/'measurements.json').write_text(json.dumps(result,indent=2))
    finally:browser.close()
