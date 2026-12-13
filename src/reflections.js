// Supplement the parallax probes with short reflected rays. Resolve on the
// already lit frame so nearby cups, feet, trim and moving doors participate.
// The sign of the opaque HDR alpha distinguishes metal from a dielectric.
// Transparent surfaces and explicit mirrors keep their normal alpha semantics.
import * as T from 'three'

const fragmentShader = /* glsl */`
uniform sampler2D image,depthBuffer,shallow,medium,deep,broad;
uniform vec2 clipPlanes,extent,pixel;
varying vec2 tex;
float zAt(vec2 p){
  float n=clipPlanes.x,f=clipPlanes.y;
  return n*f / (f-textureLod(depthBuffer,p,0.).r*(f-n));
}
vec3 pointAt(vec2 p){return vec3((2.*p-1.)*extent,1.)*zAt(p);}
vec3 leastSlope(vec3 a,vec3 b){return abs(a.z)<abs(b.z)?a:b;}
vec2 uvAt(vec3 p){return .5+.5*p.xy/(p.z*extent);}
float margin(vec2 uv){return .5-max(abs(uv.x-.5),abs(uv.y-.5));}
vec3 cone(vec2 p,float r){
  vec3 small=textureLod(shallow,p,0.).rgb;
  vec3 mid=textureLod(medium,p,0.).rgb;
  vec3 large=textureLod(deep,p,0.).rgb;
  vec3 wide=textureLod(broad,p,0.).rgb;
  return mix(mix(small,mid,smoothstep(.4,5.,r)),mix(large,wide,smoothstep(13.,37.,r)),smoothstep(5.,15.,r));
}
void main(){
  vec2 uv=(floor(tex/pixel)+.5)*pixel;
  vec4 local=textureLod(image,uv,0.);
  float gloss=local.a;
  float r=abs(gloss);
  gl_FragColor=vec4(0.);
  if(r>.54 || r<.045)return;
  gl_FragColor.a=gloss;
  vec3 c=pointAt(uv);
  if(c.z>6.6 || c.z<.032)return;
  vec2 x=vec2(pixel.x,0.),y=vec2(0.,pixel.y);
  vec3 a=leastSlope(pointAt(uv+x)-c,c-pointAt(uv-x));
  vec3 b=leastSlope(pointAt(uv+y)-c,c-pointAt(uv-y));
  vec3 surface=cross(b,a);
  float mag=length(surface);
  if(mag<.00000001)return;
  vec3 n=surface/mag;
  vec3 view=normalize(c);
  float cosNV=clamp(dot(-view,n),.0,1.);
  vec3 ray=reflect(view,n);
  float fresnel=.042+.938*pow(1.-cosNV,5.);
  float metal=step(gloss,0.);
  float confidence=smoothstep(.04,.25,cosNV)*(1.-smoothstep(.41,.54,r));
  confidence*=1.-smoothstep(4.3,6.6,c.z);
  if(confidence<.015)return;
  float limit=ray.z<-.0001?min(4.,(.03-c.z)/ray.z):4.;
  // The footprint grows in world space. A bounded binary refinement is
  // performed at the first front-to-back crossing of the depth buffer.
  float t0=max(.006,3.3*c.z*pixel.y);
  float eps=.0011+.00165*c.z;
  float t=t0;
  vec2 p=uv;
  bool found=false;
  float previous=t*.35;
  float separation=.0;
  for(int i=0;i<22;i++){
    vec3 q=c+t*ray;
    p=uvAt(q);
    if(t>=limit || margin(p)<.001)return;
    float d=q.z-zAt(p);
    if(d>eps) {
      if(d>.185+.255*t)return;
      for(int k=0;k<5;k++){
        float mid=.5*(previous+t);
        vec3 v=c+mid*ray;
        vec2 u=uvAt(v);
        if(v.z>zAt(u)+eps)t=mid;
        else previous=mid;
      }
      vec3 hit=c+t*ray;
      p=uvAt(hit);
      separation=abs(hit.z-zAt(p));
      found=true;
      break;
    }
    previous=t;
    t=t*1.245+.009;
  }
  if(!found)return;
  confidence*=smoothstep(.002,.079,margin(p))*(1.-smoothstep(2.9,4.,t));
  confidence*=(1.-smoothstep(.006,.037+.012*t,separation));
  confidence*=smoothstep(1.2,6.,length((p-uv)/pixel));
  if(confidence<.002)return;
  // A GGX slope with median magnitude r² deflects the reflected vector by
  // twice that angle. Project its footprint onto the hit plane in pixels.
  // The blur chain itself is wider than one pixel per level. Account for
  // the grazing-angle elongation before sampling that chain.
  float width=r*r*t;
  float footprint=width/(max(.08,c.z+t*ray.z)*extent.y*pixel.y);
  float radius=footprint*mix(1.37,.82,cosNV);
  // A single depth layer can't represent a broad cone passing behind a
  // foreground object. Favor room radiance for long rough dielectric paths.
  float spread=width/.115;
  confidence*=mix(1./(1.+spread*spread),1.,metal);
  // A partially visible cone cannot reliably replace the measured room
  // radiance. Fall back gradually to it near off-screen light sources.
  confidence*=mix(.19,1.,smoothstep(.03,1.,margin(p)/max(.001,radius*pixel.y)));
  vec3 incoming=cone(p,radius);
  // The probe already supplies distant light. Replace part of that broad
  // signal, leaving the diffuse response and direct specular in place.
  vec3 distant=textureLod(deep,uv,0.).rgb;
  vec3 correction=(min(incoming,vec3(5.))-min(distant,vec3(1.4)))*fresnel;
  if(metal>.5)correction=(min(incoming,vec3(5.))*.73-local.rgb)*.54;
  correction=max(correction,-.54*local.rgb);
  gl_FragColor=vec4(correction*confidence,gloss);
}`

// Two small, separable, edge-aware filters. Misses on the same surface
// contribute zero, so each edge fades naturally back to the probes.
const diffusion=/* glsl */`
  uniform sampler2D signalImage,ambientImage;
  uniform ivec2 axis;
  void main(){
    ivec2 p=ivec2(gl_FragCoord.xy),end=textureSize(signalImage,0)-1;
    vec4 center=texelFetch(signalImage,p,0);
    gl_FragColor=center;
    if(abs(center.a)<.044)return;
    float z=texelFetch(ambientImage,p,0).y;
    float falloff=1./(.006+.019*z);
    float weight=1.;
    vec3 total=center.rgb;
    float spread=clamp(abs(center.a)*2.9,.38,1.15);
    for(int i=1;i<=5;i++){
      float d=float(i);
      int offset=max(1,int(round(spread*d)));
      float energy=1.-d*.163;
      for(int k=-1;k<=1;k+=2){
        ivec2 j=clamp(p+axis*(offset*k),ivec2(0),end);
        vec4 sampleValue=texelFetch(signalImage,j,0);
        float delta=(texelFetch(ambientImage,j,0).y-z)*falloff;
        float w=energy*(1.-smoothstep(.042,.154,abs(sampleValue.a-center.a)))/(1.+delta*delta);
        total+=sampleValue.rgb*w;
        weight+=w;
      }
    }
    gl_FragColor=vec4(total/weight,center.a);
  }`
export function reflections(hdr,chain,vs,query,ambientImage){
  const enabled=hdr.depthTexture && !query.has('nossr')
  const dest=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false,stencilBuffer:false,
    minFilter:T.NearestFilter,magFilter:T.NearestFilter})
  const uniforms={image:{value:hdr.texture},depthBuffer:{value:hdr.depthTexture},
    shallow:{value:chain[0].texture},medium:{value:chain[1].texture},deep:{value:chain[2].texture},broad:{value:chain[3].texture},
    clipPlanes:{value:new T.Vector2()},extent:{value:new T.Vector2()},pixel:{value:new T.Vector2()}}
  const program=new T.ShaderMaterial({vertexShader:vs,fragmentShader,uniforms,
    depthTest:false,depthWrite:false,blending:T.NoBlending,toneMapped:false})
  const tmp=dest.clone()
  const filter=new T.ShaderMaterial({vertexShader:vs,fragmentShader:diffusion,
    uniforms:{signalImage:{value:dest.texture},ambientImage,axis:{value:new T.Vector2()}},
    depthTest:false,depthWrite:false,blending:T.NoBlending,toneMapped:false})
  return {uniforms:{glossImage:{value:dest.texture},glossWeight:{value:enabled?.88:0}},
    run(renderer,camera,quad,ortho){
      if(!enabled)return
      dest.setSize(Math.ceil(hdr.width/2),Math.ceil(hdr.height/2))
      uniforms.clipPlanes.value.set(camera.near,camera.far)
      const p=camera.projectionMatrix.elements
      uniforms.extent.value.set(1/p[0],1/p[5])
      uniforms.pixel.value.set(1/hdr.width,1/hdr.height)
      renderer.setRenderTarget(dest)
      quad.material=program
      renderer.render(quad,ortho)
      tmp.setSize(dest.width,dest.height)
      quad.material=filter
      filter.uniforms.signalImage.value=dest.texture
      filter.uniforms.axis.value.set(1,0)
      renderer.setRenderTarget(tmp)
      renderer.render(quad,ortho)
      filter.uniforms.signalImage.value=tmp.texture
      filter.uniforms.axis.value.set(0,1)
      renderer.setRenderTarget(dest)
      renderer.render(quad,ortho)
    }}
}
