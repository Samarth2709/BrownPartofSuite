"""Make the living-room rug from yarn, dye and wear fields. No source images.

Run with private/venv/bin/python scripts/area-rug.py. Coordinates in mm from
the centre of the pile, +X towards the TV and +Z towards the sectional.
"""
from pathlib import Path

import cv2
import numpy as np
from PIL import Image


OUT = Path(__file__).resolve().parents[1] / 'public' / 'surfaces'
W, H = 1280, 1032
DX, DZ = 2860 / W, 2304 / H  # 12 mm of binding on each edge
X = (np.arange(W, dtype='f') + .5 - W/2) * DX
Z = (np.arange(H, dtype='f')[:, None] + .5 - H/2) * DZ


def fade(a):
    t = np.clip(a, 0, 1)
    return t*t*(3-2*t)


def field(dx, dz):
    """Irregularly coloured hanks of wool at a given scale."""
    shape = (round(H*DZ/dz), round(W*DX/dx))
    grid = rng.standard_normal(shape, dtype='f')
    return cv2.resize(grid, (W, H), interpolation=cv2.INTER_CUBIC) / .86


def daub(a, x, z, w, d, value):
    # Broken rectangular strokes with shoulders that vary in length.
    i, j = round(W/2+x/DX), round(H/2+z/DZ)
    u, v = max(1, round(.5*w/DX)), max(1, round(.5*d/DZ))
    a[max(0, j-v):j+v, max(0, i-u):i+u] += value


def paint():
    # Elongated remnants of the darker warp running past the console,
    # interrupted by bare ivory and warmer rubbed patches. The longest
    # stripe at the walkway breaks up under the floor cushion.
    a = np.zeros((H, W), dtype='f')
    for x, z, width, length, dye in [
        (-1170, -160, 245, 1990, -13), (-1122, 50, 33, 1830, -26),
        (-874, -270, 118, 1610, 12), (-624, -460, 240, 1350, 15),
        (-515, -690, 62, 916, -32), (-403, -19, 122, 1920, -8),
        (-216, -345, 318, 1780, 11), (70, 0, 182, 2304, -13),
        (94, -722, 91, 862, -25), (140, 624, 50, 1070, -19),
        (288, -270, 231, 1780, 9), (546, 363, 365, 673, 21),
        (472, -88, 199, 275, -12), (462, 423, 24, 553, -31),
        (764, -202, 19, 1786, -25), (858, 45, 127, 2018, -15),
        (933, -295, 66, 1710, -31), (1001, -430, 18, 955, -21),
        (1182, -102, 249, 2100, 9), (1341, 40, 118, 2148, -14)
    ]:
        daub(a, x, z, width, length, dye)

    for count, w, d, strength in [
        (430, 155, 235, 6), (760, 24, 335, 9), (1120, 105, 38, 9),
        (2100, 13, 96, 14), (2500, 49, 11, 15)
    ]:
        for _ in range(count):
            x, z = rng.uniform([-1429, -1151], [1429, 1151])
            daub(a, x, z, w*rng.uniform(.3, 1.7), d*rng.uniform(.27, 1.75),
                 strength*rng.normal())

    # Scattered narrow rows of exposed charcoal yarn. Their ends and gaps
    # are eroded separately from the longer brush marks underneath.
    ink = np.zeros_like(a)
    for x, z, w, h in [
        (574, 135, 187, 214), (596, 476, 248, 176), (323, 294, 90, 158),
        (824, -147, 118, 134), (171, -864, 118, 170), (-475, -912, 186, 180),
        (1187, -223, 158, 245), (-915, 85, 226, 176)
    ]:
        for line in np.arange(z-h/2, z+h/2, 24):
            for k in range(rng.integers(1, 5)):
                daub(ink, x+w*rng.uniform(-.5, .5), line+rng.uniform(-4, 4),
                     rng.uniform(18, 85), rng.uniform(8, 19), rng.uniform(35, 85))
    for _ in range(1700):
        x, z = rng.uniform([-1429, -1151], [1429, 1151])
        daub(ink, x, z, rng.uniform(5, 16), rng.uniform(14, 89), rng.uniform(34, 68))

    # Distort the outer silhouettes by a few tufts, keeping long directions.
    u = (X + 1430 + 2.4*field(48, 96) + 1.4*field(9, 15))/DX - .5
    v = (Z + 1152 + 2.9*field(86, 46) + 1.7*field(14, 9))/DZ - .5
    def fray(plane):
        return cv2.remap(plane, u, v, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)

    wear = field(106, 133)*.56 + field(28, 27)*.78 + field(7, 12)*.64
    tooth = field(5, 33)
    broken = fade(.64 + .42*wear + .24*tooth)
    pigment = fray(a) * (.36 + .69*broken) - np.minimum(fray(ink), 72)*broken
    return pigment, wear, tooth


def write(channel, pixels, **kw):
    file = OUT / ('area-rug-' + channel + '.webp')
    Image.fromarray(np.rint(pixels).clip(0, 255).astype('uint8')).save(file, method=4, **kw)
    return file


def generate():
    dye, wear, tooth = paint()
    nap = field(11, 8)
    fuzz = rng.standard_normal((H, W), dtype='f')
    flecks = field(35, 6)
    tuft = np.tanh(.82*nap + .7*fuzz + .45*tooth)
    # Short loops catch the light. Smooth, trampled sections lose both
    # height and roughness. Positive normal Y points up the image in Three.
    height = .48*tuft + .26*tooth + .23*flecks + .26*wear + .18*fuzz
    gz, gx = np.gradient(height, DZ, DX)
    norm = np.stack([-gx, gz, np.ones_like(gx)], axis=-1)
    norm /= np.sqrt(1 + gx*gx + gz*gz)[:, :, None]
    write('normal', (1+norm)*127.5, lossless=True)
    write('rough', 255*(.932 + .022*tuft + .021*wear + .017*fuzz), quality=87)

    # A mix of undyed ivory, muted taupe and cool grey yarn. Preserve a
    # few sharp dark threads even after the film pass and mip filtering.
    stain = field(58, 158)
    # The more trafficked aisle is rubbed back to the pale, flaxen ground.
    aisle = fade((-Z + 40*wear - 335)/460)
    # Low-contrast taupe along the old darker stripe by the TV.
    stripe = fade((205 - np.abs(X-912) + 12*wear)/140)
    body = 203 + 14*aisle - 7*stripe + (.74 + .16*aisle - .23*stripe)*dye
    body += 4.5*stain + 5.6*flecks + 4.6*tooth + 5.1*wear
    warmth = 3 + 5*fade((body-165)/55) + 2*stain + 5*aisle
    val = body + 6*tuft + 7.5*fuzz
    rgb = np.stack([val+warmth, val, val-.92*warmth], axis=2)
    path = write('albedo', rgb, quality=93)
    srgb = np.asarray(Image.open(path).convert('RGB'), 'f')/255
    linear = np.where(srgb < .04045, srgb/12.92, ((srgb+.055)/1.055)**2.4)
    mean = linear.mean((0, 1), dtype='d')
    print('Linear mean', mean.round(6), 'bakeColor',
          '0x' + ''.join('%02x' % round(255*(1.055*x**(1/2.4)-.055)) for x in mean))


if __name__ == '__main__':
    rng = np.random.default_rng(2064912)
    generate()
