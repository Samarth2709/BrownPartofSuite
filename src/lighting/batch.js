import * as T from 'three'
import { regionOf } from '../sightlines.js'
import { corner } from './scene.js'

function compatible(m) {
  // A single PBR program per texture combination. Vertex attributes retain
  // local tint and BRDF differences across hundreds of tiny authored props.
  if (m.type !== 'MeshStandardMaterial' || m.emissive.getHex() || m.alphaTest ||
      m.emissiveMap || m.aoMap || m.bumpMap || m.depthWrite === false ||
      m.polygonOffset || m.flatShading || m.normalMapType !== T.TangentSpaceNormalMap ||
      Object.hasOwn(m, 'onBeforeCompile')) return 'unique-' + m.id
  return [m.side, m.map?.id, m.normalMap?.id, m.normalScale.x, m.normalScale.y,
    m.roughnessMap?.id, m.metalnessMap?.id, m.toneMapped, m.userData.occlusionPower].join(',')
}

export function batch(scene, records, charts, zone = 2.5, local = false) {
  const groups = new Map(), materials = new Map(), objects = new Set()
  const center = new T.Vector3()
  const inverse = local ? scene.matrixWorld.clone().invert() : null
  const matrix = new T.Matrix4()
  for (const s of records) {
    const { node, g, m } = s
    if (!g.boundingSphere) g.computeBoundingSphere()
    center.copy(g.boundingSphere.center).applyMatrix4(node.matrixWorld)
    // Height is quantized separately to limit culling across stacked floors.
    const key = compatible(m)+(s.field ? '/field'+s.field : '')
    const partition = local ? '' : regionOf(center.toArray())?.id
    // Rooms and half levels can share a texture even when there is no
    // line of sight between them. Do not join their geometry.
    const bin = local ? key : [partition || 'hall',Math.floor(center.x / zone),
      Math.floor((center.y + .07) / 2.85),Math.floor(center.z / zone),key].join('/')
    if (!groups.has(bin)) groups.set(bin, { key, pieces: [], capacity: 0 })
    const group = groups.get(bin)
    group.pieces.push(s)
    group.capacity += s.count
    objects.add(node)
  }
  const draws = [], p = new T.Vector3(), n = new T.Vector3(), norm = new T.Matrix3()
  for (const { key, pieces, capacity } of groups.values()) {
    if (!materials.has(key)) {
      const src = pieces[0].m
      const m = src.clone()
      if(pieces[0].field){
        m.userData.field=pieces[0].field
        m.userData.clearFinish=pieces[0].node.userData.clearFinish??0
      }
      m.vertexColors = true
      m.color.setRGB(1, 1, 1)
      m.roughness = m.metalness = 1
      if (Object.hasOwn(src, 'onBeforeCompile')) m.onBeforeCompile = src.onBeforeCompile
      materials.set(key, m)
    }
    const positions = new Float32Array(capacity * 3)
    const normals = new Int16Array(capacity * 3)
    const uv = new Float32Array(capacity * 2)
    const lm = new Uint16Array(capacity * 2)
    const colors = new Float32Array(capacity * 3)
    const rm = new Uint8Array(capacity * 3)
    const index = new (capacity <= 65535 ? Uint16Array : Uint32Array)(capacity)
    let v = 0, elem = 0
    for (const s of pieces) {
      const { g, node, m } = s
      const a = g.attributes
      matrix.copy(node.matrixWorld)
      if (local) matrix.premultiply(inverse)
      norm.getNormalMatrix(matrix)
      // A few-centimeter switch or complex prop often has only one texel
      // across a facet. Preserve its full resolution live shadow test.
      const fineDetail = matrix.getMaxScaleOnAxis() * g.boundingSphere.radius < .16
      const used = g.index ? new Map() : null
      for (let k = 0; k < s.count; k++) {
        const i = corner(s, k), gi = 2 * (s.offset + k)
        const u = charts?.[gi] ?? 0, w = charts?.[gi + 1] ?? 0
        if (used) {
          // Split indexed corners only across actual chart seams.
          const id = i * 4294967296 + u * 65536 + w
          const existing = used.get(id)
          if (existing !== undefined) { index[elem++] = existing; continue }
          used.set(id, v)
        }
        index[elem++] = v
        p.fromBufferAttribute(a.position, i).applyMatrix4(matrix).toArray(positions, 3 * v)
        n.fromBufferAttribute(a.normal, i).applyNormalMatrix(norm)
        normals[3*v] = Math.round(n.x * 32767)
        normals[3*v+1] = Math.round(n.y * 32767)
        normals[3*v+2] = Math.round(n.z * 32767)
        if (a.uv) { uv[2*v] = a.uv.getX(i); uv[2*v+1] = a.uv.getY(i) }
        lm[2*v] = u; lm[2*v+1] = w
        const c = m.vertexColors && a.color
        colors[3*v] = m.color.r * (c ? c.getX(i) : 1)
        colors[3*v+1] = m.color.g * (c ? c.getY(i) : 1)
        colors[3*v+2] = m.color.b * (c ? c.getZ(i) : 1)
        rm[3*v] = Math.round(m.roughness * 255)
        rm[3*v+1] = Math.round(m.metalness * 255)
        rm[3*v+2] = s.curved ? 255 : fineDetail ? 142 : 0
        v++
      }
    }
    const geo = new T.BufferGeometry()
    // Allocate for the worst case while splitting charts, but keep only
    // the referenced vertices. A subarray on its own retains all corners
    // on the CPU for the lifetime of the walk, even after GPU upload.
    function attr(name, a, size, normalized = false) {
      const count=size*v
      const values=count<a.length*.94 ? a.slice(0,count) : a.subarray(0,count)
      geo.setAttribute(name,new T.BufferAttribute(values,size,normalized))
    }
    attr('position', positions, 3)
    attr('normal', normals, 3, true)
    attr('uv', uv, 2)
    if (charts) attr('giUV', lm, 2, true)
    attr('color', colors, 3)
    attr('brdf', rm, 3, true)
    if (v < capacity) {
      const compact=v<=65535&&index.BYTES_PER_ELEMENT===4
      geo.setIndex(new T.BufferAttribute(compact ? new Uint16Array(index) : index, 1))
    }
    geo.computeBoundingBox()
    geo.computeBoundingSphere()
    const mesh = new T.Mesh(geo, materials.get(key))
    mesh.name = (local ? 'Door · ' : 'Static · ') + pieces[0].m.name
    mesh.matrixAutoUpdate = false
    mesh.userData.batchSize = pieces.length
    scene.add(mesh)
    if (local) mesh.updateWorldMatrix(false, false, true)
    draws.push(mesh)
  }
  for (const node of objects) {
    if (!node.children.length && !node.userData.blocks && !node.userData.floors) node.removeFromParent()
    else node.layers.disableAll() // Children may contain labels, lights or dynamic parts.
  }
  return { draws, materials: [...materials.values()] }
}


// A hinge is a rigid transform. Keep its hierarchy, collision nodes, signs
// and callbacks alive while bringing all renderable hardware into hinge space.
export function batchDoors(moving) {
  const groups = new Map(), loose = [], draws = [], materials = []
  for (const record of moving) {
    let hinge = record.node.parent
    while (hinge && !hinge.userData.door) hinge = hinge.parent
    if (!hinge) { loose.push(record); continue }
    if (!groups.has(hinge)) groups.set(hinge, [])
    groups.get(hinge).push(record)
  }
  for (const [hinge, records] of groups) {
    const pieces = batch(hinge, records, null, 0, true)
    draws.push(...pieces.draws)
    materials.push(...pieces.materials)
  }
  return { draws, materials, loose }
}
