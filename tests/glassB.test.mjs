import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {installReflections} from '../src/mirrors.js'

function pane(kind,z,flags={},w=.8,h=.6){
  const p=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:new T.Texture()}))
  p.userData={mirror:kind,...flags}
  p.position.z=z
  if(z>0)p.rotation.y=Math.PI
  return p
}

// Let the real Three Reflector compute both cameras, including oblique clipping.
// Record the state at the point WebGL would collect visible objects.
function fixture(panes,full=false){
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(95,9/16,.024,155)
  scene.add(...panes)
  const reflect=installReflections(panes,full,new T.Texture())
  const calls=[],updates=[],initial=new T.WebGLRenderTarget(12,8)
  let target=initial
  const renderer={
    getRenderTarget:()=>target,setRenderTarget:t=>{target=t},
    xr:{enabled:true},shadowMap:{autoUpdate:true},state:{buffers:{depth:{setMask(){}}}},
    render(s,c){
      s.onBeforeRender(this,s,c,target)
      const shown=panes.filter(p=>p.visible)
      const samples=shown.map(p=>{
        const u=p.material.uniforms
        if(!u)return null
        assert.notEqual(u.reflected.value,target.texture,'feedback')
        return {texture:u.reflected.value,matrix:u.reflectorMatrix.value.clone()}
      })
      calls.push({camera:c.clone(),target,shown,samples})
    }
  }
  const drawing={update(c,all,pass){
    updates.push({c,all,pass})
    // A virtual eye can bring a previously culled pane back into view.
    if(pass)for(const p of panes)p.visible=true
  }}
  function draw(all=false){
    calls.length=updates.length=0
    cam.updateMatrixWorld()
    const count=reflect(renderer,scene,cam,drawing,all)
    assert.equal(count,calls.length)
    return count
  }
  return {scene,cam,calls,updates,initial,renderer,draw}
}

function pair(){
  const wall=pane('silver',-1,{bedroom:'B'})
  const floor=pane('silver',1.4,{bedroom:'B'},.37,1.51)
  floor.rotation.x=.22
  floor.position.y=-.29
  return [wall,floor]
}

function reflected(p,mirror){
  const n=new T.Vector3(0,0,1).transformDirection(mirror.matrixWorld)
  return p.clone().addScaledVector(n,2*n.dot(mirror.position.clone().sub(p)))
}

function checkProjection(p,projection,{camera,target}){
  const uv=p.clone().applyMatrix4(projection),ndc=p.clone().project(camera)
  const {x,y,z:w,w:h}=target.viewport
  assert.ok(Math.abs(uv.x*target.width-x-(ndc.x+1)*w*.5)<1e-8)
  assert.ok(Math.abs(uv.y*target.height-y-(ndc.y+1)*h*.5)<1e-8)
}

test('rolled and offset portrait views see a fresh second image in either B mirror',()=>{
  const panes=pair(),{cam,calls,updates,draw}=fixture(panes)
  const normal=panes.map(p=>p.material.uniforms.reflected.value)
  cam.projectionMatrix.elements[8]=.09
  cam.projectionMatrix.elements[12]=.013
  let shared
  for(const i of [0,1,0]){
    const first=panes[i],second=panes[1-i]
    first.visible=true;second.visible=false
    cam.position.x+=.015
    cam.rotation.set(-.06,i*Math.PI,.21,'YXZ')
    assert.equal(draw(),2)
    const [inner,outer]=calls
    assert.deepEqual(inner.shown,[])
    assert.deepEqual(outer.shown,[second])
    assert.equal(updates[0].pass.panes[0],second)
    assert.equal(updates[1].pass.panes[0],first)
    assert.equal(updates[2].c,cam)
    const eye=reflected(cam.position,first)
    assert.ok(eye.distanceTo(outer.camera.position)<1e-10)
    assert.ok(reflected(eye,second).distanceTo(inner.camera.position)<1e-10)
    assert.deepEqual([inner.target.width,inner.target.height,outer.target.width,outer.target.height],[288,512,576,1024])
    assert.equal(inner.target.texture.type,T.HalfFloatType)
    shared??=inner.target
    assert.equal(inner.target,shared)
    assert.equal(outer.samples[0].texture,inner.target.texture)
    assert.equal(outer.target.texture,normal[i])
    assert.equal(second.material.uniforms.reflected.value,normal[1-i])
    assert.equal(second.visible,false)
    for(const x of [-.09,0,.09]){
      const hit=m=>new T.Vector3(x,.05,0).applyMatrix4(m.matrixWorld)
      checkProjection(hit(first),first.material.uniforms.reflectorMatrix.value,outer)
      checkProjection(hit(second),outer.samples[0].matrix,inner)
      const p=hit(second).project(outer.camera)
      const uv=hit(second).applyMatrix4(outer.samples[0].matrix)
      assert.ok(Math.abs(uv.x-.5*(1-p.x))<1e-10)
      assert.ok(Math.abs(uv.y-.5*(1+p.y))<1e-10)
    }
  }
  cam.aspect=16/9;cam.updateProjectionMatrix()
  assert.equal(draw(),2)
  assert.deepEqual(calls.map(c=>[c.target.width,c.target.height]),[[512,288],[1024,576]])
})

test('hidden, misaligned and unrelated mirrors never launch an extra pass',()=>{
  for(const full of [false,true]){
    for(const reason of ['outside','rolled','back','unrelated','disabled']){
      const [first,other]=pair()
      if(reason==='outside')other.position.x=2.1
      if(reason==='rolled')other.position.x=1.7
      if(reason==='back')other.rotation.y=0
      if(reason==='unrelated')other.userData.bedroom='D'
      if(reason==='disabled')other.layers.disableAll()
      const {calls,cam,draw}=fixture([first,other],full)
      if(reason==='rolled')cam.rotation.z=Math.PI/4
      assert.equal(draw(),1,reason)
      assert.deepEqual(calls[0].shown,[])
      assert.equal(calls[0].target.scissorTest,!full)
      first.visible=false
      assert.equal(draw(),0)
    }
  }
})

test('only night glass reflects from the doorway, daylight panes still share a pass',()=>{
  const a=pane('window',-5),b=pane('window',-5,{night:true}),c=pane('window',-5)
  a.position.x=-.45;c.position.x=.45
  const {cam,calls,draw}=fixture([a,b,c])
  assert.equal(a.material,c.material)
  assert.notEqual(a.material,b.material)
  assert.equal(draw(),1)
  assert.equal(a.material.uniforms.amount.value,0)
  assert.equal(b.material.uniforms.amount.value,1)
  assert.equal(calls[0].target.texture,b.material.uniforms.reflected.value)
  assert.equal(calls[0].target.texture.generateMipmaps,true)
  assert.deepEqual([calls[0].target.width,calls[0].target.height],[432,768])
  cam.position.z=-4
  assert.equal(draw(),2)
  assert.equal(a.material.uniforms.amount.value,1)
  cam.position.z=3
  assert.equal(draw(),0)
  assert.equal(b.material.uniforms.amount.value,0)
})

test('TV and computer preserve active displays and restore off glass on the next frame',()=>{
  for(const kind of ['tv','computer']){
    const screen=pane(kind,-1,{powered:true}),glass=pane('silver',-1.5)
    const live=screen.material
    const {calls,draw}=fixture([screen,glass])
    assert.equal(screen.material,live)
    assert.equal(draw(),1)
    assert.deepEqual(calls[0].shown,[screen])
    assert.equal(screen.material,live)
    screen.userData.powered=false
    assert.equal(draw(),2)
    const off=screen.material
    assert.equal(off.isShaderMaterial,true)
    assert.equal(calls[0].target.texture,off.uniforms.reflected.value)
    assert.ok(calls.every(c=>!c.shown.length))
    const next=live.clone()
    screen.material=next;screen.userData.powered=true
    assert.equal(draw(),1)
    assert.equal(screen.material,next)
    screen.userData.powered=false;screen.visible=false
    assert.equal(draw(),1)
    assert.equal(screen.material,off)
  }
})

test('a failed outer pass restores the main eye, renderer, scene hook and opposite projector',()=>{
  const [wall,floor]=pair(),{scene,cam,renderer,initial,updates,draw}=fixture([wall,floor])
  floor.visible=false
  const u=floor.material.uniforms,normal=u.reflected.value,projector=u.reflectorMatrix.value
  const hook=scene.onBeforeRender=()=>{},render=renderer.render
  renderer.render=function(s,c){
    render.call(this,s,c)
    if(floor.visible)throw new Error('outer pass failed')
  }
  assert.throws(()=>draw(true),/outer pass failed/)
  assert.equal(scene.onBeforeRender,hook)
  assert.equal(renderer.getRenderTarget(),initial)
  assert.equal(renderer.xr.enabled,true)
  assert.equal(renderer.shadowMap.autoUpdate,true)
  assert.equal(u.reflected.value,normal)
  assert.equal(u.reflectorMatrix.value,projector)
  assert.equal(wall.visible,true)
  assert.equal(floor.visible,false)
  assert.equal(updates.at(-1).c,cam)
  assert.equal(updates.at(-1).all,true)
  renderer.render=render
  assert.equal(draw(),2)
})
