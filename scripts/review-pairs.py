"""Make matched, local-only contact sheets for independent review."""
import argparse, json
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from capture import code

def render(folder,previous=None,width=688,rows=4):
    root=Path('private')/folder
    output=root/'review'
    output.mkdir(exist_ok=True)
    poses=json.loads((root/'poses.json').read_text())
    labels=['Walkthrough', 'Chrome'] if not previous else ['Walkthrough','Earlier build','Revised build']
    font=ImageFont.truetype('/System/Library/Fonts/Menlo.ttc',14)
    layout=[]
    for start in range(0,len(poses),rows):
        batch=poses[start:start+rows];height=round(width*9/16)
        canvas=Image.new('RGB',(width*len(labels),len(batch)*(height+28)),'#0e0f10')
        draw=ImageDraw.Draw(canvas)
        for k,q in enumerate(batch):
            t=q['t'];key=code(t); base=height*k+28*k
            images=[Path('private/comparison/source')/(key+'.jpg'),root/(key+'.png')]
            if previous:images.insert(1,Path('private')/previous/(key+'.png'))
            for j,(label,path) in enumerate(zip(labels,images)):
                if not path.exists():
                    if previous and j==1:continue
                    raise FileNotFoundError(str(path))
                a=Image.open(path).convert('RGB')
                a.thumbnail((width,height),Image.Resampling.LANCZOS)
                canvas.paste(a,(j*width+(width-a.width)//2,base+28+(height-a.height)//2))
                title=label
                if j==0:title=f"{key.replace('-',':')}     {q['title']}"+'     '+label
                elif j==len(labels)-1:title+=f"    {q['method']}"
                if q.get('reserved') and not j:title+='     ·     Reserved'
                draw.text((j*width+8,base+6),title,font=font,fill='#f9c367' if q.get('reserved') else '#ebeff1')
        name=f"{start//rows+1:02}"+('-revisions' if previous else '')+'.jpg'
        canvas.save(output/name,quality=95)
        layout.append(f"{name}: {', '.join(code(q['t'])+('*' if q.get('reserved') else '')for q in batch)}")
    print('\n'.join(layout))
    (output/'index.txt').write_text('\n'.join(layout)+'\n')
if __name__=='__main__':
    a=argparse.ArgumentParser()
    a.add_argument('folder')
    a.add_argument('--earlier')
    a.add_argument('--width',type=int,default=684)
    a.add_argument('--rows',type=int,default=4)
    v=a.parse_args()
    render(v.folder,v.earlier,v.width,v.rows)
