import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {reflectionArray} from '../src/lighting/environment.js'

test('Reflection mipmaps average linear energy across window edges',()=>{
  const tex=reflectionArray(Uint8Array.of(0,0,0,255,255,128,64,255),2,1)
  assert.equal(tex.type,T.HalfFloatType)
  assert.ok(tex.generateMipmaps)
  const p=Array.from(tex.image.data,T.DataUtils.fromHalfFloat)
  assert.equal((p[0]+p[4])/2,8)
  assert.ok(Math.abs(p[5]-16*(128/255)**2)<.004)
  assert.ok(Math.abs(p[6]-16*(64/255)**2)<.001)
  assert.equal(p[3],1)
  tex.dispose()
})

test('Reflection layer and orientation boundaries remain independent',()=>{
  const m=new Uint8Array(4*4*2*2)
  for(let i=0;i<m.length;i+=4)m[i]=4*i
  const tex=reflectionArray(m,4,2)
  assert.equal(tex.image.depth,2)
  assert.equal(tex.wrapS,T.RepeatWrapping)
  assert.equal(tex.wrapT,T.ClampToEdgeWrapping)
  for(let i=0;i<m.length;i+=4){
    const actual=T.DataUtils.fromHalfFloat(tex.image.data[i])
    assert.ok(Math.abs(actual-16*(m[i]/255)**2)<.009)
  }
  assert.throws(()=>reflectionArray(m,4,3),/dimensions/)
  tex.dispose()
})
