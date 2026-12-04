"""Draw the cloud pier backdrop and permanent deck from the arena profile."""

import json
from pathlib import Path
from random import Random
from subprocess import check_output

from PIL import Image, ImageDraw


ROOT = Path(__file__).resolve().parents[1]
arena = json.loads(check_output(
    ["node", "--input-type=module", "-e",
     "import { MAPS } from './engine.mjs'; console.log(JSON.stringify(MAPS.pier))"],
    cwd=ROOT,
))
width, height = 480, 240
rng = Random(5402)
image = Image.new("RGB", (width, height), "#263853")
draw = ImageDraw.Draw(image)

for y, end, color in [
    (25, 55, "#34546b"), (56, 89, "#437585"), (90, 123, "#619792"),
    (124, 155, "#90b1a0"), (156, 191, "#a6beab"), (192, 239, "#c3c7a6"),
]:
    draw.rectangle((0, y, width, end), fill=color)

draw.polygon([(351, 21), (368, 21), (382, 31), (386, 44), (382, 56), (371, 65),
              (352, 64), (341, 56), (337, 44), (341, 31)], fill="#e9b989")
draw.polygon([(352, 25), (368, 24), (379, 33), (382, 44), (378, 54), (369, 61),
              (353, 60), (345, 54), (341, 44), (345, 34)], fill="#f7dc9e")
draw.line((343, 49, 379, 49), fill="#edc598", width=3)

for x, y, span in [(4, 91, 109), (134, 79, 91), (273, 104, 141), (379, 71, 90)]:
    draw.polygon([(x, y), (x+19, y), (x+30, y-5), (x+span-20, y-5),
                  (x+span-12, y), (x+span, y), (x+span, y+4), (x, y+4)],
                 fill="#8da8a0")
for x, y, span in [(0, 146, 125), (91, 168, 178), (264, 144, 144), (390, 165, 110)]:
    draw.polygon([(x, y), (x+17, y), (x+32, y-9), (x+span-34, y-9),
                  (x+span-21, y), (x+span, y), (x+span, y+5), (x, y+5)],
                 fill="#c6c5a7")
    draw.line((x+29, y+9, x+span-8, y+9), fill="#a1b6a3", width=2)

# Distant storehouses and crane silhouettes leave room for the sky trails.
for x, y, scale in [(24, 124, 1), (122, 144, 2), (316, 136, 1), (427, 117, 2)]:
    draw.rectangle((x, y, x+26+scale*5, y+12+scale*3), fill="#617d81")
    draw.polygon([(x-4, y+2), (x+10+scale*2, y-9), (x+31+scale*5, y+2)], fill="#8d8c7f")
    draw.rectangle((x+11, y+5, x+15, y+11), fill="#d1bc93")
    draw.line((x+23, y-7, x+23, y-20), fill="#4d6573", width=2)
    draw.line((x+23, y-20, x+39, y-20, x+39, y-11), fill="#657b82")
    draw.polygon([(x-8, y+15), (x+43+scale*5, y+15), (x+33, y+21), (x+2, y+23)],
                 fill="#718d88")

# Masts suspend the two destructible panels. The panels themselves are drawn by the game.
for panel in arena["panels"]:
    if "seat" in panel:
        continue
    left, top = panel["x"] // 2, panel["y"] // 2
    right, bottom = left + panel["w"] // 2, top + panel["h"] // 2
    center = (left + right) // 2
    draw.line((center, top-34, center, top-12, left, top, right, top, center, top-12),
              fill="#567b83", width=2)
    draw.line((left-3, bottom+3, right+3, bottom+3), fill="#829996")
    draw.line((center-12, 205, center-12, bottom+7), fill="#79958e", width=3)
    draw.line((center+12, 205, center+12, bottom+7), fill="#79958e", width=3)
    draw.line((center-12, 203, center+12, bottom+8), fill="#93a490", width=2)

deck = Image.new("RGB", image.size, "#344b55")
timber = ImageDraw.Draw(deck)
for x in range(0, width, 10):
    color = rng.choice(["#415660", "#3d525b", "#4b5b61", "#364955"])
    timber.rectangle((x, 187, x+8, height), fill=color)
for x in range(0, width, 21):
    timber.line((x, 210, x+11, 235), fill="#5b6261", width=3)
    timber.line((x+5, 211, x+16, 236), fill="#303f4b")
points = [(round(x / 2), round(y / 2)) for x, y in arena["terrain"]]
timber.line([(x,y+13) for x,y in points], fill="#253c48", width=4)
timber.line([(x,y+5) for x,y in points], fill="#a27658", width=7)
timber.line([(x,y+3) for x,y in points], fill="#d6a371", width=4)
timber.line(points, fill="#ffe2ab", width=3)
mask = Image.new("1", image.size)
ImageDraw.Draw(mask).polygon(points + [(width, height), (0, height)], fill=1)
image.paste(deck, mask=mask)

for x, y in [(24, 196), (111, 196), (147, 204), (330, 205), (373, 196), (453, 196)]:
    draw = ImageDraw.Draw(image)
    draw.rectangle((x-3, y-9, x+3, y-1), fill="#5b615e")
    draw.rectangle((x-2, y-10, x+2, y-8), fill="#d8a671")
    draw.point((x-1, y-6), fill="#f4ca79")

image.save(ROOT / "pixel/map/cloud-pier.png", optimize=True)
