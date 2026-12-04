"""Draw the authored Hẻm Cánh Diều pixel backdrop and collision contour."""

import json
from pathlib import Path
from random import Random
from subprocess import check_output

from PIL import Image, ImageDraw


ROOT = Path(__file__).resolve().parents[1]
terrain = json.loads(check_output(
    ["node", "--input-type=module", "-e",
     "import { MAPS } from './engine.mjs'; console.log(JSON.stringify(MAPS.ravine.terrain))"],
    cwd=ROOT,
))
width, height = 480, 240
rng = Random(718)
image = Image.new("RGB", (width, height), "#242b50")
draw = ImageDraw.Draw(image)

# Sky with a hard-edged moon and quiet, distant architecture.
for top, bottom, color in [
    (18, 49, "#354166"), (50, 78, "#4c527a"), (79, 110, "#656488"),
    (111, 143, "#81738d"), (144, 179, "#9a7f92"), (180, 239, "#b79493"),
]:
    draw.rectangle((0, top, width, bottom), fill=color)
draw.polygon([(318, 34), (332, 29), (346, 34), (353, 43), (353, 58), (345, 67),
              (333, 71), (319, 67), (311, 58), (311, 43)], fill="#b98783")
draw.polygon([(320, 36), (332, 32), (344, 36), (350, 44), (350, 57), (343, 65),
              (333, 68), (321, 65), (314, 57), (314, 44)], fill="#f7d394")
draw.rectangle((316, 53, 350, 55), fill="#efc48a")
for x, y in [(28, 37), (76, 25), (114, 48), (183, 28), (221, 57), (272, 32), (392, 35), (459, 24)]:
    draw.rectangle((x, y, x+2, y+1), fill="#a6a3a7")
for x, y, length in [(12, 77, 50), (102, 93, 62), (205, 73, 36), (288, 90, 85), (402, 67, 54)]:
    draw.line((x, y, x+length, y), fill="#a19aae")
    draw.line((x+10, y+3, x+length+11, y+3), fill="#898ba5", width=2)

draw.polygon([(0, 143), (40, 115), (92, 125), (137, 108), (186, 139), (226, 127),
              (280, 150), (328, 121), (384, 130), (430, 112), (479, 135),
              (479, 239), (0, 239)], fill="#6d6282")
draw.polygon([(0, 157), (42, 139), (86, 150), (119, 142), (167, 161), (217, 142),
              (264, 168), (315, 145), (369, 162), (409, 143), (479, 156),
              (479, 239), (0, 239)], fill="#8a728b")
for x, y, span in [(19, 125, 36), (120, 140, 42), (181, 157, 36), (231, 143, 40),
                   (292, 167, 44), (400, 128, 46), (448, 149, 31)]:
    draw.polygon([(x, y+11), (x+span, y+11), (x+span-6, y+16), (x+13, y+19)],
                 fill="#615a79")
    for offset in (6, 19):
        draw.rectangle((x+offset, y+2, x+offset+8, y+11), fill="#716887")
        draw.polygon([(x+offset-3, y+4), (x+offset+4, y-1), (x+offset+11, y+4)],
                     fill="#b28891")
        draw.point((x+offset+4, y+7), fill="#e3b995")

for x, y, color in [(70, 73, "#eca680"), (204, 57, "#a6d6bf"), (412, 87, "#e8c782")]:
    draw.line((x, y+11, x-5, y+22, x-2, y+30, x-8, y+38), fill="#4b486e")
    draw.polygon([(x, y-8), (x+10, y), (x, y+12), (x-10, y)], fill="#473c60")
    draw.polygon([(x, y-6), (x+8, y), (x, y+9), (x-8, y)], fill=color)
    draw.line((x, y-6, x, y+9), fill="#5e5071")
    draw.line((x-6, y, x+6, y), fill="#ffe2aa")
    draw.point((x-6, y+25), fill=color)

# The silhouettes share their exact contour with the ballistics.
points = [(round(x / 2), round(y / 2)) for x, y in terrain]
mask = Image.new("1", image.size)
ImageDraw.Draw(mask).polygon(points + [(width, height), (0, height)], fill=1)
cliff = Image.new("RGB", image.size, "#332c49")
rock = ImageDraw.Draw(cliff)
for x in range(0, width, 13):
    tilt = rng.randrange(5, 15)
    rock.polygon([(x, 155), (x+5, 159), (x+tilt, height), (x+tilt-6, height)],
                 fill=rng.choice(["#403551", "#493b58", "#55435a"]))
for _ in range(310):
    x, y = rng.randrange(width), rng.randrange(165, height)
    rock.line((x, y, x+rng.randrange(2, 10), y),
              fill=rng.choice(["#6c4a60", "#47334e", "#855767", "#302840"]))
rock.line([(x, y+5) for x, y in points], fill="#b87063", width=5, joint="curve")
rock.line([(x, y+2) for x, y in points], fill="#cf8d67", width=4, joint="curve")
rock.line(points, fill="#ffca8c", width=3, joint="curve")
for x in range(4, width - 4, 6):
    for (a, first), (b, last) in zip(points, points[1:]):
        if a <= x <= b:
            y = round(first + (last - first) * (x - a) / (b - a))
            rock.line((x, y+3, x+2, y+3), fill="#5f4658")
            break
image.paste(cliff, mask=mask)
draw = ImageDraw.Draw(image)
for x, y, facing, color in [(32, 161, 1, "#74bda9"), (448, 161, -1, "#d5a3cf"),
                            (156, 186, 1, "#c99185"), (323, 186, -1, "#83b8bb")]:
    draw.line((x, y, x, y-12), fill="#694f69", width=2)
    draw.polygon([(x, y-12), (x+facing*13, y-10), (x+facing*8, y-6), (x, y-7)], fill=color)
    draw.point((x, y-13), fill="#ffcc8e")

image.save(ROOT / "pixel/map/kite-ravine.png", optimize=True)
