"""Optional local camera study. Never copy analysis frames to public/."""
import pycolmap as c, sys, pathlib, numpy as np
p=pathlib.Path('private/calibration');images=p/'video';run=p/sys.argv[1];run.mkdir(exist_ok=True)
start,end=map(float,sys.argv[2:4])
files=sorted(f.name for f in images.glob('*.jpg') if start <= int(f.stem)/4 < end)
db=run/'tracks.db'; out=run/'models';out.mkdir(exist_ok=True)
assert files
r=c.ImageReaderOptions(camera_model='SIMPLE_RADIAL',camera_params='615,640,360,0.005')
e=c.FeatureExtractionOptions(num_threads=6);e.sift.max_num_features=3800;e.sift.peak_threshold=.0038
c.extract_features(database_path=db,image_path=images,image_names=files,camera_mode=c.CameraMode.SINGLE,reader_options=r,extraction_options=e,device=c.Device.cpu)
mo=c.FeatureMatchingOptions(num_threads=6);mo.sift.max_ratio=0.82
c.match_sequential(database_path=db,matching_options=mo,pairing_options=c.SequentialPairingOptions(overlap=10,num_threads=5),device=c.Device.cpu)
op=c.IncrementalPipelineOptions(num_threads=6,random_seed=42,max_num_models=6,min_model_size=7,min_focal_length_ratio=.35,max_focal_length_ratio=.84,max_extra_param=.21,ba_global_frames_ratio=1.18,ba_global_points_ratio=1.18)
op.mapper.init_min_tri_angle=7;op.mapper.init_min_num_inliers=58;op.mapper.abs_pose_min_num_inliers=22;op.mapper.abs_pose_max_error=6
op.ba_global_function_tolerance=1e-5;op.ba_local_function_tolerance=1e-5
s=c.incremental_mapping(database_path=db,image_path=images,output_path=out,options=op)
for k,v in s.items():
 print(k,v.summary(),v.cameras[1],sorted(int(im.name.split('.')[0])/4 for im in v.images.values()))
