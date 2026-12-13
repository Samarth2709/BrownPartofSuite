import * as T from 'three'

// Near an open leaf a single centre depth is insufficient. The nearer rim
// of the lamp can see the room even when the other rim sees only the door.
// Equal-area quadrature over the luminous disk, shared by both shader stages
// and the cameras. Nine little cube maps fit in each full-sized cube slot.
export const bands = 3
export const offsets = []
let inside = 0
for (const [n,phase] of [[4,.061],[9,.138],[14,.043]]) {
  const start = Math.sqrt(inside/27)
  const end = Math.sqrt((inside+n)/27)
  const r = (2/3)*(end**3-start**3)/(end**2-start**2)
  for (let k=0;k<n;k++) {
    const angle = 2*Math.PI*(k/n+phase)
    offsets.push([r*Math.cos(angle),r*Math.sin(angle)])
  }
  inside += n
}

// Use the panel's local collision slab to choose sampling density only.
// Shadow depth itself is always rendered from the full moving meshes,
// including the hardware, rails and cloth. No camera or view IDs enter here.
export function nearSweeps(moving, sources) {
  const close = new Set(), candidates = new Map()
  for (const {node} of moving) {
    const hinge = node.parent
    if (!hinge?.userData.door || candidates.has(hinge)) continue
    hinge.traverse(part=>{
      const block=part.userData.blocks?.[0]
      if (block?.h>1 && block.w>.4) candidates.set(hinge,{part,block})
    })
  }
  for (const [hinge,{part,block}] of candidates) {
    const {closed,openAngle} = hinge.userData.door
    const local = hinge.matrixWorld.clone().invert().multiply(part.matrixWorld)
    const box = new T.Box3().setFromCenterAndSize(
      new T.Vector3(block.x,block.y,block.z),new T.Vector3(block.w,block.h,block.d))
    const pose = new T.Matrix4(), rot = hinge.rotation.clone(), p = new T.Vector3()
    for (let step=0;step<=32;step++) {
      rot.y=closed+openAngle*step/32
      pose.compose(hinge.position,new T.Quaternion().setFromEuler(rot),hinge.scale)
        .multiply(local).premultiply(hinge.parent.matrixWorld).invert()
      for(let i=0;i<sources.length;i++){
        const lamp = sources[i]
        if(lamp.axis.y>-.999 || lamp.range<=.55) continue
        if (box.distanceToPoint(p.copy(lamp.p).applyMatrix4(pose)) < 2.62*lamp.r) close.add(i)
      }
    }
  }
  return close
}

export function virtualSources(sources,selected,tile,large) {
  const slots = large+Math.ceil((sources.length-large)/16)
  const first = new Int32Array(sources.length)
  const views=[]
  let cubes=slots
  for(let i=0;i<sources.length;i++){
    const l=sources[i]
    if (!selected.has(i)){
      const k=i-large, small=k>=0, width=small?Math.floor(tile/4):tile
      views.push({p:l.p, range:l.range, size:width, cube:small?large+(k>>4):i,
        u:small?(k&3)*width:0, v:small?((k>>2)&3)*width:0})
      continue
    }
    const width=Math.floor(tile/bands)
    first[i]=cubes
    const start=views.length
    for(let j=0;j<offsets.length;j++){
      const [x,z]=offsets[j], sub=j%(bands*bands)
      views.push({p:l.p.clone().add(new T.Vector3(x*l.r,0,z*l.r)),range:l.range+l.r,
        size:width,cube:cubes+Math.floor(j/(bands*bands)),u:sub%bands*width,v:Math.floor(sub/bands)*width,
        master:start+j-sub,group:sub===0 ? {p:l.p,r:l.r,offset:j} : null})
    }
    cubes+=Math.ceil(offsets.length/(bands*bands))
  }
  return {cubes,views,first}
}

const diskArray=/* glsl */`
const vec2 emitDisk[${offsets.length}] = vec2[${offsets.length}](
  ${offsets.map(([x,y])=>'vec2('+x.toFixed(8)+','+y.toFixed(8)+')').join(',\n  ')}
);
`

export const areaFunctions=/* glsl */`
${diskArray}
float areaVisibility(int base,vec3 d,vec3 n,float emitter,bool doorsOnly) {
  float lit=0.;
  float size=floor(hTile.z/${bands}.);
  float px=2.*hTile.w/size;
  for(int j=0;j<${offsets.length};j++){
    vec2 delta=emitDisk[j]*emitter;
    vec3 ray=d-vec3(delta.x,0.,delta.y);
    int f;
    vec3 q,m;
    cubeBasis(ray,n,f,q,m);
    int sub=j%9;
    float face=float(6*(base+j/9)+f);
    vec2 tile=vec2(mod(face,hTile.x),floor(face/hTile.x));
    vec2 origin=tile*hTile.z+vec2(sub%3,sub/3)*size;
    vec2 center=(q.xy/q.z)/px+.5*size;
    float plane=dot(m,q);
    float bias=.00135*q.z+.0014;
    #ifdef H_SURFACE
      // Static surfaces already carry a prefiltered area-light mask.
      vec2 loc=floor(center)+.5;
      vec2 depths=texelFetch(hDepth,ivec2(origin+loc),0).rg;
      float z=doorsOnly?depths.g:depths.r;
      vec2 uv=(loc-.5*size)*px;
      float slope=dot(m,vec3(uv,1.));
      float ref=plane/min(-.0001,slope);
      lit+=slope>=-.0001 || z>=ref-bias || z<=0. ? 1.:0.;
    #else
      // A moving leaf can fill the screen and has no prefiltered mask.
      // Interpolate comparisons, evaluating the local receiver plane at
      // each texel so a grazing surface does not shadow its neighbours.
      vec2 corner=floor(center-.5)+.5;
      vec2 t=center-corner;
      for(int k=0;k<4;k++){
        vec2 off=vec2(k&1,k>>1);
        vec2 loc=corner+off;
        vec2 weight=mix(1.-t,t,off);
        float z=texelFetch(hDepth,ivec2(origin+loc),0).r;
        vec2 uv=(loc-.5*size)*px;
        float slope=dot(m,vec3(uv,1.));
        float ref=plane/min(-.0001,slope);
        lit+=slope>=-.0001 || z>=ref-bias || z<=0. ? weight.x*weight.y:0.;
      }
    #endif
  }
  return lit*(1./${offsets.length}.);
}
`

// Submit nine adjacent depth views per draw while a door moves. Each
// instance has its own eye position, perspective divide and frustum.
// The clip test is important when a panel straddles two faces. In a
// shared viewport hardware clipping alone would spill onto the next tile.
export function movingGrid(mobile,sources,selected,depth) {
  if (!selected.size) return null
  const margin=Math.max(...[...selected].map(i=>sources[i].r))
  const grid=new T.Scene()
  grid.matrixWorldAutoUpdate=false
  const multi=depth.clone()
  multi.uniforms={offset:{value:0},radius:{value:0}}
  multi.vertexShader=/* glsl */`
    ${diskArray}
    uniform int offset;
    uniform float radius;
    varying vec3 localClip;
    void main(){
      int k=gl_InstanceID;
      vec2 shift=emitDisk[k+offset]*radius;
      vec4 p=modelViewMatrix*vec4(position,1.);
      p.xyz-=mat3(viewMatrix)*vec3(shift.x,0.,shift.y);
      vec4 q=projectionMatrix*p;
      localClip=q.xyw;
      vec2 cell=vec2(k%${bands},k/${bands});
      q.xy=(q.xy+(2.*cell-${bands-1}.)*q.w)/${bands}.;
      gl_Position=q;
    }`
  multi.fragmentShader=/* glsl */`
    varying vec3 localClip;
    void main(){
      if(any(greaterThanEqual(abs(localClip.xy),vec2(localClip.z))))discard;
      gl_FragColor=vec4(localClip.zz,0.,1.);
    }`
  for(const {mesh} of mobile){
    const g=new T.InstancedBufferGeometry()
    g.setAttribute('position',mesh.geometry.attributes.position)
    if(mesh.geometry.index)g.setIndex(mesh.geometry.index)
    g.instanceCount=bands*bands
    if(!mesh.geometry.boundingSphere)mesh.geometry.computeBoundingSphere()
    g.boundingSphere=mesh.geometry.boundingSphere.clone()
    g.boundingSphere.radius+=margin
    const o=new T.Mesh(g,multi)
    o.matrixAutoUpdate=o.matrixWorldAutoUpdate=false
    o.matrixWorld=mesh.matrixWorld
    grid.add(o)
  }
  return {
    scene:grid,
    set(group){
      multi.uniforms.offset.value=group.offset
      multi.uniforms.radius.value=group.r
      multi.uniformsNeedUpdate=true
    },
    dispose(){
      for(const o of grid.children)o.geometry.dispose()
      multi.dispose()
    }
  }
}
