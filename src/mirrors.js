import * as T from 'three'
import {Reflector} from 'three/addons/objects/Reflector.js'
import {fitAperture,reflectedEye,setAperture,steelCosine,throughAperture} from './reflectionBounds.js'

function makePass(width){
  const opt={textureWidth:width,textureHeight:Math.round(width*.5625),multisample:0,clipBias:.002}
  const helper=new Reflector(new T.PlaneGeometry(1,1),opt)
  helper.matrixAutoUpdate=false
  return {helper,target:helper.getRenderTarget(),transform:new T.Matrix4()}
}

function orient(target,portrait){
  if((target.width<target.height)!==portrait)target.setSize(target.height,target.width)
}

function powered({userData}){
  return userData.powered===true&&(userData.mirror==='tv'||userData.mirror==='computer')
}

function enabled(pane,eye){
  if(!pane.layers.test(eye.layers))return false
  for(let p=pane.parent;p;p=p.parent)if(!p.visible)return false
  return true
}

// A shared planar pass for coplanar panes. Reflections are drawn in linear HDR.
export function installReflections(list,fullView=false,filmMap){
  filmMap.wrapS=filmMap.wrapT=T.RepeatWrapping
  filmMap.anisotropy=4
  const planes=[],pos=new T.Vector3(),dir=new T.Vector3(),view=new T.Vector3()
  for(const pane of list){
    pane.updateWorldMatrix(true,false)
    const kind=pane.userData.mirror
    const night=kind==='window'&&pane.userData.night===true
    const paired=kind==='silver'&&pane.userData.bedroom==='B'
    pane.getWorldPosition(pos);dir.set(0,0,1).transformDirection(pane.matrixWorld)
    const group=!paired&&planes.find(x=>!x.paired&&x.kind===kind&&x.night===night&&
      x.dir.dot(dir)>.9999&&Math.abs(x.dir.dot(pos)-x.dot)<.005)
    if(group){group.panes.push(pane);continue}
    planes.push({kind,night,paired,panes:[pane],dir:dir.clone(),pos:pos.clone(),dot:dir.dot(pos)})
  }
  const refs=[],frustum=new T.Frustum(),vp=new T.Matrix4()
  for(const g of planes){
    const tv=g.kind==='tv'||g.kind==='computer',glass=g.kind==='window',metal=g.kind==='brushed'
    const lacquer=g.kind==='lacquer',coating=metal||lacquer
    const width=metal?448:lacquer?512:glass||tv?768:1024
    const {helper,target,transform}=makePass(width)
    helper.matrixWorld.makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),g.dir))
    helper.matrixWorld.setPosition(g.pos)
    if(coating||glass){
      const tex=target.texture
      tex.minFilter=T.LinearMipmapLinearFilter
      tex.generateMipmaps=true
    }
    const shader=new T.ShaderMaterial({
      transparent:glass||coating,depthWrite:!glass&&!coating,
      polygonOffset:coating,polygonOffsetFactor:-.24,polygonOffsetUnits:-1,
      uniforms:{filmMap:{value:filmMap},amount:{value:coating||g.night?0:1},reflected:{value:target.texture},reflectorMatrix:{value:transform}},
      vertexShader:`
        uniform mat4 reflectorMatrix;
        varying vec4 projected;
        varying vec3 lineOfSight;
        centroid varying vec3 surfaceNormal;
        void main(){
          vec4 world=modelMatrix*vec4(position,1.);
          lineOfSight=cameraPosition-world.xyz;
          surfaceNormal=normalize(mat3(modelMatrix)*normal);
          projected=reflectorMatrix*world;
          gl_Position=projectionMatrix*viewMatrix*world;
        }`,
      fragmentShader:`
        uniform sampler2D reflected;
        uniform sampler2D filmMap;
        uniform float amount;
        varying vec4 projected;
        varying vec3 lineOfSight;
        centroid varying vec3 surfaceNormal;
        void main(){
          // Pixel centres can fall well outside a thin rolled edge under
          // MSAA. Use a covered sample and restore unit length before
          // computing the angular shift and its bounded blur footprint.
          vec3 glassNormal=normalize(surfaceNormal);
          float edge=1.-clamp(dot(normalize(lineOfSight),glassNormal),0.,1.);
          vec2 p=projected.xy/projected.w;
          vec3 c=texture2D(reflected,p).rgb;
          ${tv?`vec2 s=vec2(.0017,.0026);
            c=(c*4.+texture2D(reflected,p+s).rgb+texture2D(reflected,p-s).rgb
             +texture2D(reflected,p+vec2(-s.x,s.y)).rgb+texture2D(reflected,p+vec2(s.x,-s.y)).rgb)/8.;
            c=c*(.033+.196*pow(edge,3.))+.00072;`:`c*=vec3(.84,.89,.875);`}
          ${g.night?`// Dark exterior behind the glass. Keep the reflection of the
          // lamp sharp and a weaker, slightly displaced return from the far pane.
          vec3 ray=normalize(lineOfSight);
          vec2 ghost=vec2(ray.z,ray.y)*vec2(.0032,.0059);
          vec3 image=textureLod(reflected,p,.28).rgb*.75+
                     textureLod(reflected,p+ghost,1.12).rgb*.21+
                     textureLod(reflected,p+.5*ghost,3.10).rgb*.04;
          image*=vec3(.545,.879,1.09)/(1.+.018*image);
          vec3 hitPoint=cameraPosition-lineOfSight;
          float film=texture2D(filmMap,hitPoint.zy*.5+hitPoint.x*vec2(.089,.173)).r;
          float scatter=(.007+.013*edge)*(.5+film*2.5);
          float r=.251+.076*edge+.56*pow(edge,4.25);
          vec3 dark=vec3(.0006,.001,.0017);
          vec3 room=mix(dark,image,amount);
          gl_FragColor=vec4((room*r+dark*scatter)/(r+scatter),r+scatter);`:
          glass?`// An insulating glass unit produces a close second reflection.
          // Both return the live room, blurred by the two uncoated surfaces.
          vec3 ray=normalize(lineOfSight);
          float d=abs(lineOfSight.x);
          float close=1.-smoothstep(.22,1.88,d);
          float daylightFocus=1.-smoothstep(.176,.895,d);
          float r=.105+.067*edge+.594*pow(edge,4.25);
          vec2 ghost=vec2(ray.z,ray.y)*vec2(.0032,.0059);
          // The reflected disk of a lamp stays distinct on the inside
          // pane. At the sill, focus shifts to the distant wall and the
          // warm reflection loses contrast against the daylight.
          vec3 image=textureLod(reflected,p,.344+.68*daylightFocus).rgb*.638+
                     textureLod(reflected,p+ghost,1.26+.47*daylightFocus).rgb*.246+
                     textureLod(reflected,p+.5*ghost,3.27).rgb*.116;
          image*=mix(vec3(1.025,.942,.905),vec3(.988,.579,.349),daylightFocus)
                /(1.+mix(.024,.138,daylightFocus)*image);
          // Spatially fixed wipe patterns and tiny dust deposits, 2 m repeats.
          vec3 hitPoint=cameraPosition-lineOfSight;
          float film=texture2D(filmMap,hitPoint.zy*.5+hitPoint.x*vec2(.089,.173)).r;
          vec3 room=mix(vec3(.158,.205,.29),image,amount);
          vec3 ambient=mix(vec3(.134,.214,.422),vec3(.264,.267,.31),close);
          float scatter=(.026+(.062+.108*edge)*close)*(.5+film*2.5);
          scatter+=.31*close*smoothstep(.44,.82,film);
          float reflectance=min(.935,r+scatter);
          gl_FragColor=vec4((room*r+ambient*scatter)/reflectance,reflectance);`:
          lacquer?`// A dielectric clear coat returns only a small part
            // of the room above the dark enamel. Preserve close contact.
            vec3 reflectedRoom=mix(textureLod(reflected,p,1.72).rgb,
                                   textureLod(reflected,p,3.15).rgb,.54);
            float specular=.065+.74*pow(edge,4.6);
            gl_FragColor=vec4(reflectedRoom*specular+.00056,.95*amount);`:
          metal?`// The horizontal brush leaves a much broader reflection
            // across the grain. Blur radiance in linear space.
            if(amount<.001 || glassNormal.z<${steelCosine})discard;
            float angle=dot(normalize(lineOfSight),glassNormal);
            vec2 q=p+glassNormal.xy*vec2(.59,1.);
            float lod=2.11+clamp(.64*angle-.29*edge,0.,.64);
            vec2 v=vec2(.0,.010+.008*angle);
            c=textureLod(reflected,q,lod).rgb*.25;
            for(int i=1;i<=3;i++){
              float d=float(i);
              float w=(4.-d)*.0625;
              c+=w*(textureLod(reflected,q+d*v,lod).rgb+textureLod(reflected,q-d*v,lod).rgb);
            }
            float fade=smoothstep(${steelCosine},.9998,glassNormal.z)*smoothstep(.008,.13,angle);
            float grazing=.49+.24*edge*edge;
            vec3 brushed=mix(c,vec3(dot(c,vec3(.2126,.7152,.0722))),.24);
            gl_FragColor=vec4(brushed*vec3(.476,.467,.45),amount*grazing*fade);`:
          `gl_FragColor=vec4(c,1.);`}

          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    })
    for(const pane of g.panes)if(!powered(pane))pane.material=shader
    refs.push({...g,helper,target,transform,localInv:helper.matrixWorld.clone().invert(),tv,glass,metal,lacquer,shader})
  }
  const pair=refs.filter(r=>r.paired)
  const inner=pair.length===2?makePass(512):null
  const virtual=new T.PerspectiveCamera(),innerVP=new T.Matrix4()
  const main=new Map(),visible=new Map()

  // Pass the main drawing.update() "all" flag through when culling is disabled.
  return function reflect(renderer,scene,cam,drawing,all=false){
    let count=0
    const portrait=cam.aspect<1
    const eye=pos.setFromMatrixPosition(cam.matrixWorld)
    vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
    frustum.setFromProjectionMatrix(vp)
    for(const ref of refs)for(const pane of ref.panes){
      const on=powered(pane)
      if(ref.tv&&!on&&pane.material!==ref.shader)pane.material=ref.shader
      main.set(pane,pane.visible)
      visible.set(pane,!on&&pane.visible&&enabled(pane,cam))
    }
    const prev=scene.onBeforeRender
    function draw(ref,pass,camera,other=null){
      const {helper,target,transform}=pass
      const previous=renderer.getRenderTarget(),xr=renderer.xr.enabled,shadows=renderer.shadowMap.autoUpdate
      if(fullView){
        target.viewport.set(0,0,target.width,target.height)
        target.scissorTest=false
      }
      scene.onBeforeRender=(r,s,c)=>{
        if(!fullView)fitAperture(c,target)
        drawing.update(c,false,fullView?true:ref)
        for(const pane of list)if(!powered(pane))pane.visible=pane===other?.panes[0]
      }
      // Only the outer pass may sample the freshly rendered inner image.
      // Keep each mirror's ordinary projector intact for the main eye.
      const u=other?.shader.uniforms
      if(u){
        u.reflected.value=inner.target.texture
        u.reflectorMatrix.value=inner.transform
      }
      count++
      try{
        helper.onBeforeRender(renderer,scene,camera)
        transform.multiplyMatrices(helper.material.uniforms.textureMatrix.value,ref.localInv)
      }catch(error){
        // Reflector restores these itself only when renderer.render succeeds.
        helper.visible=true
        renderer.xr.enabled=xr
        renderer.shadowMap.autoUpdate=shadows
        renderer.setRenderTarget(previous)
        if(camera.viewport)renderer.state.viewport(camera.viewport)
        throw error
      }finally{
        if(u){
          u.reflected.value=other.target.texture
          u.reflectorMatrix.value=other.transform
        }
      }
    }
    function reflectionIn(ref){
      const other=ref===pair[0]?pair[1]:pair[0]
      if(!enabled(other.panes[0],cam))return null
      reflectedEye(cam,ref,virtual)
      if(virtual.position.dot(other.dir)-other.dot<=.005)return null
      // Crop before testing the opposite pane. Main-eye visibility tells us
      // nothing about a mirror behind the viewer.
      fitAperture(virtual,ref.target)
      innerVP.multiplyMatrices(virtual.projectionMatrix,virtual.matrixWorldInverse)
      orient(inner.target,portrait)
      if(!setAperture(inner.target,other.panes,innerVP,other.kind))return null
      if(!throughAperture(virtual.position,ref.panes[0],other.panes[0]))return null
      inner.helper.matrixWorld.copy(other.helper.matrixWorld)
      draw(other,inner,virtual)
      return other
    }
    try{
      for(const ref of refs){
        view.subVectors(eye,ref.pos)
        const gap=view.dot(ref.dir)
        if(ref.glass||ref.metal||ref.lacquer)ref.shader.uniforms.amount.value=0
        if(gap<=.005||!ref.panes.some(m=>visible.get(m)&&frustum.intersectsObject(m)))continue
        if(ref.glass){
          const far=ref.night?6.4:2.3
          if(gap>=far)continue
          ref.shader.uniforms.amount.value=1-T.MathUtils.smoothstep(gap,ref.night?5.15:1.25,far)
        }
        if(ref.metal){
          const distance=view.length()
          if(distance>=4.25)continue
          ref.shader.uniforms.amount.value=1-T.MathUtils.smoothstep(distance,2.48,4.25)
        }
        if(ref.lacquer){
          const distance=view.length()
          if(distance>=3.4)continue
          ref.shader.uniforms.amount.value=1-T.MathUtils.smoothstep(distance,2.1,3.4)
        }
        if(ref.tv&&view.lengthSq()>40)continue
        orient(ref.target,portrait)
        if(!setAperture(ref.target,ref.panes,vp,ref.kind,visible))continue
        const other=inner&&ref.paired?reflectionIn(ref):null
        draw(ref,ref,cam,other)
      }
      return count
    }finally{
      scene.onBeforeRender=prev
      try{
        if(count)drawing.update(cam,all)
      }finally{
        for(const [pane,v] of main)pane.visible=v
      }
    }
  }
}
