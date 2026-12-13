import {ambientProbes,hingeBytes} from './probes.js'
import * as T from 'three'

// Sweep the visible aperture, not the time spent opening a door. At the
// bathroom the hall lamp is beside the latch. The leaf clears that source
// well before its stop. Fit a soft saturation to path samples on the
// counter, apron and inner door from closed to fully open.
export function transmittedLight(id,angle) {
  if(id==='B'){
    // The hinge is on the lamp side. The open leaf obscures much of the
    // bright landing until midway through its arc. Fit the median change
    // across the bed, floor, walls and ceiling from 22 traced positions.
    const opening=T.MathUtils.smoothstep(angle,0,1)
    return opening*(.608+.392*T.MathUtils.smoothstep(angle,.35,.91))
  }
  if(id!=='PL')return Math.sin(Math.PI*.5*angle)
  const u=Math.max(0,(angle-.027)*1.885), shoulder=.183
  const gap=Math.max(0,shoulder-Math.abs(1-u))
  return Math.min(1,u)-gap*gap/(4*shoulder)
}

// The baker traces the room twice with identical path seeds and moves only
// one leaf. Each record corresponds to one atlas pixel with a measurable
// change. Scatter them into one small additive target whenever a hinge moves.
export function doorLight(renderer,meta,read,hinges,volume,split) {
  if (meta.tints?.length!==3 || !Number.isFinite(meta.bedBScale) || meta.bedBScale<=0 ||
      meta.transfer.some(row=>row.length!==3)) throw Error('Invalid lamp transfer layout')
  if (!meta.transfer.length && !meta.tints.some(Boolean) && !split.some(Boolean)) return null
  if (meta.leaves.length!==meta.transfer.length) throw Error('Door light count mismatch')
  const {width,height}=meta
  const target=new T.WebGLRenderTarget(width,height,{
    type:T.HalfFloatType,depthBuffer:false,stencilBuffer:false,generateMipmaps:false,
    minFilter:T.LinearFilter,magFilter:T.LinearFilter
  })
  target.texture.name='Indirect contributions through open doors'
  const stage=new T.Scene(), camera=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const size=new T.Vector2(2/width,2/height)
  const circuits=new T.Vector3()
  const points=[], stats={updates:0,records:0,probeRecords:0,bedBRecords:0,active:0}
  function scatter(count,id,scale=0){
    if(!count)return null
    const tint=scale>0
    const width=tint?5:12
    const data=read(count*width*2)
    const records=new T.InterleavedBuffer(new Int16Array(data.buffer,data.byteOffset,count*width),width)
    const geometry=new T.BufferGeometry()
    const attr=(name,n,offset)=>geometry.setAttribute(name,new T.InterleavedBufferAttribute(records,n,offset,offset>0))
    attr('position',2,0);attr('constant',3,2)
    if(!tint){attr('bath',3,5);attr('desk',3,8);attr('occlusion',1,11)}
    const material=new T.ShaderMaterial({
      transparent:true,depthTest:false,depthWrite:false,toneMapped:false,
      blending:T.CustomBlending,blendEquation:T.AddEquation,blendSrc:T.OneFactor,blendDst:T.OneFactor,
      defines:tint?{TINT_ONLY:1}:{},
      uniforms:{amount:{value:0},size:{value:size},circuits:{value:circuits},scale:{value:scale}},
      vertexShader:`
        attribute vec3 constant;
        #ifndef TINT_ONLY
          attribute vec3 bath,desk;
          attribute float occlusion;
        #endif
        uniform vec2 size;
        uniform vec3 circuits;
        uniform float amount, scale;
        varying vec4 signedLight;
        void main() {
          gl_PointSize=1.;
          gl_Position=amount==0.?vec4(2.,2.,2.,1.):vec4((position.xy+.5)*size-1.,0.,1.);
          vec3 flux=constant*abs(constant);
          #ifdef TINT_ONLY
            signedLight=scale*amount*vec4(flux,0.);
          #else
            flux+=bath*abs(bath)*circuits.x+desk*abs(desk)*circuits.y;
            signedLight=4.*amount*vec4(flux,occlusion*abs(occlusion));
          #endif
        }`,
      fragmentShader:'varying vec4 signedLight; void main(){gl_FragColor=signedLight;}'
    })
    const draw=new T.Points(geometry,material)
    draw.name=(tint?'Lamp colour · ':'Door light · ')+id
    draw.frustumCulled=false
    stage.add(draw);points.push(draw)
    return draw
  }
  const fields=meta.transfer.map(([count,samples,bedB],i)=>{
    const node=hinges[i], id=meta.leaves[i]
    if ((node?.userData.door??node?.userData.fold)?.id!==id) throw Error('Unexpected hinge '+id)
    const draw=scatter(count,id)
    const packed=read(samples*hingeBytes)
    const bedroom=scatter(bedB,id+' · B',meta.bedBScale)
    stats.records+=count;stats.probeRecords+=samples;stats.bedBRecords+=bedB
    return {node,draw,bedroom,packed,samples,amount:-1}
  })
  // The residuals share the door atlas and its linear filter. Zero extra
  // material samplers, even on a textured object with a live reflection.
  const tints=meta.tints.map((count,i)=>scatter(count,i,i===2?meta.bedBScale:4))
  stats.tintRecords=meta.tints.reduce((a,b)=>a+b,0)
  let needed=true
  const grid=ambientProbes(volume.image.data,split,fields)
  function submit(draw,amount){
    if(!draw)return
    // Submit all buffers once to warm up. Zero amounts clip in the shader.
    draw.visible=needed||amount>0
    draw.material.uniforms.amount.value=amount
  }
  function update(levels){
    const firstPass=needed
    let dirty=needed
    let active=0
    for(const f of fields) {
      const {door,fold}=f.node.userData
      const t=fold ? fold.amount : transmittedLight(door.id,
        T.MathUtils.clamp((f.node.rotation.y-door.closed)/door.openAngle,0,1))
      if(t!==f.amount && (t===0 || t===1 || Math.abs(t-f.amount)>1e-5)){f.amount=t;dirty=true}
      if(t>0)active++
    }
    // Coalesce tiny changes during fades but always reach the exact endpoints.
    const relight=firstPass || circuits.manhattanDistanceTo(levels)>=.00015 ||
      (levels.x!==circuits.x && (levels.x===0 || levels.x===1)) ||
      (levels.y!==circuits.y && (levels.y===0 || levels.y===1)) ||
      (levels.z!==circuits.z && (levels.z===0 || levels.z===1))
    if(!dirty&&!relight)return
    if(relight || (dirty && (stats.active||active))){
      grid(levels.x,levels.y,levels.z)
      volume.needsUpdate=true
    }
    stats.active=active;circuits.copy(levels)
    submit(tints[0],1-levels.x)
    submit(tints[1],1-levels.y)
    submit(tints[2],levels.z)
    for(const f of fields){
      submit(f.draw,f.amount)
      submit(f.bedroom,f.amount*levels.z)
    }
    const saved=renderer.getRenderTarget(), color=renderer.getClearColor(new T.Color())
    const alpha=renderer.getClearAlpha(),auto=renderer.autoClear
    try {
      renderer.setClearColor(0,0)
      renderer.setRenderTarget(target)
      renderer.autoClear=true
      renderer.render(stage,camera)
      needed=false
      stats.updates++
    } finally {
      renderer.setRenderTarget(saved)
      renderer.setClearColor(color,alpha)
      renderer.autoClear=auto
    }
  }
  return {stats,update,uniforms:{hTransfer:{value:target.texture}},
    dispose(){for(const p of points){p.geometry.dispose();p.material.dispose()}target.dispose()}}
}
