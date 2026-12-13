import * as T from 'three'

// One elevation strip per azimuth layer. Each strip holds an XZ grid of
// pre-integrated upper hemispheres, sampled from the actual tabletop or
// floor. A texture fetch interpolates in space. Four fetches interpolate
// in direction too, including across the azimuth seam.
export function glossFields(descriptions, bytes) {
  return descriptions.map(([x,y,z,dx,dz,nx,nz,na])=>{
    const width=nx*(na/4+1)
    const pixels=bytes(width*nz*na*4)
    const tex=new T.DataArrayTexture(pixels,width,nz,na)
    tex.minFilter=tex.magFilter=T.LinearFilter
    tex.needsUpdate=true
    return {
      hCoating:{value:tex},
      hSpan:{value:new T.Vector4(x,z,1/dx,1/dz)},
      hPlane:{value:y}
    }
  })
}

export const glossFunctions=/* glsl */`
#ifdef H_GLOSS
  uniform highp sampler2DArray hCoating;
  uniform vec4 hSpan;
  uniform float hPlane;
  uniform float hClearFinish;
  vec3 hSampleCoating(vec2 p,float k){
    vec3 b=textureLod(hCoating,vec3(p,k),0.).rgb;
    return 16.*b*b;
  }
  vec3 hGloss(vec3 pos,vec3 r){
    vec3 dim=vec3(textureSize(hCoating,0));
    float rows=dim.z*.25+1.;
    vec2 size=vec2(dim.x/rows,dim.y);
    vec2 cell=clamp((pos.xz-hSpan.xy)*hSpan.zw,vec2(.5),size-.5);
    float theta=asin(clamp(r.y,0.,1.))*.6366197724*(rows-1.);
    float phi=fract(atan(r.z,r.x+.0000001)*.1591549431)*dim.z;
    float k=floor(phi),next=k+1.>=dim.z?0.:k+1.;
    float row=min(floor(theta),rows-2.);
    vec2 a=vec2((cell.x+row*size.x)/dim.x,cell.y/dim.y);
    vec2 b=a+vec2(1./rows,0.);
    return mix(mix(hSampleCoating(a,k),hSampleCoating(a,next),phi-k),
               mix(hSampleCoating(b,k),hSampleCoating(b,next),phi-k),theta-row);
  }
#endif
`
