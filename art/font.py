"""Makes site/fonts/stitch.woff2: each dot of a letter is a cross-stitch. Run: python3 art/font.py (needs fonttools and brotli)"""
from pathlib import Path

from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

# One row of a letter per number, from the top. The first number counts the rows below the line.
LETTERS = {
    "a": "0 ..... ..... .###. ....# .#### #...# .####", "b": "0 #.... #.... ####. #...# #...# #...# ####.", "c": "0 .... .... .### #... #... #... .###",
    "d": "0 ....# ....# .#### #...# #...# #...# .####", "e": "0 ..... ..... .###. #...# ##### #.... .####", "f": "0 ..## .#.. #### .#.. .#.. .#.. .#..",
    "g": "2 ..... ..... .#### #...# #...# #...# .#### ....# .###.", "h": "0 #.... #.... ####. #...# #...# #...# #...#", "i": "0 # . # # # # #", "j": "2 ..# ... ..# ..# ..# ..# ..# ..# ##.",
    "k": "0 #... #... #..# #.#. ##.. #.#. #..#", "l": "0 # # # # # # #", "m": "0 ....... ....... ######. #..#..# #..#..# #..#..# #..#..#", "n": "0 ..... ..... ####. #...# #...# #...# #...#",
    "o": "0 ..... ..... .###. #...# #...# #...# .###.", "p": "2 ..... ..... ####. #...# #...# #...# ####. #.... #....", "q": "2 ..... ..... .#### #...# #...# #...# .#### ....# ....#", "r": "0 .... .... #.## ##.. #... #... #...",
    "s": "0 ..... ..... .#### #.... .###. ....# ####.", "t": "0 .#.. .#.. #### .#.. .#.. .#.. ..##", "u": "0 ..... ..... #...# #...# #...# #...# .####", "v": "0 ..... ..... #...# #...# #...# .#.#. ..#..",
    "w": "0 ....... ....... #..#..# #..#..# #..#..# #..#..# .##.##.", "x": "0 ..... ..... #...# .#.#. ..#.. .#.#. #...#", "y": "2 ..... ..... #...# #...# #...# #...# .#### ....# .###.", "z": "0 ..... ..... ##### ...#. ..#.. .#... #####",
    "B": "0 ####. #...# #...# ####. #...# #...# ####.", "H": "0 #...# #...# #...# ##### #...# #...# #...#",
    "0": "0 .###. #...# #...# #...# #...# #...# .###.", "1": "0 ..#.. .##.. ..#.. ..#.. ..#.. ..#.. .###.", "2": "0 .###. #...# ....# ...#. ..#.. .#... #####", "3": "0 ####. ....# ....# .###. ....# ....# ####.", "4": "0 ...#. ..##. .#.#. #..#. ##### ...#. ...#.",
    "5": "0 ##### #.... ####. ....# ....# #...# .###.", "6": "0 .###. #.... #.... ####. #...# #...# .###.", "7": "0 ##### ....# ...#. ..#.. .#... .#... .#...", "8": "0 .###. #...# #...# .###. #...# #...# .###.", "9": "0 .###. #...# #...# .#### ....# ....# .###.",
    "-": "0 ... ... ... ### ... ... ...", "■": "0 #",
}
CELL = 100

pen = TTGlyphPen(None)
for x0, y0, x1, y1 in ((12, 12, 88, 88), (12, 88, 88, 12)):
    side = 14 if y1 > y0 else -14
    corners = [(x0 - 14, y0 + side), (x1 - 14, y1 + side), (x1 + 14, y1 - side), (x0 + 14, y0 - side)]
    if y1 < y0:
        corners.reverse()
    pen.moveTo(corners[0])
    for corner in corners[1:]:
        pen.lineTo(corner)
    pen.closePath()
glyphs = {".notdef": TTGlyphPen(None).glyph(), "space": TTGlyphPen(None).glyph(), "cross": pen.glyph()}
widths = {".notdef": (400, 0), "space": (300, 0), "cross": (CELL, 0)}
names = {ord(" "): "space", ord("■"): "cross"}
for letter, rows in LETTERS.items():
    if letter == "■":
        continue
    below, *rows = rows.split()
    pen = TTGlyphPen(glyphs)
    for r, row in enumerate(rows):
        for c, dot in enumerate(row):
            if dot == "#":
                pen.addComponent("cross", (1, 0, 0, 1, c * CELL, (len(rows) - 1 - int(below) - r) * CELL))
    names[ord(letter)] = name = f"u{ord(letter):04x}"
    glyphs[name] = pen.glyph()
    widths[name] = ((len(rows[0]) + 1) * CELL, 0)

font = FontBuilder(900, isTTF=True)
font.setupGlyphOrder(list(glyphs))
font.setupCharacterMap(names)
font.setupGlyf(glyphs)
font.setupHorizontalMetrics({name: (width, font.font["glyf"][name].xMin if hasattr(font.font["glyf"][name], "xMin") else 0) for name, (width, _) in widths.items()})
font.setupHorizontalHeader(ascent=700, descent=-200)
font.setupNameTable({"familyName": "Stitch", "styleName": "Regular"})
font.setupOS2(sTypoAscender=700, sTypoDescender=-200, usWinAscent=700, usWinDescent=200)
font.setupPost()
font.font.flavor = "woff2"
font.save(Path(__file__).resolve().parents[1] / "site/fonts/stitch.woff2")
