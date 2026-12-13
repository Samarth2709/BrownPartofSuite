import * as T from 'three'
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { tau } from '../common/forms.js'
import { box, group, mat, mesh, uv } from '../kit.js'
import { L } from '../layout.js'

// Front elevation in mm, measured down from the top edge. The black field
// occupies the first six inches of the eight-inch plate.
const top = .1016
function relief(parent, name, shapes, color, face) {
  const g = new T.ExtrudeGeometry(shapes, {
    depth: .84, bevelThickness: .1, bevelSize: .085, bevelSegments: 1, curveSegments: 9
  })
  // Turn both Y and Z over to preserve winding. Seat the rear bevel in the plate.
  g.scale(.001, -.001, -.001)
  mesh(parent, mat(color, {roughness: .47}), mergeVertices(uv(g), 1e-6),
    0, top, face + .0009).name = name
}

function pictograms() {
  // Continuous outlines preserve the narrow gaps between arms and body.
  const dress = new T.Shape()
  dress.moveTo(-21, 50).lineTo(-12, 50)
    .bezierCurveTo(-7.2, 50, -4.6, 53, -3.4, 57.1)
    .lineTo(2, 76.1).bezierCurveTo(3, 79.6, -1.9, 81, -3, 77.5)
    .lineTo(-8.2, 59.7).quadraticCurveTo(-8.6, 58.2, -10, 59)
    .lineTo(-1, 90).lineTo(-9.5, 90).lineTo(-9.5, 113.6)
    .bezierCurveTo(-9.5, 117.5, -15.6, 117.5, -15.6, 113.6)
    .lineTo(-15.6, 90).lineTo(-17.4, 90).lineTo(-17.4, 113.6)
    .bezierCurveTo(-17.4, 117.5, -23.5, 117.5, -23.5, 113.6)
    .lineTo(-23.5, 90).lineTo(-32, 90).lineTo(-23, 59)
    .quadraticCurveTo(-24.4, 58.2, -24.8, 59.7).lineTo(-30, 77.5)
    .bezierCurveTo(-31.1, 81, -36, 79.6, -35, 76.1).lineTo(-29.6, 57.1)
    .bezierCurveTo(-28.4, 53, -25.8, 50, -21, 50)

  const trousers = new T.Shape()
  trousers.moveTo(13.6, 50).lineTo(27, 50)
    .bezierCurveTo(32.2, 50, 36.2, 53.6, 36.2, 59.2).lineTo(36.2, 79.2)
    .bezierCurveTo(36.2, 82.9, 30.8, 82.9, 30.8, 79.2).lineTo(30.8, 61.5)
    .bezierCurveTo(30.8, 60.1, 29, 60.1, 29, 61.5).lineTo(29, 112.8)
    .bezierCurveTo(29, 117.7, 21.2, 117.7, 21.2, 112.8).lineTo(21.2, 83.5)
    .bezierCurveTo(21.2, 82.1, 19.4, 82.1, 19.4, 83.5).lineTo(19.4, 112.8)
    .bezierCurveTo(19.4, 117.7, 11.6, 117.7, 11.6, 112.8).lineTo(11.6, 61.5)
    .bezierCurveTo(11.6, 60.1, 9.8, 60.1, 9.8, 61.5).lineTo(9.8, 79.2)
    .bezierCurveTo(9.8, 82.9, 4.4, 82.9, 4.4, 79.2).lineTo(4.4, 59.2)
    .bezierCurveTo(4.4, 53.6, 8.4, 50, 13.6, 50)

  const head = x => new T.Shape().absarc(x, 41.1, 7.05, 0, tau)
  return [head(-16.5), dress, head(20.3), trousers]
}

// The ID is high on the silver band, leaving a full line below for the dots.
function lettering() {
  const h = new T.Shape()
  h.moveTo(-46.1, 158.5).lineTo(-43.8, 158.5).lineTo(-43.8, 166.3)
    .lineTo(-32.7, 166.3).lineTo(-32.7, 158.5).lineTo(-30.3, 158.5)
    .lineTo(-30.3, 177.5).lineTo(-32.7, 177.5).lineTo(-32.7, 168.3)
    .lineTo(-43.8, 168.3).lineTo(-43.8, 177.5).lineTo(-46.1, 177.5)
  const two = new T.Shape()
  two.moveTo(-25.7, 177.5).lineTo(-25.7, 176).lineTo(-20.5, 170.1)
    .bezierCurveTo(-13.9, 162.2, -19.1, 157.2, -24.2, 162).lineTo(-25, 160.4)
    .bezierCurveTo(-18.2, 153.8, -11.1, 162.2, -19, 171.1)
    .lineTo(-23, 175.6).lineTo(-15.1, 175.6).lineTo(-15.1, 177.5)
  const zero = new T.Shape()
  zero.moveTo(-4.2, 158.2).bezierCurveTo(1, 158.2, 2.2, 162.7, 2.2, 168)
    .bezierCurveTo(2.2, 173.3, .9, 177.8, -4.2, 177.8)
    .bezierCurveTo(-9.3, 177.8, -10.6, 173.3, -10.6, 168)
    .bezierCurveTo(-10.6, 162.7, -9.4, 158.2, -4.2, 158.2)
  zero.holes.push(new T.Path().moveTo(-4.2, 160)
    .bezierCurveTo(-7.4, 160, -8.1, 163.9, -8.1, 168)
    .bezierCurveTo(-8.1, 172.1, -7.4, 176, -4.2, 176)
    .bezierCurveTo(-1, 176, -.3, 172.1, -.3, 168)
    .bezierCurveTo(-.3, 163.9, -1, 160, -4.2, 160))
  const six = new T.Shape()
  six.moveTo(12, 158.1).lineTo(12, 159.9).quadraticCurveTo(8.8, 161.5, 8, 166.7)
    .bezierCurveTo(11.7, 163.6, 17.3, 165.7, 17.3, 171.3)
    .bezierCurveTo(17.3, 180.1, 5.4, 180.2, 5.4, 171)
    .quadraticCurveTo(5.4, 161.6, 12, 158.1)
  six.holes.push(new T.Path().absellipse(11.4, 171.6, 3.6, 4.35, 0, tau, true))
  const p = new T.Shape()
  p.moveTo(21.7, 158.5).lineTo(27, 158.5).bezierCurveTo(35.5, 158.5, 35.5, 169.4, 26.8, 169.4)
    .lineTo(24.2, 169.4).lineTo(24.2, 177.5).lineTo(21.7, 177.5)
  p.holes.push(new T.Path().moveTo(24.2, 160.4).lineTo(24.2, 167.5)
    .lineTo(26.7, 167.5).bezierCurveTo(32.1, 167.5, 32.1, 160.4, 26.7, 160.4))
  const l = new T.Shape()
  l.moveTo(37, 158.5).lineTo(39.5, 158.5).lineTo(39.5, 175.5)
    .lineTo(46.3, 175.5).lineTo(46.3, 177.5).lineTo(37, 177.5)
  return [h, two, zero, six, p, l]
}

function braille(parent, face) {
  // h, numeric indicator, 2, 0, 6, p, l. Bits run down the left column first.
  const cells = [0x13, 0x3c, 0x03, 0x1a, 0x0b, 0x0f, 0x07]
  const dome = new T.SphereGeometry(.00078, 8, 2, 0, tau, 0, Math.PI/2)
    .rotateX(Math.PI/2).scale(1, 1, .8)
  const dots = []
  cells.forEach((cell, i) => {
    for (let k = 0; k < 6; k++) if (cell & (1 << k)) {
      const x = (i - 3)*.00625 + (k < 3 ? -.001225 : .001225)
      dots.push(dome.clone().translate(x, -(k%3)*.00245, 0))
    }
  })
  mesh(parent, mat(0xb8b8b6, {roughness: .32}), uv(mergeGeometries(dots)),
    0, top - .1885, face).name = 'Braille · H206PL'
}

export function restroom(parent) {
  const sign = group(parent, 'Restroom sign', 7.262, 1.47, L.passage.z1)
  const silver = mat('aluminum', {color: 0xb9b9b7, metalness: .42, roughness: .46})
  const black = mat(0x101115, {roughness: .37})
  box(sign, 'rubber', 0, 0, .0008, .193, .188, .0016, .00025, 1)
  box(sign, silver, 0, 0, .0053, .20955, .2032, .0074, .00055, 1)
  box(sign, black, 0, .0254, .00925, .2032, .1524, .0006, .00019, 1)
  relief(sign, 'Restroom pictograms', pictograms(), 0xf3f3ef, .00955)
  relief(sign, 'Sign · H206PL', lettering(), 0x1c1c1e, .009)
  braille(sign, .009)
}
