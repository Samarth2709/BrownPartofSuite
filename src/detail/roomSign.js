import * as T from 'three'
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { tau } from '../common/forms.js'
import { box, group, mat, mesh, uv } from '../kit.js'

// Millimetres from the H's lower left. The close pass at 03:12 shows
// a 24 mm cap height, a round-bottomed 6 and a narrow, open 2.
function outline(points) {
  return new T.Shape(points.map(([x,y]) => new T.Vector2(x,y)))
}

function oval(x,y,w,h) {
  const a = w*.57, b = h*.59
  return new T.Shape().moveTo(x,y+h)
    .bezierCurveTo(x+a,y+h, x+w,y+b, x+w,y)
    .bezierCurveTo(x+w,y-b, x+a,y-h, x,y-h)
    .bezierCurveTo(x-a,y-h, x-w,y-b, x-w,y)
    .bezierCurveTo(x-w,y+b, x-a,y+h, x,y+h)
}

function suffix(id) {
  const s = new T.Shape()
  switch (id) {
    case 'A':
      s.moveTo(73,0).lineTo(81,24).lineTo(84.9,24).lineTo(93,0)
        .lineTo(89.6,0).lineTo(87.3,7.2).lineTo(78.6,7.2).lineTo(76.3,0)
      s.holes.push(outline([[79.4,9.9],[83,21.2],[86.5,9.9]]))
      return s
    case 'B':
      s.moveTo(74.6,0).lineTo(74.6,24).lineTo(81.4,24)
        .bezierCurveTo(91.5,24, 91.4,14.4, 85.6,12.7)
        .bezierCurveTo(92.5,11.5, 92.7,0, 81.6,0)
      s.holes.push(new T.Path().moveTo(77.7,13.8).lineTo(81,13.8)
        .bezierCurveTo(87.6,13.8, 87.7,21.4, 81.3,21.4).lineTo(77.7,21.4))
      s.holes.push(new T.Path().moveTo(77.7,2.6).lineTo(81.6,2.6)
        .bezierCurveTo(89.1,2.6, 88.6,11.3, 81,11.3).lineTo(77.7,11.3))
      return s
    case 'C':
      return s.moveTo(91.7,23.1).lineTo(90.8,20.4)
        .bezierCurveTo(83.5,23.6, 77.1,19.7, 77.1,11.8)
        .bezierCurveTo(77.1,3.4, 83.1,.6, 91,3.5).lineTo(91.6,.9)
        .bezierCurveTo(82.5,-2.6, 73.8,1.1, 73.8,11.7)
        .bezierCurveTo(73.8,21.8, 82.5,27, 91.7,23.1)
    case 'D':
      s.moveTo(74.6,0).lineTo(74.6,24).lineTo(80.8,24)
        .bezierCurveTo(89.1,24, 93,19.1, 93,12.3)
        .bezierCurveTo(93,4.7, 88.6,0, 80.5,0)
      s.holes.push(new T.Path().moveTo(77.7,2.7).lineTo(80.4,2.7)
        .bezierCurveTo(86.6,2.7, 89.7,5.8, 89.7,12.2)
        .bezierCurveTo(89.7,18.3, 86.7,21.3, 80.5,21.3).lineTo(77.7,21.3))
      return s
    case 'E':
    case 'F':
      s.moveTo(74.6,0).lineTo(74.6,24).lineTo(88.5,24).lineTo(88.5,21.2)
        .lineTo(77.7,21.2).lineTo(77.7,13.7).lineTo(87.4,13.7)
        .lineTo(87.4,10.9).lineTo(77.7,10.9)
      if (id === 'E') s.lineTo(77.7,2.8).lineTo(89,2.8).lineTo(89,0)
      else s.lineTo(77.7,0)
      return s
  }
}

function lettering(id) {
  const h = outline([[0,0],[0,24],[3.1,24],[3.1,13.9],[13.7,13.9],[13.7,24],
    [16.8,24],[16.8,0],[13.7,0],[13.7,11],[3.1,11],[3.1,0]])
  const two = new T.Shape().moveTo(20.1,0).lineTo(20.1,2.1).lineTo(26.7,9.6)
    .quadraticCurveTo(30.9,14.2, 30.9,17.1)
    .bezierCurveTo(30.9,22.1, 25.8,23.1, 21.3,19.1).lineTo(20.3,21.7)
    .bezierCurveTo(26.1,26.7, 34.1,24.6, 34.1,17.3)
    .quadraticCurveTo(34.1,13.4, 29,7.9)
    .lineTo(24.4,2.8).lineTo(34.5,2.8).lineTo(34.5,0)
  const zero = oval(44.7,12,7.8,12.3)
  zero.holes.push(oval(44.7,12,4.6,9.6))
  const six = new T.Shape().moveTo(69,24.4).lineTo(69,21.6)
    .quadraticCurveTo(60.4,20.4, 59,13.1)
    .bezierCurveTo(63.4,18.4, 71.1,15.6, 71.1,8)
    .bezierCurveTo(71.1,3.1, 68,-.3, 63.4,-.3)
    .bezierCurveTo(58.1,-.3, 55.5,4, 55.5,9.6)
    .quadraticCurveTo(55.5,21.9, 69,24.4)
  six.holes.push(oval(63.4,7.8,4.5,5.4))

  const g = new T.ExtrudeGeometry([h,two,zero,six,suffix(id)], {
    depth: .94, bevelEnabled: false, curveSegments: 6
  })
  // The plaque seals the backs of the characters. Keep only fronts and walls.
  const visible = []
  for (let i = 0; i < g.attributes.position.count; i += 3) {
    if (g.attributes.normal.getZ(i) >= 0) visible.push(i,i+1,i+2)
  }
  g.clearGroups()
  g.setIndex(visible)
  return mergeVertices(uv(g.scale(.001,.001,.001)), 1e-6)
}

// Dots 1–3 descend the left column. The grade-one indicator after 206
// distinguishes the last letter from another digit.
const letters = {A:0x01, B:0x03, C:0x09, D:0x19, E:0x11, F:0x0b}
function braille(id) {
  const cells = [0x13,0x3c,0x03,0x1a,0x0b,0x30,letters[id]]
  const dome = new T.SphereGeometry(.00079, 7, 2, 0, tau, 0, Math.PI/2)
    .rotateX(Math.PI/2).scale(1,1,.81)
  const dots = []
  cells.forEach((bits,i) => {
    for (let k = 0; k < 6; k++) if (bits & (1 << k)) {
      const x = i*.0062 + (k > 2 ? .00245 : 0)
      dots.push(dome.clone().translate(x, -(k%3)*.00245, 0))
    }
  })
  return uv(mergeGeometries(dots))
}

export function plaque(parent,text,x,y,z,yaw,scale=1) {
  if (!/^H206[A-F]$/.test(text)) throw new Error('Expected a bedroom code H206A–H206F')
  const id = text[4]
  const sign = group(parent,'Room plaque · '+text,x,y,z,yaw)
  sign.scale.set(scale,scale,1)
  // Inset black backing and a separate rolled edge on the graphite facing.
  box(sign,mat(0x24262b,{roughness:.58}),0,0,.0034,.149,.149,.0068,.00052,1)
  box(sign,mat(0x444e5b,{roughness:.51}),0,0,.0084,.151,.151,.0032,.00063,2)
  mesh(sign,mat(0xfffdf8,{roughness:.46}),lettering(id),-.062,.0405,.01).name = 'Sign · '+text
  mesh(sign,mat(0x383f49,{roughness:.34}),braille(id),-.061,.031,.01).name = 'Braille · '+text

  if (id === 'F') {
    // Small nick beside the top stroke, visible throughout the close pass.
    const chip = outline([[-.42,-.6],[.08,-.94],[.5,.33],[.17,.98],[-.28,.31]])
    const g = new T.ShapeGeometry(chip).scale(.001,.001,.001)
    mesh(sign,0xc6c9cc,uv(g),.0355,.064,.0101).name = 'Edge of chipped finish'
  }
  return sign
}
