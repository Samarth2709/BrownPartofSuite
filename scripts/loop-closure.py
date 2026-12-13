from pathlib import Path
import pycolmap as c
root=Path('private/calibration');database=root/'common'/'tracks.db'
run=root/'loop';run.mkdir(exist_ok=True)
pairs=[]
for a,b,s,t in [(47,56,64,72),(53,61,96,105),(46,52,89,104),(64,71,93,105),(68,80,95,104),(76,82,89,97)]:
 for j in range(a*4,b*4,2):
  for k in range(s*4,t*4,3):
   pairs.append(f'{j:04d}.jpg {k:04d}.jpg')
(run/'pairs.txt').write_text('\n'.join(sorted(set(pairs)))+'\n')
mo=c.FeatureMatchingOptions(num_threads=5);mo.sift.max_ratio=.82
c.match_image_pairs(database,matching_options=mo,pairing_options=c.ImportedPairingOptions(match_list_path=run/'pairs.txt',block_size=256),device=c.Device.cpu)
op=c.IncrementalPipelineOptions(num_threads=5,random_seed=164,max_num_models=2,min_model_size=14,min_focal_length_ratio=.4,max_focal_length_ratio=.6,max_extra_param=.08,ba_global_frames_ratio=1.18,ba_global_points_ratio=1.18)
op.mapper.init_min_tri_angle=9;op.mapper.init_min_num_inliers=110;op.mapper.abs_pose_min_num_inliers=25;op.mapper.abs_pose_max_error=5
op.ba_global_function_tolerance=1e-6;op.ba_local_function_tolerance=1e-6
out=run/'models';out.mkdir(exist_ok=True)
for n,m in c.incremental_mapping(database,root/'video',out,options=op).items():
 print(n,m.summary(),m.cameras[1],sorted(int(im.name.split('.')[0])/4 for im in m.images.values()))
