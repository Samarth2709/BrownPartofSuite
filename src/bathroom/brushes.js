import * as T from 'three'
import { group, mat } from '../kit.js'
import { disc, pi, sheet, tau, turn } from '../common/forms.js'

const { cos, sin } = Math
const ivory = mat('plastic', { color: 0xf2f1eb, roughness: .33 })
const pewter = mat('aluminum', { color: 0xc9cbcc, roughness: .32, metalness: .59 })

function plunger(parent) {
  const p = group(parent, 'Plunger · rubber bell and T handle', 9.54, 0, -.202, .27)
  // The outlet lip is the contact ring. The two compression folds above
  // it blend into the much narrower socket that shows above the bowl.
  const rubber = mat('rubber', { color: 0x1f2124, roughness: .54 })
  turn(p, rubber, 0, 0, 0, [
    [.038,.011], [.039,.002], [.041,0], [.047,0], [.049,.002],
    [.049,.021], [.054,.032], [.072,.045], [.079,.054], [.080,.059],
    [.078,.064], [.067,.071], [.066,.074], [.077,.082], [.081,.089],
    [.081,.095], [.078,.101], [.068,.108], [.067,.111], [.073,.116],
    [.075,.122], [.074,.139], [.069,.156], [.058,.174], [.041,.192],
    [.029,.208], [.023,.221], [.022,.241], [.021,.244], [.014,.245]
  ], 28)
  // Separate moulded ferrule, hollow crossbar with a rolled opening at
  // each end, and a recessed insert where the shaft plugs into the bar.
  turn(p, ivory, 0, 0, 0, [
    [.016,.242], [.018,.245], [.018,.25], [.016,.252], [.013,.254],
    [.012,.259], [.011,.267], [.0096,.574], [.010,.583], [.012,.588],
    [.012,.597]
  ], 16)
  const grip = turn(p, ivory, 0, .598, 0, [
    [.0083,-.049], [.0091,-.051], [.011,-.051], [.012,-.05],
    [.0123,-.047], [.0118,-.022], [.0125,-.011], [.0125,.011],
    [.0118,.022], [.0123,.047], [.012,.05], [.011,.051],
    [.0091,.051], [.0083,.049], [.0083,-.049]
  ], 16)
  grip.rotation.z = -pi/2
  disc(grip, mat('plastic', { color: 0x757676 }), 0, -.038, 0, .0085, .076, 16)
}

function scrubber(cup) {
  // In this plane the handle rises towards +Z. It rests on the inside of
  // the rolled rim, with the bristles tucked against the opposite side.
  const slope = .91, height = .101, radius = .0043
  const rimContact = .0665 - radius*Math.hypot(1, slope)
  const b = group(cup, 'Angled bowl brush', 0, height, rimContact - slope*(.188-height))
  b.rotation.x = Math.atan(slope)
  turn(b, pewter, 0, 0, 0, [
    [.006,.025], [.006,.046], [.005,.049], [radius,.051],
    [radius,.238], [.0049,.24], [.0049,.244]
  ], 12)
  turn(b, ivory, 0, 0, 0, [
    [.0047,.241], [.0061,.243], [.0065,.248], [.006,.263],
    [.0066,.27], [.008,.284], [.0095,.295], [.0093,.30],
    [.007,.305], [.005,.307]
  ], 14)
  const eye = turn(b, ivory, 0, .315, 0, [
    [.005,-.004], [.006,-.0055], [.009,-.0055], [.01,-.004],
    [.01,.004], [.009,.0055], [.006,.0055], [.005,.004], [.005,-.004]
  ], 16)
  eye.scale.x = 1.14
  eye.rotation.z = -pi/2

  // Scalloped, staggered rows of nylon tufts around the buried ferrule.
  const nylon = mat('plastic', { color: 0xd5d5cc, roughness: .81 })
  const rows = [
    [.001,-.053], [.008,-.05], [.018,-.041], [.013,-.034],
    [.028,-.031], [.029,-.023], [.018,-.018], [.033,-.016],
    [.033,-.006], [.019,-.004], [.034,.002], [.033,.012],
    [.018,.011], [.03,.019], [.028,.028], [.016,.022],
    [.022,.035], [.017,.04], [.005,.031]
  ]
  sheet(b, nylon, 36, rows.length-1, (u,v,i,j) => {
    const [r,y] = rows[j]
    const a = tau*u + .021*j
    const radius = r*(i%2 ? .83 : 1 + .038*sin(7*a))
    return [radius*sin(a), y+.0009*cos(8*a), radius*cos(a)]
  }, .204, .154, true)
}

function caddy(parent) {
  const cup = group(parent, 'Brush caddy · flared rim and recessed well', 9.556, 0, -.038, .345)
  turn(cup, mat('plastic', { color: 0xe7e7e3, roughness: .39 }), 0, 0, 0, [
    [.053,.004], [.054,.001], [.055,0], [.061,0], [.063,.002],
    [.063,.006], [.062,.007], [.062,.009], [.064,.011], [.065,.017],
    [.066,.048], [.065,.092], [.065,.129], [.067,.158], [.07,.179],
    [.072,.184], [.072,.188], [.071,.19], [.0685,.19], [.0665,.188],
    [.0665,.184], [.064,.158], [.061,.129], [.0618,.063],
    [.061,.06], [.058,.058245], [.0005,.058245]
  ], 24)
  scrubber(cup)
}

function paper(parent) {
  const p = group(parent, 'Loose tissue · folded back against the tile', 9.648, 0, .26)
  const tissue = mat('paper', { color: 0xf8f6ee, roughness: .94, side: T.DoubleSide })
  // Cross sections in millimetres, from the wall edge towards the bowl.
  // A standing flap buckles down onto a second fold and a flat free corner.
  const folds = [
    [[-6,85,-170], [-13,69,-177], [-21,53,-178], [-52,34,-183], [-79,9,-185], [-97,1,-182]],
    [[-2,92,-139], [-13,68,-141], [-29,61,-147], [-42,28,-151], [-67,12,-159], [-99,0,-158]],
    [[-4,90,-103], [-12,66,-107], [-36,62,-106], [-57,26,-126], [-73,16,-123], [-107,4,-134]],
    [[-9,73,-89], [-16,56,-92], [-45,41,-85], [-52,12,-90], [-85,19,-97], [-105,1,-102]],
    [[-7,49,-81], [-12,44,-76], [-40,25,-76], [-57,6,-73], [-79,10,-81], [-105,0,-87]],
    [[-5,17,-60], [-25,14,-57], [-43,14,-43], [-64,23,-48], [-76,19,-65], [-101,7,-74]],
    [[-8,3,-37], [-29,3,-34], [-51,6,-30], [-64,13,-39], [-76,5,-51], [-99,2,-64]],
    [[-15,0,3], [-28,1,-4], [-45,1,-11], [-64,0,-21], [-82,3,-30], [-94,0,-45]]
  ]
  const mix = (a,b,t) => a.map((v,k) => v + (b[k]-v)*t)
  sheet(p, tissue, 25, 28, (u,v) => {
    const a = u*5, b = v*7, i = Math.min(4, Math.floor(a)), j = Math.min(6, Math.floor(b))
    const across = row => mix(row[i], row[i+1], a-i)
    let [x,y,z] = mix(across(folds[j]), across(folds[j+1]), b-j)
    const ripple = 1.6*sin(31*u+12*v) + .8*cos(43*v-11*u) + 1.3*cos(22*v+23*u)
    const rise = Math.min(y/70, 1)
    x -= rise*ripple
    y += Math.min(y/6, 1)*ripple
    z += .9*sin(27*u+4*v) + .5*cos(41*v)
    return [x*.001, y*.001, z*.001]
  }, .149, .245)
}

export function brushes(parent) {
  const tools = group(parent, 'WC · cleaning tools and loose tissue')
  plunger(tools)
  caddy(tools)
  paper(tools)
  return tools
}
