// Small-scale obscurance, evaluated after the opaque and mirrored passes.
// This fills the gap between 2–5 cm texels and millimetre-scale object contact.
// It also grounds the moving chairs' occupants and the otherwise unbaked cat.
import * as T from 'three'

const depth=/* glsl */`
uniform sampler2D zImage;
uniform vec2 clipPlanes;
float eyeDepth(vec2 p){
  float n=clipPlanes.x,f=clipPlanes.y;
  return n*f / (f-texture2D(zImage,p).x*(f-n));
}
`

export const resolve=/* glsl */`
${depth}
uniform sampler2D ambientImage;
uniform float contactWeight;
uniform sampler2D glossImage;
uniform float glossWeight;
vec3 recovery(vec2 p,float material,vec3 base){
  if(contactWeight<.001)return base;
  vec3 correction=vec3(0.);
  float z=eyeDepth(p);
  vec2 dims=vec2(textureSize(ambientImage,0));
  vec2 pixel=p*dims-.5;
  ivec2 a=ivec2(floor(pixel));
  vec2 f=fract(pixel);
  float amount=.0,weight=.0001;
  // Depth-aware reconstruction preserves the silhouette of the nearest object.
  for(int i=0;i<4;i++){
    ivec2 corner=ivec2(i&1,i>>1);
    vec2 sampleAO=texelFetch(ambientImage,clamp(a+corner,ivec2(0),ivec2(dims)-1),0).rg;
    float d=abs(sampleAO.y-z)/(.008+z*.005);
    vec2 k=mix(1.-f,f,vec2(corner))+.20;
    float w=k.x*k.y/(1.+d*d);
    amount+=w*sampleAO.x;
    weight+=w;
    if(glossWeight>.001 && abs(material)<.54){
      vec4 delta=texelFetch(glossImage,clamp(a+corner,ivec2(0),ivec2(dims)-1),0);
      float roughMatch=1.-smoothstep(.055,.155,abs(delta.a-material));
      correction+=w*roughMatch*delta.rgb;
    }
  }
  return max(vec3(0.),base+glossWeight*correction/weight)*max(.37,1.-contactWeight*amount/weight);
}
`

export function contacts(renderer,hdr,vs,query){
  const enabled=!query.has('noao')&&!query.has('raw')
  const dest=new T.WebGLRenderTarget(1,1,{format:T.RGFormat,type:T.HalfFloatType,
    minFilter:T.NearestFilter,magFilter:T.NearestFilter,depthBuffer:false,stencilBuffer:false})
  const smooth=dest.clone()
  const depthTexture=enabled?new T.DepthTexture(1,1,T.UnsignedIntType):null
  if(enabled)hdr.depthTexture=depthTexture
  const shared={zImage:{value:depthTexture},clipPlanes:{value:new T.Vector2()}}
  const uniforms={...shared,ambientImage:{value:smooth.texture},contactWeight:{value:enabled?.83:0}}
  const params={...shared,extent:{value:new T.Vector2()},stepSize:{value:new T.Vector2()}}
  const program=new T.ShaderMaterial({
    vertexShader:vs,uniforms:params,depthWrite:false,depthTest:false,blending:T.NoBlending,toneMapped:false,
    fragmentShader:/* glsl */`
    ${depth}
    uniform vec2 extent,stepSize;
    varying vec2 tex;
    vec3 positionAt(vec2 p){
      return vec3((p*2.-1.)*extent,-1.)*eyeDepth(p);
    }
    vec3 shorter(vec3 a, vec3 b){
      return abs(a.z)<abs(b.z)?a:b;
    }
    void main(){
      vec2 uv=(floor(tex/stepSize)+.5)*stepSize;
      vec3 c=positionAt(uv);
      float z=-c.z;
      if(z>13.5){gl_FragColor=vec4(0.,z,0.,1.);return;}
      vec2 e=vec2(stepSize.x,0.);
      vec2 v=vec2(0.,stepSize.y);
      // One-sided differentials avoid extracting normals across foreground edges.
      vec3 a=shorter(positionAt(uv+e)-c,c-positionAt(uv-e));
      vec3 b=shorter(positionAt(uv+v)-c,c-positionAt(uv-v));
      vec3 normal=normalize(cross(a,b));
      const float radius=.26;
      float s=clamp(radius/(2.*z*extent.y*stepSize.y),5.,95.);
      float seed=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
      vec2 dir=vec2(cos(6.283185*seed),sin(6.283185*seed));
      mat2 turn=mat2(-.73737,.67549,-.67549,-.73737);
      float sum=.0;
      for(int i=0;i<16;i++){
        float radial=(float(i)+.58+seed*.4)/16.;
        vec2 offset=dir*max(1.6,s*radial*radial);
        vec2 q=uv+round(offset)*stepSize;
        vec3 delta=positionAt(q)-c;
        float d2=dot(delta,delta)+.000005;
        float k=max(0.,dot(normal,delta)*inversesqrt(d2)-.052);
        float range=max(.0,1.-d2/(radius*radius));
        sum+=k*range*range;
        dir=turn*dir;
      }
      gl_FragColor=vec4(sum*.132,z,0.,1.);
    }`
  })
  const denoise=new T.ShaderMaterial({
    vertexShader:vs,depthTest:false,depthWrite:false,blending:T.NoBlending,toneMapped:false,
    uniforms:{src:{value:dest.texture}},
    fragmentShader:`
      uniform sampler2D src;
      void main(){
        ivec2 p=ivec2(gl_FragCoord.xy),end=textureSize(src,0)-1;
        vec2 mid=texelFetch(src,p,0).rg;
        vec2 total=vec2(.0);
        float k=1./(.011+.006*mid.y);
        for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
          vec2 q=texelFetch(src,clamp(p+ivec2(i,j),ivec2(0),end),0).rg;
          float dz=k*(q.y-mid.y);
          float w=1./(1.+dz*dz+.35*float(i*i+j*j));
          total+=w*vec2(q.x,1.);
        }
        gl_FragColor=vec4(total.x/total.y,mid.y,0.,1.);
      }`
  })
  return {uniforms,run(camera,quad,ortho){
    if(!enabled)return
    dest.setSize(Math.ceil(hdr.width/2),Math.ceil(hdr.height/2))
    shared.clipPlanes.value.set(camera.near,camera.far)
    const m=camera.projectionMatrix.elements
    params.extent.value.set(1/m[0],1/m[5])
    params.stepSize.value.set(1/hdr.width,1/hdr.height)
    quad.material=program
    renderer.setRenderTarget(dest)
    renderer.render(quad,ortho)
    smooth.setSize(dest.width,dest.height)
    quad.material=denoise
    renderer.setRenderTarget(smooth)
    renderer.render(quad,ortho)
  }}
}
