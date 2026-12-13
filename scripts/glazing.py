"""Procedural window scatter, 2 m square. Run with private/venv/bin/python.

The WebP stores a scalar in raw red. Lighting and reflections belong to the
shader. All lengths below are texels, just under one millimetre each.
"""
from math import cos, sin
from pathlib import Path

import cv2
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, gaussian_filter1d


OUT = Path(__file__).resolve().parents[1] / 'public' / 'surfaces' / 'glazing.webp'
N = 2048


def field(rng, sx, sy=None):
    """Periodic soft noise. Filter before enlarging to avoid a visible lattice."""
    sy = sx if sy is None else sy
    dx, dy = [max(1, 2**int(np.log2(s/2))) for s in (sx, sy)]
    a = rng.standard_normal((N//dy, N//dx), dtype='f')
    a = gaussian_filter(a, (sy/dy, sx/dx), mode='wrap')
    if dx > 1 or dy > 1:
        a = cv2.resize(np.pad(a, 2, 'wrap'), (N+4*dx, N+4*dy),
                       interpolation=cv2.INTER_CUBIC)[2*dy:-2*dy, 2*dx:-2*dx]
    return (a-a.mean()) / a.std()


def patch(x, y, w, h):
    # Wrap the whole footprint, including the tails of soft marks.
    u, v = np.arange(-w, w+1), np.arange(-h, h+1)
    ix = np.ix_((v+int(y)) % N, (u+int(x)) % N)
    return ix, (u+int(x)-x).astype('f'), (v+int(y)-y).astype('f')[:, None]


def wiping(a, rng):
    # A moving cloth removes some film and redistributes the rest. Let the
    # contact profile change during the stroke and gradually lose pressure.
    mist = np.maximum(field(rng, 1.0)-.94, 0)
    for i in range(28):
        radius = rng.uniform(178, 685)
        length = min(rng.uniform(69, 184), .49*radius)
        width = rng.uniform(19, 52)
        angle = rng.uniform(-np.pi, np.pi)
        c, s = cos(angle), sin(angle)
        size = int(3*length)
        ix, x, y = patch(*rng.uniform(0, N, 2), size, size)
        t, d = c*x + s*y, c*y - s*x
        along = radius*np.arctan2(t, radius+d)
        across = np.hypot(t, radius+d) - radius
        across += .14*width*np.sin(t/57 + angle) + rng.normal(0, .07)*t
        pressure = np.exp(-.5*((along/length)**2 + (across/width)**2))
        residue = rng.uniform(-.042, .012)
        for depth, span, strength in [(9, 62, .025), (2.1, 33, .017)]:
            # Sample a fresh strip of rag fibres in curved coordinates.
            cloth = rng.standard_normal((176, 40), dtype='f')
            grain = cv2.remap(cloth, along/span+20, across/depth+88,
                              cv2.INTER_CUBIC, borderMode=cv2.BORDER_WRAP)
            residue = residue + strength*grain
        if i % 4 == 0:
            # Small broken beads left on one fold of the cloth.
            band = np.exp(-.5*((across-.36*width)/(.19*width))**2)
            contact = np.clip(.7 + .52*grain, .04, 1.2)
            residue += .32*contact*band*mist[ix]
        a[ix] += pressure*residue


def runoff(a, rng):
    for _ in range(200):
        h = int(rng.uniform(40, 315))
        w = rng.uniform(.7, 3.2)
        ix, x, y = patch(*rng.uniform(0, N, 2), 30, h)
        walk = rng.normal(0, .14, y.shape).cumsum()
        offset = gaussian_filter1d(walk, 3)
        u = (x-offset[:, None])/w
        wet = gaussian_filter1d(rng.standard_normal(2*h+1), 7)
        fade = np.maximum(0, 1-(y/h)**2)**2
        # A clearer path with a little dried residue at just one edge.
        rim = rng.choice([-1, 1])*1.26
        trace = .68*np.exp(-1.9*(u-rim)**2) - np.exp(-.5*u**2)
        a[ix] += rng.uniform(.024, .063)*fade*(.62+2.1*wet[:, None])*trace


def dust(a, rng):
    # Dust grains vary in shape. A few have a second lobe or a soft halo.
    for count, lo, hi, power in [(1800, .62, 2.4, .15), (35, 1, 2.6, .68)]:
        for _ in range(count):
            w = rng.uniform(lo, hi)
            ix, x, y = patch(*rng.uniform(0, N, 2), 15, 15)
            u = (x + y*rng.normal(0, .36))/w
            v = y/(w*rng.uniform(.58, 1.34))
            r2 = u*u + v*v
            grain = .86*np.exp(-.68*r2) + .14*np.exp(-.18*r2)
            if rng.random() < .48:
                grain += .46*np.exp(-((u-1.3)**2 + (v+.83)**2))
            a[ix] += power*rng.uniform(.41, 1.14)*grain


def generate():
    rng = np.random.default_rng(206835)
    film = .032*field(rng, 107, 146) + .024*field(rng, 27, 46)
    exposed = .82 + .58*np.tanh(field(rng, 65, 98))
    film += exposed*(.014*field(rng, 6, 72) + .009*field(rng, 1.5, 31))
    wiping(film, rng)
    runoff(film, rng)
    # Irregular islands of dried mist, with a finer, broken deposit inside.
    flecks = .61*field(rng, 3.6) + .79*field(rng, 1.5)
    film += exposed*(.016*field(rng, 8, 11) + .048*np.maximum(flecks-1.09, 0))
    film += .005*field(rng, .75)
    film = .198 + (film-film.mean())*(.060/film.std())
    dust(film, rng)
    # Put the WebP block boundaries at the tile edges in quiet areas of film.
    film = np.roll(film, (-896, -208), axis=(0, 1))
    pixels = np.rint(255*film).clip(0, 255).astype('uint8')
    Image.fromarray(pixels).save(OUT, method=6, quality=94)
    red = np.asarray(Image.open(OUT).convert('RGB'))[:, :, 0]/255
    print(OUT.name, OUT.stat().st_size, 'bytes')
    print('Raw red mean %.5f, std %.5f' % (red.mean(), red.std()))
    levels = (0, 1, 5, 25, 50, 75, 95, 99, 99.9, 99.99, 100)
    for p, value in zip(levels, np.percentile(red, levels)):
        print('p%g %.5f' % (p, value))


if __name__ == '__main__':
    generate()
