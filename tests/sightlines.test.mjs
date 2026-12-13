import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {regionOf,sightlines} from '../src/sightlines.js'
import {reflectedCuts,covered} from '../src/visibility.js'
import {L} from '../src/layout.js'

// Sight lines through the corners of every aperture. A single visible point
// in an object's bounds is enough to retain that batch.
test('door corners admit sightlines through every single-entry room in either direction',()=>{
  const views=sightlines()
  const suite={...L.rooms,...L.closets,bath:L.baths.vanity,common:L.living}
  let samples=0
  for(const [id,b] of Object.entries(suite)){
    const middle=[.5*(b.x0+b.x1),b.y+b.h*.5,.5*(b.z0+b.z1)]
    const r=regionOf(middle)
    assert.equal(r.id,id)
    const {axis,u,gate:g,mid,dir}=r
    for(const x of [.03,.16,.5,.81,.97])for(const y of [.02,.15,.67,.98]){
      const point=[0,0,0]
      point[axis]=mid
      point[u]=g.lo[u]+(g.hi[u]-g.lo[u])*x
      point[1]=g.lo[1]+(g.hi[1]-g.lo[1])*y
      for(const distance of [.045,.2,.6]){
        const a=point.slice(),z=point.slice()
        a[axis]-=distance*dir
        z[axis]+=.086*dir
        a[u]+=.075*(.5-x)
        z[u]-=.075*(.5-x)*.086/distance
        for(const [eye,hit] of [[a,z],[z,a]]){
          const lo=hit.map(c=>c-.004),hi=hit.map(c=>c+.004)
          views.start(eye,()=>true)
          assert.equal(views.hidden({lo,hi,region:regionOf(lo,hi)}),false,id+' '+eye+' to '+hit)
          samples++
        }
      }
    }
  }
  assert.equal(samples,1320)
})
test('the recessed shower niche belongs to the bathroom, with a clear sightline',()=>{
  const views=sightlines(),lo=[6.026,.81,-.17],hi=[6.062,1.13,.175]
  assert.equal(regionOf(lo,hi).id,'bath')
  views.start([6.83,1.47,.85],()=>false)
  assert.equal(views.hidden({lo,hi,region:regionOf(lo,hi)}),false)
})
test('the solid wall beside a bedroom door masks a completely occluded batch',()=>{
  const views=sightlines(),lo=[9.08,2.27,3.78],hi=[9.35,2.63,4.22]
  views.start([10.9,2.56,.875],()=>true)
  assert.equal(views.hidden({lo,hi,region:null}),true)
  views.start([10.9,2.56,2.02],()=>true)
  assert.equal(views.hidden({lo:[9.28,2.26,2.05],hi:[9.37,2.81,2.25],region:null}),false)
})
test('tilted glass excludes every occluder crossing or behind its own plane',()=>{
  const normal=new Vector3(.36,0,.934).normalize()
  const plane={dir:normal,dot:0}
  const cut=mid=>({j:2,u:0,v:1,mid,a:-1,b:1,c:-1,d:1})
  const walls=[-1,-.27,.15,.26,.6,.8].map(cut)
  const active=reflectedCuts(walls,plane)
  assert.deepEqual(active.map(w=>w.mid),[.6,.8])
  const camera=[0,0,-1.3],box=z=>({lo:[-.08,0,z],hi:[.05,.09,z+.025]})
  assert.equal(covered(camera,box(.32),walls),true)
  assert.equal(covered(camera,box(.32),active),false)
  assert.equal(covered(camera,box(.72),active),true)
})
