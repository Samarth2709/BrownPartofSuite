import * as T from 'three'
import { L } from '../layout.js'

export const bakeFormat = 7

// Most open doors affect only a few metres of the adjacent floors. In
// the unlit B room the landing illuminates even the opposite wall. Keep
// its whole interior, including the window recess, at full path weight.
const b = L.rooms.B
export const doorReceivers = new Map([
  [b.door.id, [b.x0, b.y, b.z0, b.x1+.24, b.y+b.h, b.z1]]
])

// B looks onto night. Keep the pane and the six other daylight openings.
// These same rectangles drive aperture sampling, ray escapes and the hash.
export const daylightPortals = [L.living, ...Object.values(L.rooms)]
  .filter(room => room !== L.rooms.B)
  .map(({window:w,x0,y,z0,x1,h,z1,recess}) =>
    [w.x+(w.side==='east'?.216:-.216),w.sill,w.head,w.z0,w.z1,x0,y,recess?.z0??z0,x1,y+h,z1])

// Physical quantities shared by offline sampling and runtime direct lighting.
// The sky coefficients store pi times the radiance of the bright vault.
// The angular profile in integrator.h attenuates rays below the skyline.
// Daylight is the normal irradiance of the weak directional component.
export const sky = [5.38, 11.85, 33.43]
// The east-facing singles look over an open skyline. The long common
// window and the opposite singles face a much darker courtyard.
export const eastSky = [20.64, 25.12, 33.43]
// With overcast glass the sky supplies almost all the window energy.
// A narrow high-energy sun lobe would paint a sharp rectangle across
// the oak and the edge of the island, absent even in the wide kitchen turn.
export const daylight = [.016, .032, .052]
export const sunDir = new T.Vector3(-1, .61, -.18).normalize()

// The lamp-centred probes see over most furniture. Add low viewpoints at
// the stainless appliances, window ledge, dressing surfaces and step returns
// to keep the reflected horizon at the height of the actual receiver.
export const reflectionSites = [
  [5.13,1.223,.597], [3.255,1.215,1.94], [3.32,.54,2.55],
  [4.84,.686,3.45], [.532,1.221,3.21],
  [7.461,1.241,.364], [8.235,1.241,.364], [9.167,.87,.602],
  // Below the counter, the reflection horizon is the sloping panel
  // and the floor, which are hidden from the eye-level probes above.
  [7.516,.243,.326], [8.212,.243,.326],
  [9.057,2.75,3.805], [7.879,1.875,3.44], [11.38,2.677,4.716],
  // Low views across the varnished dresser towards the window in D.
  [11.338,2.36,3.221], [11.86,2.4,3.44]
]

export function collect(scene, lights, portals = daylightPortals) {
  scene.updateMatrixWorld(true)
  const surfaces = [], moving = [], extras = [], exterior = [], folds = []
  const scan = (node, dynamic = false, outside = false, excluded = false) => {
    if (!node.visible) return
    if (node.userData.fold) folds.push(node)
    dynamic ||= !!node.userData.dynamic
    outside ||= !!node.userData.exterior
    excluded ||= !!node.userData.noBake
    if (node.isMesh) {
      const g = node.geometry, m = node.material
      if (outside) exterior.push(node)
      else if (excluded || node.isInstancedMesh || (!Array.isArray(m) &&
               (m.transparent || m.userData.noBake || !m.isMeshStandardMaterial))) extras.push(node)
      else {
        const n = g.index?.count ?? g.attributes.position.count
        if (!g.attributes.normal) g.computeVertexNormals()
        const parts = Array.isArray(m) ? g.groups : [{ start: 0, count: n }]
        for (const part of parts) {
          const material = Array.isArray(m) ? m[part.materialIndex] : m
          if (!material || !material.visible) continue
          const start = Math.max(g.drawRange.start, part.start)
          const end = Math.min(g.drawRange.start + g.drawRange.count, part.start + part.count, n)
          if (end - start < 3) continue
          const item = { node, g, m: material, start, count: end - start, flip: node.matrixWorld.determinant() < 0 }
          if (dynamic) moving.push(item)
          else surfaces.push(item)
        }
      }
    }
    for (const child of node.children) scan(child, dynamic, outside, excluded)
  }
  scan(scene)
  // Infer a fixture's emission axis from the emitting cover immediately
  // behind its source. A wall sconce and a ceiling-mounted strip can use
  // the same photometry. Unshaded bulbs retain their isotropic distribution.
  const covers = []
  for (const node of extras) {
    if (node.material.name !== 'diffuser') continue
    if (!node.geometry.boundingBox) node.geometry.computeBoundingBox()
    covers.push(node.geometry.boundingBox.clone().applyMatrix4(node.matrixWorld))
  }
  function emission(l) {
    if (l.direction) return new T.Vector3(...l.direction).normalize()
    const p = new T.Vector3(l.x, l.y, l.z), v = new T.Vector3(), axis = new T.Vector3()
    let best = .12
    for (const box of covers) {
      box.clampPoint(p,v)
      v.subVectors(p,v)
      const d = v.length()
      if (d > .008 && d < best && Math.max(Math.abs(v.x),Math.abs(v.y),Math.abs(v.z)) > d*.99) {
        best = d
        axis.copy(v).normalize()
      }
    }
    return axis
  }
  const sources = lights.filter(l => l.intensity > 0).map(l => ({
    p: new T.Vector3(l.x, l.y, l.z),
    rgb: new T.Color(l.color).multiplyScalar(l.intensity),
    r: Math.max(.01, l.radius ?? .16), range: l.range || 8, axis: emission(l), circuit: l.circuit || 0,
    profile: l.distribution === 'drum' ? 1 : l.distribution === 'downlight' ? 2 : l.distribution === 'opal' ? 3 : 0
  })).sort((a,b) => Number(a.range <= .55) - Number(b.range <= .55))
  // For a mirrored transform Three reverses frontFace at draw time. Here
  // world-space batches have identity matrices and we reverse indices instead.
  let corners = 0, hash = 2166136261
  const add = value => { hash = Math.imul(hash ^ (value | 0), 16777619) }
  const real = x => add(Math.round(x * 10000))
  // Records are one-based so zero always means a regular room reflection.
  // These flat, stationary receivers are outside the switched rooms.
  const fields=[]
  for(const s of surfaces){
    const profile=s.node.userData.glossField
    if(!profile)continue
    if(!s.g.boundingBox)s.g.computeBoundingBox()
    const {min:lo,max:hi}=s.g.boundingBox.clone().applyMatrix4(s.node.matrixWorld)
    const desc=[lo.x,hi.y,lo.z,hi.x,hi.z,...profile]
    desc.forEach(real)
    s.field=fields.push(desc)
  }
  ;[...sky, ...daylight, ...sunDir, ...eastSky].forEach(real)
  add(portals.length)
  for(const rect of portals)rect.forEach(real)
  for (const [id, bounds] of doorReceivers) {
    add(id.charCodeAt(0))
    bounds.forEach(real)
  }
  for(const xyz of reflectionSites)xyz.forEach(real)
  for (const l of sources) [...l.p, ...l.rgb, l.r, l.range, ...l.axis,l.circuit,l.profile].forEach(real)
  for (const s of [...surfaces, ...moving]) {
    const { node, m, g, start, count } = s
    // Dense fabric folds and other rounded silhouettes have many triangles
    // below a lightmap texel. Integrate a shared irradiance at each smooth
    // vertex instead of cutting a tiny chart at each change of projection.
    if(!g.boundingSphere)g.computeBoundingSphere()
    const r = node.matrixWorld.getMaxScaleOnAxis()*g.boundingSphere.radius
    // Rolled edges can make a mostly planar surface look densely tessellated.
    // Preserve texel sampling across the long spans on these receivers.
    s.curved = !node.userData.planarBake && !!g.index && count>=420 && count/(.001+r*r)>3600 && m.metalness<.54
    add(+s.curved)
    s.offset = corners
    corners += count
    add(start); add(count); add(m.userData.bakeColor ?? m.color.getHex()); real(m.metalness)
    node.matrixWorld.elements.forEach(real)
    const pos = g.attributes.position, idx = g.index?.array
    // Cover the full triangle stream, including changes in topology.
    for (let k = start; k < start + count; k++) {
      const i = idx ? idx[k] : k
      real(pos.getX(i)); real(pos.getY(i)); real(pos.getZ(i))
    }
  }
  return {
    surfaces, moving, extras, exterior, sources, corners, folds, fields,
    staticCorners: moving[0]?.offset ?? corners,
    signature: (hash >>> 0).toString(16).padStart(8, '0')
  }
}

export function corner(s, k) {
  const i = s.start + (s.flip && k % 3 !== 0 ? k + (k % 3 === 1 ? 1 : -1) : k)
  return s.g.index ? s.g.index.array[i] : i
}
