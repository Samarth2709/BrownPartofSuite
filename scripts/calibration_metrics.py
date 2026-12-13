from pathlib import Path
import numpy as np
from PIL import Image
import sys
folder=Path('private')/sys.argv[1]
def summary(im):
 x=im.mean(axis=-1)
 return ' / '.join([' '.join('%3d'%val for val in row)for row in [np.percentile(x,[2,25,50,75,98]),im.mean(axis=(0,1))]])
for p in sorted(folder.glob('*.png')):
 r=Path('private/study/ref')/(p.stem+'.jpg')
 if 'direct' not in p.stem and r.exists() and not p.stem=='00-00':
  a,b=[np.array(Image.open(x).convert('RGB').resize((240,135)),dtype=float)for x in [r,p]]
  print(p.stem,summary(a),' | ',summary(b), ' MAE %3d'%np.mean(np.abs(a-b)))
