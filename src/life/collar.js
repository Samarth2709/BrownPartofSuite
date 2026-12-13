import { Float32BufferAttribute } from 'three'
import { mat } from '../kit.js'
import { sheet, tau } from '../common/forms.js'

const { sin, cos, abs, hypot } = Math

// Cross sections in the sweater's bind pose, in mm. Each row gives half
// width, then (height, depth) at the chest, shoulder and back, and tint.
// Follow the outer face up over the turned edge and return under the shirt.
const knit = [
  [74, 919,126, 989, 79,1028, 21,.76],
  [86, 961,140,1018, 84,1061, 19,.85],
  [87, 990,144,1040, 87,1085, 19,.92],
  [84, 997,143,1045, 88,1089, 20,.64],
  [83,1001,149,1049, 89,1093, 19,1],
  [77,1024,157,1069, 93,1107, 21,.97],
  [73,1044,167,1086, 97,1119, 25,.94],
  [72,1059,171,1098, 99,1128, 29,1],
  [69,1063,168,1101,100,1131, 33,1.04],
  [65,1064,162,1102,101,1132, 37,.66],
  [54,1104,146,1137,108,1156, 61,.56],
  [33,1090,119,1121,104,1145, 84,.54]
]

// The crown hangs down the back. The two returns above it form a slack
// fold and the deeper pocket behind the rolled edge of the opening.
const hood = [
  [114, 936,122,1032, 46, 924, -61,.64],
  [132, 944,139,1052, 43, 889, -83,.72],
  [139, 951,150,1063, 41, 874, -98,.82],
  [143, 959,154,1070, 42, 877,-112,.93],
  [145, 966,155,1075, 44, 895,-122,1],
  [143, 970,153,1077, 47, 924,-121,.95],
  [139, 973,150,1077, 50, 948,-109,.85],
  [134, 975,148,1076, 52, 958, -95,.62],
  [133, 976,151,1080, 53, 961,-103,.86],
  [130, 980,154,1086, 55, 975,-105,1],
  [126, 984,155,1090, 58, 989, -92,.98],
  [121, 987,153,1091, 61, 998, -79,.84],
  [117, 989,151,1090, 63,1002, -74,.61],
  [115, 990,156,1094, 65,1005, -81,.95],
  [111, 993,159,1099, 67,1010, -84,1.06],
  [106, 997,159,1103, 70,1018, -81,1],
  [103,1000,158,1106, 72,1022, -77,.71],
  [101,1002,158,1108, 73,1025, -76,1.02],
  [ 95,1005,155,1110, 76,1028, -69,1],
  [ 90,1004,149,1109, 78,1027, -62,.85],
  [ 86, 998,144,1105, 79,1020, -41,.48],
  [ 83, 988,136,1102, 81,1078,  -6,.72],
  [ 78, 975,128,1098, 82,1111,  17,.85],
  [ 72, 965,121,1095, 83,1118,  27,.9],
  [ 64, 953,114,1064, 78,1106,  53,.71]
]

function garment(local, rows, n, color) {
  const rib = rows === knit
  const material = mat('cotton', { color, vertexColors:true })
  const shades = [], last = [], length = []
  const cloth = sheet(local, material, n, rows.length, (u,v,i,j) => {
    const [w,fy,fz,sy,sz,by,bz,tint] = rows[j % rows.length]
    // Pinch the two hood panels together at the front and back seams.
    const offset = i - Math.round(2*u)*n/2
    const stitch = !rib && abs(offset) === 1
    const a = tau * ((i%n - (stitch ? .76*offset : 0))/n - .5)
    const s = sin(a), c = cos(a), back = c < 0
    let x = w*s
    let y = sy + ((back ? by : fy)-sy)*c*c
    let z = sz + ((back ? bz : fz)-sz)*abs(c)*(1+.42*s*s)
    let shade = tint
    if (rib) {
      // Forty vertical knit ribs curve with the neck under the chin.
      const wale = i%3 ? .5 : -1
      const ridge = .64*wale + 1.3*sin(5*a+y*.032) + .8*sin(8*a-y*.04)
      x += ridge*s
      z += ridge*c
      y += 1.8*sin(3*a+.5) + 1.2*sin(5*a)
      shade *= 1+.18*wale
    } else {
      // The side gathers run diagonally from the shoulders. Let one
      // half sit lower and pull the loose tip slightly off centre.
      const drop = (1090-y)/220
      const fold = 4*sin(5*a+drop*4) + 2.6*cos(9*a-drop*3) + 1.6*sin(13*a+drop*6)
      const seam = offset === 0
      x += s*fold + (back ? 12*drop*c*c : 0)
      y += (5+5*drop)*s + 3*sin(3*a+drop*3) + .55*fold
      if (!back) y -= 9*(1-abs(s))**3
      z += c*(fold*(back ? 1 : 1-.63*c*c) + (stitch ? 1.1 : seam ? -1.6 : 0))
      shade *= seam ? .56 : 1+.018*fold
    }
    shades.push(shade,shade,shade)
    length[i] = j ? length[i]+hypot(x-last[i][0],y-last[i][1],z-last[i][2]) : 0
    last[i] = [x,y,z]
    return [x/1000,y/1000,z/1000,u*(rib ? .48 : .672),length[i]/1000]
  },1,1,true)
  cloth.geometry.setAttribute('color',new Float32BufferAttribute(shades,3))
  cloth.name = rib ? 'Rib-knit crew neck' : 'Folded navy hood'
}

export function collar(local) {
  garment(local,knit,120,0x343d50)
  garment(local,hood,60,0x252e47)
}
