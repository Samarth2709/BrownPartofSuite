import { box, group, mat } from '../kit.js'
import { disc, sheet, slab, tau, turn } from '../common/forms.js'

const sides = 20
const enamel = (color, roughness = .32) => mat('plastic', { color, roughness })
const ink = color => mat('paper', { color, roughness: .47 })

// Keep every cut of the printed sleeve on the same facets as its container.
// The small stepped offsets are the paper, its overlapping seam and foil.
function sleeve(g, r, bottom, top, color) {
  function panel(material, from, to, y0, y1, layer = 2, slope = 0) {
    const radius = r + layer * .00022
    sheet(g, material, to-from, 1, (u,v,i) => {
      const a = tau * (from+i) / sides
      const y = bottom + (top-bottom) * (y0 + (y1-y0)*v + slope*(u-.5))
      return [radius*Math.sin(a), y, radius*Math.cos(a)]
    }, radius*tau*(to-from)/sides, (y1-y0)*(top-bottom), to-from === sides)
  }
  panel(ink(color), -10, 10, 0, 1, 1)
  return panel
}

function bottle(p, name, x, z, yaw, r, h, style) {
  const g = group(p, name, x, 0, z, yaw)
  const cap = enamel(style === 'small' ? 0x354c79 : 0xa52a35, .38)
  const neck = r*.61
  turn(g, enamel(0xf0eee8), 0,0,0, [
    [0,.0016],[r*.7,.0016],[r*.82,0],[r-.003,0],[r-.0008,.0016],
    [r,.005],[r,.715*h],[r*.977,.753*h],[r*.90,.788*h],
    [r*.69,.825*h],[neck,.842*h],[neck,.89*h],[0,.89*h]
  ], sides)
  // Narrow retaining ring under the knurled screw cap, recessed crown.
  const c = r*.735
  turn(g, cap, 0,0,0, [
    [neck*.96,.854*h],[c-.001,.854*h],[c-.001,.869*h],
    [c-.002,.878*h],[c,.890*h],[c,.984*h],[c-.0014,h],
    [c-.003,h],[c-.004,h-.0007],[0,h-.0007]
  ], sides)
  // The relief rolls back into the cap at both ends of each rib.
  const grip = style === 'small' ? 30 : 40, levels = [.895,.904,.969,.978]
  sheet(g, cap, grip, 3, (u,v,i,j) => {
    const a = tau*u, relief = i%2 ? .00072 : -.00018
    const radius = c + (j === 0 || j === 3 ? -.0005 : relief)
    return [radius*Math.sin(a), h*levels[j], radius*Math.cos(a)]
  }, c*tau, h*.083, true)

  const orange = style === 'orange'
  const label = sleeve(g, r, .058*h, .699*h, orange ? 0xda712d : 0xf4f1e9)
  const navy = ink(0x3d4d60), cream = ink(0xf3e9ce)
  if (orange) {
    label(ink(0xf29b39), -4,5, .12,.46, 2, -.23)
    label(cream, -3,2, .67,.79, 2, .055)
    label(ink(0x963e27), -8,8, .91,.98)
  } else if (style === 'small') {
    label(navy, -5,5, .12,.18)
    label(ink(0x8398b0), -4,2, .48,.67, 2, .12)
  } else {
    label(ink(0xc15c3e), 4,9, .04,.91)
    label(cream, 5,8, .55,.67, 3)
  }
  // The two full-size bottles show opposite sides of the wrap.
  const start = orange ? -9 : -3
  if (style !== 'small') {
    label(ink(0xd6d1c7), start,start+5, .06,.88)
    for (const [y,t] of [[.16,.014],[.31,.012],[.45,.019],[.61,.014],[.75,.066]])
      label(navy, start,start+4, y,y+t, 3)
  }
}

function jar(p, name, x, y, z, yaw, r, h, color, lid) {
  const g = group(p, name, x,y,z,yaw)
  turn(g, enamel(color,.21), 0,0,0, [
    [0,.002],[r-.008,.002],[r-.006,0],[r-.003,0],[r,.003],
    [r,h-.027],[r-.0015,h-.024],[r-.005,h-.021],[r-.005,h-.015],[0,h-.015]
  ], sides)
  turn(g, lid, 0,h,0, [
    [r-.006,-.019],[r,-.019],[r+.001,-.017],[r+.001,-.002],
    [r-.0006,0],[r-.003,0],[r-.004,-.0008],[0,-.0008]
  ], sides)
  return { g, label: sleeve(g, r, .008, h-.029, color) }
}

function jars(p) {
  const charcoal = enamel(0x252428,.29), pearl = ink(0xe2e0d9)
  const dark = jar(p, 'Smoke amber jar',4.559,0,1.196,-1.06,.035,.112,0x382e2b,charcoal)
  dark.label(pearl,-3,4,.05,.94)
  dark.label(ink(0x99a29c),-3,4,.17,.205,3)
  dark.label(ink(0x69645d),-2,1,.71,.772,3)

  // The isolated pair sits to the right of the fan lead. The upper jar's
  // foot fits inside the lower lid's raised rim, on the recessed centre.
  const base = jar(p, 'Indigo pot',4.551,0,.393,-1.69,.0335,.102,0x263860,enamel(0x29304a))
  base.label(pearl,1,7,.035,.95)
  base.label(ink(0x8193ac),-5,0,.51,.68,2,.205)
  base.label(pearl,-4,-1,.69,.77,2,.11)
  const brass = mat('brass',{color:0xd1ac6a,metalness:.67})
  const top = jar(p, 'Bronze trimmed pot',4.552,.1012,.391,-.86,.029,.086,0x352726,charcoal)
  top.label(brass,-10,10,.08,.13)
  top.label(brass,-3,2,.61,.68)
  top.label(brass,-2,1,.48,.51)
  turn(top.g,brass,0,.086,0,[[.03025,-.016],[.03025,-.0145]],sides)
}

function notebook(p) {
  // The solid bridge between the first two banks on this half of the grille
  // runs from z=.907 to .988. Leave the slits exposed along both edges.
  const g = group(p,'Pocket notebook',4.677,0,.9475,-.061)
  const tan = mat('linen',{color:0xb58c62,roughness:.75})
  const binding = mat('cotton',{color:0x76553b})
  for (const y of [.0009,.0149])
    slab(g,tan,0,y,.0014,.132,.0018,.0652,.004,.0005,2)
  box(g,ink(0xe2d4b8),0,.0079,-.0005,.128,.0122,.063,.001,1)
  box(g,binding,0,.0081,-.0326,.1318,.016,.0038,.0017,2)
  for (const y of [.0052,.0106])
    box(g,ink(0xb9a382),0,y,.031,.126,.00035,.0004)
  box(g,binding,0,.01595,-.028,.129,.00034,.00085)
  box(g,binding,0,.01618,.023,.13,.00078,.004)
  for (const s of [-1,1])
    box(g,binding,s*.0659,.0082,.023,.00078,.0164,.004,.0003,1)
}

function phone(p) {
  const g = group(p,'Phone in ivory case',4.562,0,.932,1.513)
  const edge = mat('aluminum',{color:0xc6bba9,roughness:.27})
  slab(g,enamel(0xe1dacf,.51),0,.005,0,.146,.010,.070,.011,.0017,4)
  slab(g,edge,0,.00995,0,.143,.0016,.067,.010,.0005,3)
  slab(g,'black',0,.01084,0,.141,.00072,.0655,.009,.00024,3)
  slab(g,'screen',0,.01125,0,.137,.00036,.0615,.008,.00013,4)
  slab(g,'black',.064,.01149,0,.0045,.0002,.019,.002,0,2)
  disc(g,'smoke',.064,.01159,-.006,.00122,.00018,10)
  box(g,edge,.0669,.01149,0,.00045,.00022,.009)
  for (const x of [.018,.032])
    box(g,edge,x,.005,.0351,.011,.003,.0012,.0005,1)
  box(g,'black',-.073,.005,0,.0004,.0028,.009,.00018,1)
}

export function radiatorItems(parent,id) {
  if (id !== 'D') return
  const p = group(parent,'Convector top · D',0,.794,0)
  bottle(p,'Orange wrap',4.563,1.286,-1.13,.038,.166,'orange')
  bottle(p,'White wrap',4.571,1.113,-1.46,.033,.159,'white')
  bottle(p,'Travel bottle',4.549,1.038,-.82,.024,.099,'small')
  jars(p)
  notebook(p)
  phone(p)
  return p
}
