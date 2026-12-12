# Cuts original.webp into transparent layers.  pip install pillow numpy scipy ; python make_layers.py
from PIL import Image, ImageDraw, ImageFilter
import numpy as np, os
from scipy import ndimage
os.chdir(os.path.dirname(os.path.abspath(__file__)))
im = Image.open('original.webp').convert('RGB'); a = np.array(im); S = im.size
BOX = (230, 620, 1316, 1320)          # part of the artwork that is kept

# background = light pixels connected to the border (removes white + sticker rim)
lab, _ = ndimage.label(a.min(axis=2) > 190)
edge = np.unique(np.r_[lab[0], lab[-1], lab[:, 0], lab[:, -1]]); bg = np.isin(lab, edge[edge > 0])
solid = ~bg
solid[:636, :] = False                # the thread is redrawn in code

def mask(shape, pts):
    m = Image.new('L', S, 0); d = ImageDraw.Draw(m)
    getattr(d, shape)(pts, fill=255); return np.array(m) > 0
def mirror(p): return [(1543 - x, y) for x, y in p]

body = mask('ellipse', [460, 628, 1084, 1154])
front = {
 'front': [(505,1035),(550,1045),(577,1085),(560,1125),(515,1185),(505,1265),(455,1318),(400,1315),(360,1250),(362,1195),(395,1120),(450,1055)],
 'foot':  [(588,1125),(598,1085),(640,1062),(682,1078),(700,1135),(724,1195),(705,1234),(665,1242),(618,1212),(590,1170)],
}
back = {
 'leg1': [(290,730),(540,730),(540,858),(430,855),(350,850),(290,840)],
 'leg2': [(220,840),(350,850),(430,855),(540,858),(540,975),(430,965),(350,990),(220,1000)],
 'leg3': [(220,1000),(350,990),(430,965),(540,975),(540,1040),(450,1055),(395,1120),(362,1195),(300,1210),(220,1200)],
}
def save(name, m, rgb=a):
    al = Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(.8))
    out = Image.fromarray(rgb).convert('RGBA'); out.putalpha(al)
    out.crop(BOX).save(f'layers/{name}.png', optimize=True)

taken = np.zeros(solid.shape, bool)
for side, fx in (('L', lambda p: p), ('R', mirror)):
    for n, p in front.items():
        m = mask('polygon', fx(p)) & solid; taken |= m; save(n + side, m)
    for n, p in back.items():
        # legs keep a little root hidden under the body so no gap shows when they wiggle
        m = ndimage.binary_dilation(mask('polygon', fx(p)), iterations=3) & solid & ~mask('ellipse', [480, 648, 1064, 1134]); save(n + side, m)

# body: paint over the front legs so nothing is duplicated when they move
b = a.copy(); b[taken & body] = (28, 28, 28)
bi = Image.fromarray(b); d = ImageDraw.Draw(bi); d.arc([464, 632, 1080, 1150], 35, 145, fill=(0, 0, 0), width=11)
save('body', body & solid, np.array(bi))

for side, (cx, cy) in (('L', (632, 887)), ('R', (911, 887))):
    save('pupil' + side, mask('ellipse', [cx-87, cy-87, cx+87, cy+87]))
