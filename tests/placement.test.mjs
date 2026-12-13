import {test} from 'node:test'
import {strict as assert} from 'node:assert'
import {Group,Box3,Vector3,Raycaster} from 'three'
import {meshTree,crossings} from '../scripts/intersections.mjs'
import {bed} from '../src/bedrooms/bed.js'
import {mattress} from '../src/bedrooms/mattress.js'
import {nightstand} from '../src/bedrooms/nightstand.js'
import {dresser} from '../src/bedrooms/dresser.js'
import {tower} from '../src/bedrooms/tower.js'
import {dresserBag} from '../src/bedrooms/dresserBag.js'
import {floorLabel} from '../src/bedrooms/floorLabel.js'
import {sideBundle} from '../src/bedrooms/sideBundle.js'
import {floorPillow} from '../src/bedrooms/floorPillow.js'
import {readingLamp} from '../src/bedrooms/readingLamp.js'
import {cinch} from '../src/bedrooms/cinch.js'
import {cove} from '../src/detail/cove.js'
import {L} from '../src/layout.js'
import {duvet} from '../src/bedrooms/duvet.js'
import {pillows} from '../src/bedrooms/pillows.js'
import {pillowLead} from '../src/bedrooms/pillowLead.js'
import {endTable} from '../src/bedrooms/endTable.js'
import {chair} from '../src/bedrooms/chair.js'
import {sweater} from '../src/bedrooms/sweater.js'
import {desk} from '../src/bedrooms/desk.js'
import {runners} from '../src/bedrooms/runners.js'
import {studyLamp} from '../src/bedrooms/studyLamp.js'
import {notes} from '../src/bedrooms/notes.js'
import {peripherals} from '../src/bedrooms/peripherals.js'
import {monitor} from '../src/bedrooms/monitor.js'
import {buildWC} from '../src/bathroom/wc.js'
import {tissue} from '../src/bathroom/tissue.js'
import {brushes} from '../src/bathroom/brushes.js'
import {reeds} from '../src/bathroom/reeds.js'
import {blueCleaner} from '../src/bathroom/blueCleaner.js'
import {corner} from '../src/bathroom/corner.js'
import {access} from '../src/bathroom/access.js'

import {buildVanity} from '../src/bathroom/vanity.js'
import {pail} from '../src/bathroom/pail.js'
import {bathMat} from '../src/bathroom/bathMat.js'
import {vanityPaper} from '../src/bathroom/vanityPaper.js'

function tree(...builders){
  const group=new Group()
  for(const fn of builders)fn(group,'C')
  const tree=meshTree(group)
  assert.ok(tree.count>0)
  tree.name=builders.map(fn=>fn.name).join('+')
  return tree
}
function clear(entries){
  for(let i=0;i<entries.length;i++)for(let j=0;j<i;j++){
    const a=entries[i],b=entries[j]
    const hits=crossings(a,b)
    assert.equal(hits.length,0,a.name+' intersects '+b.name+' at '+hits[0]?.point.toArray())
  }
}
test('C · rolled pillow, overhang, rug, foot post and end table',()=>{
  const quilt=tree(duvet), cases=tree(pillows)
  assert.equal(crossings(quilt).length,0)
  assert.equal(crossings(cases).length,0)
  clear([quilt,cases,tree(bed),tree(endTable),tree(runners)])
})
test('All six mattresses bear on both rails and every slat, with one extra notch in C',()=>{
  for(const id of 'ABCDEF'){
    const g=new Group()
    const frame=bed(g,id), pad=mattress(g,id)
    const base=frame.getObjectByName('Slatted mattress base')
    const top=new Box3().setFromObject(base,true).max.y
    assert.ok(Math.abs(top-(id==='C'?.568:.492))<.0001)
    // Loose fabric extends below the rail on the aisle side. Compare the
    // underside and the actual bearing planes at the same X/Z positions.
    g.updateMatrixWorld()
    const fromAbove=new Raycaster(), fromBelow=new Raycaster()
    const down=new Vector3(0,-1,0),up=new Vector3(0,1,0)
    for(let i=-7;i<=7;i++)for(const z of [.073,.116,.307,.522,.825,.931,.968]){
      const x=1.4065+.138*i
      fromAbove.set(new Vector3(x,1,z),down)
      fromBelow.set(new Vector3(x,0,z),up)
      const wood=fromAbove.intersectObject(base,true)[0]?.point.y
      const cloth=fromBelow.intersectObject(pad,true)[0]?.point.y
      assert.ok(Math.abs(wood-top)<.0001,id+' base at '+[x,z])
      assert.ok(Math.abs(cloth-wood)<.0001,id+' mattress at '+[x,z])
    }
    assert.equal(crossings(meshTree(pad),meshTree(frame)).length,0)
    assert.equal(crossings(meshTree(pad)).length,0)
  }
})
test('D · the folded quilt and bedside lead clear the pillow, frame and nightstand',()=>{
  const objects=[duvet,pillows,pillowLead,bed,nightstand].map(make=>{
    const p=new Group()
    make(p,'D')
    const object=meshTree(p)
    assert.ok(object.count>0)
    object.name=make.name
    return object
  })
  clear(objects)
  for(const tree of objects.slice(0,2))assert.equal(crossings(tree).length,0,tree.name)
})
test('D · fan cord, bags, paper and rug clear one another at the dresser',()=>{
  clear([tower,dresser,dresserBag,sideBundle,floorLabel,floorPillow,runners].map(make=>{
    const p=new Group()
    make(p,'D')
    const object=meshTree(p)
    assert.ok(object.count>0)
    object.name=make.name
    return object
  }))
})
test('D · the return and the vinyl toe clear the lamp lead, cabinet and green sack',()=>{
  const r=L.rooms.D, face=r.lining.x1-r.x0
  const trim=new Group()
  cove(trim,'z',0,r.z1-r.lining.z0,face,1,0)
  const border=meshTree(trim)
  for(const make of [readingLamp,nightstand,cinch]){
    const furniture=new Group()
    make(furniture,'D')
    const box=new Box3().setFromObject(furniture,true)
    assert.ok(!box.isEmpty()&&box.min.x>face,make.name)
    assert.equal(crossings(border,meshTree(furniture)).length,0,make.name)
  }
})
test('C · turned chair and desk props have independent clearances',()=>{
  clear([tree(chair,sweater),tree(desk),tree(peripherals),tree(monitor),tree(studyLamp),tree(notes)])
})
test('WC · shelf, cleaning supplies, valve and wall-mounted china',()=>{
  const ceramic=buildWC(new Group()).getObjectByName('Vitreous china · integral trap and wash rim')
  assert.ok(new Box3().setFromObject(ceramic).min.y>.08)
  assert.equal(crossings(meshTree(ceramic)).length,0)
  clear([tree(buildWC),tree(tissue),tree(brushes),tree(access),tree(reeds),tree(blueCleaner),tree(corner)])
})

import {buildDining} from '../src/common/dining.js'
import {buildWindow} from '../src/common/window.js'
import {buildLounge} from '../src/common/lounge.js'
import {commonFit} from '../src/common/index.js'
test('Lounge · the print rests on the two-seat return without cutting into the upholstery',()=>{
  const lounge=new Group()
  buildLounge(lounge,commonFit)
  lounge.updateMatrixWorld(true)
  const sofa=lounge.getObjectByName('Maple tablet arm · 2 seats')
  const cushion=lounge.getObjectByName('Printed cushion · tangerine brushwork')
  assert.equal(crossings(meshTree(cushion),meshTree(sofa)).length,0)
  const underside=cushion.getObjectByName('Unbleached backing')
  const pos=underside.geometry.attributes.position
  const seats=sofa.getObjectsByProperty('name','Boxed seat · corded edge')
  const ray=new Raycaster(),v=new Vector3()
  ray.ray.direction.set(0,-1,0)
  let contacts=0
  for(let i=0;i<pos.count;i++){
    v.fromBufferAttribute(pos,i).applyMatrix4(underside.matrixWorld)
    ray.ray.origin.copy(v)
    ray.far=.0007
    if(ray.intersectObjects(seats,false).length)contacts++
  }
  assert.ok(contacts>=35,`Too little support for the print (${contacts} close samples)`)
})

test('Dining · all six chairs clear the table, satchel, sofa and window furniture',()=>{
  const dining=new Group(), windowWall=new Group(),lounge=new Group()
  buildDining(dining,commonFit)
  buildWindow(windowWall,commonFit)
  buildLounge(lounge,commonFit)
  dining.updateMatrixWorld(true)
  windowWall.updateMatrixWorld(true)
  const table=dining.getObjectByName('Dining · hardwood table for six')
  const seats=table.children.filter(o=>o.name==='Dining chair · bowed back')
  assert.equal(seats.length,6)
  assert.ok(windowWall.getObjectByName('Pet feeding and litter'))
  const fixed=[table.getObjectByName('Maple dining table'),table.getObjectByName('Place setting'),
    dining.getObjectByName('Soft bag and webbing'),windowWall,lounge]
  const trees=[...seats,...fixed].map((o,i)=>Object.assign(meshTree(o),{name:o.name+' '+i}))
  for(let index=0;index<seats.length;index++){
    const a=trees[index],wood=seats[index].getObjectByName('Bent maple back, seat and frame')
    assert.ok(Math.abs(a.box.min.y)<.0002)
    assert.ok(Math.abs(new Box3().setFromObject(wood,true).max.y-.8)<.0002)
    for(const b of trees.slice(index+1))clear([a,b])
  }
})

test('Sill mat, pail and scraps rest on the floor clear of the vanity',()=>{
  clear([tree(buildVanity),tree(pail),tree(bathMat),tree(vanityPaper)])
  for(const fn of [pail,bathMat,vanityPaper]){
    const p=new Group()
    fn(p)
    const box=new Box3().setFromObject(p,true)
    assert.ok(Math.abs(box.min.y)<.001,fn.name+' at '+box.min.y)
    assert.ok(box.min.z>-.30&&box.max.z<1.46)
    assert.ok(box.min.x>7.06&&box.max.x<8.62)
  }
})
