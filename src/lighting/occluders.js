import * as T from 'three'

// The entire emitter and all eight corners of a light cell form a convex hull. If
// its section at the middle plane of a solid box fits inside that box, the
// entire cell is shadowed. This skips lights behind other floors and walls
// without culling thin slivers of light at window or doorway boundaries.
export function barriers(parts) {
  const planes = []
  for (const {g,node,m} of parts) {
    if ((g.type !== 'BoxGeometry' && g.type !== 'FilletBox') || m.alphaTest) continue
    const a = node.matrixWorld.elements
    const cardinal = j => (Math.abs(a[j])>1e-6) + (Math.abs(a[j+1])>1e-6) + (Math.abs(a[j+2])>1e-6) === 1
    if (!cardinal(0) || !cardinal(4) || !cardinal(8)) continue
    if (!g.boundingBox) g.computeBoundingBox()
    const b = g.boundingBox.clone().applyMatrix4(node.matrixWorld)
    const s = b.getSize(new T.Vector3()).toArray()
    const i = s.indexOf(Math.min(...s)), u = (i+1)%3, v = (i+2)%3
    const area = s[u]*s[v]
    if (area<.32) continue
    const lo = b.min.toArray(), hi = b.max.toArray()
    const margin = .0002 + (g.parameters?.radius ?? 0)*node.matrixWorld.getMaxScaleOnAxis()
    planes.push({i,u,v,area,mid:(lo[i]+hi[i])*.5, x0:lo[u]+margin,x1:hi[u]-margin,
      y0:lo[v]+margin,y1:hi[v]-margin})
  }
  return planes.sort((a,b)=>b.area-a.area)
}

export function fullyBlocked(planes, p, q, size, radius = 0) {
  const r = .5*size, spread = r-radius
  for (const b of planes) {
    const offset = b.mid - p[b.i], delta = q[b.i] - p[b.i]
    if (offset*delta <= 0) continue
    const d = Math.abs(offset), length = Math.abs(delta)
    if (d<=radius || d+r>=length) continue
    // Extrude a box around the whole disk, including lamps adjacent to a
    // door reveal. Keep the light if any point could illuminate the cell.
    const t0 = (d-radius)/(length+spread), t1 = (d+radius)/(length-spread)
    const dx = q[b.u]-p[b.u], dy = q[b.v]-p[b.v]
    if (p[b.u]-radius+Math.min(t0*(dx-spread), t1*(dx-spread)) < b.x0 ||
        p[b.u]+radius+Math.max(t0*(dx+spread), t1*(dx+spread)) > b.x1 ||
        p[b.v]-radius+Math.min(t0*(dy-spread), t1*(dy-spread)) < b.y0 ||
        p[b.v]+radius+Math.max(t0*(dy+spread), t1*(dy+spread)) > b.y1) continue
    return true
  }
  return false
}

// A single shadow-map texel sees the scene from a point on the emitter.
// Test the entire box of a moving mesh against the cross-section of that
// cone at each solid plane. Keep even a sliver of the box if it projects
// past an edge. Separate eyes on a large lamp can see different slivers.
export function hiddenBox(planes, eye, lo, hi) {
  for (const b of planes) {
    const {i,u,v,mid} = b
    const p = eye[i], h = mid - p
    if (h > 0 ? mid >= lo[i] : h === 0 || mid <= hi[i]) continue
    const a = h / (lo[i] - p), c = h / (hi[i] - p)
    const x = eye[u], y = eye[v]
    if (x + Math.min(a*(lo[u]-x),c*(lo[u]-x)) < b.x0 ||
        x + Math.max(a*(hi[u]-x),c*(hi[u]-x)) > b.x1 ||
        y + Math.min(a*(lo[v]-y),c*(lo[v]-y)) < b.y0 ||
        y + Math.max(a*(hi[v]-y),c*(hi[v]-y)) > b.y1) continue
    return true
  }
  return false
}

// A static mask is valid at every camera angle, except where a swinging
// door might interrupt the ray. Bound each hinge's entire sweep once.
// Only those beam/cell pairs require a live depth comparison on the GPU.
export function sweptDoors(doors) {
  // A deforming panel carries conservative local bounds for every fold.
  // Unknown moving geometry still needs a live shadow test everywhere.
  const sweeps = []
  for (const {node} of doors.loose) {
    if (!node.parent?.userData.fold || !node.geometry.boundingBox) return null
    const box = node.geometry.boundingBox.clone().applyMatrix4(node.matrixWorld)
    sweeps.push([box.min.toArray(),box.max.toArray()])
  }
  const boxes = new Map()
  for (const mesh of doors.draws) {
    if (!boxes.has(mesh.parent)) boxes.set(mesh.parent, new T.Box3())
    boxes.get(mesh.parent).union(mesh.geometry.boundingBox)
  }
  for (const [hinge, local] of boxes) {
    const {closed, openAngle} = hinge.userData.door
    const count = Math.max(1,Math.ceil(Math.abs(openAngle)/.13))
    const pose = new T.Matrix4(), q = new T.Quaternion()
    const e = hinge.rotation.clone()
    const box = new T.Box3()
    for (let i=0; i<=count; i++) {
      e.y = closed + i/count * openAngle
      pose.compose(hinge.position, q.setFromEuler(e), hinge.scale)
      pose.premultiply(hinge.parent.matrixWorld)
      box.union(local.clone().applyMatrix4(pose))
    }
    // Bound the arc between neighboring angle samples as well.
    box.expandByScalar(box.getSize(new T.Vector3()).length() * .003)
    sweeps.push([box.min.toArray(),box.max.toArray()])
  }
  return sweeps
}

export function crossesDoor(sweeps, p, q, margin) {
  if (!sweeps) return true
  for (const [lo,hi] of sweeps) {
    let start = 0, end = 1
    for (let j=0; j<3; j++) {
      const delta = q[j]-p[j]
      if (Math.abs(delta)<1e-8) {
        if (p[j]<lo[j]-margin || p[j]>hi[j]+margin) { start=2; break }
        continue
      }
      const a = (lo[j]-margin-p[j])/delta, b = (hi[j]+margin-p[j])/delta
      start = Math.max(start,Math.min(a,b))
      end = Math.min(end,Math.max(a,b))
      if (end<start) break
    }
    if (end>=start) return true
  }
  return false
}
