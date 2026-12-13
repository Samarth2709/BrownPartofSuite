import * as THREE from 'three'
import { surfaces } from './surfaces.js'

// Nominal sRGB mean albedo, peak perceptual roughness, metalness, surface, relief gain.
// Geometry uses metre UVs. No UV work, I/O or promises in the Node scene constructor.
const finishes = {
  wall:       [0xece8df, .611, 0, 'paint', .68],
  ceiling:    [0xebe9e3, .791, 0, 'paint', .82],
  trim:       [0xf2f0ea, .39, 0, 'paint', .25],
  base:       [0x242326, .48, 0, 'paint', .38],
  floor:      [0xd7a97b, .375, 0, 'planks'],
  tread:      [0x70757b, .378, 0, 'studs'],
  riser:      [0x535b5e, .37, 0, 'paint', .33],
  rail:       [0x636a70, .29, .26, 'paint', .25],
  redPipe:    [0x910510, .246, .21, 'paint', .24],
  walnut:     [0x893918, .257, 0, 'veneer', .44],
  oak:        [0xc39764, .48, 0, 'veneer', .78],
  maple:      [0xdcb784, .42, 0, 'maple'],
  white:      [0xf0eee8, .45, 0, 'paint', .16],
  whiteMetal: [0xeae9e5, .32, .05, 'paint', .24],
  frontDoor:  [0x434f51, .602, .038, 'paint', .051],
  steel:      [0xbbbdbf, .375, .83, 'brush'],
  aluminum:   [0xd4d4d2, .30, .81, 'brush', .6],
  blackMetal: [0x202225, .32, .28, 'paint', .23],
  brass:      [0xd5ad67, .34, .8, 'brush', .63],
  chrome:     [0xe1e3e6, .146, .95],
  black:      [0x15171b, .43, 0],
  rubber:     [0x222426, .77, 0, 'paint', .7],
  porcelain:  [0xf2f1ee, .18, 0, 'paint', .07],
  tile:       [0xe2e1dc, .144, 0, 'tile'],
  slate:      [0x303031, .503, 0, 'slate', .124],
  mosaic:     [0x414347, .52, 0, 'mosaic'],
  glass:      [0xb2d2df, .07, .08],
  navy:       [0x485e7d, .93, 0, 'basket', .72],
  wool:       [0x464950, .94, 0, 'basket'],
  linen:      [0xe1d7c9, .96, 0, 'plain'],
  cotton:     [0xece6dd, .95, 0, 'plain', .68],
  brushed:    [0xd6cbc4, .83, 0, 'brushed', .82],
  denim:      [0x37445d, .9, 0, 'twill'],
  terry:      [0xd8d3ca, 1, 0, 'terry'],
  cardboard:  [0xbb936b, .89, 0, 'paper'],
  plastic:    [0xe7e7e4, .38, 0, 'paint', .15],
  diffuser:   [0xfff4df, .78, 0],
  smoke:      [0x212226, .19, .27],
  screen:     [0x0c0c10, .115, .25],
  quartz:     [0xe4e3de, .35, 0, 'quartz'],
  rug:        [0xcacbce, .99, 0, 'rug', .71],
  foil:       [0xd4d2cf, .27, .85, 'foil'],
  vinyl:      [0x202126, .28, .03, 'foil', .25],
  paper:      [0xe9e6df, .87, 0, 'paper', .44],
  cork:       [0xa57547, .95, 0, 'cork'],
  brick:      [0x9e6b57, .96, 0, 'brick'],
  concrete:   [0xafaead, .94, 0, 'concrete'],
}

const textures = new Map()
const loader = typeof document === 'undefined' ? null : new THREE.TextureLoader()
function maps(type) {
  if (textures.has(type)) return textures.get(type)
  const [x, y] = surfaces[type]
  const load = channel => {
    const name = type + '-' + channel + '.webp'
    const tex = loader.load('/surfaces/' + name)
    tex.name = name
    tex.colorSpace = channel === 'albedo' ? THREE.SRGBColorSpace : THREE.NoColorSpace
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping
    tex.repeat.set(1 / x, 1 / y)
    tex.anisotropy = type === 'planks' || type === 'rug' ? 8 : 4
    return tex
  }
  const record = { map: load('albedo'), normalMap: load('normal'), roughnessMap: load('rough') }
  textures.set(type, record)
  return record
}

export function createMaterial(key, overrides = {}) {
  if (key?.isMaterial) return key
  const [color, roughness, metalness, surface, relief = 1] = finishes[key] ||
    [typeof key === 'number' || /^#[\da-f]{3,8}$/i.test(key) ? key : 0xb6b3ab, .56, 0]
  // Sealed stone returns more light at normal incidence than the matte
  // paints. Its broad lobe also loses the distant room image quickly
  // beneath nearby fixtures, even before direct highlights disappear.
  const m = key === 'slate'
    ? new THREE.MeshPhysicalMaterial({ color, roughness, metalness, ior:1.61 })
    : new THREE.MeshStandardMaterial({ color, roughness, metalness })
  if (key === 'slate') m.userData.occlusionPower = 5
  m.name = String(key)
  if (key === 'glass') {
    m.transparent = true
    m.depthWrite = false
    m.opacity = .098
    m.userData.noBake = true
  } else if (key === 'diffuser') {
    m.emissive.set(0xfff1dc)
    m.emissiveIntensity = 2.2
    m.userData.noBake = true
  }
  if (surfaces[surface] && loader) {
    Object.assign(m, maps(surface))
    m.normalScale.setScalar(relief)
  }
  m.setValues(overrides)
  m.userData.bakeColor ??= m.color.getHex()
  // WebP albedos encode actual RGB variation with headroom for bright fibres and
  // pale pores. Invert each map's linear RGB mean to keep direct and GI in sync.
  if (surfaces[surface] && loader && !('map' in overrides)) {
    const [, , r, g, b] = surfaces[surface]
    m.color.r /= r
    m.color.g /= g
    m.color.b /= b
  }
  return m
}
