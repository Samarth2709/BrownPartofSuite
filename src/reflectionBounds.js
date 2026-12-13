import {Matrix4,Triangle,Vector3,Vector4} from 'three'

// Beyond this slope the rolled edge is better represented by its curved
// local probe than by an extrapolation of the flat mirror. Use the same
// limit in the shader and in the conservative texture footprint below.
export const steelCosine=.996
const maxSlope=Math.sqrt(1-steelCosine*steelCosine)

// The second Reflector needs the first eye's pose and lens *before* Three
// replaces the depth row with its clip plane. The camera's up property does
// not include roll, so take both axes from the world transform.
const aim=new Vector3()
export function reflectedEye(eye,{dir,dot},out){
  const p=out.position.setFromMatrixPosition(eye.matrixWorld)
  p.addScaledVector(dir,2*(dot-dir.dot(p)))
  out.up.setFromMatrixColumn(eye.matrixWorld,1).normalize().reflect(dir)
  out.lookAt(aim.setFromMatrixColumn(eye.matrixWorld,2).normalize().reflect(dir).negate().add(p))
  out.updateMatrixWorld()
  out.near=eye.near;out.far=eye.far
  out.layers.mask=eye.layers.mask
  const m=out.projectionMatrix.copy(eye.projectionMatrix).elements
  m[8]*=-1;m[12]*=-1
  out.projectionMatrixInverse.copy(out.projectionMatrix).invert()
}

// Planar reflection in camera space reverses x and preserves y. Work with
// homogeneous coordinates until after clipping, including when an eye is
// almost touching the window. Keep the texture and sampling matrix fixed.
const matrix=new Matrix4()
const corners=Array.from({length:8},()=>new Vector4())
const edges=[[0,1],[0,2],[0,4],[3,1],[3,2],[3,7],[5,1],[5,4],[5,7],[6,2],[6,4],[6,7]]
const near=.0001

// A rolled mirror doesn't fill its rectangular viewport. Project the opposite
// glass onto the first pane in its own coordinates to reject the empty corners.
const quad=Array.from({length:4},()=>new Vector3()),triangle=new Triangle()
export function throughAperture(eye,pane,other){
  matrix.copy(pane.matrixWorld).invert()
  const local=aim.copy(eye).applyMatrix4(matrix)
  matrix.multiply(other.matrixWorld)
  const {min,max}=other.geometry.boundingBox
  for(let i=0;i<4;i++){
    const q=quad[i].set(i&1?max.x:min.x,i&2?max.y:min.y,0).applyMatrix4(matrix)
    if(q.z<=0)return true // crossing planes need conservative treatment
    q.lerp(local,q.z/(q.z-local.z))
    q.z=0
  }
  const box=pane.geometry.boundingBox
  return box.intersectsTriangle(triangle.set(quad[0],quad[1],quad[3]))||
         box.intersectsTriangle(triangle.set(quad[0],quad[3],quad[2]))
}

export function setAperture(target,panes,vp,kind,visible){
  const {width:w,height:h}=target
  let left=w,right=0,bottom=h,top=0
  function include(x,y,d){
    const u=.5*w*(1.-x/d),v=.5*h*(1.+y/d)
    left=Math.min(left,u);right=Math.max(right,u)
    bottom=Math.min(bottom,v);top=Math.max(top,v)
  }
  for(const p of panes){
    if(visible&&!visible.get(p))continue
    if(!p.geometry.boundingBox)p.geometry.computeBoundingBox()
    const {min:a,max:b}=p.geometry.boundingBox
    matrix.multiplyMatrices(vp,p.matrixWorld)
    let front=0
    for(let i=0;i<8;i++){
      const q=corners[i].set(i&1?b.x:a.x,i&2?b.y:a.y,i&4?b.z:a.z,1).applyMatrix4(matrix)
      if(q.w>near){include(q.x,q.y,q.w);front++}
    }
    if(front && front<8)for(const [i,j] of edges){
      const a=corners[i],b=corners[j]
      if((a.w>near)===(b.w>near))continue
      const t=(near-a.w)/(b.w-a.w)
      include(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t,near)
    }
  }
  // Reject a projected pane outside the view before expanding the sampling
  // footprint. Otherwise even a completely hidden pane draws a strip along
  // the closest edge of the target.
  if(left>=right||bottom>=top||left>=w||right<=0||bottom>=h||top<=0)return false
  // Rolled steel combines shifted mip samples along its brushed grain.
  // Leave room for the largest normal offset, tap and mip footprint.
  const steel=kind==='brushed',margin=kind==='window'?22:kind==='lacquer'?25:6
  // Level four trilinear reads can reach 24 source texels away. The
  // longest vertical offset is three taps of (.025+.018) texture units.
  const dx=steel?Math.ceil(.59*maxSlope*w)+25:margin
  const dy=steel?Math.ceil((maxSlope+3*.043)*h)+25:margin
  const x=Math.max(0,Math.floor(left)-dx),y=Math.max(0,Math.floor(bottom)-dy)
  const r=Math.min(w,Math.ceil(right)+dx),t=Math.min(h,Math.ceil(top)+dy)
  target.viewport.set(x,y,r-x,t-y)
  target.scissor.copy(target.viewport)
  target.scissorTest=true
  return true
}

// Called on the virtual camera after Reflector has computed the full planar
// texture transform. Its oblique clip plane (row 3) must stay exactly intact.
export function fitAperture(camera,target){
  const {x,y,z:w,w:h}=target.viewport
  const ax=target.width/w,ay=target.height/h
  const bx=(target.width-2*x-w)/w,by=(target.height-2*y-h)/h
  const m=camera.projectionMatrix.elements
  for(let i=0;i<16;i+=4){
    m[i]=ax*m[i]+bx*m[i+3]
    m[i+1]=ay*m[i+1]+by*m[i+3]
  }
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
}
