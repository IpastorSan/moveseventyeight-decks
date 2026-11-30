"""Builds an image-only 16:9 PPTX from frames/NN.jpg: python tools/topptx.py <frames dir> <out.pptx>"""
import glob
import sys

from pptx import Presentation
from pptx.util import Emu

prs = Presentation()
prs.slide_width, prs.slide_height = Emu(12192000), Emu(6858000)
for f in sorted(glob.glob(sys.argv[1] + "/[0-9]*.jpg")):
    s = prs.slides.add_slide(prs.slide_layouts[6])
    s.shapes.add_picture(f, 0, 0, prs.slide_width, prs.slide_height)
prs.save(sys.argv[2])
