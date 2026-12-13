import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {ambientProbes} from '../src/lighting/probes.js'
import {doorLight,transmittedLight} from '../src/lighting/doors.js'

test('a moving leaf preserves the directional and spectral separation of the two circuits',()=>{
  const data=new Uint8Array(2*6*4).fill(100)
  const split=new Uint8Array(2*6*9)
  // Cell one, negative X lobe. Red comes from the bath, green from the desk.
  split.set([60,50,40,255,0,128],3*9)
  const packed=new Uint8Array(84)
  packed[0]=1
  packed.fill(100,4,28)
  packed.set([140,190,200,210],8)
  packed.set([100,150,160,0,255,128],28+9)
  const field={samples:1,packed,amount:0}
  const solve=ambientProbes(data,split,[field])
  const sample=()=>Array.from(data.slice(12,16))
  solve(0,1)
  assert.deepEqual(sample(),[40,100,82,100])
  field.amount=.5
  solve(0,1)
  assert.deepEqual(sample(),[103,76,117,164])
  field.amount=1
  solve(0,1)
  assert.deepEqual(sample(),[140,40,144,210])
  solve(1,0)
  assert.deepEqual(sample(),[40,190,144,210])
  field.amount=0
  solve(1,1)
  assert.ok(data.every(v=>v===100))
})

test('six directional lobes retain mixed RGB for all switches and B hinge positions',()=>{
  const data=new Uint8Array(3*24).fill(151)
  const split=new Uint8Array(3*54)
  const packed=new Uint8Array(2*84)
  // Reverse the cell order and leave the middle cell untouched.
  for(const [i,cell] of [2,0].entries()){
    const start=84*i
    packed[start]=cell
    for(let a=0;a<6;a++){
      const k=3*a+cell
      data.set([150+k,150+k,150+k,43],4*k)
      split.set([100,100,100,255,0,64,0,255,127],9*k)
      packed.set([210+k,180+k,120+k,160],start+4+4*a)
      packed.set([150,160,90,0,0,85,255,0,85],start+28+9*a)
    }
  }
  const field={samples:2,packed,amount:0}
  const solve=ambientProbes(data,split,[field])
  const cases=Array.from({length:8},(_,i)=>[i&1,i>>1&1,i>>2&1])
  const level=(top,fall,t)=>Math.round(Math.sqrt((top-fall)**2*(1-t)+top**2*t))
  for(const [wash,desk,b] of [...cases,[.27,.68,.4]]){
    for(const angle of [0,.5,1]){
      const t=field.amount=transmittedLight('B',angle)
      solve(wash,desk,b)
      for(let k=0;k<18;k++){
        const actual=Array.from(data.subarray(4*k,4*k+4))
        if(k%3===1){assert.deepEqual(actual,[151,151,151,151]);continue}
        const shut=[wash,b,(64*wash+64*desk+127*b)/255].map(v=>level(150+k,100,v))
        const open=[level(210+k,150,b),level(180+k,160,desk),level(120+k,90,(wash+desk+b)/3),160]
        shut.push(43)
        assert.deepEqual(actual,shut.map((v,i)=>level(open[i],open[i]-v,t)))
      }
    }
  }
})

test('B and fold transfers share one draw target and skip inactive streams after warm-up',()=>{
  const door=new T.Group(),fold=new T.Group()
  door.userData.door={id:'B',closed:0,openAngle:-1.6}
  fold.userData.fold={id:'fold',amount:0}
  const meta={width:1,height:1,leaves:['B','fold'],transfer:[[1,1,1],[0,0,1]],tints:[1,1,1],bedBScale:64}
  const bytes=new Uint8Array(24+84+5*10)
  const volume=new T.Data3DTexture(new Uint8Array(24).fill(100),1,1,6)
  const split=new Uint8Array(54)
  split.set([80,0,0,0,0,0,255,0,0])
  bytes.fill(100,24+4,24+28)
  bytes.set([40,0,0,0,0,0,255,0,0],24+28)
  let pos=0,draws,target
  const renderer={
    getRenderTarget:()=>target,setRenderTarget:v=>{target=v},
    getClearColor:c=>c,getClearAlpha:()=>1,setClearColor(){},
    render(stage){
      assert.equal(target.texture,lighting.uniforms.hTransfer.value)
      draws=stage.children.map(({visible,material:{uniforms:u}})=>visible?[u.amount.value,u.scale.value]:null)
    }
  }
  const lighting=doorLight(renderer,meta,n=>bytes.subarray(pos,pos+=n),[door,fold],volume,split)
  assert.equal(pos,bytes.length)
  const levels=new T.Vector3(1,1,0)
  lighting.update(levels)
  assert.equal(draws.filter(Boolean).length,6)
  assert.equal(volume.image.data[0],20)
  lighting.update(levels)
  assert.equal(lighting.stats.updates,1)
  const version=volume.version
  lighting.update(levels.set(1,1,.25))
  assert.equal(volume.version,version+1)
  assert.equal(volume.image.data[0],53)
  assert.deepEqual(draws,[null,null,null,null,null,[.25,64]])
  door.rotation.y=-.8
  fold.userData.fold.amount=.5
  lighting.update(levels.set(.25,.5,.25))
  const t=transmittedLight('B',.5)
  assert.deepEqual(draws,[[t,0],[t*.25,64],[.125,64],[.75,4],[.5,4],[.25,64]])
  door.rotation.y=-1.6
  lighting.update(levels.set(1,1,0))
  assert.deepEqual(draws,[[1,0],null,null,null,null,null])
  assert.equal(volume.image.data[0],60)
  assert.equal(target,undefined)
  lighting.dispose()
  volume.dispose()
})

test('B receives the measured fraction of landing light as its door swings',()=>{
  // Median change in indirect light over ten receiver points from B 9.5.
  // Scene paths excluded the independently switched overhead light.
  const measured=[0,.018,.062,.13,.23,.321,.493,.671,.839,.952,1]
  for(const [i,f] of measured.entries())assert.ok(Math.abs(transmittedLight('B',i/10)-f)<.025)
})

test('bathroom transfer follows the independently traced swing and saturates smoothly',()=>{
  // Fraction of full indirect green at the inner door, counter and apron,
  // for the same environment and emitter, at nine angles.
  for(const [angle,expected] of [[.03,.001],[.08,.092],[.15,.236],[.25,.431],[.4,.688],[.523,.924],[.6,.976],[.8,1],[1,1]]){
    assert.ok(Math.abs(transmittedLight('PL',angle)-expected)<.03)
  }
  for(const id of ['PL','D','B']){
    assert.equal(transmittedLight(id,0),0)
    let previous=0
    for(let i=1;i<=500;i++){
      const value=transmittedLight(id,i/500)
      assert.ok(value>=previous && value<=previous+.004)
      previous=value
    }
    assert.equal(previous,1)
  }
})
