// The TV owns the clock and the texture. Build the artwork once on first tune
// and only composite the active programme when a new video frame is due.
const W = 960, H = 540, frame = 1 / 20
const { PI, sin, cos, floor, abs } = Math
const tau = 2 * PI

export function channels(canvas, onChange = () => {}) {
  const output = canvas.getContext('2d', { alpha: false })
  const names = ['Sunset Express', 'Midnight Jazz', 'Blue Current']
  const programs = [express, jazz, ocean], cache = []
  let index = 0, time = 0, pending = 0

  function layer(w, h, paint) {
    const surface = typeof OffscreenCanvas === 'function'
      ? new OffscreenCanvas(w, h) : canvas.ownerDocument.createElement('canvas')
    surface.width = w
    surface.height = h
    paint(surface.getContext('2d'))
    return surface
  }

  const bug = names.map((_, i) => layer(85, 32, c => {
    c.shadowColor = '#09122288'
    c.shadowBlur = 3
    c.shadowOffsetY = 1
    c.fillStyle = '#fffE'
    c.font = 'bold 24px sans-serif'
    c.fillText('0' + (i + 1), 5, 24)
    rect(c, '#ffffffab', 40, 7, 1, 17)
    c.font = 'bold 16px sans-serif'
    c.fillText('HD', 49, 21)
  }))

  function draw() {
    const program = cache[index] ??= programs[index](layer)
    output.save()
    output.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0)
    program(output, time)
    output.globalAlpha = .8
    output.drawImage(bug[index], 849, 20)
    output.restore()
    onChange()
  }
  function tune(i) {
    if (!Number.isInteger(i) || i === index || i < 0 || i >= names.length) return
    index = i
    pending = 0
    draw()
  }
  function tick(dt) {
    if (!(dt > 0) || !Number.isFinite(dt)) return
    time += dt
    pending += dt
    if (pending + 1e-9 < frame) return
    pending -= floor((pending + 1e-9) / frame) * frame
    draw()
  }
  function reset() {
    index = time = pending = 0
    draw()
  }
  draw()
  return { tune, tick, reset, names }
}

function random(seed) {
  return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296)
}
function stops(g, colors) {
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color))
  return g
}
function linear(c, x, y, x2, y2, ...colors) {
  return stops(c.createLinearGradient(x, y, x2, y2), colors)
}
function vertical(c, y, y2, ...colors) {
  return linear(c, 0, y, 0, y2, ...colors)
}
function glow(c, x, y, r, ...colors) {
  return stops(c.createRadialGradient(x, y, 0, x, y, r), colors)
}
function rect(c, color, x, y, w, h, r = 0) {
  c.fillStyle = color
  if (r) {
    c.beginPath()
    c.roundRect(x, y, w, h, r)
    c.fill()
  } else c.fillRect(x, y, w, h)
}
function oval(c, color, x, y, w, h = w, angle = 0) {
  c.beginPath()
  c.ellipse(x, y, w, h, angle, 0, tau)
  c.fillStyle = color
  c.fill()
}
function path(c, color, d, width = 0) {
  const p = new Path2D(d)
  if (width) {
    c.strokeStyle = color
    c.lineWidth = width
    c.stroke(p)
  } else {
    c.fillStyle = color
    c.fill(p)
  }
  return p
}
function line(c, color, width, ...coords) {
  c.beginPath()
  c.moveTo(coords[0], coords[1])
  for (let i = 2; i < coords.length; i += 2) c.lineTo(coords[i], coords[i + 1])
  c.lineWidth = width
  c.strokeStyle = color
  c.stroke()
}
function scroll(c, image, x, y) {
  const offset = floor(x) % image.width
  const part = Math.min(W, image.width - offset), h = Math.min(image.height, H - y)
  c.drawImage(image, offset, 0, part, h, 0, y, part, h)
  if (part < W) c.drawImage(image, 0, 0, W - part, h, part, y, W - part, h)
}

// SUNSET EXPRESS — tracking shot above a lake, facing the sunset.
function pine(c, x, y, h, color, rand) {
  rect(c, color, x - h * .018, y - h, h * .036, h)
  c.beginPath()
  c.moveTo(x, y - h)
  for (const side of [-1, 1]) {
    for (let i = 1; i <= 11; i++) {
      const w = h * side * (.03 + i * .015) * (.72 + rand() * .57)
      c.lineTo(x + w, y - h + i * h * .081)
      c.lineTo(x + w * .45, y - h + i * h * .075)
    }
    c.lineTo(x, y - h * .12)
    c.lineTo(x, y - h)
  }
  c.fillStyle = color
  c.fill()
}

function sunset(c, rand) {
  rect(c, vertical(c, 0, 273, '#453774', '#aa578f', '#fa7971', '#ffad63', '#ffe4a1'), 0, 0, W, 274)
  rect(c, glow(c, 661, 169, 353, '#fffead', '#ffac4975', '#f56f5600'), 0, 0, W, 274)
  oval(c, vertical(c, 105, 235, '#fffde4', '#fffda4', '#ffbd63'), 661, 169, 65)
  for (let i = 0; i < 45; i++) {
    const x = rand() * W, y = rand() * 186, size = 19 + rand() * 145
    if (abs(x - 660) < 128 && y > 65) continue
    const h = size * (.014 + rand() * .066)
    oval(c, '#ffb2747a', x, y + h * .32, size, h, -.04)
    oval(c, '#c74b756e', x - 7, y, size, h, -.04)
    for (let j = 0; j < 12; j++) {
      const px = (rand() * 2 - 1) * size
      oval(c, '#ffab795e', x + px, y + h * 1.4 - .04 * px + rand() * 4, rand() * 35, rand() * 1.5, -.04)
    }
  }
  for (let i = 0; i < 9; i++)
    oval(c, '#ffb64d65', 575 + rand() * 198, 170 + rand() * 50, 8 + rand() * 116, rand() * 2)
  // The warm ridgeline and the shadow sides of successive peaks.
  path(c, vertical(c, 126, 277, '#b35576', '#ec8875'),
    'M0 159 L61 143 96 155 167 125 199 149 216 147 305 182 355 167 405 189 447 178 533 211 609 220 676 230 753 203 810 162 858 180 936 137 960 148 V274 H0Z')
  path(c, '#fc9a7277', 'M167 125 L199 149 216 147 305 182 237 169 213 179 183 147 173 151Z M355 167 L405 189 374 183Z M936 137 L897 177 882 175 851 202 858 180Z M810 162 L791 194 776 192 753 203Z')
  for (let j = 0; j < 2; j++) {
    c.beginPath()
    for (let x = 0; x <= W; x += 3) {
      const y = 251 + j * 9 - abs(x - 642) * (.13 - .025 * j) +
        sin(x * .022 + j * 2) * 11 + 4 * sin(x * .072) + rand() * 3
      c.lineTo(x, y)
    }
    c.lineTo(W, 276)
    c.lineTo(0, 276)
    c.fillStyle = j ? vertical(c, 180, 276, '#583b75', '#975077') : '#b96378'
    c.fill()
  }
  rect(c, vertical(c, 273, H, '#f7a580', '#8a547f', '#38315d'), 0, 273, W, H - 273)
  rect(c, glow(c, 659, 273, 266, '#fff69c', '#ffa87185', '#ff855000'), 0, 273, W, H - 273)
  for (let i = 0; i < 1100; i++) {
    const x = W * rand(), y = 273 + 268 * rand()
    rect(c, i % 2 ? '#4e285424' : '#ffeca330', x, y, 3 + rand() * 47, .4 + rand() * 1.2)
  }
  for (let i = 0; i < 240; i++) {
    const y = 274 + rand() ** 2 * 245
    const x = 661 + (rand() + rand() - 1) * (55 + (y - 274) * .7)
    oval(c, '#fff9a8bb', x, y, 1 + rand() * 28, .35 + rand() * 1.1)
  }
}

function train(c, rand) {
  // Coordinates relative to the rail, with the cab at the right.
  c.translate(0, 120)
  const ivory = vertical(c, -100, -8, '#ffedbd', '#ffe6b5', '#f9b381', '#da8b77')
  const enamel = vertical(c, -88, -6, '#fd552a', '#df3024', '#a72932', '#531d37')
  const glass = vertical(c, -85, -44, '#15233a', '#2d3f5c', '#926073')
  for (const x of [-60, 253, 566]) {
    rect(c, '#241f34', x - 12, -74, 60, 60, 6)
    rect(c, '#221729', x + 17, -22, 253, 15, 3)
    for (const dx of [33, 65, 214, 246]) {
      oval(c, '#161521', x + dx, -9, 9)
      oval(c, '#524054', x + dx, -9, 5)
      oval(c, '#252136', x + dx, -9, 3)
    }
    rect(c, '#393042', x + 22, -15, 54, 8, 4)
    rect(c, '#393042', x + 203, -15, 54, 8, 4)
    rect(c, '#683651', x + 86, -19, 93, 10, 2)
    rect(c, '#f9a173', x + 48, -100, 118, 8, 7)
    rect(c, '#ffde99', x + 50, -100, 115, 2)
    rect(c, '#ffdc9c', x, -95, 307, 82, 10)
    rect(c, enamel, x, -92, 307, 80, 8)
    rect(c, ivory, x, -82, 307, 46, 2)
    rect(c, '#ffcb91', x, -31, 307, 2)
    rect(c, '#381a32', x + 2, -15, 304, 4)
    const cab = x === 566
    for (let j = 0; j < (cab ? 5 : 8); j++) {
      const wx = x + 13 + j * 35
      rect(c, '#80333f', wx, -77, 30, 34, 5)
      rect(c, glass, wx + 1, -76, 28, 31, 4)
      rect(c, '#e99070', wx + 3, -74, 24, 2)
      rect(c, '#ffc36b', wx + 4, -71, 19, 1)
      if (rand() < .73) {
        rect(c, '#ffae515c', wx + 3, -68, 22, 19, 1)
        rect(c, '#fdd37881', wx + 4, -66, 13, 16, 1)
      }
      rect(c, '#292338', wx + 3, -53, 7, 8, 2)
      rect(c, '#30223e', wx + 18, -56, 7, 11, 3)
      line(c, '#ffcbc541', 3, wx + 18, -75, wx + 4, -46)
      rect(c, '#fff3d093', wx + 1, -43, 27, 1)
    }
    if (!cab) continue
    c.save()
    c.translate(x, 0)
    rect(c, '#b24741', 189, -83, 34, 66, 2)
    rect(c, ivory, 191, -81, 30, 60, 1)
    rect(c, glass, 194, -77, 24, 30, 4)
    rect(c, '#d54032', 191, -36, 30, 14)
    rect(c, '#8f4b47', 195, -42, 5, 2)
    c.clearRect(236, -96, 123, 83)
    path(c, enamel, 'M232 -95 H248 C277 -95 299 -74 321 -53 Q337 -40 335 -27 Q334 -12 315 -11 H232Z')
    path(c, ivory, 'M229 -82 H281 L319 -54 Q331 -43 333 -35 C286 -34 295 -36 229 -36Z')
    path(c, glass, 'M240 -81 H284 Q299 -75 321 -52 Q324 -46 313 -46 H242 Q236 -46 236 -54 V-77Z')
    path(c, '#ffb366a3', 'M283 -80 Q308 -67 321 -52 Q324 -47 313 -47 H296Z')
    line(c, '#241f32', 5, 281, -81, 295, -46)
    line(c, '#ffe997', 2, 294, -71, 318, -50)
    path(c, '#ffe396', 'M231 -95 H248 Q273 -96 299 -73 Q277 -89 252 -92 H231Z')
    path(c, '#451f36', 'M268 -12 H322 L337 -5 H293 Q279 -5 268 -12')
    oval(c, '#fffdc1', 328, -37, 8, 4, .3)
    oval(c, glow(c, 329, -36, 26, '#ffcf71', '#ffbf5600'), 329, -36, 26)
    path(c, linear(c, 329, 0, 432, 0, '#ffed9677', '#ffca5900'), 'M330 -39 L436 -46 V-9 L330 -34Z')
    c.restore()
  }
  c.globalCompositeOperation = 'source-atop'
  rect(c, linear(c, 0, 0, 737, 0, '#2a184d5e', '#ff704000'), 0, -92, 737, 79)
}

function express(layer) {
  const rand = random(1247)
  const sky = layer(W, H, c => sunset(c, rand))
  const shore = layer(1440, 129, c => {
    for (let x = 0; x < 1440; x += 2) {
      const h = Math.max(0, 11 + 20 * cos(tau * x / 720) + 17 * cos(tau * x / 1440) + 5 * cos(tau * x / 160))
      if (!h) continue
      rect(c, '#412c56', x, 107 - h, 2, h)
      rect(c, '#3b265731', x, 107, 2, rand() * h * .7)
      pine(c, x, 108 - h, (rand() + .2) * Math.min(h, 39), '#412c56', rand)
    }
  })
  const cars = layer(1012, 123, c => train(c, rand))
  const bridge = layer(960, 145, c => {
    rect(c, '#241c37', 0, 0, W, 24)
    rect(c, '#f49c74', 0, 0, W, 2)
    rect(c, '#8b4659', 0, 6, W, 4)
    rect(c, '#452942', 0, 15, W, 5)
    for (let x = 0; x < W; x += 24) rect(c, '#18152c', x, 3, 15, 4)
    for (let x = 0; x < W; x += 96) {
      line(c, '#261a32', 8, x, 23, x + 48, 60, x + 96, 23)
      line(c, '#703048', 2, x, 26, x + 48, 63, x + 96, 26)
      rect(c, '#21182d', x + 44, 21, 8, 41)
      rect(c, '#181429', x, 59, 96, 11)
      rect(c, '#642f48', x, 61, 96, 2)
      rect(c, '#251a2f', x + 42, 6, 12, 17)
      if (x % 480 === 0) {
        rect(c, '#19152d', x + 4, 69, 88, 12, 2)
        rect(c, '#21192e', x + 16, 81, 64, 65)
        rect(c, '#4f2943', x + 16, 81, 9, 65)
      }
    }
  })
  const bank = layer(1536, 224, c => {
    for (let x = 0; x < 1536; x += 7) {
      const h = 17 + 31 * sin(x * tau / 512) + 21 * rand()
      if (h > 0) pine(c, x, 242, h * 1.3, '#19172e', rand)
    }
    for (const x of [80, 134, 188, 483, 959, 1025, 1110, 1362])
      pine(c, x, 248, 93 + rand() * 151, '#101429', rand)
  })
  return (c, t) => {
    c.drawImage(sky, 0, 0)
    for (let i = 0; i < 27; i++)
      rect(c, '#fffee4bf', 647 + 56 * sin(317 * i + .28 * t), 275 + i * 1.3, 13 + 12 * sin(2 * t + i), 1.6)
    scroll(c, shore, 13 * t, 184)
    for (let i = 0; i < 7; i++) {
      const x = 1100 - ((700 + 17 * t + i * 23) % 1240)
      const y = 102 + abs(3 - i) * 10 + 6 * sin(i + t * .7) - i * 2
      const w = 5 + (i % 3), flap = 3 * sin(4 * t + i) - 3
      line(c, '#44203e', 1.8, x - w, y + flap, x - 2, y - 2, x, y, x + 3, y - 2, x + w, y + flap)
    }
    c.drawImage(cars, -142 + 51 * sin(.17 * t) + 17 * sin(.42 * t), 288 + .64 * sin(9 * t))
    scroll(c, bridge, 191 * t, 408)
    scroll(c, bank, 269 * t, 316)
  }
}

// MIDNIGHT JAZZ — close on a 33⅓ rpm record in the light from a city window.
// Only the label and stray marks rotate. The room reflections stay in place.
function nightWindow(c, rand) {
  rect(c, linear(c, 0, 0, 960, 210, '#17162f', '#235578', '#0e264b', '#342348', '#752849'), 0, 0, W, 140)
  for (let x = 0; x < W; x += 49) {
    const y = 5 + rand() * 88
    rect(c, '#11152c80', x, y, 43 + rand() * 27, 140)
    for (let k = 0; k < 8; k++) {
      const px = x + rand() * 42, py = y + rand() * 105, radius = 5 + 14 * rand()
      const color = ['#ff8942', '#ffda8f', '#6ac6ff', '#55ffe5', '#ff5c72'][floor(rand() * 5)]
      oval(c, glow(c, px, py, radius, color + 'dc', color + '70', color + '00'), px, py, radius)
      oval(c, color + '64', px, py, radius * .56)
    }
  }
  for (const x of [145, 586, 848])
    rect(c, linear(c, x - 26, 0, x + 26, 0, '#10122a00', '#0e0b21', '#171227', '#0f0d2000'), x - 26, 0, 52, 140)
  rect(c, vertical(c, 72, 137, '#150c2400', '#130e22'), 0, 72, W, 65)
}

function platter(c, rand) {
  c.save()
  c.translate(310, 321)
  c.scale(1, .51)
  oval(c, '#130d1b93', -10, 41, 393)
  oval(c, '#0b0b13', 0, 29, 385)
  const rim = linear(c, -383, 0, 383, 0, '#aa724a', '#31202e', '#ffe6a2', '#815544', '#28202b', '#a2d2db', '#152639')
  oval(c, rim, 0, 17, 384)
  for (let j = 0; j < 2; j++) {
    for (let i = 0; i < 150; i++) {
      const angle = (i + j * .5) * PI / 150
      oval(c, '#100f20b0', 383 * cos(angle), 383 * sin(angle) + 7 + j * 7, 2.5 * sin(angle), 2.3)
    }
  }
  oval(c, '#1d1620', 0, 0, 385)
  oval(c, rim, 0, -3, 382)
  oval(c, '#0b0b16', 0, -3, 374)
  oval(c, '#312836', 0, -2, 365)
  const sheen = c.createConicGradient(.08, 0, 0)
  for (const [stop, color] of [
    [0, '#0c0e1a'], [.064, '#191329'], [.114, '#663340'], [.138, '#d67552'],
    [.157, '#522a37'], [.185, '#191322'], [.25, '#070c15'], [.35, '#14172b'],
    [.38, '#28435c'], [.42, '#112237'], [.49, '#080a18'], [.555, '#301d30'],
    [.62, '#b1594c'], [.631, '#f0ae77'], [.656, '#603138'], [.716, '#140e1e'],
    [.79, '#080e1b'], [.844, '#102338'], [.878, '#466582'], [.904, '#367586'],
    [.91, '#98efdd'], [.934, '#183a4b'], [.96, '#111728'], [1, '#0c0e1a']
  ]) sheen.addColorStop(stop, color)
  oval(c, sheen, 0, 0, 364)
  for (let r = 116; r < 364; r += 1.65) {
    c.beginPath()
    c.arc(0, 0, r, 0, tau)
    c.lineWidth = rand() + .45
    c.strokeStyle = rand() < .6 ? '#03041140' : '#eee2ff1a'
    c.stroke()
  }
  for (const r of [120, 139, 172, 214, 246, 291, 320, 355, 361]) {
    c.beginPath()
    c.arc(0, 0, r, 0, tau)
    c.strokeStyle = '#03061185'
    c.lineWidth = 4
    c.stroke()
    c.beginPath()
    c.arc(0, 0, r + 2, 0, tau)
    c.strokeStyle = '#ffd9b64c'
    c.lineWidth = 1.5
    c.stroke()
  }
  c.restore()
}

function labelArt(c) {
  c.translate(118, 118)
  oval(c, '#ffc584', 0, 0, 117)
  oval(c, '#eb4e32', 0, 0, 115)
  c.clip()
  oval(c, '#ffb440', -39, -41, 70)
  path(c, '#151934', 'M-130 -4 Q-51 -64 5 3 T127 9 V126 H-130Z')
  path(c, '#116279', 'M-130 12 Q-48 -47 7 23 T136 26 V133 H-130Z')
  for (let i = 0; i < 5; i++) {
    c.translate(0, 9)
    path(c, '#ffd88a', 'M-130 17 Q-51 -32 2 28 T130 33', 3)
  }
  oval(c, '#fff4b0', 50, -97, 14)
  oval(c, '#181125', 0, -45, 11)
}

function meter(c, x) {
  c.save()
  c.translate(x, 425)
  rect(c, '#080911', -65, -86, 130, 77, 6)
  rect(c, vertical(c, -81, -16, '#cf632f', '#ffe19a', '#ffbe59', '#cb7036'), -61, -82, 122, 69, 5)
  c.font = 'bold 10px sans-serif'
  c.fillStyle = '#4a211a'
  c.textAlign = 'center'
  for (let i = -10; i <= 10; i++) {
    const a = i * .071, r = i % 5 ? 54 : 50
    line(c, i >= 5 ? '#c11e19' : '#47202a', i % 5 ? 1 : 2, r * sin(a), -r * cos(a), 59 * sin(a), -59 * cos(a))
    if (i % 5 === 0) c.fillText(['-20', '-10', '-3', '0', '+3'][2 + i / 5], 67 * sin(a), 3 - 67 * cos(a))
  }
  c.font = 'bold 11px sans-serif'
  c.fillText('VU', 0, -27)
  path(c, '#ffffff38', 'M-59 -81 H18 L-8 -14 H-59Z')
  c.restore()
}

function deck(c, rand) {
  nightWindow(c, rand)
  rect(c, vertical(c, 118, H, '#f7a35a', '#78362e', '#411826', '#251526'), 0, 118, W, H - 118)
  for (let i = 0; i < 2500; i++) {
    const x = rand() * W, y = 120 + rand() * 433
    oval(c, i % 3 ? '#2d071928' : '#ffc17e25', x, y, 11 + 179 * rand(), .2 + rand() ** 4, -.01)
  }
  rect(c, '#2a1524', 0, 125, W, 6)
  rect(c, linear(c, 0, 0, 959, 0, '#ae5334', '#ffcd86', '#883e2a', '#483940'), 0, 131, W, 2)
  rect(c, linear(c, 0, 0, 959, 0, '#140d2000', '#140d2033', '#120f24a8'), 0, 133, W, 407)
  platter(c, rand)
  rect(c, '#b76949', 658, 320, 294, 203, 15)
  rect(c, linear(c, 669, 317, 913, 495, '#443442', '#211927', '#121322', '#322021'), 658, 322, 294, 205, 15)
  for (const x of [737, 874]) {
    meter(c, x)
    oval(c, '#090b17', x - 6, 479, 46, 30)
    oval(c, '#080913', x, 471, 41, 29)
    oval(c, linear(c, x - 38, 0, x + 38, 0, '#34242e', '#f2a860', '#673634', '#201b25', '#76656a'), x, 468, 38, 24)
    oval(c, '#fff0be', x, 458, 38, 23)
    oval(c, linear(c, x - 38, 435, x + 38, 483, '#ffe299', '#ad6947', '#291f31', '#718495', '#d4f9f5'), x, 459, 37, 23)
    for (let r = 7; r <= 35; r += 3) {
      c.beginPath()
      c.ellipse(x, 459, r, r * .59, 0, 0, tau)
      c.strokeStyle = '#27193544'
      c.lineWidth = .6
      c.stroke()
    }
    line(c, '#fff6bd', 3, x + 6, 451, x + 14, 437)
  }
  oval(c, glow(c, 804, 471, 24, '#ff6841', '#fa361200'), 804, 471, 24)
  oval(c, '#ffe997', 804, 471, 4)
}

function tonearm(c) {
  c.translate(-475, -98)
  c.lineCap = 'round'
  c.lineJoin = 'round'
  const chrome = linear(c, 684, 211, 844, 235, '#543c39', '#ffd194', '#664239', '#271e2d', '#909b9d', '#2f5261')
  oval(c, '#0d0a17b0', 755, 242, 94, 56)
  oval(c, '#141321', 774, 231, 86, 53)
  oval(c, chrome, 774, 221, 84, 50)
  oval(c, '#141522', 774, 216, 77, 44)
  oval(c, chrome, 774, 207, 53, 36)
  oval(c, '#0f0c15', 774, 199, 53, 30)
  line(c, '#120e1c95', 24, 779, 226, 620, 375, 542, 410)
  line(c, '#080b11', 21, 852, 131, 706, 262, 613, 350, 541, 389)
  for (const [w, offset, color] of [
    [18, 0, '#b4805a'], [15, -1, '#33262b'], [9, -4, '#e19e5f'],
    [6, -5, '#fff2c8'], [3, 6, '#78abba'], [1, -11, '#ffc690']
  ]) line(c, color, w, 851, 130 + offset, 705, 260 + offset, 611, 349 + offset, 541, 388 + offset)
  line(c, '#211727', 39, 848, 131, 821, 154)
  line(c, '#797579', 31, 850, 130, 820, 156)
  line(c, '#18202b', 20, 851, 128, 823, 151)
  oval(c, chrome, 774, 188, 49, 31)
  oval(c, '#191522', 774, 184, 48, 28)
  oval(c, '#8b6155', 774, 180, 33, 19)
  oval(c, '#231e2c', 774, 181, 31, 18)
  oval(c, chrome, 774, 178, 13, 8)
  line(c, '#9c6044', 7, 576, 361, 563, 343)
  line(c, '#ffc78a', 3, 576, 361, 563, 343)
  path(c, '#100e16', 'M514 383 L568 355 599 366 598 381 545 411 515 401Z')
  path(c, '#fd5a29', 'M519 393 L543 402 568 388 V404 L544 416 519 408Z')
  path(c, '#e78d4f', 'M514 383 L568 355 599 366 544 396Z')
  path(c, '#27212b', 'M518 383 L568 356 596 366 544 393Z')
  for (const x of [542, 558]) oval(c, '#e6c07f', x, x === 542 ? 381 : 375, 4, 2)
}

function jazz(layer) {
  const rand = random(8293)
  const room = layer(W, H, c => deck(c, rand))
  const label = layer(236, 236, labelArt)
  const arm = layer(430, 331, tonearm)
  const flare = layer(106, 106, c => oval(c, glow(c, 53, 53, 53, '#ffb06378', '#ff624300'), 53, 53, 53))
  return (c, t) => {
    c.save()
    // A slow push in from the edge of the platter.
    const k = 1.04 + .035 * sin(.23 * t)
    c.translate((1 - k) * 625, (1 - k) * 300)
    c.scale(k, k)
    c.drawImage(room, 0, 0)
    c.save()
    c.translate(310, 321)
    c.scale(1, .51)
    c.rotate(t * tau / 1.8)
    c.drawImage(label, -118, -118)
    c.lineWidth = 1.5
    c.strokeStyle = '#f9d4a451'
    c.beginPath()
    for (let i = 0; i < 17; i++) {
      const r = 128 + (i * 107) % 230
      c.moveTo(r * cos(i * 2), r * sin(i * 2))
      c.arc(0, 0, r, i * 2, i * 2 + .01 + (i % 4) * .019)
    }
    c.stroke()
    c.restore()
    oval(c, '#170f22', 310, 320, 7, 5)
    rect(c, '#b3c9ce', 305, 310, 10, 11, 3)
    rect(c, '#3b3c4c', 311, 312, 3, 10)
    oval(c, '#fff9d0', 310, 311, 5, 3)
    for (const x of [737, 874]) {
      const beat = t * tau * 1.48
      const a = .04 + .16 * sin(beat + x * .05) + .19 * sin(beat * .5) + .1 * sin(beat * 2) + .11 * cos(t * 2.19)
      line(c, '#452125', 1.75, x + 13 * sin(a), 412, x + 61 * sin(a), 425 - 61 * cos(a))
    }
    c.drawImage(arm, 475, 98)
    for (let i = 0; i < 9; i++) {
      c.globalAlpha = .43 + .38 * sin(t * (1 + i * .16) + i)
      c.drawImage(flare, 117 * i - 32, 43 * sin(i * 47) - 8)
    }
    c.globalAlpha = .31
    for (let i = 0; i < 40; i++)
      rect(c, '#ffd486', (i * 131 + 9 * t) % W, 1 + ((i * 73 + t * (i % 3 + 1)) % 230) + 6 * cos(i + t * .67), 1.8, 1.8)
    c.restore()
  }
}

// BLUE CURRENT — a tracking shot alongside a green sea turtle.
function sea(c, rand) {
  rect(c, vertical(c, 0, H, '#16bad0', '#067ea9', '#045384', '#092959', '#03152e'), 0, 0, W, H)
  rect(c, glow(c, 350, -75, 580, '#fffeca', '#55fce58a', '#008ac900'), 0, 0, W, H)
  rect(c, linear(c, 0, 0, W, 0, '#03174887', '#06335e00', '#0d204600', '#011343bc'), 0, 0, W, H)
  for (let i = 0; i < 1100; i++) {
    const x = rand() * W, y = 92 * rand() ** 3
    oval(c, i % 3 ? '#e2fffc38' : '#084b8841', x, y, 2 + rand() * 42, rand() * 3 * (1 - y / 92), .1 * sin(x * .07 + y * .09))
  }
  rect(c, vertical(c, 0, 143, '#1190b000', '#158fba1f', '#1479a300'), 0, 0, W, 144)
  rect(c, glow(c, 337, -8, 236, '#f7ffdcde', '#7fffff4e', '#57e1f300'), 0, 0, W, 236)
  for (let i = 0; i < 1900; i++) {
    const r = rand() ** 3 + .2
    oval(c, '#d1fffc37', rand() * W, rand() * H, r, r * .78)
  }
  for (let j = 0; j < 3; j++) {
    const color = ['#07557f', '#053a62', '#042449'][j]
    for (let x = 0; x < W; x += 7) {
      const y = 449 + j * 40 - abs(x - 453) * (.45 - .09 * j) + 32 * sin(.015 * x + j) + 9 * sin(.07 * x)
      rect(c, color, x, y, 8, 340)
      oval(c, color, x, y + 4, 7 + rand() * 10, 11 + 25 * rand())
      if (rand() < .17) {
        for (let i = 0; i < 6; i++)
          oval(c, color, x + i * 3, y - 22, 3, 21 + rand() * 48, (i - 3) * .18)
      }
    }
  }
}

function lightBeams(c, rand) {
  for (let i = 0; i < 47; i++) {
    const x = 105 + rand() * 560, end = x + (x - 385) * 1.76 - 125
    const w = 2 + 46 * rand() ** 3
    c.beginPath()
    c.moveTo(x, 0)
    c.lineTo(x + w, 0)
    c.lineTo(end + w * 2.8, H)
    c.lineTo(end, H)
    c.fillStyle = vertical(c, 0, H * (.46 + rand() * .29), '#ceffef2a', '#71faf11c', '#59e5f800')
    c.fill()
  }
}

// Each coral fan branches from a single base, with lighter tips.
function reef(c, rand) {
  const height = x => 290 - 157 * ((x - 480) / 480) ** 2
  const branch = (x, y, a, size, depth, colors) => {
    const dx = sin(a) * size, dy = -cos(a) * size
    const u = x + dx, v = y + dy
    const color = colors[Math.min(3, depth)]
    line(c, color, depth * 1.55 + 1, x, y, x + .37 * dx, y + .59 * dy, u, v)
    if (!depth) {
      oval(c, color, u, v, 1.5)
      return
    }
    for (const side of [-1, 1])
      branch(u, v, .78 * a + side * (.18 + .69 * rand()), size * (.64 + .25 * rand()), depth - 1, colors)
  }
  c.lineCap = 'round'
  c.lineJoin = 'round'
  for (let i = 0; i < 45; i++) {
    const x = rand() * W, y = height(x) - 8
    const a = rand() * .9 - .45
    for (let j = 0; j < 6; j++)
      oval(c, '#03273d', x + j * 3, y, 9, 25 + rand() * 84, a + j * .09)
  }
  for (let x = 0; x < W; x += 8) {
    const y = height(x) - 7 + 11 * sin(.057 * x)
    oval(c, '#061930', x, y + 36, 33, 50 + rand() * 38)
    rect(c, '#061930', x, y + 40, 10, 190)
  }
  for (let i = 0; i < 39; i++) {
    const x = 27 + rand() * (W - 54), y = height(x) + 8 + rand() * 19
    branch(x, y, .9 * rand() - .45, 12 + rand() * 24, 5, i % 3
      ? ['#28a58e', '#17697a', '#104461', '#102f4d']
      : ['#ffab61', '#eb5e45', '#af304b', '#631c46'])
  }
}

function fish(c) {
  c.translate(44, 21)
  path(c, '#faae2c', 'M-20 0 L-42 -16 Q-39 -3 -35 0 Q-40 5 -41 16Z')
  path(c, '#1f638d', 'M-17 -9 Q-4 -20 11 -17 L22 -9Z')
  path(c, '#3393b2', 'M-19 7 L-10 16 3 11Z')
  path(c, vertical(c, -13, 13, '#7de4e9', '#176eb5', '#223f85', '#f5f7c9'),
    'M-28 0 Q7 -25 33 -1 Q12 22 -28 2Z')
  path(c, '#ffcf48', 'M-31 -2 Q-1 -14 26 -6 Q6 -7 -28 3Z')
  path(c, '#e5fcfc', 'M-19 -8 Q7 -18 28 -5 Q9 -20 -19 -8')
  oval(c, '#e6fcf2', 21, -2, 3.3)
  oval(c, '#071d47', 22, -2, 2)
}

function shell(c, rand) {
  // Rear paddle and plastron, behind the rim of the carapace.
  path(c, vertical(c, 12, 61, '#184657', '#386862', '#89a888'),
    'M-112 6 Q-132 64 -209 69 Q-215 64 -199 48 L-174 23 Q-165 7 -148 5Z')
  for (let i = 0; i < 8; i++) oval(c, '#113a4a', -189 + i * 6, 54 - 4 * i, 4, 7, -.5)
  path(c, vertical(c, 6, 64, '#6a7655', '#e4c06f', '#6abba9', '#164b62'),
    'M-160 9 Q-87 79 43 41 Q69 39 89 8 L41 -35Z')
  path(c, '#266567', 'M-141 20 Q-62 60 42 27 Q-61 73 -141 20')
  const skin = vertical(c, -59, 24, '#b4eff0', '#9cbe71', '#9a9a4e', '#ffda8a', '#51a596')
  path(c, skin, 'M29 -31 Q75 -14 105 -41 L132 -3 Q104 18 57 30 L24 20Z')
  for (let i = 0; i < 6; i++) {
    const x = 79 + i * 5
    line(c, '#62724291', 2, x, -19 - i * 2, x + 1, -6, x + 11, 10)
  }
  const head = 'M95 -26 C104 -47 118 -57 142 -54 Q169 -53 177 -33 L179 -20 Q175 -10 165 -11 Q157 2 121 3 L103 -1Z'
  path(c, skin, head)
  c.save()
  c.clip(new Path2D(head))
  path(c, '#fad994', 'M88 -4 Q139 -13 149 -20 L179 -24 V5 H98Z')
  path(c, '#26634f', 'M96 -31 Q129 -64 157 -50 L169 -45 L162 -40 145 -43 126 -38 116 -28 105 -25Z')
  for (const [x,y,w,h] of [[112,-20,7,5],[121,-29,5,6],[123,-13,5,4],[130,-21,4,4],[132,-34,4,5],[144,-47,8,4],[158,-45,5,3],[165,-34,4,3]])
    oval(c, '#465b32', x, y, w, h, -.36)
  path(c, '#253e39', 'M136 -12 Q156 -10 170 -21 L179 -20 Q176 -14 177 -12 L172 -18 Q151 -5 136 -12')
  oval(c, '#192c34', 172, -31, 2.6, 1.6, -.5)
  oval(c, '#e0b868', 149, -31, 12, 10, -.4)
  oval(c, '#15323a', 149, -31, 9.5, 8, -.4)
  oval(c, '#030f20', 150, -32, 6.5)
  oval(c, '#f4ffeb', 153, -35, 2.6)
  c.restore()
  path(c, '#b6ffeb', 'M98 -35 Q110 -58 142 -56 Q163 -55 172 -41 Q161 -52 142 -52 Q116 -55 98 -35')
  // Large scutes with raised seams and fine mottling, clipped to the shell.
  const dome = 'M-179 11 Q-117 -88 -25 -84 Q64 -82 86 -17 Q69 12 -10 26 Q-118 45 -179 11Z'
  const amber = vertical(c, -85, 30, '#69ebd6', '#c3bb64', '#9f6838', '#ab9350', '#163849')
  const edge = path(c, amber, dome)
  c.save()
  c.clip(edge)
  const scutes = [
    'M-179 9 L-151 -24 -139 -15 -140 11 -158 17Z',
    'M-150 -29 L-111 -71 -93 -47 -102 -24 -135 -17Z',
    'M-137 -12 L-101 -20 -79 2 -93 19 -136 13Z',
    'M-93 -47 L-72 -87 -34 -87 -24 -66 -48 -45Z',
    'M-98 -23 L-90 -43 -47 -41 -30 -15 -49 8 -76 -1Z',
    'M-44 -44 L-22 -63 17 -55 27 -21 -25 -17Z',
    'M-29 -85 L2 -86 29 -70 18 -58 -21 -66Z',
    'M22 -55 L32 -67 55 -59 69 -29 32 -21Z',
    'M-87 20 L-76 4 -51 12 -22 -12 2 -14 1 15 -39 22Z',
    'M5 15 L6 -13 29 -16 38 4Z',
    'M42 4 L34 -18 70 -25 83 -16Z'
  ]
  for (const d of scutes) {
    const tile = path(c, vertical(c, -80, 25, '#308e80', rand() < .5 ? '#395537' : '#56662d', '#5d3723', '#103844'), d)
    c.strokeStyle = '#ebcb75a3'
    c.lineWidth = 1.7
    c.stroke(tile)
  }
  for (let i = 0; i < 860; i++) {
    const x = rand() * 288 - 185, y = rand() * 120 - 87
    oval(c, i % 2 ? '#ffc66838' : '#10353442', x, y, 1 + rand() ** 3 * 5, rand() * 2, -.45 + .004 * x)
  }
  for (let i = 0; i < 18; i++) {
    const a = i / 17, x = -167 + a * 243, y = 12 + a * (1 - a) * 109 - a * 24
    oval(c, '#dfb966', x, y, 6, 3.5, .3 - a * .75)
  }
  rect(c, vertical(c, -83, -35, '#b9fff593', '#6bf2d900'), -180, -85, 273, 70)
  c.restore()
  path(c, '#d3ffe5', 'M-172 1 Q-111 -91 -25 -85 Q52 -83 78 -34 Q48 -77 -25 -81 Q-108 -84 -172 1')
}

function paddle(c, far) {
  c.translate(153, 24)
  const d = 'M-11 -9 C-22 -1 -21 31 -50 54 Q-73 74 -131 107 Q-157 126 -115 124 C-43 115 6 72 14 27 Q20 -12 -11 -9Z'
  const p = path(c, vertical(c, -10, 128, '#b6b971', '#e4a95d', '#5a9c78', '#88d7b2'), d)
  c.clip(p)
  for (let i = 0; i < 12; i++) {
    const a = i / 11, x = -130 * a * a, y = 116 * a
    for (let j = -1; j <= 1; j++) {
      const w = 4 + 7 * a
      oval(c, j ? '#215350' : '#294438', x + j * 11 - 4 * a, y + j * 9 * a, w, 4.5, 1.52 + a * 1.31)
    }
  }
  if (far) rect(c, '#00405bd4', -150, -12, 180, 150)
}

function ocean(layer) {
  const rand = random(438)
  const water = layer(W, H, c => sea(c, rand))
  const rays = layer(W + 40, 410, c => {
    c.translate(20, 0)
    lightBeams(c, rand)
  })
  const coral = layer(W + 40, 270, c => {
    c.scale((W + 40) / W, 1)
    reef(c, rand)
  })
  const body = layer(404, 170, c => {
    c.translate(215, 93)
    shell(c, rand)
  })
  const fin = layer(178, 156, c => paddle(c, false))
  const farFin = layer(178, 156, c => paddle(c, true))
  const paintedFish = layer(80, 44, fish)
  const school = Array.from({length: 74}, () => ({
    phase: rand() * tau, size: .48 + rand() * .63, dx: rand() * 431, dy: (rand() + rand() - 1) * 110
  }))
  function swim(c, t, start, end, x, y, z, speed, opacity) {
    c.globalAlpha = opacity
    for (let i = start; i < end; i++) {
      const f = school[i], phase = f.phase + t * 1.7, k = f.size * z
      const px = ((x + f.dx + speed * t) % 1190) - 133
      const py = y + f.dy * .79 + 20 * sin((px + 22 * t) * .012) + 5 * sin(phase)
      const w = k * (75 + 5 * sin(phase * 4))
      c.drawImage(paintedFish, px - w * .5, py - 22 * k, w, 44 * k)
    }
    c.globalAlpha = 1
  }
  return (c, t) => {
    c.drawImage(water, 0, 0)
    swim(c, t, 0, 32, 655, 160, .43, 31, .52)
    c.globalAlpha = .74 + .17 * sin(.91 * t)
    c.drawImage(rays, floor(16 * sin(.49 * t)) - 20, 0)
    swim(c, t, 32, 58, 63, 292, .65, 49, .9)
    c.save()
    const stroke = 1.56 * t + .4 * sin(.8 * t)
    c.translate(470 + 78 * sin(.28 * t), 252 + 35 * sin(.42 * t) + 7 * cos(stroke))
    c.rotate(.06 * sin(.42 * t - 1) - .043 * sin(stroke))
    const scale = 1.19 + .14 * sin(.26 * t)
    c.scale(scale, scale)
    c.save()
    c.translate(48, -16)
    c.rotate(.27 * sin(stroke - .1))
    c.scale(-.81, -.59 + .33 * sin(stroke))
    c.drawImage(farFin, -153, -24)
    c.restore()
    c.drawImage(body, -215, -93)
    c.translate(52, 17)
    c.rotate(-.22 + .45 * sin(stroke - .19))
    c.scale(.92, .88 - .21 * sin(stroke))
    c.drawImage(fin, -153, -24)
    c.restore()
    swim(c, t, 58, 74, 831, 444, 1.24, 83, 1)
    c.drawImage(coral, floor(16 * sin(.32 * t)) - 20, 270)
    for (let i = 0; i < 67; i++) {
      const x = (i * 193 + 12 * t) % 993 + 13 * sin(i + t * .53)
      const y = 548 - (i * 317 + (7 + i % 17) * t) % 568
      rect(c, '#cffffd78', x, y, 1 + i % 3, 1 + i % 3)
    }
  }
}
