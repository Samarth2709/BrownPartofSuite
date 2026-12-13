import * as T from 'three'

// Warm the HDR and reflection programs under the loading screen. The initial
// room has neither a planar mirror nor skinned meshes. Deferring those program
// links until the first bedroom caused a hitch just as the user turned around.
export async function prepareWalk({renderer,cam,scene,lighting,drawing,reflect,film}){
  const target=new T.WebGLRenderTarget(128,72,{
    type:T.HalfFloatType,samples:film.samples,depthBuffer:true,stencilBuffer:false
  })
  const here=renderer.getRenderTarget(),c=cam.clone()
  try{
    lighting.update()
    drawing.showAll()
    renderer.setRenderTarget(target)
    await renderer.compileAsync(scene,c)
    // Program preparation alone does not upload all geometry, image maps or
    // skin palettes. Submit a clipped pass with frustum culling off so these
    // transfers finish here, including objects outside the example views.
    // The eye is high above every room and faces upwards. The color target
    // is private and no pixels from this pass appear in the walk.
    const restore=[]
    c.position.set(0,100,0)
    c.rotation.set(Math.PI/2,0,0,'YXZ')
    c.updateMatrixWorld()
    try{
      scene.traverseVisible(o=>{
        if(o.isMesh&&o.frustumCulled){restore.push(o);o.frustumCulled=false}
      })
      renderer.render(scene,c)
    }finally{
      for(const o of restore)o.frustumCulled=true
    }
    // Allocate the planar reflection targets and their mip chains too.
    for(const [x,y,z,yaw,pitch=-.13] of [[2.09,1.48,2.15,2.88],[7.84,1.46,.99,0],
        [12.47,2.92,4.4,-1.58],[10.41,2.66,3.54,2.94,-.86],
        [10.82,.11,1.83,-1.19],[8.12,-1.23,.66,-1.6],
        [11.967683,0.033408,3.67279,0.09829,-0.14223],
        [11.574338,-0.233084,4.301201,-3.12172,-0.62982],
        [14.02455,0.012797,3.915525,-2.04096,-0.21528],
        [12.367515,-0.194719,4.37416,3.11397,-0.47114]]){
      c.position.set(x,y,z)
      c.rotation.set(pitch,yaw,0,'YXZ')
      c.updateMatrixWorld()
      drawing.update(c,false)
      reflect(renderer,scene,c,drawing)
      renderer.setRenderTarget(target)
      renderer.render(scene,c)
    }
  }finally{
    renderer.setRenderTarget(here)
    target.dispose()
    drawing.update(cam,false)
  }
}

// Wait for outstanding GPU transactions without a synchronous CPU readback.
export async function drainQueue(renderer){
  const gl=renderer.getContext()
  const sync=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)
  if(!sync)return
  gl.flush()
  const end=performance.now()+3500
  while(gl.clientWaitSync(sync,0,0)===gl.TIMEOUT_EXPIRED&&performance.now()<end)
    await new Promise(requestAnimationFrame)
  gl.deleteSync(sync)
}
