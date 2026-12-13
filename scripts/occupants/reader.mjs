// Pose the real reader mesh on the CPU so the hand and cuff checks
// include skinning, shoulders, breathing and the asymmetric grip.
import * as T from 'three'
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {student} from '../../src/life/people.js'
import {buildDining} from '../../src/common/dining.js'
import {commonFit} from '../../src/common/index.js'
import {meshTree,crossings} from '../intersections.mjs'

const dining=new T.Group(),root=new T.Group(),v=new T.Vector3()
buildDining(dining,commonFit)
const source=global.fetch,load=T.TextureLoader.prototype.load
T.TextureLoader.prototype.load=()=>new T.Texture()
global.fetch=async url=>new Response(await readFile('public'+url))
const act=await student(root)
global.fetch=source
T.TextureLoader.prototype.load=load

const [table,computer,satchel]=['Maple dining table','Laptop','Soft bag and webbing'].map(n=>meshTree(dining.getObjectByName(n)))
assert.equal(crossings(meshTree(root.getObjectByName('trainers')),satchel).length,0)
const notebook=root.getObjectByName('Pocket notebook')
const [hands,coat]=['wrists','sweater'].map(n=>root.getObjectByName(n))
const skin=hands.geometry.attributes
const wrist=hands.skeleton.bones.findIndex(b=>b.name==='wrists')
assert.ok(wrist>=0)
let neck=0,palms=0
for(let i=0;i<skin.position.count;i++){
  const atWrist=skin.skinIndex.getX(i)===wrist&&skin.skinWeight.getX(i)===1
  if(skin.position.getZ(i)<.21){
    assert.ok(!atWrist,'Neck skin moved with the book')
    neck++
  }else{
    assert.ok(atWrist,'Hand detached from the book')
    palms++
  }
}
assert.ok(neck>0&&palms>0)
let low=Infinity,high=-Infinity
function pose(m){
  const g=new T.BufferGeometry()
  const count=m.geometry.attributes.position.count
  const attr=new T.BufferAttribute(new Float32Array(count*3),3)
  m.skeleton.update()
  let cuff=Infinity
  for(let i=0;i<count;i++){
    m.getVertexPosition(i,v).applyMatrix4(m.matrixWorld)
    attr.setXYZ(i,v.x,v.y,v.z)
    if(m===coat&&v.y>.715&&v.z>2.682)cuff=Math.min(cuff,v.y)
  }
  if(m===coat){
    low=Math.min(low,cuff)
    high=Math.max(high,cuff)
  }
  g.setAttribute('position',attr)
  g.setIndex(m.geometry.index)
  const obj=new T.Mesh(g,m.material)
  obj.name=m.name
  return meshTree(obj)
}
const count=Number(process.argv[2])||64
for(let i=0;i<count;i++){
  const t=i*1.49
  act(t)
  root.updateMatrixWorld(true)
  const book=meshTree(notebook)
  for(const part of [book,pose(hands),pose(coat)]){
    for(const other of [table,computer,book,satchel]){
      if(part===other)continue
      const hits=crossings(part,other,{tolerance:.00004})
      if(hits.length){
        const {f,g,point}=hits[0]
        assert.fail('At '+t+'s '+f.obj.name+' crosses '+g.obj.name+' at '+point.toArray().join(', '))
      }
    }
  }
}
assert.ok(low>=commonFit.table.h-.0001&&high<commonFit.table.h+.0005,'Sleeve lost table contact')
console.log({count,table:commonFit.table.h,sleeve:[low,high]})
