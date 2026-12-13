"""Exercise the local proof sheet at different sizes in installed Chrome."""
import json
from capture import Path,launch,sync_playwright,shot

def exercise(browser):
    page=browser.new_page(viewport={'width':1440,'height':900},device_scale_factor=1)
    page.set_default_timeout(5000)
    problems=[]
    page.on('pageerror',lambda e: problems.append(str(e)))
    page.on('console',lambda e:problems.append(e.text[:200]) if e.type=='error' else None)
    page.on('request',lambda req:problems.append(req.url) if not req.url.startswith('file:') else None)
    click=lambda key:page.locator('#'+key).click()
    out=Path('private/qa')
    path=Path('private/comparisons/index.html').resolve().as_uri()
    page.goto(path,wait_until='load')
    if problems:raise AssertionError(problems[:3])
    assert page.url.endswith('#48')
    poses=json.loads(Path('src/poses.json').read_text())
    bedroom=False
    assert page.locator('#strip button').count()==len(poses)
    assert page.locator('#select option').evaluate_all('(xs)=>xs.map(x=>+x.value)')==[p['t'] for p in poses]
    def view(w,h,mode='wipe',stamp='48'):
        page.set_viewport_size({'width':w,'height':h})
        page.select_option('#select',stamp)
        click(mode)
        page.evaluate('()=>Promise.all([left.decode(),right.decode()])')
        prefix='gallery-b' if bedroom else 'gallery'
        shot(out/f'{prefix}-{w}-{mode}.png',page)
        dims=page.evaluate('''()=>{
            const box=e=>{const {width,height,left,top,right,bottom}=e.getBoundingClientRect();return [left,top,right,bottom,width,height]}
            return [document.documentElement.scrollWidth,document.documentElement.scrollHeight,box(stage),box(holder),box(left),box(right),box(strip)]
        }''')
        sw,sh,stage,holder,left,right,strip=dims
        print(w,h,mode,[round(i) for i in holder],sw,sh,flush=True)
        assert sw<=w+1 and sh<=h+1,dims
        assert stage[0]-1<=holder[0] and stage[2]+1>=holder[2] and stage[1]-1<=holder[1] and stage[3]+1>=holder[3],dims
        for image in [left,right]:
            assert image[4]>90 and abs(image[4]/image[5]-(9/16 if bedroom or stamp=='0' else 16/9))<.024,(mode,image)
        assert strip[0]>=0 and strip[2]<=w and strip[3]<=h+1
    view(1440,900)
    pos=page.locator('#slider').bounding_box()
    page.mouse.move(pos['x']+pos['width']*.5,pos['y']+pos['height']*.5)
    page.mouse.down()
    page.mouse.move(pos['x']+pos['width']*.8,pos['y']+pos['height']*.5,steps=8)
    page.mouse.up()
    assert 764<int(page.locator('#slider').input_value())<855
    page.keyboard.press('0')
    assert page.locator('#slider').input_value()=='500'
    click('next')
    assert not page.url.endswith('#48')
    page.keyboard.press('ArrowLeft')
    assert page.url.endswith('#48')
    click('filter')
    assert page.locator('#strip button').count()==5
    assert page.url.endswith('#103')
    click('prev')
    assert page.url.endswith('#32')
    click('filter')
    click('direct')
    assert page.locator('#right').get_attribute('src').endswith('-direct.png')
    assert page.locator('#open').get_attribute('href').endswith('view=32&bounce=0')
    click('direct')
    view(1280,720,'pair','0')
    view(1440,900,'pair','135')
    page.keyboard.press('3')
    assert page.locator('#left').get_attribute('src').endswith('-direct.png')
    assert not page.locator('#right').get_attribute('src').endswith('-direct.png')
    page.keyboard.press('1')
    click('details')
    assert page.locator('#values dd').count()==5
    shot(out/'gallery-info.png',page)
    page.keyboard.press('Escape')
    assert not page.locator('#info').is_visible()
    for width,height in [(1024,670),(768,1024),(390,844),(320,568)]:
        view(width,height,'pair','176')
        view(width,height,'light','177.5')
        view(width,height,'wipe','154')
    click('details')
    shot(out/'gallery-smallinfo.png',page)
    click('exit')
    if page.locator('#roomLink').is_visible():
        bedroom=True
        page.set_viewport_size({'width':1440,'height':900})
        click('roomLink')
        page.wait_for_url('**/bedroom-b.html#26')
        assert page.locator('#roomLink').get_attribute('aria-current')=='page'
        shots=json.loads(Path('src/posesB.json').read_text())
        assert page.locator('#strip button').count()==len(shots)
        assert page.locator('#select option').evaluate_all('(xs)=>xs.map(x=>+x.value)')==[p['t'] for p in shots]
        assert page.locator('#open').get_attribute('href').endswith('view=B26')
        view(1440,900,'pair','26')
        click('filter')
        assert page.locator('#strip button').count()==2
        assert page.url.endswith('#35.75')
        click('next')
        assert page.url.endswith('#74.75')
        click('details')
        assert '95.08°' in page.locator('#values').inner_text()
        assert 'interpolated' in page.locator('#anchor').inner_text()
        click('exit')
        click('filter')
        click('direct')
        assert page.locator('#open').get_attribute('href').endswith('view=B74.75&bounce=0')
        assert page.locator('#right').get_attribute('src')=='frames/B-01-14.75-direct.png'
        click('direct')
        for width,height in [(1280,720),(768,1024),(390,844),(320,568)]:
            view(width,height,'pair','77.5')
            view(width,height,'light','9.5')
            view(width,height,'wipe','56')
            assert page.locator('#left').get_attribute('src')=='frames/B-00-56.jpg'
            assert page.locator('#privacy').is_visible()
        page.set_viewport_size({'width':1440,'height':900})
        click('suiteLink')
        page.wait_for_url('**/index.html#48')
    assert not problems,problems[:3]
    print('Gallery passed',browser.version)
    page.close()
if __name__=='__main__':
    with sync_playwright() as p:
        b=launch(p)
        try:exercise(b)
        finally:b.close()
