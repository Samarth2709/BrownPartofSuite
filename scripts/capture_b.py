"""Compare upright H206B frames from the private local video with Chrome."""
from capture import launch,load,describe,shot,code,Path,Image,ImageDraw,ImageFont,sync_playwright
import argparse,json

def pairs(out,shots,width=270,n=3):
    reference={r['t']:r for r in json.load(open('private/B/space/poses.json'))}
    h=round(width*16/9)
    review=out/'pairs'
    review.mkdir(exist_ok=True)
    f=ImageFont.truetype('/System/Library/Fonts/Menlo.ttc',12)
    for start in range(0,len(shots),n):
        poses=shots[start:start+n]
        sh=Image.new('RGB',((width*2+14)*len(poses),h+40),'#111619')
        draw=ImageDraw.Draw(sh)
        for j,q in enumerate(poses):
            r=reference[q['t']]
            name='B-'+code(q['t'])
            x=(width*2+14)*j
            for k,path in enumerate([r['source'],out/(name+'.png')]):
                with Image.open(path) as img:
                    sh.paste(img.convert('RGB').resize((width,h),Image.Resampling.LANCZOS),(x+width*k,20))
                draw.text((x+width*k+3,2),['H206B  filmed','Chrome  rendered'][k],fill='white',font=f)
            draw.text((x+3,h+22),name+'  '+q['title']+'   '+str(r['pts'])+' s',fill='white',font=f)
        sh.save(review/f'{1+start//n:02}.jpg',quality=94)

if __name__ == '__main__':
    a=argparse.ArgumentParser()
    a.add_argument('out');a.add_argument('times',type=float,nargs='*')
    a.add_argument('--width',type=int,default=540);a.add_argument('--bounce',action='store_true')
    a.add_argument('--query',default='');a.add_argument('--skip-reserved',action='store_true');a.add_argument('--sheets',action='store_true')
    v=a.parse_args()
    out=Path('private')/v.out;out.mkdir(parents=True,exist_ok=True)
    if v.sheets:
        pairs(out,json.load(open(out/'poses.json')))
        raise SystemExit
    with sync_playwright() as p:
        browser=launch(p)
        try:
            pg=load(browser,'?inspect&view=B26&'+v.query,v.width,round(v.width*16/9))
            stats={'chrome':browser.version,**describe(pg)}
            print(str(stats)[:600],flush=True)
            poses=[q for q in pg.evaluate('h206.posesB') if (not v.times or q['t'] in v.times) and not (v.skip_reserved and q.get('reserved'))]
            assert poses and (not v.times or set(v.times)==set(q['t'] for q in poses))
            (out/'poses.json').write_text(json.dumps(poses,indent=2))
            draws={}
            for q in poses:
                t=q['t'];name='B-'+code(t)
                d=pg.evaluate("""t=>{const s=h206;s.pose('B'+t)
                 if(s.state.selected!=='B'+t||s.cam.fov!==95.07834)throw Error('Uncalibrated camera')
                 return {...s.drawInfo,lit:s.sensors.levels()}}""",t)
                draws[name]=d
                shot(out/(name+'.png'),pg)
                if v.bounce:
                    pg.evaluate('h206.setIndirect(false)')
                    shot(out/(name+'-direct.png'),pg)
                    pg.evaluate('h206.setIndirect(true)')
                print(t,end=' ',flush=True)
            print()
            (out/'stats.json').write_text(json.dumps({**stats,'draws':draws},indent=2))
        finally:
            browser.close()
    pairs(out,poses)
