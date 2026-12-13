import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {batch} from '../src/lighting/batch.js'

test('A shared finish keeps separate reflection fields for the arms, table and floor',()=>{
  const scene=new T.Scene()
  const g=new T.PlaneGeometry(.4,.4)
  const m=new T.MeshStandardMaterial()
  const values=[undefined,0,1,1,.98,.27]
  const records=values.map((coat,i)=>{
    const node=new T.Mesh(g,m)
    node.userData.clearFinish=coat
    scene.add(node)
    return {node,g,m,count:g.index.count,start:0,offset:i*g.index.count,field:i}
  })
  scene.updateMatrixWorld()
  const {draws}=batch(scene,records,new Uint16Array(2*g.index.count*values.length))
  assert.equal(draws.length,values.length)
  const pairs=draws.map(o=>o.material.userData)
  for(const [i,coat] of values.entries()){
    const draw=pairs.find(p=>(p.field??0)===i)
    assert.ok(draw)
    assert.equal(draw.clearFinish,coat)
  }
  assert.equal(m.userData.field,undefined)
})

test('batches trim staging storage without welding UV seams or wrapping indices',()=>{
  for(const columns of [132,766]){
    const scene=new T.Scene()
    const g=new T.PlaneGeometry(2,1,columns,87),m=new T.MeshStandardMaterial()
    const node=new T.Mesh(g,m)
    node.scale.x=-1
    scene.add(node)
    scene.updateMatrixWorld()
    const count=g.index.count,source=g.index.array
    const charts=new Uint16Array(2*count)
    // The mirrored first triangle has the same source vertex as its
    // neighbour, but one corner samples a separate lightmap island.
    assert.equal(source[1],source[3])
    charts[2*2]=65432
    const records=[{node,m,g,count,start:0,offset:0,flip:true}]
    const {draws}=batch(scene,records,charts)
    const geo=draws[0].geometry,attrs=geo.attributes,idx=geo.index.array
    assert.equal(idx.length,count)
    assert.equal(attrs.position.count,g.attributes.position.count+1)
    assert.equal(idx.BYTES_PER_ELEMENT,columns===132?2:4)
    assert.notEqual(idx[2],idx[3])
    assert.equal(attrs.giUV.array[2*idx[2]],65432)
    assert.equal(attrs.giUV.array[2*idx[3]],0)
    for(const a of Object.values(attrs))assert.equal(a.array.byteLength,a.array.buffer.byteLength)
    for(let k=0;k<count;k++){
      const v=source[k+(k%3===0?0:k%3===1?1:-1)]
      assert.equal(attrs.position.getX(idx[k]),-g.attributes.position.getX(v)||0)
      assert.equal(attrs.position.getY(idx[k]),g.attributes.position.getY(v))
    }
    geo.dispose();draws[0].material.dispose()
    g.dispose();m.dispose()
  }
})
