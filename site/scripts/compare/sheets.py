"""The pictures that compare.py leaves for whoever looks: one sheet for the views, and one for the photos. Their words are German, because Daniel reads them."""
from dataclasses import dataclass, field
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

FONT = Path(__file__).resolve().parents[3] / "node_modules/geist/dist/fonts/geist-sans/Geist-Medium.ttf"
WIDE = 1900
INK, PAPER, GRID = "#22262b", "#ffffff", 8
# Told apart by people who don't see all colors, too.
OUT, IN, PAINT, OPEN = (np.array(c, np.float32) for c in ((230, 110, 20), (30, 100, 200), (30, 150, 105), (215, 30, 140)))


def font(size):
    return ImageFont.truetype(str(FONT), size)


def length(meters):
    """A length in the unit that suits it."""
    for unit, one in (("m", 1), ("cm", 0.01), ("mm", 0.001)):
        if abs(meters) >= one or unit == "mm":
            return f"{meters / one:.3g} {unit}".replace(".", ",")


@dataclass
class Cell:
    """A picture on a sheet."""
    picture: Image.Image
    words: str = ""
    meter: float = 0                             # how many of its pixels are a meter, for a line of a round length
    frames: list = field(default_factory=list)   # numbered boxes in its pixels: (words, (left, top, right, bottom))

    def drawn(self, wide):
        by = wide / self.picture.width
        out = self.picture.resize((wide, round(self.picture.height * by)), Image.LANCZOS)
        d = ImageDraw.Draw(out)
        for words, box in self.frames:
            box = [v * by for v in box]
            d.rectangle(box, outline=INK, width=2)
            if words:
                self.say(d, words, (box[0] + 6, box[1] + 4))
        if self.words:
            self.say(d, self.words, (10, 6))
        if self.meter:
            meter = self.meter * by
            step = 10 ** np.floor(np.log10(wide * 0.3 / meter))
            long = max(k * step for k in (1, 2, 5) if k * step * meter <= wide * 0.3)
            d.line((12, out.height - 12, 12 + long * meter, out.height - 12), fill=INK, width=3)
            self.say(d, length(long), (12, out.height - 40))
        return out

    @staticmethod
    def say(d, words, at):
        """Words on paper, so they can be read on anything."""
        left, top, right, bottom = d.textbbox(at, words, font=font(17))
        d.rounded_rectangle((left - 5, top - 4, right + 5, bottom + 4), 4, fill=PAPER)
        d.text(at, words, font=font(17), fill=INK)


def tint(base, where, color, much=1.0):
    """Lays a color over a part of a picture, by how much of it."""
    base[where] += (color - base[where]) * (much[where][:, None] if isinstance(much, np.ndarray) else much)


def heat(shot, change=None, full=0.0):
    """A shot as grey clay, with everything in color that is different from the one before, the stronger the farther it moved. `full` is the move with the full color."""
    base = np.repeat(np.where(shot.mask, shot.clay * np.float32(0.6) + 80, np.float32(246))[..., None], 3, 2)
    if change:
        much = (0.35 + 0.65 * np.abs(change.moved) / max(full, 1e-9)).clip(0, 1)
        tint(base, change.painted, PAINT, 0.75)
        for where, all_new, color in ((change.moved > 0, change.new, OUT), (change.moved < 0, change.gone, IN)):
            tint(base, where, color, much)
            tint(base, all_new, color)
    tint(base, shot.inside, OPEN)
    return Image.fromarray(base.astype(np.uint8))


def beside_photo(photo, theirs, ours, skip):
    """A photo, with what the model has too much of and what it lacks. What doesn't count is darker."""
    base = photo.astype(np.float32) * 0.55 + 100
    base[skip] = base[skip] * 0.5 + 60
    tint(base, ours & ~theirs & ~skip, OUT, 0.8)
    tint(base, theirs & ~ours & ~skip, IN, 0.8)
    return Image.fromarray(base.clip(0, 255).astype(np.uint8))


def around(box, size, least):
    """A cutout around a place, within a picture of that size and in its shape. It is at least `least` high."""
    (x, y, w, h), (W, H), shape = box, size, size[0] / size[1]
    high = min(H, max(h * 1.5, w * 1.5 / shape, least))
    long = high * shape
    left, top = min(max(0, x + w / 2 - long / 2), W - long), min(max(0, y + h / 2 - high / 2), H - high)
    return tuple(round(v) for v in (left, top, left + long, top + high))


def table(rows, foot):
    """Rows of cells, each row as wide as the sheet, with a line that explains the colors. None leaves a cell empty."""
    drawn = [[c.drawn(int((WIDE - GRID * (len(row) - 1)) / len(row))) for c in row if c] for row in rows]
    high = [max(p.height for p in row) for row in drawn]
    out = Image.new("RGB", (WIDE, sum(high) + GRID * len(rows) + 34), PAPER)
    y = 0
    for row, tall in zip(drawn, high):
        x = 0
        for p in row:
            out.paste(p, (x, y))
            x += p.width + GRID
        y += tall + GRID
    d, x = ImageDraw.Draw(out), 8
    for color, words in foot:
        if color is not None:
            d.rectangle((x, y + 6, x + 20, y + 22), fill=tuple(int(v) for v in color))
            x += 28
        d.text((x, y + 3), words, font=font(18), fill=INK)
        x += d.textlength(words, font=font(18)) + 26
    return out
