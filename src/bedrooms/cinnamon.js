import { Color, MeshPhysicalMaterial } from 'three'
import { mat } from '../kit.js'

// Bed-local millimetres above the fitted sheet, as in duvet.js.
const { exp, floor, imul, min, max } = Math
const bell = (x, width) => exp(-((x / width) ** 2))
function ease(x) {
  const t = min(1, max(0, x))
  return t * t * (3 - 2 * t)
}

// Small variations in the depth of the filling. Rotate the grain between
// scales so it doesn't follow either the sampling grid or the turned edge.
function depth(x, z) {
  let n = imul(x, 374761393) + imul(z, 668265263)
  n = imul(n ^ (n >>> 13), 1274126177)
  return (n ^ (n >>> 16)) / 2147483648
}
function loft(x, z) {
  const i = floor(x), j = floor(z), u = ease(x-i), v = ease(z-j)
  return (1-v)*((1-u)*depth(i,j) + u*depth(i+1,j)) +
    v*((1-u)*depth(i,j+1) + u*depth(i+1,j+1))
}

// A pull runs between two points, bows sideways at midspan, and tapers
// out at both ends. Positive relief is loose cloth, negative is a pinch.
// Start X/Z, end X/Z, bow, half width, relief.
const pulls = [
  // Corners of the turnover beside the pillow.
  [881,397, 1135,746, 63,72,56],
  [931,503, 1079,786, -23,20,-25],
  [899,612, 1048,905, -52,49,31],
  [865,397, 1038,458, 10,17,-24],
  [921,164, 1027,388, -34,39,29],
  [944,802, 1166,909, -32,41,24],
  [959,776, 1081,950, -18,16,-24],
  [986,671, 1235,782, 23,15,-18],
  [1065,735, 1412,469, -39,62,48],
  [1062,454, 1265,618, -35,31,-19],
  [1007,211, 1393,407, 64,61,39],
  [1058,218, 1180,454, -26,31,-26],
  [1143,516, 1424,355, 27,18,-18],
  [1252,148, 1431,363, 17,21,-19],
  [1379,204, 1752,126, 39,42,28],
  [1411,346, 1581,355, 39,33,18],
  [1369,335, 1679,279, -5,28,-23],
  [1291,539, 1508,366, -29,27,-19],

  // The cloth fans out from the pinched return to the exposed edge.
  [1145,651, 1402,881, -26,27,28],
  [1177,647, 1297,816, -16,14,-16],
  [1317,590, 1509,905, -61,15,17],
  [1250,732, 1531,812, -39,17,-17],
  [1346,695, 1576,939, -28,33,29],
  [1355,656, 1543,701, -9,17,14],
  [1419,648, 1662,938, 53,15,-18],
  [1295,673, 1502,806, -27,14,-14],
  [1499,505, 1672,689, 16,17,19],
  [1320,491, 1497,653, 39,29,19],
  [1421,567, 1578,501, -22,16,-19],
  [1516,627, 1691,799, 21,25,19],
  [1540,721, 1634,1018, -20,17,-22],
  [1590,904, 1652,764, 17,16,15],
  [1521,579, 1757,716, -37,21,-15],
  [1652,682, 1868,997, 56,36,36],
  [1659,815, 1720,1021, 3,16,-25],
  [1680,582, 1811,797, -36,18,16],
  [1775,675, 1832,867, 18,17,-14],
  [1597,502, 1779,369, -27,19,-16],

  // A knot at the foot draws the outer flap in towards the wall.
  [1751,257, 1953,480, -34,30,-30],
  [1806,539, 2067,730, 42,37,35],
  [1845,444, 2001,716, 33,19,-19],
  [1876,368, 1783,593, -17,26,22],
  [1781,435, 2010,532, -16,37,28],
  [1807,399, 2015,519, 20,23,-23],
  [1880,492, 1960,701, -11,27,27],
  [1912,605, 2140,490, -39,22,-15],
  [1999,389, 2167,727, 25,23,-31],
  [2047,335, 2197,668, 23,48,55],
  [1897,650, 2196,898, -49,26,-15],
  [2047,659, 2368,817, -44,56,44],
  [2116,737, 2304,985, -42,18,-19],
  [2064,476, 2339,528, -54,29,22],
  [1961,195, 2244,371, 25,27,-21],
  [2240,93, 2299,306, 18,22,-21],
  [2212,190, 2350,497, -15,54,32]
].map(([x,z,x1,z1,bow,width,h]) => {
  const length = Math.hypot(x1-x,z1-z)
  return {x,z,c:(x1-x)/length,s:(z1-z)/length,length,bow,width,h}
})

export function cinnamon(x,z) {
  const drift = loft((x+.36*z)/117, (z-.36*x)/96)
  const a = x + 13*drift
  const b = z + 17*loft(z/113, x/153)
  let h = 52 + 10*drift + 7*loft((a-b)/54,(a+b)/82) +
    3.5*loft((a+.61*b)/30,(b-.61*a)/42)

  // Broad banks of filling against the wall and under the hanging flap.
  h += 54*bell(a-1062+.36*(b-371),185)*bell(b-359,293) +
    47*bell(b-173+.15*(a-1480),87)*bell(a-1473,413) +
    34*bell(a-1015,139)*bell(b-876,209) +
    18*bell(a-1373,304)*bell(b-798,82)

  // The rear corner stands against the board. A heavy fold below it
  // slumps along the wall, then doubles up beside the central gather.
  h += 214*bell(a-2237+.36*(b-116),78)*bell(b-116,121) +
    78*bell(b-229-.32*(a-2137),98)*bell(a-2137,231) +
    32*bell(a-2010,327)*bell(b-413,244) +
    62*bell(a-1960-.33*(b-492),169)*bell(b-492,167)

  // The top of the side panel sags between two catches on the rail.
  h += 22*bell(b-959,160)*ease((a-1420)/306) +
    47*bell(a-1905-.43*(b-864),95)*bell(b-871,209) +
    38*bell(a-2265+.38*(b-885),122)*bell(b-913,180)

  for (const p of pulls) {
    const dx = a-p.x, dz = b-p.z
    const t = (dx*p.c + dz*p.s)/p.length
    if (t <= 0 || t >= 1) continue
    const span = 4*t*(1-t)
    const d = dz*p.c - dx*p.s - p.bow*span
    h += p.h*span*span*bell(d,p.width*(.4+.6*span))
  }
  return h
}

export function lap(x,z,h) {
  // Follow the loose turnover from the near corner to the gathered end.
  // The centre is pressed down, exposing a fan of shallow creases below.
  const edge = 819 - 369*ease((x-982)/810) + 26*bell(x-1396,105) -
    46*bell(x-1184,99) + 119*bell(x-1984,169) + 21*loft(x/92,z/118)
  const d = z-edge
  const span = ease((x-901)/156)*ease((2161-x)/170)
  const crest = 34 + 31*bell(x-1158,182) - 9*bell(x-1442,94) +
    33*bell(x-1653,128) - 17*bell(x-1792,71) + 53*bell(x-1960,144) +
    13*bell(x-1914,61) - 9*bell(x-2001,36)
  const width = 175 + 93*bell(x-2003,140) - 66*bell(x-1440,123)
  const roll = ease((d+width)/(.83*width))
  const turn = ease((d+35)/91)
  const lift = span*(crest*roll*(1-turn) - 17*bell(d-51,36))

  // Carry the crown past its lower lip to make a shaded undercut. Keep
  // the edge stationary where the caller rounds it into the hanging hem.
  const free = span*ease((811-z)/82)
  const reach = free*.48*crest*
    (roll*(1-turn) - .24*bell(d-47,36))
  // The highest bunch tips back towards the pillow under its own weight.
  const gather = free*bell(x-1976,151)*bell(d+56,106)
  return [.38*reach - 29*gather, h+lift, reach + 15*gather]
}

export function cinnamonFabric(color) {
  // Dye the brushed stock before its texture-mean correction so the
  // indirect light and the live fabric have the same chocolate albedo.
  const dye = new Color(color).multiply(new Color(.65,.78,.86)).getHex()
  const cloth = mat('brushed',{color:dye})
  const finish = new MeshPhysicalMaterial({
    color:cloth.color, map:cloth.map, normalMap:cloth.normalMap,
    roughnessMap:cloth.roughnessMap, roughness:1,
    ior:1.38, specularIntensity:.36,
    sheen:.145, sheenColor:0xe3d6cb, sheenRoughness:.82
  })
  finish.normalScale.copy(cloth.normalScale)
  finish.userData.bakeColor = dye
  finish.name = 'Brushed pile · brown comforter'
  return finish
}
