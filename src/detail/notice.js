import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { slab, tau } from '../common/forms.js'
import { box, group, mat, mesh, uv } from '../kit.js'

const lines = ['SPRINKLER SHUT-', 'OFF INSIDE']

// Outlines of the two runs of white print, in millimetres. The narrow I
// and the hyphen at the end of the first line leave both lines centred.
function lettering() {
  const outline = points => new T.Shape(points.map(([x,y]) => new T.Vector2(x,y)))
  const p = new T.Shape().moveTo(0,0).lineTo(0,16).lineTo(6.6,16)
    .bezierCurveTo(13.5,16,13.5,6.3,6.6,6.3).lineTo(2.4,6.3).lineTo(2.4,0)
  p.holes.push(new T.Path().moveTo(2.4,8.4).lineTo(6.3,8.4)
    .bezierCurveTo(10.4,8.4,10.4,13.9,6.3,13.9).lineTo(2.4,13.9))
  const r = new T.Shape().moveTo(0,0).lineTo(0,16).lineTo(6.6,16)
    .bezierCurveTo(13.2,16,13.7,7.9,8,6.6).lineTo(12.6,0)
    .lineTo(9.7,0).lineTo(5.5,6.3).lineTo(2.4,6.3).lineTo(2.4,0)
  r.holes.push(p.holes[0])
  const d = new T.Shape().moveTo(0,0).lineTo(0,16).lineTo(5.7,16)
    .bezierCurveTo(15.5,16,15.5,0,5.7,0)
  d.holes.push(new T.Path().moveTo(2.4,2.1).lineTo(5.5,2.1)
    .bezierCurveTo(12.3,2.1,12.3,13.9,5.5,13.9).lineTo(2.4,13.9))
  const oval = (rx,ry) => outline(Array.from({length:24}, (_,i) => {
    const a = i*tau/24
    return [7.3+rx*Math.cos(a),8+ry*Math.sin(a)]
  }))
  const o = oval(7.3,8.25)
  o.holes.push(oval(4.85,6.08))
  const s = new T.Shape().moveTo(0,4.9).lineTo(2.35,5.1)
    .bezierCurveTo(2.8,.7,9.9,1,9.9,4.2)
    .bezierCurveTo(9.9,7.9,.5,5.8,.5,11.8)
    .bezierCurveTo(.5,17.7,11.6,18,11.9,11.6).lineTo(9.55,11.4)
    .bezierCurveTo(9.3,15.1,2.9,14.9,2.9,12)
    .bezierCurveTo(2.9,8.6,12.3,10.4,12.3,4.45)
    .bezierCurveTo(12.3,-2,0,-2.1,0,4.9)
  const u = new T.Shape().moveTo(0,16).lineTo(0,6)
    .bezierCurveTo(0,-2.35,12.6,-2.35,12.6,6).lineTo(12.6,16)
    .lineTo(10.2,16).lineTo(10.2,6).bezierCurveTo(10.2,.55,2.4,.55,2.4,6).lineTo(2.4,16)
  const glyphs = {
    S:s, P:p, R:r, O:o, D:d, U:u,
    I:outline([[0,0],[0,16],[2.4,16],[2.4,0]]),
    N:outline([[0,0],[0,16],[2.5,16],[10.2,4.25],[10.2,16],[12.5,16],
      [12.5,0],[10,0],[2.3,11.75],[2.3,0]]),
    K:outline([[0,0],[0,16],[2.4,16],[2.4,8.3],[9.9,16],[13,16],[6.6,9.45],
      [13.2,0],[10.2,0],[4.9,7.7],[2.4,5.1],[2.4,0]]),
    L:outline([[0,0],[0,16],[2.4,16],[2.4,2.1],[10.2,2.1],[10.2,0]]),
    E:outline([[0,0],[0,16],[11.3,16],[11.3,13.9],[2.4,13.9],[2.4,9.25],
      [10.6,9.25],[10.6,7.15],[2.4,7.15],[2.4,2.1],[11.5,2.1],[11.5,0]]),
    F:outline([[0,0],[0,16],[11,16],[11,13.9],[2.4,13.9],[2.4,9.25],
      [9.9,9.25],[9.9,7.15],[2.4,7.15],[2.4,0]]),
    H:outline([[0,0],[0,16],[2.4,16],[2.4,9.25],[10.1,9.25],[10.1,16],
      [12.5,16],[12.5,0],[10.1,0],[10.1,7.15],[2.4,7.15],[2.4,0]]),
    T:outline([[0,16],[12.6,16],[12.6,13.9],[7.5,13.9],[7.5,0],[5.1,0],[5.1,13.9],[0,13.9]]),
    '-':outline([[0,5.2],[0,7.3],[5.6,7.3],[5.6,5.2]])
  }
  function row(text, baseline, width) {
    const parts = []
    let x = 0
    for (const c of text) {
      if (c === ' ') { x += 5.2; continue }
      const g = new T.ShapeGeometry(glyphs[c], 5)
      g.computeBoundingBox()
      const advance = g.boundingBox.max.x + 2.1
      parts.push(g.translate(x, baseline, 0))
      x += advance
    }
    const run = x - 2.1
    return mergeGeometries(parts).translate(-run/2,0,0).scale(width/run,1,1)
  }
  const print = mergeGeometries([row(lines[0],4.3,173),row(lines[1],-20.3,109)])
  return uv(print.scale(.001,.001,.001))
}

export function notice(a) {
  // At 13.75–14.25 s the plate spans about 24% of the leaf, with a
  // 44 mm reveal at the latch edge. The hall-side group has +Z out.
  const sign = group(a, 'Utility notice', .2705, 1.4695, 0)
  sign.rotation.z = .005
  box(sign, 0x4b3230, 0,0,.0003, .196,.095,.0006)
  const red = mat(0x941529, {roughness:.36})
  slab(sign, red, 0,0,.0022, .2032,.0032,.1016, .0016,.00036,3).rotation.x = Math.PI/2
  mesh(sign, mat(0xf6f4ee,{roughness:.45}), lettering(), 0,0,.00392).name = 'Sign · '+lines.join('\n')
  return sign
}
