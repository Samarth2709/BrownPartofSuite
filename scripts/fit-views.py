"""Recover the early camera estimates from the structure-from-motion runs.

The final survey in src/poses.json also contains hand-fitted landmarks, later
calibrations and door angles. Keep these first estimates alongside the solves.
"""
from pathlib import Path
import numpy as np, json
from scipy.spatial.transform import Rotation
from scipy.optimize import least_squares
p=Path('private/calibration'); views=[]
def levels(run,id,t):
 d=np.load(p/run/f'align{id}.npz');i=np.argmin(abs(d['names']-t))
 rot=Rotation.from_matrix(d['R'][i].T@np.diag([1,-1,-1])).as_euler('YXZ',degrees=True)
 return d['cams'][i],rot
def proj(cam,pts,width=960):
 xyz=np.asarray(pts)-cam[:3];R=Rotation.from_euler('YXZ',cam[3:],degrees=True)
 cp=R.inv().apply(xyz)
 return cp[:,:2]/(-cp[:,2:])*[592.64*width/1280,-592.64*width/1280]+[width/2,width*9/32]
def fit(init,pts,w=[30,30,30,2,2,2]):
 def res(v):
  ref=np.asarray(pts)[:,3:];data=np.asarray(pts)[:,:3]
  return np.r_[(proj(v,data)-ref).ravel(),(v-init)*w]
 v=least_squares(res,init,loss='soft_l1',f_scale=12).x
 print('fit',np.round(v,3),'median px',round(float(np.median(np.abs(res(v)[:-6]))),1));return v
def add(t,label,v,opened=[],method='manual'):
 rec={'t':t,'title':label,'position':np.round(v[:3],4).tolist(),'angles':np.round(v[3:],3).tolist(),'open':opened,'method':method}
 if t in [32,103,122,176,205]:rec['reserved']=True
 views.append(rec)
def pose(t,run,id,xyz):return np.r_[xyz,levels(run,id,t)[1]]
def steps(t,title,h,x0,x1,z0,sign,init,obs):
 pts=[]
 for i,(x,y,r,s) in enumerate(obs):
  pts.extend([[x0,h-.20*i,z0+.25*i*sign,x,y],[x1,h-.20*i,z0+.25*i*sign,r,s]])
 add(t,title,fit(init,pts,[40,40,40,2,2,2]),method='stair edges')
add(4,'Entrance',fit([5.85,-1.27,-.77,168,-11,0],
 [[5.99,-1.344,.062,532,235],[5.99,-1.246,.065,527,181],[6.397,-1.853,.015,361,451],[6.46,-1.4,.062,330,257],[5.52,-1.4,.062,794,257],[5.79,-1.51,.071,659,313],[6.18,-1.54,.071,433,326]]),method='door hardware')
add(8,'Entry shoe rack',[6.00,-1.36,.745,119,-6,0])
add(18,'Utility closet',pose(18,'stairs',2,[7.75,-1.33,.47]),['sprinkler'])
steps(24,'Entrance stairs',-1.4,8.36,7.37,4.47,-1,[7.89,-1.27,2.5,178,-17,0],[(346,181,563,174),(335,233,580,221),(322,300,599,283),(308,386,623,367),(287,500,651,478)])
add(28,'Red service pipe',[7.71,.13,4.66,151,52,-7])
add(32,'East hall',pose(32,'stairs',4,[8.95,.14,4.73]))
steps(41,'Common landing',0,6.22,7.21,2.72,1,[6.68,.40,4.16,-8,-20,0],[(425,228,702,218),(403,292,726,288),(379,384,760,381),(348,514,803,520)])
add(45,'Washroom door',pose(45,'stairs',3,[7.14,1.58,2.40]))
for t,title in [(48,'Courtyard sightline'),(49,'Lounge threshold'),(53,'Living area'),(56,'Blue sectional'),(59,'TV and console'),(68.5,'Kitchen wall'),(72,'Open shelving'),(73.5,'Sink and appliances'),(77,'Kitchen return'),(81,'Windowsill'),(93,'Radiator cover'),(98,'Looking back'),(103,'Bathroom approach')]:
 c,r=levels('loop',0,t)
 add(t,title,np.r_[np.array([3.66,1.513,2.446])+c*.575,r],method='bundle adjustment')
add(88,'Courtyard',[-.096,1.613,2.267,71.416,3.609,-.843])
add(109,'Bathroom threshold',[7.62,1.48,2.07,-23,-9,2],['PL'])
add(114,'Two sinks',pose(114,'bath',0,[7.835,1.47,1.14]),['PL'])
add(116,'Shower niche',pose(116,'bath',0,[6.96,1.49,1.04]),['PL'])
add(118,'Shower floor',[6.86,1.49,.95,28,-56,-5],['PL'])
add(122,'Water closet',[8.59,1.42,.94,-36,-33,4],['PL','WC'])
add(144,'Back down to common',fit([7.82,2.84,4.72,1,-38,0],[[7.42,2.04,1.60,457,164],[8.29,2.04,1.60,570,164],[7.42,.01,1.60,468,389],[8.29,.01,1.60,557,389],[7.37,0,2.72,443,497],[8.36,0,2.72,590,497]]),method='door and stair edges')
add(147,'Red landing',pose(147,'up',4,[8.97,2.91,4.66]))
for t,title in [(160,'Bedroom and desk'),(166.5,'Bed and rug')]:
 c,r=levels('bed',0,t);add(t,title,np.r_[np.array([11.2,2.86,3.70])+c*.101,r],['D'],'bundle adjustment')
add(176,'Second bedroom',pose(176,'bed',1,[10.01,2.94,2.10]),['C'])
steps(184,'Top landing',2.8,6.22,7.21,2.72,1,[6.72,3.33,3.73,1,-13,0],[(285,366,677,357),(242,501,724,494)])
add(192,'H206F',[5.31,4.34,3.26,107,-18,4])
add(194,'Linen shelves',[5.47,4.30,3.37,179,-8,-1],['linen'])
add(196,'Storage',pose(196,'up',2,[5.83,4.19,1.72]),['storage'])
add(205,'Last stair view',[6.76,4.32,2.70,202,-49,-7])
views.sort(key=lambda v:v['t'])
output=p/'initial-poses.json'
output.write_text('[\n'+',\n'.join('  '+json.dumps(v,ensure_ascii=False) for v in views)+'\n]\n')
print('First-pass views',len(views),output)
