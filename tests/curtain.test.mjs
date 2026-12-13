import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {buildCurtain} from '../src/bathroom/curtain.js'
import {collect} from '../src/lighting/scene.js'
import {meshTree,crossings} from '../scripts/intersections.mjs'
import {baths} from '../src/layout.js'
import poses from '../src/poses.json' with {type:'json'}

function fixture(){
  const scene=new T.Scene()
  const g=buildCurtain(scene)
  const data=collect(scene,[])
  const panel=g.getObjectByName('Moving shower screen')
  const [metal,cloth]=panel.children
  return {g,data,panel,metal,cloth,fold:panel.userData.fold}
}

test('Gathered fabric and sliding rings share the dynamic lighting path',()=>{
  const {data,panel,metal,cloth,fold}=fixture()
  assert.equal(data.folds.length,1)
  assert.equal(data.folds[0],panel)
  assert.equal(fold.id,'shower')
  assert.deepEqual(data.moving.map(s=>s.node.uuid),[metal.uuid,cloth.uuid])
  assert.ok(data.surfaces.every(s=>s.node!==cloth && s.node!==metal))
  const geo=cloth.geometry
  const initial=geo.attributes.position.array.slice()
  let version=geo.attributes.position.version
  fold.set(0)
  assert.equal(geo.attributes.position.version,version,'stationary shadows stay cached')
  for(const t of [.07,.25,.455,.5,.60,.75,.99,1,.35,0]){
    fold.set(t)
    assert.ok(geo.attributes.position.version>version)
    version=geo.attributes.position.version
    for(const {geometry:g} of [metal,cloth]){
      const current=new T.Box3().setFromBufferAttribute(g.attributes.position)
      const swept=g.boundingBox.clone().expandByScalar(1e-6)
      assert.ok(swept.containsBox(current),'full movement fits the broad phase for shadows')
      const nor=g.attributes.normal,v=new T.Vector3()
      for(let i=0;i<nor.count;i++)assert.ok(Math.abs(v.fromBufferAttribute(nor,i).length()-1)<.001)
    }
  }
  assert.deepEqual(initial,geo.attributes.position.array)
})

test('Rings stay on the rail with the cloth retained by the rolled eyelets',()=>{
  const {g,metal,cloth,fold}=fixture()
  const rail=meshTree(g.children[0])
  const p=metal.geometry.attributes.position, stride=p.count/7
  // Each repeated assembly starts with a 24-segment tube with six sides.
  const wireVertices=(24+1)*(6+1)
  for(const t of [0,.375,.5,.875,1]){
    fold.set(t)
    const rings=meshTree(metal),fabric=meshTree(cloth)
    assert.equal(crossings(rings,rail).length,0)
    assert.equal(crossings(rings).length,0)
    assert.equal(crossings(fabric).length,0)
    const contacts=crossings(rings,fabric)
    assert.ok(contacts.every(({f})=>f.indices[0]%stride>=wireVertices),'wire passes through holes')
    assert.equal(new Set(contacts.map(({f})=>Math.floor(f.indices[0]/stride))).size,7)
    for(let start=0;start<p.count;start+=stride){
      let closest=Infinity
      for(let i=start;i<start+wireVertices;i++)closest=Math.min(closest,Math.hypot(p.getX(i),p.getY(i)))
      assert.ok(Math.abs(closest-.0125)<.0003,'wire seated on rail')
    }
  }
})

test('Curtain screens the curb from the vanity and opens for the shower',()=>{
  const {fold,cloth}=fixture()
  const camera=new T.PerspectiveCamera(62.553,16/9,.01,8)
  const ray=new T.Raycaster()
  const visible=(x,y)=>{ray.setFromCamera({x:x/480-1,y:1-y/270},camera);return !!ray.intersectObject(cloth).length}
  for(const time of [135,116,118,135]){
    const {position,angles}=poses.find(q=>q.t===time)
    const [yaw,pitch,roll]=angles.map(T.MathUtils.degToRad)
    camera.position.fromArray(position)
    camera.rotation.set(pitch,yaw,roll,'YXZ')
    camera.updateMatrixWorld()
    fold.follow(camera.position)
    if(time===135){
      assert.equal(fold.amount,0)
      for(const y of [40,200,350,490]){
        assert.ok(visible(55,y))
        assert.ok(!visible(324,y))
      }
    }else{
      assert.equal(fold.amount,1)
      for(const y of [48,270,500])for(const x of [45,485,910])assert.ok(!visible(x,y))
    }
  }
  const {x,z0,z1}=baths.showerOpening
  for(const y of [-1.245,2.955,4.355]){
    fold.follow({x,y,z:(z0+z1)/2})
    assert.equal(fold.amount,0,'stairs and bedrooms do not trigger the curtain')
  }
})
