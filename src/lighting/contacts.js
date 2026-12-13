import * as T from 'three'

// The rigid fittings keep their own mask in hinge space. The facing wall,
// stop and frame occupy different parts of the hemisphere along the swing.
// Keep both terms independent of exposure and of the door's effect on GI.
export function leafContacts(meta,read,hinges){
  if(!meta)return null
  const {ids,resolution:w,angles}=meta
  const h=w*9/4,depth=ids.length*4
  if(w%12!==0||w<12||angles.length!==9||angles[0]!==0||angles[8]!==1||
     angles.some((a,i)=>!Number.isFinite(a)||i>0&&angles[i-1]>=a))throw Error('Invalid leaf visibility layout')
  const atlas=new T.DataArrayTexture(read(w*h*depth),w,h,depth)
  atlas.format=T.RedFormat
  atlas.minFilter=atlas.magFilter=T.LinearFilter
  atlas.name='Door contact · hardware and angular room visibility'
  atlas.needsUpdate=true
  const entries=ids.map((id,index)=>{
    const hinge=hinges.find(n=>n.userData.door?.id===id)
    if(!hinge?.userData.leaf)throw Error('No rigid panel for '+id)
    const {x,z,w,h,half,bottom}=hinge.userData.leaf
    const pose=new T.Vector4(index*4,0,1,0)
    const uniforms={
      hContactField:{value:atlas},hLeafPose:{value:pose},
      hLeafSpan:{value:new T.Vector4(x,bottom,1/w,1/h)},
      hLeafPlane:{value:new T.Vector2(z,half)}
    }
    return {hinge,pose,uniforms}
  })
  const lookup=new Map(entries.map(e=>[e.hinge,e.uniforms]))
  function update(){
    for(const {hinge,pose} of entries){
      const {closed,openAngle}=hinge.userData.door
      const t=T.MathUtils.clamp((hinge.rotation.y-closed)/openAngle,0,1)
      let i=0
      while(i<7&&t>angles[i+1])i++
      pose.y=i;pose.z=i+1;pose.w=(t-angles[i])/(angles[i+1]-angles[i])
    }
  }
  update()
  return {lookup,update,dispose(){atlas.dispose()}}
}

export const leafFunctions=/* glsl */`
#ifdef H_LEAF_CONTACT
  varying vec3 hHinge;
  uniform highp sampler2DArray hContactField;
  uniform vec4 hLeafSpan,hLeafPose;
  uniform vec2 hLeafPlane;
  float hAngle(float tile,vec2 st,float layer){
    vec2 offset=vec2(mod(tile,3.),floor(tile/3.));
    return texture(hContactField,vec3((offset+st)/3.,layer+1.)).r;
  }
  vec2 hLeafVisibility(){
    vec2 st=(hHinge.xy-hLeafSpan.xy)*hLeafSpan.zw+vec2(.5,0.);
    float z=hHinge.z-hLeafPlane.x;
    float layer=hLeafPose.x+2.*step(0.,z);
    vec2 edge=1.501/vec2(textureSize(hContactField,0).xy);
    vec2 uv=clamp(st,edge,1.-edge);
    float room=mix(hAngle(hLeafPose.y,uv,layer),hAngle(hLeafPose.z,uv,layer),hLeafPose.w);
    // Hardware itself has its own depth. Only the painted or veneered
    // skin should receive an imprint of the hardware bolted to it.
    float plane=1.-smoothstep(.00002,.000105,abs(abs(z)-hLeafPlane.y));
    float fixtures=mix(1.,texture(hContactField,vec3(st,layer)).r,plane);
    float frame=mix(room,1.,smoothstep(.024,.118,abs(z)));
    return vec2(frame,fixtures);
  }
#endif
`
