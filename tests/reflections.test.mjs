import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {setAperture,fitAperture} from '../src/reflectionBounds.js'

test('reflected fragments land at the same texels after aperture culling',()=>{
  const pane=new T.Mesh(new T.PlaneGeometry(1.43,.788))
  const target=new T.WebGLRenderTarget(768,432)
  const cam=new T.PerspectiveCamera(62.553,16/9,.024,155)
  const vp=new T.Matrix4(),pt=new T.Vector3()
  const visible=new Map([[pane,true]])
  let samples=0,small=0,behind=0
  for(let i=0;i<145;i++){
    const d=.06+i%16*.317,ang=i*2.1
    pane.position.set(Math.sin(ang)*d*.96,Math.cos(.713*ang)*.41,-d)
    pane.rotation.set(.085*Math.sin(ang),1.47*Math.cos(ang),i*.077)
    pane.updateMatrixWorld()
    vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
    const active=setAperture(target,[pane],vp,'tv',visible)
    const {x,y,z:w,w:h}=target.viewport
    const reflected=cam.clone()
    // The tilted clip plane used by a reflection can never move.
    const e=reflected.projectionMatrix.elements
    e[2]=.17;e[6]=.088;e[10]=-.93;e[14]=-.23
    const full=reflected.projectionMatrix.clone()
    if(active)fitAperture(reflected,target)
    for(const n of [2,6,10,14])assert.equal(e[n],full.elements[n])
    if(active&&w*h<.32*768*432)small++
    for(let u=-6;u<=6;u++)for(let v=-3;v<=3;v++){
      pt.set(.715*u/6,.394*v/3,0).applyMatrix4(pane.matrixWorld)
      if(pt.z>-.024){behind++;continue}
      pt.x*=-1
      const f=pt.clone().applyMatrix4(full)
      if(Math.abs(f.x)>1||Math.abs(f.y)>1)continue
      assert.ok(active)
      const narrow=pt.applyMatrix4(reflected.projectionMatrix)
      assert.ok(Math.abs(narrow.x)<=1.000001&&Math.abs(narrow.y)<=1.000001)
      assert.ok(Math.abs(x+w*.5*(1+narrow.x)-384*(1+f.x))<1e-8)
      assert.ok(Math.abs(y+h*.5*(1+narrow.y)-216*(1+f.y))<1e-8)
      samples++
    }
  }
  assert.ok(samples>3200&&behind>50&&small>30)
  pane.geometry.dispose();target.dispose()
})
