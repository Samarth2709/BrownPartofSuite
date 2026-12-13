// Node owns scene construction. C++ receives the exact triangle stream the
// browser batches, plus movable occluders at their authored initial poses.
import { mkdirSync, mkdtempSync, writeFileSync, readFileSync, statSync, rmSync,
  openSync, closeSync, writeSync, renameSync, existsSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { availableParallelism } from 'node:os'
import { gzipSync } from 'node:zlib'
import * as T from 'three'
import { bakeFormat, collect, corner, sky, daylight, sunDir, eastSky, reflectionSites, daylightPortals, doorReceivers } from '../../src/lighting/scene.js'

const args = process.argv.slice(2)
const fixture = args.includes('--fixture')
const high = args.includes('--high'), fast = args.includes('--fast')
if (args.includes('--help')) {
  console.log('node scripts/bake/index.mjs [--fast | --high] [--res=16 --spp=48 --bounces=4 --threads=10 --probe-cm=34] [--fixture] [--shell] [--measure]')
  process.exit(0)
}
function option(name, fallback, min, max) {
  const flag = args.find(a => a.startsWith('--'+name+'='))
  if (!flag) return fallback
  const value = Number(flag.split('=')[1])
  if (!Number.isInteger(value) || value < min || value > max) throw Error('Invalid --'+name)
  return value
}
const config = {
  res: option('res', high ? 24 : fast ? 9 : 16, 2, 72),
  spp: option('spp', high ? 96 : fast ? 16 : 48, 1, 4096),
  bounces: option('bounces', high ? 6 : fast ? 3 : 4, 1, 16),
  threads: option('threads', Math.max(1, availableParallelism()-2), 1, 64),
  probeCm: option('probe-cm', high ? 26 : fast ? 48 : 34, 10, 100),
  envSize: high ? 256 : 128
}
const out = fixture ? 'private/lighting/output' : 'public/gi'
mkdirSync(out, {recursive: true})
mkdirSync('private/lighting', {recursive: true})
const work = mkdtempSync('private/lighting/bake-')
const binary = 'private/lighting/trace'
function run(cmd, flags) {
  const result = spawnSync(cmd, flags, {stdio: 'inherit'})
  if (result.error) throw result.error
  if (result.status !== 0) throw Error(cmd + ' failed with ' + (result.signal ?? result.status))
}
function compile() {
  const files = ['trace.cpp','bvh.h','atlas.h','shadow-pages.h','curved-shadows.h','integrator.h','transfer.h','contacts.h','gloss.h'].map(s => 'scripts/bake/'+s)
  if (existsSync(binary) && files.every(f => statSync(f).mtimeMs < statSync(binary).mtimeMs)) return
  run('clang++', ['-std=c++20','-O3','-ffast-math','-mcpu=native','-pthread',
    '-Wall','-Wextra',files[0],'-o',work+'/trace'])
  renameSync(work+'/trace',binary)
}
// A portal concentrates a second direction sample on the measured window.
// The full opaque geometry (including slats and frames) tests each such ray.
const portals=args.includes('--no-portals')?[]:fixture?
  [[-.05,.84,2.12,.96,3.04,0,0,0,4,2.48,4]]:daylightPortals
// A map on each face of a rigid door follows its fittings through the swing.
// Nine angular fields share a second layer of the same size. Sample more
// densely at the stops where ambient occlusion changes over a few degrees.
function exportContacts(data,doors) {
  const panels=doors.filter(d=>d.node.userData.leaf)
  const resolution=high?192:fast?72:120
  const angles=[0,.026,.075,.17,.4,.66,.86,.962,1]
  const ids=[],rows=[panels.length,resolution,...angles]
  for(const {node,id,openAngle,initial} of panels){
    const {x,z,w,h,bottom,half}=node.userData.leaf
    const e=node.matrixWorld.elements
    const parts=data.moving.filter(({node:piece})=>{
      while(piece&&piece!==node)piece=piece.parent
      return !!piece
    })
    if(!parts.length)throw Error('Missing door pieces for '+id)
    rows.push(e[12],e[13]+bottom,e[14],Math.atan2(e[8],e[10]),initial,openAngle,x,z,w,h,half,parts.length)
    for(const part of parts)rows.push(part.offset/3,part.count/3)
    ids.push(id)
  }
  writeFileSync(work+'/contacts.bin',new Float32Array(rows))
  return panels.length?{ids,resolution,angles}:undefined
}
// A second, much smaller stream holds only the open pose of each operable
// leaf. The tracer exchanges one door at a time so other rooms stay shut.
function exportSwings(data, doors) {
  const swings = []
  const empty = args.includes('--fixed-doors')
  const fd = openSync(work+'/doors.bin','w')
  const write = a => writeSync(fd,a)
  const point = new T.Vector3()
  const panels=data.folds.map(node=>({node,id:node.userData.fold.id}))
  for (const d of empty ? [] : [...doors,...panels]) {
    const pieces = data.moving.filter(s=>{
      let n=s.node
      while (n && n!==d.node) n=n.parent
      return n===d.node
    })
    if (!pieces.length) continue
    const bounds = new T.Box3()
    for (const {g,node} of pieces) {
      if (!g.boundingBox) g.computeBoundingBox()
      bounds.union(g.boundingBox.clone().applyMatrix4(node.matrixWorld))
    }
    const c=bounds.getCenter(new T.Vector3())
    const initial=d.node.rotation.y
    const fold=d.node.userData.fold
    if (fold) fold.set(1)
    else d.node.rotation.y=d.closed+d.openAngle
    d.node.updateWorldMatrix(true,true)
    swings.push(d.id)
    const receivers=fixture?null:doorReceivers.get(d.id)
    write(new Float32Array([pieces.length,...c,receivers?1:0,...(receivers??[])]))
    for(const s of pieces) {
      const a=new Float32Array(2+3*s.count)
      a[0]=s.offset/3
      a[1]=s.count/3
      for(let k=0;k<s.count;k++)point.fromBufferAttribute(s.g.attributes.position,corner(s,k))
         .applyMatrix4(s.node.matrixWorld).toArray(a,2+k*3)
      write(a)
    }
    if (fold) fold.set(0)
    else d.node.rotation.y=initial
    d.node.updateWorldMatrix(true,true)
  }
  write(new Float32Array([0]))
  closeSync(fd)
  return swings
}
function exportScene(data) {
  writeFileSync(work+'/fields.bin',new Float32Array(data.fields.flat()))
  const fd = openSync(work+'/scene.bin','w')
  const write = a => writeSync(fd, a)
  const sites=fixture?[]:reflectionSites
  write(new Float32Array([data.corners/3, data.staticCorners/3, data.sources.length,
    ...sky, ...daylight, ...sunDir, ...eastSky, portals.length, sites.length]))
  for(const site of sites) write(new Float32Array(site))
  for(const entry of portals) write(new Float32Array(entry))
  for (const {p,r,rgb,range,axis,circuit,profile} of data.sources) write(new Float32Array([...p,r,...rgb,range,...axis,circuit,profile]))
  const values = new Float32Array(22*8192)
  const p = new T.Vector3(), n = new T.Vector3(), norm = new T.Matrix3()
  let cursor = 0, part = 0
  for (const s of [...data.surfaces,...data.moving]) {
    const { node, m, g } = s
    const a = g.attributes
    norm.getNormalMatrix(node.matrixWorld)
    const rgb = new T.Color(m.userData.bakeColor ?? m.color.getHex())
      .multiplyScalar((1-m.metalness)*.96)
    for (let k = 0; k < s.count; k += 3) {
      let r=0, green=0, b=0
      for (let v=0; v<3; v++) {
        const i = corner(s, k+v)
        p.fromBufferAttribute(a.position,i).applyMatrix4(node.matrixWorld).toArray(values,cursor)
        n.fromBufferAttribute(a.normal,i).applyNormalMatrix(norm).toArray(values,cursor+3)
        cursor += 6
        const c = m.vertexColors && a.color
        r += c ? c.getX(i) : 1; green += c ? c.getY(i) : 1; b += c ? c.getZ(i) : 1
      }
      values[cursor++] = Math.min(.92, rgb.r*r/3)
      values[cursor++] = Math.min(.92, rgb.g*green/3)
      values[cursor++] = Math.min(.92, rgb.b*b/3)
      values[cursor++] = s.curved ? -1-part : part
      if (cursor === values.length) { write(values); cursor = 0 }
    }
    part++
  }
  write(values.subarray(0,cursor))
  closeSync(fd)
}
async function bake() {
  compile()
  const { buildWorld } = fixture ? await import('./fixture.mjs') : await import('../../src/world.js')
  const { scene, lights, doors } = buildWorld({shell: args.includes('--shell'),
    gloss:fixture && args.includes('--gloss'),
    contacts:fixture && args.includes('--contacts'),
    opened:fixture && args.includes('--fixture-open'),
    sealed: fixture && args.includes('--sealed'), circuit: fixture?option('circuit',0,0,3):0,
    neutral: fixture && args.includes('--neutral'), skyOnly: fixture && args.includes('--sky-only'),
    stress: fixture && args.includes('--stress'), complex: fixture && args.includes('--complex')})
  const data = collect(scene, lights, portals)
  console.log(data.signature, data.surfaces.length, 'static parts,', data.corners/3, 'triangles,',
    data.sources.length,'lights',config)
  exportScene(data)
  if(args.includes('--measure')){
    // Use the same BVH, chart packing and buried sample checks as a full
    // bake. Skip the path tracing and leave the installed lighting intact.
    run(binary,[work,...Object.values(config).map(String),'0','0','--measure'])
    return
  }
  const contacts=exportContacts(data,doors)
  const leaves = exportSwings(data, doors)
  run(binary,[work,...Object.values(config).map(String),args.includes('--dense-shadows') ? '0' :
    args.includes('--packed-shadows') || data.sources.length>4 ? '1' : '0',
    args.includes('--curved-shadows') || (!fixture && !args.includes('--live-curves')) ? '1' : '0'])
  const manifest = {
    format: bakeFormat, leaves, windowSamples: portals.length, circuits: true, vertexIrradiance: true, occlusion: true, half: true, signature: data.signature, staticCorners: data.staticCorners,
    ...config, contacts, ...JSON.parse(readFileSync(work+'/meta.json','utf8'))
  }
  const compressed = gzipSync(readFileSync(work+'/radiance.bin'),{level:4})
  writeFileSync(work+'/radiance.bin.gz',compressed)
  writeFileSync(work+'/lighting.json',JSON.stringify(manifest)+'\n')
  // Only publish a complete bake after the native process succeeds.
  renameSync(work+'/radiance.bin.gz',out+'/radiance.bin.gz')
  renameSync(work+'/lighting.json',out+'/lighting.json')
  console.log('Wrote',out,(compressed.length/1048576).toFixed(2),'MiB')
}
try {
  await bake()
} finally {
  rmSync(work, {recursive:true, force:true})
}
