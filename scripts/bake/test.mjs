// Isolated bake regression suite. Never reads or overwrites public/gi.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import * as T from 'three'
import { collect, corner, daylightPortals, sunDir } from '../../src/lighting/scene.js'
import { L } from '../../src/layout.js'
import { ambientProbes } from '../../src/lighting/probes.js'
import { setupLighting } from '../../src/lighting/index.js'
import { batch, batchDoors } from '../../src/lighting/batch.js'
import { buildWorld } from './fixture.mjs'
import { barriers, fullyBlocked, sweptDoors, crossesDoor } from '../../src/lighting/occluders.js'

function bake(...flags) {
  const options = {sealed: flags.includes('--sealed'), skyOnly: flags.includes('--sky-only'),
    neutral: flags.includes('--neutral'),circuit: +((flags.find(x=>x.startsWith('--circuit='))??'').split('=')[1]||0)}
  execFileSync(process.execPath, ['scripts/bake/index.mjs', '--fixture', ...flags, '--res=13', '--spp=48',
    '--probe-cm=35'], {stdio:'pipe'})
  const path = 'private/lighting/output/'
  const meta = JSON.parse(readFileSync(path+'lighting.json'))
  const full = gunzipSync(readFileSync(path+'radiance.bin.gz'))
  assert.equal(meta.format,7)
  const length=meta.transfer.reduce((n,[count,cells,bedB])=>n+count*24+cells*84+bedB*10,0)
  const tail=full.length-meta.tints.reduce((n,count)=>n+10*count,0)
  const raw=full.subarray(0,tail-length),transfer=full.subarray(raw.length,tail),tints=full.subarray(tail)
  const { scene, lights } = buildWorld({...options,opened:flags.includes('--fixture-open')})
  const portals=flags.includes('--no-portals')?[]:[[-.05,.84,2.12,.96,3.04,0,0,0,4,2.48,4]]
  const data = collect(scene, lights, portals)
  assert.equal(data.signature, meta.signature)
  assert.ok(meta.half && meta.occlusion)
  const coords = new Uint16Array(raw.buffer, raw.byteOffset, meta.staticCorners*2)
  const map = new Uint16Array(raw.buffer, raw.byteOffset + coords.byteLength, meta.width * meta.height * 4)
  const cells = meta.dimensions.reduce((a,b)=>a*b,1)
  const grid = raw.subarray(coords.byteLength + map.byteLength, coords.byteLength + map.byteLength + cells*24)
  const curved=meta.curvedShadows,pages=meta.shadowPages
  const maskBytes=4*(pages?pages[0]**2*pages[1]:meta.width*meta.height*(meta.shadowLayers||0))
  const coverageBytes=meta.width*meta.height*4+maskBytes+
    (curved?curved.rows*8192+curved.palettes*8:0)
  assert.equal(raw.length, coords.byteLength + map.byteLength + cells*82 + (meta.captures.length+meta.offCaptures.length) * 2 *
    meta.envSize**2 + coverageBytes)
  function floor(x,z,mask=false) {
    const s = data.surfaces[0]
    const point = new T.Vector3(x,0,z)
    for (let j=0; j<s.count; j+=3) {
      const tri = new T.Triangle(...[0,1,2].map(k => new T.Vector3()
        .fromBufferAttribute(s.g.attributes.position,corner(s,j+k)).applyMatrix4(s.node.matrixWorld)))
      if (tri.getNormal(new T.Vector3()).y < .99 || !tri.containsPoint(point)) continue
      const w = tri.getBarycoord(point,new T.Vector3()).toArray()
      const offset = channel => w.reduce((sum,v,i)=>sum+v*coords[2*(s.offset+j+i)+channel]/65535,0)
      const k = 4*(Math.floor(offset(0)*meta.width) + Math.floor(offset(1)*meta.height)*meta.width)
      if(mask==='index')return k>>2
      if(mask) return raw[base+meta.width*meta.height*4+k]/255
      return Array.from(map.subarray(k,k+4), (h,i)=>T.DataUtils.fromHalfFloat(h)**2*(i===3?1:16))
    }
    throw Error('No floor triangle')
  }
  function region(x,z) {
    const mean = [0,0,0,0]
    for (let a=-2; a<=2; a++) for (let b=-2; b<=2; b++)
      floor(x+a*.08,z+b*.08).forEach((v,i)=>mean[i]+=v/25)
    return mean
  }
  const rooms=raw.subarray(coords.byteLength + map.byteLength + cells*24,
    coords.byteLength + map.byteLength + cells*28)
  const base=raw.length-coverageBytes
  const fractions=raw.subarray(base,base+meta.width*meta.height*4)
  const start=coords.byteLength+map.byteLength
  const split=raw.subarray(start+cells*28,start+cells*82)
  const env=raw.subarray(start+cells*82,base)
  return {scene, lights, data, raw, transfer,region, coords, grid, split, meta, floor, rooms, fractions, map,env,tints}
}

test('only the lower B window faces night and the daylight rectangles affect the signature',()=>{
  assert.equal(daylightPortals.length,6)
  for(const room of [L.living,...Object.values(L.rooms)]){
    const w=room.window
    assert.equal(daylightPortals.some(([x,sill,head,z0,z1])=>
      Math.abs(w.x-x)<.22 && sill===w.sill && head===w.head && z0===w.z0 && z1===w.z1),room!==L.rooms.B)
  }
  // The separate live direction points west. From the east sill it hits
  // the ceiling before it could reach the open door at the opposite wall.
  const room=L.rooms.B
  assert.ok(sunDir.x<0 && room.window.sill+(room.x1-room.x0)*sunDir.y/-sunDir.x>room.y+room.h)
  const scene=new T.Scene()
  const normal=collect(scene,[]).signature
  assert.notEqual(collect(scene,[],daylightPortals.slice(1)).signature,normal)
  const changed=structuredClone(daylightPortals)
  changed[0][1]+=.01
  assert.notEqual(collect(scene,[],changed).signature,normal)
})

test('importance sampling the window preserves sky power and reduces noise', () => {
  const reference=bake('--sky-only','--spp=384')
  const assisted=bake('--sky-only','--spp=16')
  const standard=bake('--sky-only','--spp=16','--no-portals')
  assert.equal(assisted.meta.windowSamples,1)
  assert.equal(standard.meta.windowSamples,0)
  assert.notEqual(assisted.meta.signature,standard.meta.signature)
  function error(sample) {
    let a=0,b=0,e=0,n=0
    for(let i=0;i<42;i++)for(let j=0;j<38;j++){
      const p=[.26+i*.082,.36+j*.085]
      const ref=reference.floor(...p)[3],value=sample.floor(...p)[3]
      a+=ref;b+=value;e+=(ref-value)**2;n++
    }
    return {delta:Math.abs(b/a-1),rmse:Math.sqrt(e/n)}
  }
  const ab=error(assisted),un=error(standard)
  console.log('Sky fractions', {ab,un})
  assert.ok(ab.delta<.045)
  assert.ok(ab.rmse<un.rmse*.65)
})

test('switching the channel moves traced bounce independently in surfaces and probes', () => {
  const wash=bake('--circuit=1'),desk=bake('--circuit=2')
  assert.notEqual(wash.meta.signature,desk.meta.signature)
  assert.equal(wash.meta.circuits,true)
  assert.ok(wash.meta.tints[0]>0)
  assert.equal(wash.meta.tints[1],0)
  assert.deepEqual(desk.meta.tints,[0,wash.meta.tints[0],0])
  assert.deepEqual(wash.tints,desk.tints)
  assert.ok(wash.meta.offCaptures.length>0)
  assert.deepEqual(wash.meta.offCaptures.map(([id])=>[id,1]),desk.meta.offCaptures)
  assert.ok(wash.meta.offCaptures.every(([,circuit])=>circuit===0))
  assert.deepEqual(wash.env,desk.env)
  let dimmer=0,unchangedSky=0
  const stride=wash.meta.envSize**2*2
  wash.meta.offCaptures.forEach(([id],i)=>{
    const before=id*stride,after=(wash.meta.captures.length+i)*stride
    for(let t=0;t<stride;t+=4){
      const a=wash.env[before+t],b=wash.env[after+t]
      assert.ok(a>=b)
      if(a>b+3)dimmer++
      // Require the entire bright, blue-dominant sky sample to be invariant.
      const sky=wash.env.subarray(before+t,before+t+3)
      if(sky[2]>64&&sky[2]>1.6*a && sky.equals(wash.env.subarray(after+t,after+t+3)))unchangedSky++
    }
  })
  assert.ok(dimmer>50,'Lamp switch must dim its own reflections')
  assert.ok(unchangedSky>50,'Switch should preserve outdoor radiance')
  assert.deepEqual(wash.map,desk.map)
  for(const channel of ['rooms','fractions']){
    const a=wash[channel],b=desk[channel]
    let active=0
    for(let i=0;i<a.length;i+=4){
      assert.equal(a[i+1],b[i+2],channel+" at "+i)
      assert.equal(a[i+2],0)
      assert.equal(b[i+1],0)
      if(a[i+1]>35)active++
    }
    assert.ok(active>30,'Missing switched contribution for '+channel)
  }
})

// Exercise the same switch and hinge implementation as the renderer.
function probeField(b) {
  const out=new Uint8Array(b.grid)
  let pos=0
  const fields=b.meta.transfer.map(([count,samples,bedB])=>{
    pos+=count*24
    const packed=b.transfer.subarray(pos,pos+84*samples)
    pos+=84*samples+10*bedB
    for(let i=0;i<samples;i++)assert.equal(packed.readUInt16LE(i*84+82),0)
    return {samples,packed,amount:0}
  })
  assert.equal(pos,b.transfer.length)
  const update=ambientProbes(out,b.split,fields)
  return (wash,desk,t=0,bedB=1)=>{
    if(fields.length)fields[0].amount=t
    update(wash,desk,bedB)
    return out.slice()
  }
}

test('directional probe switches preserve daylight and opposing wall colours',()=>{
  const bath=bake('--circuit=1'),study=bake('--circuit=2'),bedroom=bake('--circuit=3')
  const a=probeField(bath),b=probeField(study),c=probeField(bedroom)
  const full=new Uint8Array(bath.grid)
  const off=a(0,1)
  assert.deepEqual(off,b(1,0))
  assert.deepEqual(a(1,0),full)
  assert.deepEqual(b(0,1),full)
  assert.deepEqual(a(.37,0,.62),b(0,.37,.62))
  for(const angle of [0,.5,1])for(const level of [0,.37,1]){
    const t=Math.sin(angle*Math.PI*.5)
    assert.deepEqual(c(.82,.13,t,level),a(level,0,t))
  }
  assert.deepEqual(bedroom.meta.offCaptures,bath.meta.offCaptures.map(([id])=>[id,2]))
  assert.deepEqual(bedroom.meta.captures,bath.meta.captures)
  assert.deepEqual(bedroom.env,bath.env)
  const half=a(.5,1)
  let changed=0,opposite=0
  const stride=full.length/6
  for(let i=0;i<full.length;i++){
    if(i%4===3){
      assert.equal(off[i],full[i])
      assert.equal(half[i],full[i])
    }else{
      assert.ok(off[i]<=full[i])
      assert.equal(half[i],Math.round(Math.sqrt(.5*(off[i]**2+full[i]**2))))
      if(off[i]<full[i])changed++
      if(i<stride&&Math.abs(full[i]-off[i]-full[i+stride]+off[i+stride])>8)opposite++
    }
  }
  assert.ok(changed>300)
  assert.ok(opposite>30)
  const sky=bake('--sky-only')
  assert.deepEqual(sky.meta.dimensions,bath.meta.dimensions)
  let error=0,average=0,visible=0
  for(let i=0;i<full.length;i+=4){
    const lighting=1-bath.rooms[1+(i%stride)]/255
    for(let c=0;c<3;c++){
      const k=i+c, target=sky.grid[k]**2
      if(full[k]>0){
        visible++
        error+=Math.abs(off[k]**2-target)
        average+=Math.abs(full[k]**2*lighting-target)
      }
    }
  }
  console.log('Unlit probe RGB error',{scalar:16*average/65025/visible,directional:16*error/65025/visible})
  assert.ok(error<average*.65)
})

test('shared smooth vertices fetch one finite irradiance sample across UV seams',()=>{
  const {data,coords,map,meta}=bake()
  assert.ok(meta.vertexIrradiance)
  const samples=data.surfaces.filter(s=>s.curved)
  assert.ok(samples.length)
  let seams=0
  for(const s of samples){
    const locations=new Map(),p=s.g.attributes.position,n=s.g.attributes.normal
    for(let j=0;j<s.count;j++){
      const k=corner(s,j),index=2*(s.offset+j)
      const addr=Math.floor(coords[index]/65535*meta.width)+
        Math.floor(coords[index+1]/65535*meta.height)*meta.width
      assert.ok(addr>=0&&addr<meta.width*meta.height)
      for(let m=0;m<4;m++)assert.ok(Number.isFinite(T.DataUtils.fromHalfFloat(map[4*addr+m])))
      const key=[p.getX(k),p.getY(k),p.getZ(k),n.getX(k),n.getY(k),n.getZ(k)].map(x=>Math.round(x*1e6)).join('/')
      const other=locations.get(key)
      if(other){
        assert.equal(other.addr,addr)
        if(other.k!==k)seams++
      }else locations.set(key,{k,addr})
    }
  }
  assert.ok(seams>5)
})

test('sealed room stays dark and glazing admits directional blue sky', () => {
  const closed = bake('--sealed')
  const open = bake('--sky-only')
  assert.ok(Math.max(...closed.region(.57,2)) < .0001)
  assert.ok(open.region(.57,2)[3] > .015)
  assert.ok(open.region(.57,2)[2] > open.region(.57,2)[0])
  assert.ok(open.region(5.25,2)[3] < .001)
})

test('outside probes cannot inject sky into an enclosed room',()=>{
  const {grid,meta}=bake('--sealed')
  const [nx,ny,nz]=meta.dimensions
  const [ox,oy,oz]=meta.origin
  const step=meta.step
  // Include the exterior row interpolated by the soles of moving objects.
  const minY=Math.floor((0-oy)/step),maxY=Math.ceil((2.48-oy)/step)
  for(let y=minY;y<=maxY;y++)for(let x=0;x<nx;x++)for(let z=0;z<nz;z++){
    if(ox+x*step<.2||ox+x*step>5.8||oz+z*step<.2||oz+z*step>3.8)continue
    for(let j=0;j<6;j++){
      const k=x+nx*(y+ny*(z+nz*j))
      assert.equal(grid[k*4+3],0,'Sky in sealed interior at '+[x,y,z,j])
    }
  }
})

test('additional bounces transfer energy and cabinet color', () => {
  const single = bake('--bounces=1')
  const mult = bake('--bounces=5')
  const gray = bake('--bounces=5','--neutral')
  const nearCabinet = mult.region(1.78,.94), control = gray.region(1.78,.94)
  assert.ok(nearCabinet[0] > single.region(1.78,.94)[0]*1.15)
  assert.ok(nearCabinet[0]/nearCabinet[1] > control[0]/control[1]*1.08)
  assert.ok(mult.region(5.25,2)[0] < nearCabinet[0]*.08)
  assert.ok(mult.grid.some(x=>x>0))
  assert.notDeepEqual(mult.grid, single.grid)
})

test('sample seeds are independent of thread scheduling', () => {
  const a = bake('--threads=1'), b = bake('--threads=5')
  assert.equal(a.raw.compare(b.raw),0)
  assert.equal(a.transfer.compare(b.transfer),0)
  const {draws} = batch(b.scene, b.data.surfaces, b.coords)
  const doors = batchDoors(b.data.moving)
  assert.ok(draws.length < b.data.surfaces.length / 2)
  assert.ok(doors.draws.length > 0)
  for (const mesh of draws) {
    const {giUV,position} = mesh.geometry.attributes
    assert.equal(giUV.count,position.count)
    assert.ok(giUV.array.every(u=>u>0 && u<65535))
  }
  assert.equal(draws.reduce((n,m)=>n+(m.geometry.index?.count??m.geometry.attributes.position.count),0),
    b.data.staticCorners)
})

test('static masks omit the door, live shadows cover its entire swing', () => {
  const {data,floor,meta} = bake()
  assert.equal(meta.shadowLayers,1)
  assert.ok(meta.captures.some(c=>c[0]>4.1), 'dark room needs its own reflection capture')
  assert.equal(floor(4.5,2,true),1, 'authored door must not shadow the mask')
  assert.equal(floor(4.5,3.5,true),0, 'fixed wall must block the lamp')
  const planes = barriers(data.surfaces)
  const sweeps = sweptDoors(batchDoors(data.moving))
  const p = data.sources[0].p.toArray()
  assert.equal(fullyBlocked(planes,p,[4.5,0,2],.5),false)
  assert.equal(fullyBlocked(planes,p,[4.5,0,3.5],.5),true)
  assert.equal(crossesDoor(sweeps,p,[4.5,0,2],.25),true)
  assert.equal(crossesDoor(sweeps,p,[4.6,0,1.31],.25),true)
  assert.equal(crossesDoor(sweeps,p,[2,0,2],.25),false)
})


test('light cells retain partial views of extended emitters at wall edges', () => {
  const wall = [{i:0,u:1,v:2,mid:0,x0:-2,x1:2,y0:-1,y1:1}]
  const p = [-2,0,0], q = [2,0,1.55]
  assert.equal(fullyBlocked(wall,p,q,.5),true)
  assert.equal(fullyBlocked(wall,p,q,.5,.2),false)
  assert.equal(fullyBlocked(wall,q,p,.5,.2),false)
  assert.equal(fullyBlocked(wall,p,[2,0,.5],.5,.2),true)
})

test('sparse door contributions reproduce an independently traced open room',()=>{
  const shut=bake('--spp=96','--circuit=1')
  const open=bake('--spp=96','--circuit=1','--fixture-open','--fixed-doors')
  const {transfer,meta}=shut, [points,samples]=meta.transfer[0]
  assert.deepEqual(meta.leaves,['A'])
  assert.ok(points>3000 && samples>180)
  assert.equal(open.transfer.length,0)
  const corrections=new Map()
  for(let i=0;i<points;i++){
    const x=transfer.readInt16LE(24*i),y=transfer.readInt16LE(24*i+2)
    const k=x+y*meta.width
    assert.ok(x>=0 && x<meta.width && y>=0 && y<meta.height)
    assert.ok(!corrections.has(k))
    const c=Array.from({length:10},(_,channel)=>{
      const q=transfer.readInt16LE(24*i+4+channel*2)/32767
      return 4*q*Math.abs(q)
    })
    assert.ok(c.slice(6,9).every(v=>v===0))
    corrections.set(k,c)
  }
  function unlitField(bake){
    const {meta,tints,fractions}=bake
    const colours=new Map()
    for(let i=0;i<meta.tints[0];i++){
      const k=tints.readInt16LE(10*i)+meta.width*tints.readInt16LE(10*i+2)
      assert.ok(k>=0 && k<meta.width*meta.height && !colours.has(k))
      colours.set(k,Array.from({length:3},(_,c)=>{
        const v=tints.readInt16LE(10*i+4+2*c)/32767
        return 4*v*Math.abs(v)
      }))
    }
    return (x,z)=>{
      const key=bake.floor(x,z,'index')
      const unlit=bake.floor(x,z).slice(0,3).map(v=>v*(1-fractions[4*key+1]/255))
      const tint=colours.get(key)
      return {unlit,corrected:unlit.map((v,c)=>v+(tint?.[c]??0))}
    }
  }
  const closedField=unlitField(shut),openedField=unlitField(open)
  let oldError=0,darkError=0
  let gained=0,on=0,off=0,error=0,count=0
  for(let x=4.25;x<5.6;x+=.1)for(let z=1.4;z<2.45;z+=.1){
    const a=shut.floor(x,z),b=open.floor(x,z)
    const q=corrections.get(shut.floor(x,z,'index'))??Array(10).fill(0)
    const from=closedField(x,z),to=openedField(x,z)
    for(let j=0;j<3;j++){
      oldError+=Math.abs(from.unlit[j]+q[j]-to.unlit[j])
      darkError+=Math.abs(from.corrected[j]+q[j]-to.corrected[j])
      gained+=b[j]-a[j];on+=q[j]+q[3+j];off+=q[j]
      error+=Math.abs(a[j]+q[j]+q[j+3]-b[j])
      count++
    }
  }
  console.log('Open leaf, switched lamp',{gain:gained/count,delta:on/count,unlit:off/count,mae:error/count})
  assert.ok(gained/count>.012)
  assert.ok(off<on*.6)
  assert.ok(error/count<.004)
  console.log('Unlit doorway RGB error',{scalar:oldError/count,corrected:darkError/count})
  assert.ok(darkError/count<.001)
  assert.ok(darkError<oldError*.4)
})

test('B adds positive bounce to planar and curved samples and independent signed door changes',()=>{
  const flags=['--high','--spp=96','--curved-shadows']
  const full=bake(...flags)
  const shut=bake(...flags,'--circuit=3')
  const open=bake(...flags,'--circuit=3','--fixture-open','--fixed-doors')
  const {meta,transfer}=shut
  assert.equal(meta.envSize,256)
  assert.equal(meta.bounces,6)
  assert.ok(meta.bedBScale>4)
  assert.deepEqual(meta.tints.slice(0,2),[0,0])
  assert.deepEqual(shut.fractions,full.fractions,'AO, cone and curved palette must be unchanged')
  function unpack(bytes,b) {
    const values=new Map()
    for(let i=0;i<bytes.length;i+=10){
      const k=bytes.readInt16LE(i)+b.meta.width*bytes.readInt16LE(i+2)
      assert.ok(!values.has(k) && k>=0 && k<b.meta.width*b.meta.height)
      values.set(k,[4,6,8].map(offset=>{
        const value=bytes.readInt16LE(i+offset)/32767
        assert.ok(Math.abs(value)<1,'saturated B record')
        return b.meta.bedBScale*value*Math.abs(value)
      }))
    }
    return values
  }
  const steady=unpack(shut.tints,shut),opened=unpack(open.tints,open)
  const [points,cells,count]=meta.transfer[0]
  const delta=unpack(transfer.subarray(24*points+84*cells),shut)
  assert.equal(steady.size,meta.tints[2])
  assert.equal(delta.size,count)
  const {first}=meta.curvedShadows
  const rgb=(b,k,c)=>16*T.DataUtils.fromHalfFloat(b.map[k*4+c])**2
  let curved=0,positive=0,negative=0
  for(let k=0;k<meta.width*meta.height;k++){
    assert.equal(shut.map[k*4+3],full.map[k*4+3])
    const lamp=steady.get(k)
    if(lamp && k>=first && k<first+meta.smoothVertices)curved++
    for(let c=0;c<3;c++){
      const add=lamp?.[c]??0
      assert.ok(add>=0)
      const ref=rgb(full,k,c)
      assert.ok(Math.abs(rgb(shut,k,c)+add-ref)<.0005+.002*ref)
    }
  }
  assert.ok(curved>20)
  for(const change of delta.values()){
    if(change[0]>.005)positive++
    if(change[0]<-.005)negative++
  }
  assert.ok(positive>100 && negative>100)
  // Compare both endpoints against another trace inside the untapered
  // region on the far side of the door, including a dimmed B lamp.
  const constant=new Map()
  for(let i=0;i<points*24;i+=24){
    const k=transfer.readInt16LE(i)+meta.width*transfer.readInt16LE(i+2)
    const q=transfer.readInt16LE(i+4)/32767
    constant.set(k,4*q*Math.abs(q))
    assert.ok(transfer.subarray(i+10,i+22).every(v=>v===0))
  }
  let gain=0
  for(let x=4.25;x<5.5;x+=.1)for(let z=1.4;z<2.4;z+=.1){
    const k=shut.floor(x,z,'index')
    const change=delta.get(k)?.[0]??0
    gain+=change
    for(const b of [0,.35,1]){
      const from=rgb(shut,k,0)+b*(steady.get(k)?.[0]??0)
      const to=rgb(open,k,0)+b*(opened.get(k)?.[0]??0)
      assert.ok(Math.abs(from+(constant.get(k)??0)+b*change-to)<.002)
    }
  }
  assert.ok(gain>1)
})

test('fixture bytes feed the runtime loader, mobile receiver, light list and reflection anchors',async t=>{
  const {scene,lights,data,meta,grid}=bake('--circuit=3','--curved-shadows','--packed-shadows')
  const lamp=data.extras.find(n=>n.material.name==='diffuser')
  lamp.material=lamp.material.clone()
  lamp.material.userData.circuit=3
  const intensity=lamp.material.emissiveIntensity
  const prop=new T.Mesh(new T.SphereGeometry(.07),new T.MeshStandardMaterial({roughness:.16,metalness:.94}))
  prop.userData.dynamic=prop.userData.noBake=true
  prop.position.set(1,1,2)
  scene.add(prop)
  // The fixture signature above was checked with its own window. Supply
  // the runtime's default six-window signature for this in-memory scene.
  const signature=collect(scene,lights).signature
  const packed=readFileSync('private/lighting/output/radiance.bin.gz')
  t.mock.method(globalThis,'fetch',async path=>{
    if(path==='lighting.json')return Response.json({...meta,signature})
    assert.equal(path,'radiance.bin.gz?v='+signature)
    return new Response(packed)
  })
  const renderer={
    getContext:()=>({clearBufferfv(){}}),getRenderTarget:()=>null,setRenderTarget(){},
    getClearColor:c=>c,getClearAlpha:()=>1,setClearColor(){},render(){}
  }
  const lighting=await setupLighting(renderer,scene,new T.PerspectiveCamera(),lights,{path:''})
  t.after(()=>lighting.dispose())
  assert.ok(lighting.stats.maskedShadows && lighting.stats.smoothShadows)
  function patch(node) {
    const shader={...T.ShaderLib.standard,uniforms:{},defines:{}}
    node.material.onBeforeCompile(shader,renderer)
    return shader
  }
  const surface=patch(lighting.batches[0]),mobile=patch(prop)
  assert.equal(surface.defines.H_TRANSFER,1)
  assert.equal(surface.defines.H_PAGES,1)
  assert.equal(mobile.defines.H_TRANSFER,undefined)
  const {hSources,hCircuits,hVolume,hEnv,hAnchorBase}=surface.uniforms
  assert.equal(mobile.uniforms.hVolume,hVolume)
  assert.equal(mobile.uniforms.hEnv,hEnv)
  const table=hSources.value.image
  assert.equal(table.data[11],7,'directional circuit 3')
  assert.equal(hEnv.value.image.depth,meta.captures.length+meta.offCaptures.length)
  meta.offCaptures.forEach(([id,circuit],i)=>{
    assert.equal(circuit,2)
    assert.equal(table.data[(hAnchorBase.value+id)*table.width*4+11],meta.captures.length+i)
  })
  lighting.setCircuits(1,1,0)
  lighting.update()
  assert.equal(lamp.material.emissiveIntensity,0)
  assert.deepEqual(hCircuits.value.toArray(),[1,1,0])
  assert.ok(hVolume.value.image.data.some((v,i)=>v<grid[i]))
  const redraws=lighting.stats.shadows.redraws
  prop.position.set(5,1,2)
  prop.updateMatrixWorld()
  lighting.setCircuits(0,0)
  lighting.update()
  assert.equal(lighting.stats.shadows.redraws,redraws)
  assert.equal(lamp.material.emissiveIntensity,intensity)
  assert.deepEqual(hCircuits.value.toArray(),[0,0,1])
  assert.deepEqual(mobile.uniforms.hVolume.value.image.data,new Uint8Array(grid))
})

test('shadow paging reproduces every dense texel and every cross-page filter tap',()=>{
  // Trace the same area light twice with identical seeds. Check all four taps
  // for each footprint, including the shared guard row and guard column.
  const dense=bake('--dense-shadows','--fixed-doors')
  const {width,height}=dense.meta,mask=dense.raw.subarray(-width*height*4)
  execFileSync(process.execPath,['scripts/bake/index.mjs','--fixture','--fixed-doors',
    '--packed-shadows','--res=13','--spp=48','--probe-cm=35'],{stdio:'pipe'})
  const path='private/lighting/output/'
  const meta=JSON.parse(readFileSync(path+'lighting.json'))
  const raw=gunzipSync(readFileSync(path+'radiance.bin.gz'))
  const [side,layers,nx,ny,count]=meta.shadowPages
  assert.deepEqual([side,nx,ny],[1024,Math.ceil(width/16),Math.ceil(height/16)])
  const pages=raw.subarray(-4*side*side*layers)
  assert.deepEqual(raw.subarray(0,-pages.length),dense.raw.subarray(0,-mask.length))
  const swizzles=new Set()
  let nonconstant=0
  for(let ty=0;ty<ny;ty++)for(let tx=0;tx<nx;tx++){
    const index=(ty*nx+tx)*4
    const [px,py,z,channel]=pages.subarray(index,index+4)
    if(channel!==0 && channel!==255){nonconstant++;swizzles.add(channel)}
    for(let y=0;y<=16;y++)for(let x=0;x<=16;x++){
      const a=Math.min(width-1,16*tx+x),b=Math.min(height-1,16*ty+y)
      const tap=((z*side+17*py+y)*side+17*px+x)*4
      const actual=channel===0||channel===255 ? channel : pages[tap+channel-1]
      assert.equal(actual,mask[(b*width+a)*4])
    }
  }
  assert.equal(nonconstant,count)
  assert.equal(swizzles.size,4)
})

test('curved visibility preserves irradiance, front lighting, back shadows and UV seams',()=>{
  const path='private/lighting/output/'
  function trace(threads){
    execFileSync(process.execPath,['scripts/bake/index.mjs','--fixture','--fixed-doors','--dense-shadows',
      '--curved-shadows','--threads='+threads,'--res=13','--spp=48','--probe-cm=35'],{stdio:'pipe'})
    const meta=JSON.parse(readFileSync(path+'lighting.json'))
    const raw=gunzipSync(readFileSync(path+'radiance.bin.gz'))
    const {first,rows,palettes}=meta.curvedShadows
    assert.ok(first>=0&&first+meta.smoothVertices<=meta.width*meta.height)
    assert.equal(rows,Math.ceil(meta.smoothVertices/1024))
    assert.ok(palettes>0 && palettes<=255)
    const end=raw.length-rows*8192-palettes*8
    const sky=raw.subarray(end+palettes*8)
    const slots=raw.subarray(end,end+palettes*8)
    const coverage=raw.subarray(end-4*meta.width*meta.height*(1+meta.shadowLayers),end-4*meta.width*meta.height*meta.shadowLayers)
    const {scene,lights}=buildWorld()
    const data=collect(scene,lights)
    const uv=new Uint16Array(raw.buffer,raw.byteOffset,meta.staticCorners*2)
    const sphere=data.surfaces.find(x=>x.curved&&x.g.type==='SphereGeometry'&&x.node.position.x===1)
    assert.ok(sphere)
    const n=new T.Vector3(),p=new T.Vector3()
    const seen=new Map()
    let lit=0,dark=0,repeats=0
    for(let k=0;k<sphere.count;k++){
      const i=corner(sphere,k)
      n.fromBufferAttribute(sphere.g.attributes.normal,i)
      p.fromBufferAttribute(sphere.g.attributes.position,i).applyMatrix4(sphere.node.matrixWorld)
      const cos=n.dot(data.sources[0].p.clone().sub(p).normalize())
      const j=2*(sphere.offset+k)
      const address=Math.floor(uv[j]/65535*meta.width)+meta.width*Math.floor(uv[j+1]/65535*meta.height)
      const palette=coverage[4*address+3]
      assert.ok(palette>0&&palette<=palettes)
      const channel=slots.subarray((palette-1)*8,palette*8).indexOf(1)
      assert.ok(channel>=0)
      const visible=sky[(address-first)*8+channel]
      if(cos>.74){assert.ok(visible>245);lit++}
      if(cos<-.63){assert.equal(visible,0);dark++}
      if(seen.has(i)){assert.equal(seen.get(i),visible);repeats++}
      seen.set(i,visible)
    }
    assert.ok(lit>30&&dark>30&&repeats>100)
    return raw
  }
  const base=bake('--fixed-doors','--dense-shadows')
  const a=trace(1),b=trace(4)
  assert.deepEqual(a,b)
  const prefix=base.coords.byteLength+base.map.byteLength
  assert.equal(a.subarray(0,prefix).compare(base.raw.subarray(0,prefix)),0)
})

test('the moving slab separates hardware contact from the nine angles of room visibility',()=>{
  function maps(threads) {
    execFileSync(process.execPath,['scripts/bake/index.mjs','--fixture','--contacts',
      '--threads='+threads,'--res=10','--spp=16','--probe-cm=40'],{stdio:'pipe'})
    const folder='private/lighting/output/'
    const {contacts:c}=JSON.parse(readFileSync(folder+'lighting.json'))
    assert.deepEqual(c.ids,['A'])
    assert.equal(c.angles.length,9)
    const w=c.resolution,h=w*9/4
    const pixels=gunzipSync(readFileSync(folder+'radiance.bin.gz')).subarray(-4*w*h)
    const mask=(side,x,y)=>pixels[2*side*w*h+Math.floor(y*h)*w+Math.floor(x*w)]
    function room(side,k,x,y) {
      const row=(h/3)*Math.floor(k/3)+Math.floor(y*h/3)
      const col=(w/3)*(k%3)+Math.floor(x*w/3)
      return pixels[(2*side+1)*w*h+row*w+col]
    }
    assert.ok(mask(1,.94,.47)<115,'missing knob contact')
    assert.equal(mask(0,.94,.47),255,'knob shadow crossed the door')
    assert.equal(mask(1,.5,.47),255,'clear panel occluded')
    for(let side=0;side<2;side++)for(let k=0;k<9;k++){
      assert.ok(room(side,k,.5,0)<178,'floor contact missing')
      assert.equal(room(side,k,.5,.4),255,'contamination between angle tiles')
    }
    assert.ok(room(0,0,.032,.4)>room(0,8,.032,.4)+75,'jamb visibility did not change')
    return pixels
  }
  assert.deepEqual(maps(1),maps(4))
})

test('floor gloss follows both window angle and occlusion below the table',()=>{
  const run=flags=>{
    execFileSync(process.execPath,['scripts/bake/index.mjs','--fixture','--gloss','--sky-only',
      '--res=10','--spp=28','--probe-cm=45',...flags],{stdio:'pipe'})
    const folder='private/lighting/output/'
    const {glossFields:[field]}=JSON.parse(readFileSync(folder+'lighting.json'))
    const [x,y,z,dx,dz,nx,nz,na]=field
    assert.ok(Math.abs(y)<1e-6)
    const ne=na/4+1
    const body=gunzipSync(readFileSync(folder+'radiance.bin.gz'))
    const pixels=body.subarray(-4*nx*nz*ne*na)
    const blue=(u,v,k,j)=>{
      const ix=Math.floor((u-x)/dx),iz=Math.floor((v-z)/dz)
      const i=((k*nz+iz)*ne+j)*nx+ix
      return 16*(pixels[i*4+2]/255)**2
    }
    for(let k=0;k<na;k++)assert.equal(blue(2.9,2.5,k,ne-1),blue(2.9,2.5,0,ne-1))
    return {pixels,blue,na}
  }
  const {pixels,blue,na}=run([])
  assert.ok(blue(2.9,2.5,na/2,3)>1,'window is visible beside the book table')
  assert.ok(blue(2.7,1.9,na/2,3)<.4,'tabletop blocks the window at floor level')
  assert.ok(blue(2.9,2.5,0,3)<.18,'room-facing ray should only see indirect light')
  assert.equal(blue(4.8,2,na/2,3),0,'closed room stays dark')
  assert.deepEqual(run([]).pixels,pixels,'per-cell seeds must be stable')
  const sealed=run(['--sealed'])
  assert.equal(sealed.blue(2.9,2.5,na/2,3),0,'sealed window cannot reflect sky')
})
