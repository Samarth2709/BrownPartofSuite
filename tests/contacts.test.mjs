import test from 'node:test'
import assert from 'node:assert/strict'
import {Group} from 'three'
import {leafContacts} from '../src/lighting/contacts.js'

const leaf={x:.42,z:.028,w:.84,h:2.02,bottom:.01,half:.022}
const meta={ids:['A','D'],resolution:72,angles:[0,.026,.075,.17,.4,.66,.86,.962,1]}
function hinge(id,sign){
  const node=new Group()
  node.rotation.y=.137
  node.userData.leaf=leaf
  node.userData.door={id,closed:node.rotation.y,openAngle:sign*Math.PI/2}
  return node
}
const read=n=>new Uint8Array(n)
test('opposing leaf rotations interpolate the proper adjacent poses and never wrap',()=>{
  const a=hinge('A',1),d=hinge('D',-1)
  const maps=leafContacts(meta,read,[d,a])
  const ua=maps.lookup.get(a),ud=maps.lookup.get(d)
  const field=ua.hContactField.value
  assert.equal(field,ud.hContactField.value)
  assert.equal(field.image.data.length,72*162*8)
  assert.equal(ua.hLeafPose.value.x,0)
  assert.equal(ud.hLeafPose.value.x,4)
  for(let k=-5;k<=105;k++){
    a.rotation.y=a.userData.door.closed+k*Math.PI/200
    d.rotation.y=d.userData.door.closed-k*Math.PI/200
    maps.update()
    const [i,j,t]=ua.hLeafPose.value.toArray().slice(1)
    assert.equal(j,i+1)
    assert.ok(i>=0&&j<9&&t>=0&&t<=1)
    const current=meta.angles[i]*(1-t)+meta.angles[j]*t
    assert.ok(Math.abs(current-Math.max(0,Math.min(1,k/100)))<1e-12)
    const [a0,a1,s]=ud.hLeafPose.value.toArray().slice(1)
    assert.ok(Math.abs(meta.angles[a0]*(1-s)+meta.angles[a1]*s-current)<1e-12)
  }
  maps.dispose()
})
test('reject a missing hinge or a corrupt contact layout',()=>{
  assert.throws(()=>leafContacts(meta,read,[hinge('A',1)]),/rigid panel/)
  assert.throws(()=>leafContacts({...meta,resolution:71},read,[]),/layout/)
  const angles=[...meta.angles];angles[3]=angles[2]
  assert.throws(()=>leafContacts({...meta,angles},read,[]),/layout/)
  assert.equal(leafContacts(null,read,[]),null)
})
