import * as T from 'three'
import { group, mat } from '../kit.js'
import { sheet, tau, turn } from '../common/forms.js'

const printHeight = 210

// The artwork wraps the mould itself. Coordinates are in mm along the
// circumference and up from the heel, with the seam against the corner.
function ink(x, y) {
  const wave = 98 + 7 * Math.sin(x / 22) - 5 * Math.cos(x / 11)
  const white = 0xf8fbf5
  let color = y > wave ? 0x1042a8 : 0x42c9ce
  if (y > wave + 34) color = 0x0956bf
  if (y > 177) color = 0x1149a8
  if (y < wave - 7) color = 0x67d8d6
  if (y < 19 + 5 * Math.cos(x / 11)) color = 0x42c4c7
  if (Math.abs(y - wave + 4) < 1.3) color = 0xc2f2ed

  // Pale drop, two breaking waves and interrupted strokes on the lower half.
  const drop = ((x - 2 - .09 * (y - 74)) / 31) ** 2 + ((y - 74) / 42) ** 2
  if (drop < 1) {
    color = drop > .91 ? 0x9ce6ea : white
    const crest = 48 + 6 * Math.sin(x / 9)
    if (y < crest) color = 0x6ad4df
    if (y < crest - 4) color = 0x209ebf
    if (Math.abs(y - 83 - .12*x) < 2.6 && Math.abs(x) < 20) color = 0x197aab
    if (y > 62 && y < 75 && y % 4 < 1.4 && Math.abs(x) < (y < 67 ? 11 : 17)) color = 0x5e98a2
  }

  // Slanted lozenge with a coral keyline and a broken white flash.
  const dy = y - 126 - .12*x
  const diamond = Math.abs(x) / 43 + Math.abs(dy) / 26
  if (diamond < 1) {
    color = diamond > .91 ? white : diamond > .76 ? 0xe1333e : 0x102d78
    if (Math.abs(dy) < 4.4 && Math.abs(x - .32*dy) < 23 &&
        Math.abs(x - .32*dy + 7) > 1.6 && Math.abs(x - .32*dy - 12) > 1) color = white
  }
  const seal = ((x + 25) / 11) ** 2 + ((y - 157) / 12) ** 2
  if (seal < 1) {
    color = seal > .81 ? 0xffb150 : 0xf05430
    if (Math.abs(y - 157) + Math.abs(x + 25) * 1.5 < 5) color = 0xffedb2
  }
  return color
}

let wrap
function sleeve() {
  if (wrap) return wrap
  const w = 384, h = 256, pixels = new Uint8Array(w*h*4)
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const color = ink(((i + .5) / w - .5) * tau * 44, (j + .5) / h * printHeight)
    const k = 4 * (j*w + i)
    pixels[k] = color >> 16
    pixels[k+1] = color >> 8
    pixels[k+2] = color
    pixels[k+3] = 255
  }
  const map = new T.DataTexture(pixels, w, h)
  map.name = 'WC cleaner · cobalt and aqua wrap'
  map.colorSpace = T.SRGBColorSpace
  map.wrapS = T.RepeatWrapping
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.generateMipmaps = true
  map.anisotropy = 4
  map.needsUpdate = true
  wrap = mat(0xffffff, { map, roughness: .3, userData: { bakeColor: 0x63a4c3 } })
  return wrap
}

export function blueCleaner(parent) {
  const bottle = group(parent, 'WC · blue cleaner', 8.817, .383, -.19, .32)
  // Height, half width and half depth in mm. The rounded heel stands on
  // a narrow flat ring. The flattened waist opens out to a round neck.
  const profile = [
    [2.5,.2], [2.5,27,23], [0,36,31], [0,40,34], [.7,43,37],
    [2.7,45,39], [6,46,40], [12,46.5,40.5], [26,46.8,40.8],
    [52,46.2,40], [74,44,38.5], [91,42.5,37.5], [101,42.7,37.6],
    [119,45,39.5], [140,46.8,41.5], [160,47,42], [174,46.3,41.6],
    [181,44.5,40.4], [187,40.5,37.4], [192,34,32.7], [196,26,26],
    [198,23], [200,22], [208,22]
  ]
  const body = sheet(bottle, sleeve(), 36, profile.length - 1, (u,v,i,j) => {
    const [y, a, b = a] = profile[j]
    const t = tau * (u - .5)
    // Continue the solid heel colour radially underneath the flat foot.
    const height = j < 4 ? a - 40 : y
    return [a * .001 * Math.sin(t), y * .001, b * .001 * Math.cos(t), u, height / printHeight]
  }, 1, 1, true)
  body.name = 'Oval bottle and printed sleeve'

  // White closure with a stepped safety band and a shallow recessed crown.
  const cap = mat('plastic', { color: 0xf5f5ef, roughness: .36 })
  turn(bottle, cap, 0, 0, 0, [
    [.021,.201], [.024,.201], [.025,.202], [.025,.207], [.024,.2077],
    [.024,.2085], [.026,.2092], [.0265,.211], [.0265,.214], [.026,.215],
    [.0255,.242], [.0258,.244], [.0258,.247], [.025,.249], [.023,.250],
    [.020,.250], [.019,.249], [.017,.2487], [0,.2487]
  ], 36).name = 'Stepped white closure'
  return bottle
}
