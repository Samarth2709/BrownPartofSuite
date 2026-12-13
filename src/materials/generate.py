"""Deterministic, seamless surface synthesis. Inputs are metric parameters only."""
from pathlib import Path
from json import dumps
from PIL import Image
import numpy as np
from scipy.ndimage import map_coordinates

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'public/surfaces'
OUT.mkdir(exist_ok=True, parents=True)
SURFACES = {}
TAU = 2*np.pi
sin, cos = np.sin, np.cos


def norm(a):
    return (a-a.mean()) / max(a.std(), .000001)


def ramp(a, start, end):
    t = np.clip((a-start)/(end-start), 0, 1)
    return t*t*(3-2*t)


def field(name, sw, sh, w, h):
    global rng, X, Y, W, H, label, width, height
    label = name
    width, height, W, H = sw, sh, w, h
    Y, X = np.mgrid[:H, :W].astype('f')
    X, Y = (X+.5)/W, (Y+.5)/H
    rng = np.random.default_rng([206, *name.encode()])


def noise(nx, ny=None, x=None, y=None, order=3):
    if ny is None:
        ny = nx
    lattice = rng.standard_normal((ny, nx), dtype='f')
    if nx == W and ny == H and x is None and y is None:
        return lattice
    uv = [(Y if y is None else y)*ny, (X if x is None else x)*nx]
    return norm(map_coordinates(lattice, uv, mode='grid-wrap', order=order))


def grit():
    return rng.standard_normal((H, W), dtype='f')


def save(albedo, mm, rough, tint=0, base=224):
    # Roughness maps are scalar multipliers. Normal sign assumes a Three image
    # texture with flipY=true and a height field indexed down positive rows.
    gx = (np.roll(mm, 1, 1)-np.roll(mm, -1, 1))*W/(2*width*1000)
    gy = (np.roll(mm, -1, 0)-np.roll(mm, 1, 0))*H/(2*height*1000)
    n = np.stack([gx, gy, np.ones_like(gx)], axis=2)
    n /= np.sqrt(1 + gx*gx + gy*gy)[:, :, None]
    rgb = base + np.stack([albedo+tint, albedo, albedo-1.6*tint], axis=2)

    def write(channel, pixels, **kw):
        file = OUT / (label+'-'+channel+'.webp')
        Image.fromarray(np.rint(pixels).clip(0, 255).astype('uint8')).save(file, method=4, **kw)
        return file

    path = write('albedo', rgb, quality=93)
    write('normal', (1+n)*127.5, lossless=True)
    write('rough', 255*rough, quality=91)
    s = np.asarray(Image.open(path).convert('RGB'), 'f')/255
    rgb_linear = np.where(s < .04045, s/12.92, ((s+.055)/1.055)**2.4)
    SURFACES[label] = [width, height, *np.mean(rgb_linear, axis=(0, 1), dtype='d').round(6)]
    print(label, W, H, SURFACES[label], flush=True)


def wood(name):
    floor = name == 'planks'
    door = name == 'veneer'
    if floor:
        field(name, 2.4384, 1.524, 1536, 1024)
        # Ten six-inch courses, each with two four-foot lengths. Vary grain
        # phase, colour, contrast and start position for every board.
        row = np.floor(Y*10).astype(int)
        u = X*2 + np.array([.34, .88, .12, .63, .99, .25, .7, .06, .46, .82], 'f')[row]
        boards = row*2 + (np.floor(u).astype(int)%2)
        joint = np.minimum(abs((u+.5)%1-.5)*1219.2, abs((Y*10+.5)%1-.5)*152.4)
        V, U = Y, X
    elif door:
        field(name, 1.05, 2.2, 640, 1024)
        V, U = X, Y
        boards = np.floor(V*4).astype(int)
    else:
        field(name, 1.85, .9, 1024, 512)
        V, U = Y, X
        boards = np.floor(V*5).astype(int)

    def offset(a):
        return rng.uniform(-a, a, boards.max()+1).astype('f')[boards]

    U = U + offset(.5)
    V = V + offset(.3)
    def veins(n, m, v=V):
        return noise(n, m, U, v)
    # Tangential cut through mildly eccentric growth rings. A wandering grain
    # centre bends both the ring boundaries and long fibres around pin knots.
    large = veins(5, 9)
    bend = .0045*large + .0009*veins(10, 31) + .00024*veins(37, 88)
    v = V + bend
    rings = 132 if floor else 105
    phase = rings*v + 1.05*veins(4, 18, v) + .13*veins(10, 88, v)
    latewood = ramp(cos(TAU*phase), .34, .99)
    grain = veins(7, 277, v) + .4*veins(33, 652, v) + .24*veins(105, 783, v)
    pore = ramp(veins(103, 723, v)+grain*.39, 1.1, 2.9)
    fleck = grit()
    dark = ramp(veins(13, 89, v), 1.65, 3.9)
    tone = (offset(8 if floor else 6) + large*2.8 + grain*4.4
            - latewood*(6+offset(2)) - pore*(30 if door else 19) + fleck*1.8 - dark*16)
    chroma = offset(2) - grain*.7 + dark*3
    h = .0065*fleck - (.08 if door else .045)*pore - latewood*.028 + grain*.009
    rough = .903 + .025*grain + .027*fleck + pore*.07 + offset(.022)
    if floor:
        edge = ramp(joint, 2.1, .12)
        tone -= 34*edge + 5*ramp(joint, 3.7, .12)
        h -= .34*edge
        rough += edge*.08
    save(tone*(1 if door else .73), h, rough, chroma, 225)


def painted():
    field('paint', .63, .63, 512, 512)
    roll, medium, grain, fine = noise(7), noise(31), noise(181), grit()
    save(.7*roll+.47*medium+.6*grain+fine,
         .015*medium+.022*grain+.013*fine, .93+.018*roll+.021*medium+.045*grain+.02*fine, base=243)

    field('brush', .48, .39, 384, 512)
    lines, haze, grit1 = noise(4, 500), noise(6, 8), grit()
    long = lines + noise(43, 450)*.5
    save(3.2*long + haze*1.6 + grit1, .012*long+.003*grit1, .875+.044*long+.018*haze+.02*grit1)

    field('studs', .2413, .2413, 384, 384)
    # Moulded coin tread with polished centres, shoulder, fillet and scuffs.
    x, y = ((a*5+.5)%1-.5 for a in (X, Y))
    radius = np.hypot(x, y)*48.26
    cap = ramp(radius, 13, 9)
    fines, dust, scuff = grit(), noise(9), ramp(noise(6, 184), 1.4, 3.5)
    save(4*cap+1.2*dust+1.8*fines+scuff*4, 1.22*cap+.007*fines+.02*dust,
         .93-.104*cap+.022*dust+.022*fines+.04*scuff, base=232)


def tiles(name, cols, rows, tw, th, sw, sh, bevel):
    field(name, cols*tw, rows*th, sw, sh)
    x, y = X*cols, Y*rows
    if name == 'slate':
        # 12 by 24 inch tiles. The long axis follows the vanity, with
        # half-tile offsets at each column. Phase is in suite coordinates.
        x = (x - 9.24/tw) % cols
        y = (y - .837/th - np.floor(x)%2*.5) % rows
    if name == 'brick':
        x = (x + np.floor(y)%2*.5) % cols
    d = np.minimum(abs((x+.5)%1-.5)*tw*1000, abs((y+.5)%1-.5)*th*1000)
    tone = rng.uniform(-1, 1, (rows, cols)).astype('f')[y.astype(int), x.astype(int)]
    grit1, grit2, und = grit(), noise(96), noise(12)
    glaze = ramp(d+.1*grit1, bevel, 0)
    seam = ramp(d+.11*grit1, bevel*.66, .18)
    if name == 'tile':
        save(-29*seam+1.05*tone+.52*grit1+.48*und, -1.12*glaze+.054*und+.005*grit2,
             .765+.035*grit2+.23*glaze+.028*und, base=242)
    elif name == 'slate':
        # Pale recessed grout. Keep the honed finish smooth at large scales,
        # with separate speckle and cloudy variation through the tile body.
        chalk = ramp(d+.115*grit1, bevel*.82, .72)
        slurry = noise(21, 18)
        pore = ramp(grit1+grit2*.32, 1.92, 3.2)
        save(117*chalk + 2.8*tone + 2.65*und + 1.1*grit1 + 2.4*grit2
             + 1.31*slurry - 9.8*pore,
             -.49*glaze+.005*grit2+.002*grit1+0.058*und-.044*pore,
             .864+.023*grit2+.011*grit1+.024*und+.009*slurry+.117*glaze, base=118)
    elif name == 'brick':
        pit = noise(65)+.8*grit1
        save(61*seam+tone*22+5*und+pit*6, -4.8*glaze+.36*pit+.22*und, .94+.045*pit, -seam*28+5*tone, 188)
    else:
        save(51*seam+tone*6+und*3+grit1*3+grit2*2, -.71*glaze+.03*grit2+.02*grit1+.06*und,
             .88+.04*grit2+.035*grit1+.027*und+.08*glaze, base=200)


def fabric():
    for key in ['basket', 'plain', 'twill']:
        field(key, .158 if key=='basket' else .096, .158 if key=='basket' else .096, 384, 384)
        # Yarn ridge heights alternate over/under. Two-ply contract upholstery,
        # single-ply bed linen and diagonal 3:1 weave have distinct floats.
        a, b = X*88+.046*noise(10, 20), Y*88+.046*noise(20, 10)
        ia, ib = np.floor(a).astype(int), np.floor(b).astype(int)
        if key == 'basket':
            warp = (ia//2+ib//2)%2 == 0
        elif key == 'plain':
            warp = (ia+ib)%2 == 0
        else:
            warp = (ia+ib)%4 < 3
        loop = .5-.5*np.where(warp, cos(a*TAU), cos(b*TAU))
        pile = .6*noise(58, 6) + .45*noise(5, 62) + noise(18, 18)*.45
        fiber = grit()
        slub = noise(3, 35)
        save(20*loop+6*pile+7*fiber+4*slub-11*warp,
             .19*loop+.03*fiber+.036*pile, .93-.04*loop+.042*fiber+.023*pile, slub, 207)

    field('terry', .23, .23, 384, 384)
    curls, nap, thread = noise(99, 110), noise(13), grit()
    fuzz = np.tanh(curls*1.4)+thread*.47
    save(fuzz*7+nap*2, .094*fuzz+.16*nap, .94+.038*thread+.025*fuzz)
    field('rug', 2.5, 2.4, 1024, 1024)
    # Distressed dye islands with broken, short streaks of exposed warp.
    # A common spatial distortion bends the fibres around worn patches.
    x = X+.0022*noise(9)+.0008*noise(26)
    y = Y+.0006*noise(18)
    cloud = noise(8, 7, x, y) + .6*noise(30, 22, x, y)
    tuft = noise(196, 86, x, y, 1)
    grain = noise(37, 96, x, y, 1)
    scratch = noise(263, 14, x, y, 1)
    pile = grit()
    dye = ramp(.59*cloud+.64*tuft+.26*scratch+.79*grain+.21*pile, .47, 2.85)
    wear = ramp(.66*cloud-.35*grain+.51*scratch+.34*pile, -.48, 1.7)
    save(2.1*cloud-34*dye+11*wear+3.5*scratch+5*tuft+9*pile,
         .30*scratch+.33*pile+.42*wear+.26*tuft, .93+.027*scratch+.024*pile, .37*scratch+.55*cloud, 218)


def brushed():
    # Crushed pile on the turned-back quilt. Bend the grain with large,
    # slow distortions, interrupt the short draw lines, and dull the tips
    # of raised fibres. Only the sub-centimetre relief lives in this map.
    field('brushed', .831, .831, 1024, 1024)
    u = X+.010*noise(6)+.0034*noise(14)
    v = Y+.009*noise(5)+.0031*noise(12)
    lay = np.tanh(.88*noise(8, 21, u, v)+.37*noise(27, 16, u, v))
    pull = noise(18, 41, u, v)
    crease = np.exp(-3.4*pull*pull)*ramp(noise(9), -1.3, .85)
    nap = .61*noise(155, 44, u, v)+.39*noise(33, 120, u, v)
    fine = grit()
    ridges = .52*noise(18, 24, u, v)+.2*noise(52, 19, u, v)
    save(14*lay-11*crease+7*nap+5*fine+3*ridges,
         ridges-.73*crease+.039*nap+.019*fine,
         .886+.047*lay+.053*crease+.038*nap+.027*fine, 2*lay, 192)


def sundries():
    field('paper', .26, .26, 256, 256)
    pulp, tooth, dots = noise(48), noise(96, 5), grit()
    save(pulp*2+tooth*2+dots*3, .018*pulp+.018*tooth+.012*dots, .93+.02*tooth+.043*dots)
    field('foil', .23, .23, 256, 256)
    crinkle = abs(noise(15, 11))+.35*abs(noise(27, 19))+.16*abs(noise(62, 44))+.04*grit()
    save(crinkle*5, .53*crinkle, .84+.05*crinkle+.032*grit())
    for key in ['concrete', 'quartz', 'cork']:
        size = {'quartz': .57, 'concrete': 1.2, 'cork': .25}[key]
        field(key, size, size, 512, 512)
        crystal, sand, fibre = noise(236), grit(), noise(70)
        grain = noise(10)
        flecks = ramp(crystal+.45*sand, 1.38, 2.87)
        inclusions = ramp(fibre+.42*crystal+.22*sand, 1.95, 3.2)
        if key=='quartz':
            save(grain*1.9+crystal*3+fibre*2-51*flecks+11*inclusions+3*sand,
                 .008*sand+.011*crystal-.014*flecks, .88+.05*crystal+.023*grain+.027*sand, .9*grain, 233)
        elif key=='concrete':
            save(grain*6+crystal*3+fibre*4-28*flecks-29*inclusions+6*sand,
                 .118*sand+.19*crystal-.57*flecks-.43*inclusions, .91+.05*crystal+.037*sand)
        else:
            save(12*fibre+8*grain+10*crystal+7*sand-69*inclusions-22*flecks,
                 .053*fibre+.067*crystal-.17*inclusions+.046*sand, .92+.03*sand+.04*fibre, 2*grain, 209)


if __name__ == '__main__':
    for name in ['planks', 'veneer', 'maple']:
        wood(name)
    painted()
    tiles('tile', 2, 4, .4064, .1016, 768, 384, 2.65)
    tiles('slate', 4, 2, .3048, .6096, 1536, 1536, 3.62)
    tiles('mosaic', 6, 6, .0508, .0508, 384, 384, 1.85)
    tiles('brick', 4, 10, .204, .069, 512, 512, 8)
    fabric()
    brushed()
    sundries()
    index = Path(__file__).with_name('surfaces.js')
    index.write_text('// Generated by generate.py. Width, height (m), decoded linear RGB means.\n'
                     + 'export const surfaces = ' + dumps(SURFACES, indent=2)+'\n')
