import { group, mat } from '../kit.js'
import { disc, sheet, turn } from '../common/forms.js'

const ends = [-.395, .395], rails = [-.137, .137]

// Sweep an end section with a continuous, metre-scaled UV around the rim.
function sweep(p, finish, rim, stations, point) {
  const dist = [0]
  rim.forEach(([a,b], i) => {
    const [c,d] = rim[(i+1) % rim.length]
    dist.push(dist[i] + Math.hypot(c-a, d-b))
  })
  sheet(p, finish, rim.length, stations.length-1, (u,v,i,j) => {
    const t = stations[j]
    return [...point(...rim[i % rim.length], t), dist[i], t-stations[0]]
  }, 1, 1, true)
}

// The cloth rolls over the two long tubes. Each sleeve tapers back into
// the underside at the narrow pressed seam. Its ends tuck into the side bars.
function deck(p, cloth, middle) {
  const sleeve = [
    [.105,.006], [.111,.006], [.117,.006], [.119,.0056], [.121,.006], [.137,.006],
    [.140,.0052], [.1422,.003], [.143,0], [.1422,-.003], [.140,-.0052],
    [.137,-.006], [.133,-.0048], [.120,.0036], [.117,.0044], [.111,.0044], [.105,.0044]
  ]
  const rim = [...sleeve, ...sleeve.map(([z,y]) => [-z,y]).reverse()]
  // Treads rest 6 mm above the rail axes. The softer load between the
  // two pairs on the middle tier takes up another 4 mm of slack.
  const span = middle ? [-.146,-.132,.112,.146] : []
  sweep(p, cloth, rim, [-.391,-.366,...span,.366,.391], (z,y,x) => {
    const tension = Math.max(0, Math.min(1, (.117-Math.abs(z))/.012))
    const sag = middle && Math.abs(x) < .14 ? .004 : 0
    const hem = Math.abs(x) > .366 ? .0013 : 0
    return [x, y + tension*(hem-sag), z]
  })
}

// Moulded end bars flare down into the sockets on the uprights.
function endBar(p, nylon, x) {
  const rim = [
    [-.0045,-.013], [.0045,-.013], [.006,-.0115], [.006,.0065],
    [.0045,.008], [-.0045,.008], [-.006,.0065], [-.006,-.0115]
  ]
  sweep(p, nylon, rim, [-.133,-.12,-.104,.104,.12,.133], (dx,y,z) => {
    const flare = Math.max(0, (Math.abs(z)-.104)/.029)
    return [x + dx*(1+.23*flare), y + (y<0 ? -.007 : .002)*flare, z]
  })
}

export function lowRack(g) {
  const enamel = mat('blackMetal', {color:0x212225, roughness:.42})
  const nylon = mat('plastic', {color:0x1e1e21, roughness:.56})
  const cloth = mat('denim', {color:0x24232a, roughness:.92})
  const boot = [[.0002,0],[.0097,0],[.011,.0015],[.011,.006],[.0095,.019],[.0085,.021],[.007,.021]]
  const socket = [[.007,-.022],[.0097,-.022],[.0108,-.020],[.0108,.009],
    [.0096,.011],[.007,.011]]
  for (const x of ends) for (const z of rails) {
    turn(g, 'rubber', x, 0, z, boot, 12)
    disc(g, enamel, x, .018, z, .0075, .434, 10)
    disc(g, nylon, x, .451, z, .0089, .004, 10, .0082)
  }
  for (const [i,y] of [.057,.247,.43].entries()) {
    const tier = group(g, 'Canvas shelf ' + (i+1), 0, y)
    deck(tier, cloth, i===1)
    for (const x of ends) {
      endBar(tier, nylon, x)
      for (const z of rails) turn(tier, nylon, x, 0, z, socket, 10)
    }
  }
}
