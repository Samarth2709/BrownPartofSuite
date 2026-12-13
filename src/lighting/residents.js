import * as T from 'three'

// One small atlas for the animated silhouettes. In each column the first row
// looks up at the underside, the other rows look down from two local sources.
// We reproject the scene onto the same support plane in the receiver shader.
// A fragment can lie above or below that plane, e.g. on the duvet or chair.
const slots=[
  ['Grey and white shorthair',.776,.43],
  ['Reader at the north chair',1.62,1.42]
]
const tile=256
const vertexShader=/* glsl */`
  #include <common>
  #include <skinning_pars_vertex>
  uniform vec4 base;
  uniform vec3 lamp;
  uniform vec2 slot;
  varying vec2 coord;
  varying float elevation;
  void main(){
    #include <skinbase_vertex>
    #include <begin_vertex>
    #include <skinning_vertex>
    vec3 d=(modelMatrix*vec4(transformed,1.)).xyz-base.xyz;
    elevation=d.y;
    vec3 l=lamp-base.xyz;
    float depth=clamp(d.y,-.06,1.7);
    if(slot.y<.5){
      coord=.5+d.xz/base.w;
      depth=depth-.88;
    }else{
      coord=.5+(d.xz*l.y-l.xz*d.y)/(max(.15,l.y-d.y)*2.48*base.w);
      depth=.88-depth;
    }
    gl_Position=vec4((slot+coord)/vec2(1.,1.5)-1.,depth,1.);
  }
`
const fragmentShader=/* glsl */`
  varying vec2 coord;
  varying float elevation;
  void main(){
    if(any(lessThan(coord,vec2(0.)))||any(greaterThan(coord,vec2(1.))))discard;
    float h=max(elevation,0.);
    gl_FragColor=vec4(h+.07,exp(-36.*h),exp(-8.4*h),1.);
  }
`
function projectCaster(parent,mesh,material){
  const proxy=mesh.isSkinnedMesh?new T.SkinnedMesh(mesh.geometry,material):new T.Mesh(mesh.geometry,material)
  if(mesh.isSkinnedMesh){
    proxy.skeleton=mesh.skeleton
    proxy.bindMatrix=mesh.bindMatrix
    proxy.bindMatrixInverse=mesh.bindMatrixInverse
  }
  proxy.matrixWorld=mesh.matrixWorld
  proxy.matrixAutoUpdate=false
  proxy.matrixWorldAutoUpdate=false
  proxy.frustumCulled=false
  parent.add(proxy)
}

export function residentShadows(renderer,life,sources,camera) {
  if(!life)return null
  const atlas=new T.WebGLRenderTarget(2*tile,3*tile,{
    type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,
    depthBuffer:true,stencilBuffer:false
  })
  atlas.texture.name='Moving silhouettes · visibility and ground contact'
  const scene=new T.Scene(),view=new T.OrthographicCamera()
  scene.matrixWorldAutoUpdate=false
  const materials=[]
  const anchors=slots.map(()=>new T.Vector4())
  const ids=slots.map(()=>new T.Vector4(-1,-1,0,0))
  const actors=[]
  const stats={passes:0,casters:0,tiles:0}
  for(let i=0;i<slots.length;i++){
    const [name,width,height]=slots[i],node=life.getObjectByName(name)
    if(!node)continue
    const base=anchors[i],lamps=ids[i],rows=[]
    const proxies=new T.Group()
    scene.add(proxies)
    const shapes=[]
    node.traverse(m=>{
      if(!m.isMesh||!m.material.isMeshStandardMaterial||m.material.transparent||m.name==='Fur')return
      if(!m.geometry.boundingSphere)m.geometry.computeBoundingSphere()
      // The glass lenses, whiskers, flyaway hairs and stitching are smaller
      // than the direct-light filter. Preserve the cap and the notebook.
      if(!m.isSkinnedMesh&&m.geometry.boundingSphere.radius*m.matrixWorld.getMaxScaleOnAxis()<.081)return
      shapes.push(m)
    })
    stats.casters+=shapes.length
    for(let row=0;row<3;row++){
      const group=new T.Group(),lamp=new T.Vector3()
      proxies.add(group)
      const mat=new T.ShaderMaterial({
        uniforms:{base:{value:base},lamp:{value:lamp},slot:{value:new T.Vector2(i,row)}},
        side:T.DoubleSide,blending:T.NoBlending,vertexShader,fragmentShader
      })
      materials.push(mat)
      for(const mesh of shapes)projectCaster(group,mesh,mat)
      rows.push({group,lamp})
    }
    const candidates=sources.map(({p,range,rgb,axis},id)=>({
      id,p,range2:range*range,power:rgb.g,axis,energy:0
    })).filter(l=>l.power>.06&&l.axis.y<-.8)
    actors.push({node,width,height,base,lamps,proxies,rows,candidates})
  }
  const prevColor=new T.Color(),toward=new T.Vector3()
  const uniforms={hActors:{value:anchors},hActorSources:{value:ids},hSilhouettes:{value:atlas.texture},hOccupied:{value:false}}
  const strongest=(a,b)=>b.energy-a.energy
  function update(){
    uniforms.hOccupied.value=false
    if(!life.visible)return
    life.updateMatrixWorld(true)
    let used=0
    for(const {node,width,height,base,lamps,proxies,rows,candidates} of actors){
      const p=node.position
      const near=1-T.MathUtils.smoothstep(camera.position.distanceTo(p),6.8,8.8)
      proxies.visible=near>0&&Math.abs(camera.position.y-p.y)<3.2
      if(!proxies.visible){base.w=0;continue}
      used++
      base.set(p.x,p.y,p.z,width)
      // Rank by unoccluded irradiance on the ground. Ease out the second
      // projection if the next fixture is equally strong during a turn.
      for(const lamp of candidates){
        const d=toward.subVectors(lamp.p,p),d2=lamp.p.distanceToSquared(p)
        lamp.energy=d.y>height+.18&&d.y<2.6&&d2<lamp.range2?
          lamp.power*d.y*Math.pow(1-(d2/lamp.range2)**2,2)/(d2*Math.sqrt(d2)):0
      }
      candidates.sort(strongest)
      const margin=candidates[2]?.energy??0
      for(let k=0;k<2;k++){
        const lamp=candidates[k],row=rows[k+1]
        row.group.visible=lamp?.energy>.0001
        if(row.group.visible){
          row.lamp.copy(lamp.p)
          lamps.setComponent(k,lamp.id)
          lamps.setComponent(k+2,near*T.MathUtils.smoothstep(lamp.energy,margin,1.29*margin+.0005))
          used++
        }else lamps.setComponent(k,-1)
      }
    }
    if(!used)return
    const prev=renderer.getRenderTarget(),alpha=renderer.getClearAlpha(),clear=renderer.autoClear
    renderer.getClearColor(prevColor)
    try{
      renderer.setRenderTarget(atlas)
      renderer.setClearColor(0,0)
      renderer.autoClear=true
      renderer.render(scene,view)
    }finally{
      renderer.setRenderTarget(prev)
      renderer.setClearColor(prevColor,alpha)
      renderer.autoClear=clear
    }
    uniforms.hOccupied.value=true
    stats.passes++
    stats.tiles=used
  }
  return {uniforms,update,stats,dispose(){atlas.dispose();for(const m of materials)m.dispose()}}
}

// Coverage mip levels approximate the angular extent of each lamp. The first
// moment divided by coverage gives the mean height of the occluding silhouette.
// Sample between levels so a moving shadow has no abrupt blur transitions.
export const residentFunctions=/* glsl */`
#ifdef H_ACTORS
  uniform vec4 hActors[2],hActorSources[2];
  uniform sampler2D hSilhouettes;
  uniform bool hOccupied;
  vec4 hActorTap(float column,float row,vec2 uv,float lod){
    float border=.73*exp2(ceil(lod))/256.;
    vec2 p=clamp(uv,vec2(border),vec2(1.-border));
    return textureLod(hSilhouettes,(vec2(column,row)+p)/vec2(2.,3.),lod);
  }
  float hGroundAO(vec3 pos,vec3 n){
    if(!hOccupied||n.y<.22)return 1.;
    float obscured=0.;
    for(int i=0;i<2;i++){
      vec4 a=hActors[i];
      vec3 d=pos-a.xyz;
      if(a.w<=0.||abs(d.y)>.046||max(abs(d.x),abs(d.z))>.5*a.w)continue;
      vec2 uv=.5+d.xz/a.w;
      float fine=hActorTap(float(i),0.,uv,1.49).g;
      float soft=hActorTap(float(i),0.,uv,3.35).b;
      float broad=hActorTap(float(i),0.,uv,4.94).a;
      float amount=(.42*fine+.33*soft+.18*broad);
      float bound=1.-smoothstep(.39,.50,max(abs(uv.x-.5),abs(uv.y-.5)));
      obscured+=amount*bound*(1.-smoothstep(.009,.046,abs(d.y)));
    }
    return 1.-min(.88,obscured)*smoothstep(.22,.82,n.y);
  }
  float hActorVisibility(int id,vec3 pos,vec4 light){
    if(!hOccupied)return 1.;
    float shadow=0.;
    for(int i=0;i<2;i++){
      vec4 pair=hActorSources[i],a=hActors[i];
      bool first=pair.x==float(id);
      if(a.w<=0.||(!first&&pair.y!=float(id)))continue;
      vec3 p=pos-a.xyz,l=light.xyz-a.xyz;
      if(p.y<-.79||p.y>1.41||p.y>=l.y-.07)continue;
      float scale=2.48*a.w;
      vec2 proj=(p.xz*l.y-l.xz*p.y)/((l.y-p.y)*scale);
      float edge=max(abs(proj.x),abs(proj.y));
      if(edge>=.5)continue;
      float row=first?1.:2.;
      vec2 uv=proj+.5;
      vec4 coarse=hActorTap(float(i),row,uv,3.88);
      if(coarse.a<.0001)continue;
      float blocker=coarse.r/coarse.a-.07;
      float spread=light.w*max(blocker-p.y,0.)/max(.18,l.y-blocker);
      float lod=clamp(log2(max(1.,2.22*spread*256./scale)),.58,4.99);
      vec4 occ=hActorTap(float(i),row,uv,lod);
      float h=occ.r/max(.0001,occ.a)-.07;
      float cut=smoothstep(.0003,.008,h-p.y);
      shadow+=occ.a*cut*(1.-smoothstep(.38,.5,edge))*(first?pair.z:pair.w);
    }
    return max(0.,1.-shadow);
  }
#endif
`
