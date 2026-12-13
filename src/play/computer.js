// Cove is drawn into the screen texture. All positions use an 800-unit tall desktop.
const apps = ['Notes', 'Sketch', 'Calculator', 'Calendar']
const sizes = [[830, 566], [910, 578], [420, 590], [566, 558]]
const ink = '#172842', muted = '#586a81', sea = '#086b76'
const ui = '"Avenir Next", "Segoe UI", sans-serif'
const clamp = (n, lo, hi) => Math.max(lo, Math.min(n, hi))
const monthName = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' })
const dayName = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric' })
const shortDay = new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
const time = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' })

function layer(canvas, w, h) {
  const copy = canvas.cloneNode ? canvas.cloneNode(false) : new canvas.constructor(w, h)
  copy.width = w
  copy.height = h
  return copy
}

function paint(c) {
  function box(x, y, w, h, r, fill, edge, width = 1) {
    c.beginPath()
    c.roundRect(x, y, w, h, r)
    if (fill) { c.fillStyle = fill; c.fill() }
    if (edge) { c.strokeStyle = edge; c.lineWidth = width; c.stroke() }
  }
  function dot(x, y, r, fill) {
    c.beginPath()
    c.arc(x, y, r, 0, 2 * Math.PI)
    c.fillStyle = fill
    c.fill()
  }
  function path(points, color, width) {
    c.beginPath()
    for (const [x, y] of points) c.lineTo(x, y)
    if (width) {
      c.strokeStyle = color
      c.lineWidth = width
      c.stroke()
    } else {
      c.fillStyle = color
      c.fill()
    }
  }
  function wash(y, h, ...colors) {
    const g = c.createLinearGradient(0, y, 0, y + h)
    colors.forEach((col, i) => g.addColorStop(i / (colors.length - 1), col))
    return g
  }
  function font(size, weight = 500, family = ui) {
    c.font = weight + ' ' + size + 'px ' + family
  }
  function text(value, x, y, size, color, weight, align = 'left', family) {
    font(size, weight, family)
    c.textAlign = align
    c.textBaseline = 'middle'
    c.fillStyle = color
    c.fillText(value, x, y)
  }
  return { box, dot, path, wash, font, text }
}

// A cut-paper landscape. Cache the detailed ridgelines, trees and broken reflections once.
function landscape(canvas, width, key) {
  const c = canvas.getContext('2d')
  const { dot, path, wash } = paint(c)
  const scale = canvas.height / 800
  c.scale(scale, scale)
  let seed = 7234
  for (const ch of String(key)) seed = Math.imul(seed ^ ch.charCodeAt(0), 16777619)
  const rand = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296)
  const X = n => n * width / 1280
  const sun = X(817), shore = 475
  const sky = c.createLinearGradient(0, 0, 0, shore)
  ;['#12234e', '#314a89', '#8475b1', '#f79391', '#ffcc94'].forEach((v, i) => sky.addColorStop(i / 4, v))
  c.fillStyle = sky
  c.fillRect(0, 0, width, shore + 1)
  for (let i = 0; i < 135; i++) {
    const x = rand() * width, y = rand() * 245, r = rand() ** 4
    c.globalAlpha = (1 - y / 245) * (0.25 + rand() * 0.75)
    dot(x, y, 0.6 + r * 1.3, '#fff5dc')
  }
  c.globalAlpha = 1
  const glow = c.createRadialGradient(sun, 332, 44, sun, 332, 365)
  glow.addColorStop(0, '#ffdd96')
  glow.addColorStop(0.35, '#ffaf7166')
  glow.addColorStop(1, '#ffb27200')
  dot(sun, 332, 365, glow)
  dot(sun, 332, 49, '#fff7ca')
  // Long ribbons of illuminated cloud.
  for (const [x, y, w, h] of [[7, 222, 335, 13], [220, 194, 245, 8], [420, 240, 175, 11],
    [535, 291, 207, 6], [890, 236, 330, 14], [962, 214, 364, 8], [726, 354, 178, 4]]) {
    const pts = (a, b) => [X(x + a * w), y + h * b]
    path([pts(0, 1), pts(.19, .62), pts(.33, .68), pts(.5, 0), pts(.7, .4), pts(.78, .3),
      pts(1, .85), pts(.67, .8), pts(.52, 1.1)], '#ffbeb052')
    path([pts(.12, 1.36), pts(.46, 1.2), pts(.77, 1.33)], '#ffd8b986', 1.5)
  }
  // Coordinates for a 1280-wide print. Recursively break the outlines into rocky slopes.
  function ridge(profile, color, jag, base = shore) {
    const points = []
    function edge(x, y, u, v) {
      if (u - x < 4) { points.push([X(x), y]); return }
      const m = (x + u) / 2, n = (y + v) / 2 + (rand() - .5) * Math.sqrt(u - x) * jag
      edge(x, y, m, n)
      edge(m, n, u, v)
    }
    for (let i = 1; i < profile.length; i++) edge(...profile[i - 1], ...profile[i])
    const [a, b] = profile.at(-1)
    path([...points, [X(a), b], [X(a), base], [points[0][0], base]], color)
  }
  ridge([[0, 265], [313, 312], [427, 280], [484, 325], [513, 310], [635, 387], [710, 359],
    [801, 426], [939, 339], [962, 359], [1055, 296], [1280, 315]], wash(280, 197, '#b76f93', '#f5a287'), 1.8)
  ridge([[0, 264], [148, 316], [234, 250], [272, 277], [337, 218], [428, 316], [462, 306],
    [541, 377], [607, 406], [682, 421], [756, 465], [842, 441], [947, 388], [1048, 308],
    [1087, 333], [1183, 260], [1280, 305]], wash(220, 255, '#534c84', '#c17b97'), 2)
  function facet(points, color) { path(points.map(([x, y]) => [X(x), y]), color) }
  facet([[268, 286], [337, 218], [320, 269], [325, 273], [293, 306], [307, 281], [277, 309]], '#81709f')
  facet([[337, 218], [370, 249], [366, 254], [413, 305], [367, 279], [344, 247], [348, 276], [330, 243]], '#ffb4a5')
  facet([[337, 218], [322, 245], [332, 240], [346, 257]], '#ffe2c2')
  facet([[232, 251], [252, 266], [268, 286], [245, 274], [245, 280], [228, 261]], '#e89ca5')
  facet([[1048, 309], [998, 350], [1027, 338], [1019, 354], [1049, 322]], '#ffb19e')
  ridge([[0, 235], [88, 268], [195, 357], [268, 343], [401, 393], [455, 378], [536, 425],
    [614, 442], [687, 475], [890, 475], [968, 433], [1020, 419], [1130, 332], [1280, 289]],
  wash(248, 230, '#273a72', '#675e96'), 1.5)
  // Lake and bands of reflected color.
  c.fillStyle = wash(shore, 325, '#ffbe9a', '#9d83ad', '#436395', '#183966', '#0e234c')
  c.fillRect(0, shore, width, 326)
  for (let i = 0; i < 550; i++) {
    const depth = rand() ** 2, y = shore + depth * 320
    const x = rand() * width, half = rand() * (12 + depth * 90)
    path([[x - half, y], [x, y - 1 - depth], [x + half, y], [x + half * .3, y + depth * 2]],
      i % 2 ? '#ffcfba26' : '#2a4e832b')
  }
  for (let i = 0; i < 110; i++) {
    const d = rand() ** 1.6, y = shore + d * 232
    const x = sun + (rand() - .5) * (55 + 190 * d), w = 4 + rand() * 66
    c.globalAlpha = (1 - d) ** 1.5
    path([[x - w / 2, y], [x + w / 2, y]], i % 3 === 0 ? '#fff5bc' : '#ffcb8e', 1 + 3 * rand())
  }
  c.globalAlpha = 1
  function pine(x, bottom, h, color) {
    const tree = [[x, bottom - h]]
    for (const side of [-1, 1]) {
      const branches = []
      for (let i = 1; i <= 13; i++) {
        const y = bottom - h + h * i / 14, w = h * side * (.015 + i * .009) * (.7 + rand() * .5)
        branches.push([x + w, y], [x + .48 * w, y - .012 * h])
      }
      branches.push([x + h * side * .026, bottom - .085 * h], [x + h * side * .02, bottom])
      tree.push(...(side < 0 ? branches : branches.reverse()))
    }
    path(tree, color)
  }
  // Headlands and their dark, compressed reflections.
  function bank(profile, level, height, color, reflection) {
    const start = profile[0][0], end = profile.at(-1)[0]
    ridge(profile.map(([x, y]) => [x, level + (level - y) * .31]), reflection, 1.2, level - 1)
    ridge(profile, color, .65, level)
    for (let i = 1; i < profile.length; i++) {
      const [a, top] = profile[i - 1], [b, bottom] = profile[i]
      for (let x = a; x < b; x += .9 + rand() * 2.7) {
        const y = top + (bottom - top) * (x - a) / (b - a)
        pine(X(x), y + 4, Math.min(1, (level - y) / 45) * height * (.14 + rand() ** 3), color)
      }
    }
    for (let i = 0; i < 24; i++) {
      const x = X(start + rand() * (end - start)), y = level + rand() * 25
      path([[x - rand() * 51, y], [x + rand() * 23, y]], '#f4c1c330', 1.3)
    }
  }
  bank([[0, 318], [108, 345], [238, 428], [326, 416], [439, 457], [573, 482], [612, 493]],
    493, 23, '#314373', '#596090')
  bank([[892, 513], [942, 493], [1032, 466], [1103, 409], [1193, 388], [1280, 348]],
    513, 33, '#283764', '#504679')
  bank([[0, 419], [97, 446], [174, 489], [246, 505], [332, 512], [389, 541]],
    541, 59, '#192e55', '#263a66')
  bank([[1051, 588], [1113, 542], [1174, 532], [1280, 470]], 588, 92, '#17274b', '#25345d')
  // The nearest silhouettes frame the view.
  for (const [x, y, h] of [[8, 690, 409], [75, 687, 301], [108, 696, 246], [154, 745, 232],
    [204, 764, 140], [1124, 807, 169], [1185, 757, 209], [1245, 732, 334], [1280, 767, 304]]) {
    pine(X(x), y, h, '#0b1d39')
  }
  ridge([[0, 606], [161, 701], [238, 729], [408, 800], [944, 815], [1110, 747], [1280, 655]],
    '#0b1d39', 1.3, 804)
  for (const [x, y, w] of [[561, 225, 12], [599, 242, 9], [635, 250, 6], [586, 210, 7]]) {
    path([[X(x) - w, y - 3], [X(x) - 5, y - 3], [X(x), y], [X(x) + w * .45, y - 4], [X(x) + w, y - 5]], '#342f5d', 2)
  }
}

function icon(c, app, cx, cy, size, today) {
  const { box, path, dot, wash, text } = paint(c)
  c.save()
  c.translate(cx - size / 2, cy - size / 2)
  c.scale(size / 72, size / 72)
  const [hi, lo] = [['#ffd46b', '#ed8926'], ['#65e7d0', '#038291'],
    ['#7689de', '#303c83'], ['#fffcf6', '#e8e9f6']][app]
  box(1, 1, 70, 70, 18, wash(0, 70, hi, lo), '#ffffffa8', 1.5)
  if (app === 0) {
    box(15, 17, 43, 46, 6, '#bb631b70')
    box(14, 14, 44, 46, 6, '#fffbed')
    for (let i = 0; i < 3; i++) {
      box(21 + i * 12, 9, 5, 12, 2.5, '#714632')
      box(21, 29 + i * 9, i === 2 ? 21 : 30, 3, 1.5, '#be8551')
    }
  } else if (app === 1) {
    c.beginPath()
    c.moveTo(11, 47)
    c.bezierCurveTo(39, 13, 13, 68, 56, 52)
    c.strokeStyle = '#fed178'
    c.lineWidth = 6
    c.stroke()
    path([[28, 42], [35, 29], [56, 10], [62, 14], [46, 39], [33, 47]], '#ffffff')
    path([[35, 29], [46, 39], [37, 45], [29, 37]], '#284668')
    c.beginPath()
    c.moveTo(31, 36)
    c.bezierCurveTo(21, 38, 29, 45, 17, 49)
    c.bezierCurveTo(25, 53, 37, 54, 38, 43)
    c.fillStyle = '#ff725f'
    c.fill()
  } else if (app === 2) {
    box(13, 12, 46, 15, 4, '#233064')
    box(38, 18, 15, 4, 2, '#86f4dc')
    for (let y = 0; y < 2; y++) for (let x = 0; x < 3; x++)
      box(13 + x * 17, 34 + y * 15, 12, 11, 3, x === 2 ? '#ffbb73' : '#e4efff')
  } else {
    box(1, 1, 70, 22, [18, 18, 0, 0], wash(0, 22, '#ff9584', '#df4351'))
    for (const x of [21, 47]) box(x, 7, 5, 10, 2.5, '#fff5ee')
    text(today.getDate(), 36, 48, 39, ink, 700, 'center')
  }
  c.restore()
}

// Record individual edits so that undo, redo, selection and deletion share one code path.
function notes({ c, box, text, font, hit, button }) {
  const left = 36, top = 84, leading = 37, visible = 11, width = 756
  const split = new Intl.Segmenter('en', { granularity: 'grapheme' })
  let letters = [], rows = [], pos = 0, anchor = 0, row = 0, scroll = 0, goalX = null
  let words = 0, clipboard = ''
  const past = [], future = []
  const body = '"Helvetica Neue", "Segoe UI", sans-serif'
  const slice = (start, end) => letters.slice(start, end).join('')
  const length = (start, end) => c.measureText(slice(start, end)).width
  const selection = () => [Math.min(anchor, pos), Math.max(anchor, pos)]
  function layout(changed = 0) {
    font(28, 400, body)
    words = letters.join('').match(/\S+/gu)?.length || 0
    // The preceding line may gain a word after a deletion. Earlier rows stay intact.
    const first = Math.max(0, rows.findLastIndex(r => r.start <= changed) - 1)
    let start = rows[first]?.start ?? 0, space = start
    rows.length = first
    for (let i = start; i < letters.length; i++) {
      if (letters[i] === '\n') {
        rows.push({ start, end: i })
        start = i + 1
      } else {
        if (i > start && length(start, i + 1) > width) {
          const end = space > start ? space : i
          rows.push({ start, end })
          start = end
        }
        if (/\s/.test(letters[i])) space = i + 1
      }
    }
    rows.push({ start, end: letters.length })
  }
  function move(index, extend = false, line) {
    pos = clamp(index, 0, letters.length)
    if (!extend) anchor = pos
    row = line ?? rows.findLastIndex(r => r.start <= pos)
    scroll = clamp(scroll, row - visible + 1, row)
    scroll = clamp(scroll, 0, Math.max(0, rows.length - visible))
    goalX = null
  }
  function nearest(line, x) {
    const { start, end } = rows[line]
    font(28, 400, body)
    let a = start, b = end
    while (a < b) {
      const m = Math.floor((a + b) / 2)
      if (x < (length(start, m) + length(start, m + 1)) / 2) b = m
      else a = m + 1
    }
    return a
  }
  function apply(change, reverse) {
    const { start, removed, inserted, before } = change
    const [drop, add] = reverse ? [inserted, removed] : [removed, inserted]
    letters = letters.slice(0, start).concat(add, letters.slice(start + drop.length))
    layout(start)
    if (reverse) { anchor = before.anchor; move(before.pos, true) }
    else move(start + add.length)
  }
  function undo(redo = false) {
    const change = (redo ? future : past).pop()
    if (!change) return
    apply(change, !redo)
    ;(redo ? past : future).push(change)
  }
  function replace(value, [start, end] = selection()) {
    if (!value && start === end) return
    const inserted = Array.from(split.segment(value), part => part.segment)
    const change = { start, inserted, removed: letters.slice(start, end), before: { pos, anchor } }
    past.push(change)
    future.length = 0
    apply(change, false)
  }
  function selectAt(x, y, extend) {
    const line = clamp(scroll + Math.floor((y - top) / leading), 0, rows.length - 1)
    move(nearest(line, x - left), extend, line)
  }
  function key(e) {
    const k = e.key, cmd = e.metaKey || e.ctrlKey, shift = e.shiftKey
    const [a, b] = selection()
    const r = rows[row]
    if (cmd && k.toLowerCase() === 'a') { anchor = 0; move(letters.length, true) }
    else if (cmd && k.toLowerCase() === 'z') undo(shift)
    else if (cmd && k.toLowerCase() === 'y') undo(true)
    else if (cmd && ['c', 'x'].includes(k.toLowerCase())) {
      if (a !== b) clipboard = slice(a, b)
      if (k.toLowerCase() === 'x') replace('')
    } else if (cmd && k.toLowerCase() === 'v') {
      if (clipboard) replace(clipboard)
    } else if (k === 'Backspace' || k === 'Delete') {
      if (a !== b) replace('')
      else if (k === 'Backspace') replace('', [Math.max(0, pos - 1), pos])
      else replace('', [pos, pos + 1])
    } else if (k === 'ArrowLeft') move(cmd ? r.start : !shift && a !== b ? a : pos - 1, shift)
    else if (k === 'ArrowRight') move(cmd ? r.end : !shift && a !== b ? b : pos + 1, shift, cmd ? row : undefined)
    else if (k === 'Home') move(cmd ? 0 : r.start, shift)
    else if (k === 'End') move(cmd ? letters.length : r.end, shift, cmd ? undefined : row)
    else if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown'].includes(k)) {
      const delta = (k.endsWith('Up') ? -1 : 1) * (k.startsWith('Page') ? visible : 1)
      if (cmd) move(delta < 0 ? 0 : letters.length, shift)
      else {
        font(28, 400, body)
        const x = goalX ?? length(r.start, pos)
        const line = clamp(row + delta, 0, rows.length - 1)
        if (k.startsWith('Page')) scroll += delta
        move(nearest(line, x), shift, line)
        goalX = x
      }
    } else if (k === 'Enter') replace('\n')
    else if (k === 'Tab') replace('    ')
    else if (!cmd && !e.isComposing && Array.from(k).length === 1) replace(k)
    else return false
    return true
  }
  function draw(focused, caret) {
    box(0, 64, 830, 442, 0, '#fffef9')
    hit(0, 64, 830, 442, '', (x, y) => {
      selectAt(x, y, false)
      return (u, v) => selectAt(u, v, true)
    })
    const [a, b] = selection()
    if (!letters.length) text('Start typing…', left, top + 19, 28, '#80858c', 400, 'left', body)
    font(28, 400, body)
    for (let i = scroll; i < Math.min(scroll + visible, rows.length); i++) {
      const { start, end } = rows[i], y = top + (i - scroll) * leading
      if (a < b && b > start && a <= end) {
        const x = length(start, Math.max(start, a))
        const right = length(start, Math.min(end, b)) + (b > end ? 7 : 0)
        box(left + x, y, right - x, leading, 3, focused ? '#b8e9ee' : '#e0e7ec')
      }
      text(slice(start, end), left, y + 19, 28, ink, 400, 'left', body)
      if (i === row && a === b && focused && caret) box(left + length(start, pos) - 1, y + 2, 3, 32, 1.5, sea)
    }
    if (rows.length > visible) {
      const h = visible * leading, thumb = Math.max(30, h * visible / rows.length)
      const y = top + scroll / (rows.length - visible) * (h - thumb)
      box(813, y, 7, thumb, 4, '#c2c7ce')
      hit(801, top, 29, h, 'scroll', (x, py) => {
        const offset = py >= y && py <= y + thumb ? py - y : thumb / 2
        const seek = (u, v) => { scroll = Math.round(clamp((v - offset - top) / (h - thumb), 0, 1) * (rows.length - visible)) }
        seek(x, py)
        return seek
      })
    }
    text(words + (words === 1 ? ' word' : ' words'), left, 537, 21, muted)
    button('Undo', 600, 516, 98, () => undo(), past.length)
    button('Redo', 710, 516, 98, () => undo(true), future.length)
  }
  layout()
  return { draw, key, showCaret: () => anchor === pos && row >= scroll && row < scroll + visible }
}

function sketch({ c, box, dot, path, hit, button }) {
  const colors = [ink, '#dc4255', '#f27b28', '#e9b11a', '#099478', '#2577dc', '#8752c8']
  const weights = [4, 10, 21]
  const paper = layer(c.canvas, 910, 428), brush = paper.getContext('2d')
  const history = [], future = []
  let color = 0, weight = 1
  function clear() {
    brush.fillStyle = '#ffffff'
    brush.fillRect(0, 0, paper.width, paper.height)
  }
  function stroke(mark, start = 0, ctx = brush) {
    ctx.lineCap = ctx.lineJoin = 'round'
    ctx.lineWidth = mark.width
    ctx.strokeStyle = mark.color
    ctx.beginPath()
    ctx.moveTo(...mark.points[start])
    for (let i = start; i < mark.points.length; i++) ctx.lineTo(...mark.points[i])
    ctx.stroke()
  }
  function commit(mark) {
    history.push(mark)
    future.length = 0
    if (mark) stroke(mark)
    else clear()
  }
  function undo(redo = false) {
    const from = redo ? future : history
    if (!from.length) return
    const to = redo ? history : future
    to.push(from.pop())
    clear()
    for (let i = history.lastIndexOf(null) + 1; i < history.length; i++) stroke(history[i])
  }
  function begin(x, y) {
    const mark = { color: colors[color] || '#ffffff', width: weights[weight] * (color === -1 ? 3 : 1), points: [[x, y - 64]] }
    commit(mark)
    return (u, v) => {
      const [lastX, lastY] = mark.points.at(-1)
      if (lastX === u && lastY === v - 64) return false
      mark.points.push([u, v - 64])
      stroke(mark, mark.points.length - 2)
      // Mirror just this segment onto the screen, clipped to the sheet.
      return () => {
        c.translate(0, 64)
        c.beginPath()
        c.rect(0, 0, paper.width, paper.height)
        c.clip()
        stroke(mark, mark.points.length - 2, c)
      }
    }
  }
  function draw() {
    c.drawImage(paper, 0, 64)
    hit(0, 64, 910, 428, '', begin)
    function tool(x, id, selected, choose) {
      const warm = hit(x - 23, 509, 46, 52, id, choose)
      if (warm || selected) box(x - 21, 514, 42, 42, 21, warm ? '#c8e6ea' : '#fff', selected && ink, 2.5)
    }
    colors.forEach((col, i) => {
      const x = 36 + 46 * i
      tool(x, 'color' + i, color === i, () => { color = i })
      dot(x, 535, 15, col)
    })
    tool(364, 'eraser', color === -1, () => { color = -1 })
    path([[351, 539], [367, 522], [378, 532], [364, 547], [359, 547], [351, 539]], ink, 2.7)
    path([[359, 531], [369, 541]], ink, 2.7)
    path([[365, 547], [377, 547]], ink, 2.7)
    for (const x of [404, 570]) box(x, 518, 1.5, 34, 0, '#c5d0dd')
    weights.forEach((w, i) => {
      const x = 440 + 47 * i
      tool(x, 'width' + i, weight === i, () => { weight = i })
      dot(x, 535, 2 + w / 2, colors[color] || ink)
    })
    button('Undo', 588, 514, 94, () => undo(), history.length)
    button('Redo', 694, 514, 94, () => undo(true), future.length)
    button('Clear', 800, 514, 94, () => commit(null), !!history.at(-1))
  }
  function key(e) {
    const k = e.key.toLowerCase()
    if ((e.metaKey || e.ctrlKey) && (k === 'z' || k === 'y')) undo(k === 'y' || e.shiftKey)
    else if (e.metaKey || e.ctrlKey || e.altKey) return false
    else if (k === 'e') color = -1
    else if (/^[1-7]$/.test(k)) color = Number(k) - 1
    else if (k === '[' || k === ']') weight = clamp(weight + (k === '[' ? -1 : 1), 0, 2)
    else return false
    return true
  }
  clear()
  return { draw, key }
}

const operators = ['+', '−', '×', '÷']
const keypad = [['AC', '±', '%', '÷'], ['7', '8', '9', '×'], ['4', '5', '6', '−'],
  ['1', '2', '3', '+'], ['0', null, '.', '=']]
const format = n => String(Number(n.toPrecision(12)))
function calculator({ c, box, text, font, hit }) {
  let entry, left, op, waiting, previous, caption
  function clear() {
    entry = '0'
    left = op = previous = null
    waiting = false
    caption = ''
  }
  function press(k) {
    if (k === 'AC') return clear()
    if (entry === 'Error') clear()
    if (/^[0-9.]$/.test(k)) {
      if (previous) clear()
      if (waiting || entry.includes('e')) entry = '0'
      waiting = false
      if (k === '.') {
        if (!entry.includes('.')) entry += '.'
      } else if (entry.replace(/\D/g, '').length < 12) {
        entry = /^-?0$/.test(entry) ? entry.replace('0', k) : entry + k
      }
    } else if (k === 'Backspace') {
      if (previous) clear()
      if (!waiting) entry = entry.includes('e') ? '0' : entry.slice(0, -1).replace(/^-?$/, '0')
    } else if (k === '±' || k === '%') {
      if (waiting && op) entry = '0'
      if (previous) caption = ''
      previous = null
      waiting = false
      if (k === '±') entry = entry.startsWith('-') ? entry.slice(1) : '-' + entry
      else {
        const scale = op === '+' || op === '−' ? left : 1
        const percent = scale * (Number(entry) / 100)
        entry = Number.isFinite(percent) ? format(percent) : 'Error'
      }
    } else {
      if (k === '=' && previous) {
        left = Number(entry)
        op = previous.op
        entry = previous.right
        waiting = false
      }
      if (op && (!waiting || k === '=')) {
        const b = Number(entry)
        const answer = op === '+' ? left + b : op === '−' ? left - b : op === '×' ? left * b : left / b
        caption = format(left) + ' ' + op + ' ' + entry + ' ='
        previous = { op, right: entry }
        entry = Number.isFinite(answer) ? format(answer) : 'Error'
        left = op = null
        if (entry === 'Error' || k === '=') { waiting = true; return }
      }
      if (k !== '=') {
        left = Number(entry)
        op = k
        caption = format(left) + ' ' + k
        previous = null
        waiting = true
      }
    }
  }
  function draw() {
    const fit = (str, y, size, fill) => {
      font(size, 600)
      text(str, 392, y, Math.min(size, size * 364 / Math.max(1, c.measureText(str).width)), fill, 600, 'right')
    }
    fit(caption, 94, 23, '#bdcde4')
    fit(entry, 145, 53, '#fff')
    keypad.forEach((keys, i) => keys.forEach((k, j) => {
      if (!k) return
      const x = 18 + j * 98, y = 190 + i * 78, w = k === '0' ? 188 : 90
      const hot = hit(x, y, w, 70, 'key' + k, () => press(k))
      const active = op === k && waiting
      const fill = k === '=' ? '#80ecd7' : active ? '#ffcd98' : j === 3 ? '#764833' : i === 0 ? '#455673' : '#2d3e59'
      box(x, y, w, 70, 18, fill)
      if (hot) box(x, y, w, 70, 18, '#ffffff22', '#ffffffe0', 2)
      text(k, x + w / 2, y + 37, k === 'AC' ? 25 : 32, k === '=' || active ? ink : '#fff', 600, 'center')
    }))
  }
  function key(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return false
    const k = ({ '*': '×', '/': '÷', '-': '−', 'Enter': '=', 'Delete': 'AC', c: 'AC', C: 'AC', x: '×' })[e.key] ?? e.key
    if (!operators.includes(k) && !['AC', 'Backspace', '±'].includes(k) && !/^[\d.%=]$/.test(k)) return false
    press(k)
    return true
  }
  clear()
  return { draw, key }
}

function calendar({ box, dot, text, path, hit, button }) {
  let chosen = null
  function move(days, months = 0) {
    const d = new Date(chosen ?? Date.now())
    const day = d.getDate()
    if (months) {
      d.setMonth(d.getMonth() + months + 1, 0)
      d.setDate(Math.min(day, d.getDate()))
    } else d.setDate(day + days)
    chosen = d
  }
  function draw(focused, caret, today) {
    const date = chosen ?? today, first = new Date(date), end = new Date(date)
    first.setDate(1)
    end.setMonth(end.getMonth() + 1, 0)
    box(0, 64, 566, 425, 0, '#fff')
    text(monthName.format(date), 30, 112, 34, ink, 700)
    for (const step of [-1, 1]) {
      const x = 486 + 29 * step
      const hot = hit(x - 24, 85, 48, 48, 'month' + step, () => move(0, step))
      box(x - 22, 87, 44, 44, 16, hot ? '#d1e5f0' : '#ecf1f6')
      path([[x - 4 * step, 100], [x + 5 * step, 109], [x - 4 * step, 118]], ink, 3)
    }
    ;['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].forEach((s, i) => text(s, 61 + i * 74, 161, 21, muted, 600, 'center'))
    for (let d = 1; d <= end.getDate(); d++) {
      const i = first.getDay() + d - 1
      const x = 61 + i % 7 * 74, y = 209 + Math.floor(i / 7) * 50
      const selected = d === date.getDate()
      const now = d === today.getDate() && date.getMonth() === today.getMonth() && date.getFullYear() === today.getFullYear()
      const hot = hit(x - 35, y - 24, 70, 48, 'day' + d, () => move(d - date.getDate()))
      if (selected || hot) dot(x, y, 23, selected ? now ? '#ca4250' : ink : '#ebeff6')
      text(d, x, y + 2, 24, selected ? '#fff' : now ? '#ca4250' : ink, 600, 'center')
      if (now && !selected) dot(x, y + 17, 3, '#ca4250')
    }
    text(dayName.format(date), 30, 525, 22, ink, 600)
    button('Today', 428, 503, 113, () => { chosen = null }, chosen != null)
  }
  function key(e) {
    const steps = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }
    if (steps[e.key]) move(steps[e.key])
    else if (e.key === 'PageDown') move(0, 1)
    else if (e.key === 'PageUp') move(0, -1)
    else if (e.key === 'Home') chosen = null
    else return false
    return true
  }
  return { draw, key }
}

// The host owns input dispatch and texture uploads. No listeners, storage or animation loop here.
export function computer(canvas, onChange = () => {}, key = '') {
  const c = canvas.getContext('2d')
  const scale = canvas.height / 800, width = canvas.width / scale
  const background = layer(canvas, canvas.width, canvas.height)
  landscape(background, width, key)
  const tools = paint(c), { box, path, dot, text, wash } = tools
  const middle = width / 2, dockY = 670, dockW = 504
  const hits = []
  let origin, hovered, drag, windows, stack, focus, now, caret, elapsed
  // Paint and register the controls together. The last painted control wins the hit.
  function hit(x, y, w, h, id, down) {
    if (id && origin.app != null) id = origin.app + '/' + id
    hits.push({ x: x + origin.x, y: y + origin.y, w, h, id, down, origin })
    return !!id && hovered === id
  }
  function pick(x, y) {
    return hits.findLast(r => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h)
  }
  function button(label, x, y, w, action, enabled) {
    const hot = enabled && hit(x, y, w, 42, label, action)
    box(x, y, w, 42, 13, hot ? '#cae4eb' : enabled ? '#fff' : '#e8edf3')
    text(label, x + w / 2, y + 23, 21, enabled ? sea : '#8493a6', 600, 'center')
  }
  const controls = { ...tools, c, hit, button }
  function place(app) {
    const [w, h] = sizes[app]
    return { app, w, h, x: Math.round(middle - w / 2) + [-66, 18, 154, 87][app],
      y: [70, 81, 62, 88][app] }
  }
  function raise(app) {
    stack = stack.filter(i => i !== app)
    stack.push(app)
    focus = app
  }
  function toggle(app, close = false) {
    const win = windows[app]
    if (close || focus === app) {
      stack = stack.filter(i => i !== app)
      focus = stack.at(-1)
      if (close) {
        Object.assign(win, place(app))
        win.open = false
      }
    } else {
      win.view ??= [notes, sketch, calculator, calendar][app](controls)
      win.open = true
      raise(app)
    }
  }
  function shadow(x, y, w, h, radius, color, blur, offset) {
    c.save()
    c.shadowBlur = blur * scale
    c.shadowOffsetY = offset * scale
    c.shadowColor = '#04102a8c'
    box(x, y, w, h, radius, color)
    c.restore()
  }
  function drawWindow(win) {
    const { x, y, w, h, app } = win
    const dark = app === 2, active = app === focus, title = dark ? '#fff' : ink
    origin = win
    c.save()
    c.translate(x, y)
    shadow(0, 0, w, h, 24, dark ? '#172740' : '#edf2f7', active ? 29 : 15, active ? 12 : 6)
    box(.5, .5, w - 1, h - 1, 24, null, active ? '#ffffffaa' : '#ffffff50', 1.5)
    hit(0, 0, w, h, '')
    hit(0, 0, w, 64, '', (u, v) => (a, b) => {
      win.x = Math.round(clamp(x + a - u, 0, width - w))
      win.y = Math.round(clamp(y + b - v, 55, dockY - h - 8))
    })
    icon(c, app, 37, 32, 36, now)
    text(apps[app], 67, 35, 25, title, 700)
    for (const close of [false, true]) {
      const xx = w - (close ? 35 : 83)
      const hot = hit(xx - 22, 10, 44, 44, close ? 'close' : 'minimize', () => toggle(app, close))
      dot(xx, 32, 18, hot ? close ? '#c93e51' : '#7390ad' : dark ? '#354762' : '#dce4ee')
      const color = hot ? '#fff' : title
      if (close) {
        path([[xx - 6, 26], [xx + 6, 38]], color, 2.5)
        path([[xx - 6, 38], [xx + 6, 26]], color, 2.5)
      } else path([[xx - 7, 32], [xx + 7, 32]], color, 2.5)
    }
    win.view.draw(active, caret, now)
    c.restore()
  }
  function menu() {
    box(0, 0, width, 52, 0, '#07153291')
    box(0, 52, width, 1, 0, '#ffffff20')
    dot(40, 22, 10, '#ffcf97')
    path([[22, 28], [56, 28]], '#bbecfe', 3)
    path([[29, 35], [50, 35]], '#bbecfe', 3)
    path([[35, 41], [43, 41]], '#bbecfe', 2)
    text('Cove', 68, 28, 26, '#fff', 700)
    box(152, 15, 1.5, 23, 0, '#ffffff52')
    text(apps[focus] ?? 'Desktop', 174, 28, 22, '#dce9ff', 500)
    const hot = hit(width - 302, 2, 292, 48, 'clock', () => toggle(3))
    if (hot) box(width - 302, 5, 292, 42, 12, '#ffffff20')
    text(shortDay.format(now), width - 148, 28, 21, '#e1ecff', 500, 'right')
    text(time.format(now), width - 24, 28, 22, '#fff', 600, 'right')
  }
  function dock() {
    const x = middle - dockW / 2
    shadow(x, dockY, dockW, 111, 32, wash(dockY, 111, '#5c7598bb', '#152641cc'), 20, 8)
    box(x, dockY, dockW, 111, 32, null, '#ffffff61', 1.5)
    hit(x, dockY, dockW, 111, '')
    windows.forEach(({ app, open }) => {
      const xx = x + 72 + app * 120
      const hot = hit(xx - 58, dockY, 116, 111, 'dock' + app, () => toggle(app))
      if (hot || focus === app) box(xx - 55, dockY + 4, 110, 103, 28, hot ? '#ffffff30' : '#ffffff18')
      const size = hot ? 74 : 64
      const y = dockY + (hot ? 32 : 42)
      shadow(xx - size / 2 + 2, y - size / 2 + 2, size - 4, size - 4, size / 4, '#173354', 8, 4)
      icon(c, app, xx, y, size, now)
      text(apps[app], xx, dockY + 90, 20, '#fff', 600, 'center')
      if (open) box(xx - 12, dockY + 103, 24, 4, 2, focus === app ? '#84ffe5' : '#ffffffbd')
    })
  }
  function draw() {
    hits.length = 0
    c.save()
    c.setTransform(1, 0, 0, 1, 0, 0)
    c.drawImage(background, 0, 0)
    c.scale(scale, scale)
    c.lineCap = c.lineJoin = 'round'
    origin = { x: 0, y: 0 }
    menu()
    stack.forEach(i => drawWindow(windows[i]))
    origin = { x: 0, y: 0 }
    dock()
    c.restore()
    onChange()
  }
  function blinkReset() { caret = true; elapsed = 0 }
  function reset() {
    windows = apps.map((_, i) => place(i))
    stack = []
    focus = drag = undefined
    hovered = ''
    now = new Date()
    blinkReset()
    draw()
  }
  function pointer(type, u, v) {
    const x = u * width, y = v * 800
    const target = pick(x, y)
    let dirty = false, repaint
    if (type === 'down') {
      drag = undefined
      const host = target?.origin
      const oldFocus = focus
      if (host?.app != null) raise(host.app)
      else if (!target) focus = undefined
      if (target?.down) {
        const { x: ox, y: oy } = host
        const move = target.down(x - ox, y - oy)
        if (typeof move === 'function') drag = { move, ox, oy }
      }
      dirty = oldFocus !== focus || !!target?.down
    } else if (drag) {
      const { move, ox, oy } = drag
      const result = move(x - ox, y - oy)
      if (typeof result === 'function') repaint = { paint: result, ox, oy }
      else dirty = result !== false
      if (type === 'up') drag = undefined
    }
    if (dirty) blinkReset()
    const id = drag ? '' : target?.id || ''
    if (dirty || hovered !== id) { hovered = id; draw() }
    else if (repaint) {
      c.save()
      c.setTransform(scale, 0, 0, scale, repaint.ox * scale, repaint.oy * scale)
      repaint.paint()
      c.restore()
      onChange()
    }
    return !!target || !!drag
  }
  function keyboard(event) {
    if (focus == null || !windows[focus].view.key(event)) return false
    if (focus === 1) drag = undefined
    blinkReset()
    draw()
    return true
  }
  function tick(dt) {
    const changed = Math.floor(Date.now() / 60000) !== Math.floor(now.getTime() / 60000)
    if (changed) now = new Date()
    if (focus === 0 && windows[0].view.showCaret() && (elapsed += dt) >= .55) {
      elapsed %= .55
      caret = !caret
      draw()
    } else if (changed) draw()
  }
  reset()
  return { pointer, key: keyboard, tick, reset }
}
