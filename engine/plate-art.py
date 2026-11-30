#!/usr/bin/env python3
"""Draw a deck's plate seed: a topic logo as Game of Life cells.

Shapes are drawn in a 44×44 design space and rasterised onto an N×N cell grid (default 54,
which fits inside the 81-cell round dish). Output is rows of '#' (alive) and '.' (empty);
paste it into the deck's <script type="text/x-plate"> block (see README.md).

    python3 engine/plate-art.py kubernetes          # seed rows
    python3 engine/plate-art.py kubernetes --show   # preview in the terminal
    python3 engine/plate-art.py --list

To add a topic, write a function that draws on `g` with polygon, circle, ring, line and rect
(value=0 cuts a shape out), and register it in ART.
"""
import math
import sys

SPACE = 44
N = 54


class Grid:
    def __init__(self, n=N):
        self.n = n
        self.cells = [[0] * n for _ in range(n)]

    def paint(self, inside, value=1):
        """Sets every cell whose centre, mapped into design space, satisfies inside(x, y)."""
        s = SPACE / self.n
        for y in range(self.n):
            for x in range(self.n):
                if inside((x + 0.5) * s, (y + 0.5) * s):
                    self.cells[y][x] = value

    def polygon(self, pts, value=1):
        def inside(px, py):
            hit = False
            j = len(pts) - 1
            for i, (xi, yi) in enumerate(pts):
                xj, yj = pts[j]
                if (yi > py) != (yj > py) and px < (xj - xi) * (py - yi) / (yj - yi) + xi:
                    hit = not hit
                j = i
            return hit
        self.paint(inside, value)

    def circle(self, cx, cy, r, value=1):
        self.paint(lambda x, y: (x - cx) ** 2 + (y - cy) ** 2 <= r * r, value)

    def ring(self, cx, cy, r_in, r_out, value=1):
        self.paint(lambda x, y: r_in * r_in <= (x - cx) ** 2 + (y - cy) ** 2 <= r_out * r_out, value)

    def line(self, x0, y0, x1, y1, width, value=1):
        dx, dy = x1 - x0, y1 - y0
        length2 = dx * dx + dy * dy

        def inside(px, py):
            t = max(0, min(1, ((px - x0) * dx + (py - y0) * dy) / length2))
            return math.hypot(px - (x0 + t * dx), py - (y0 + t * dy)) <= width / 2
        self.paint(inside, value)

    def rect(self, x0, y0, x1, y1, value=1):
        self.paint(lambda x, y: x0 <= x <= x1 and y0 <= y <= y1, value)

    def ascii(self):
        return "\n".join("".join("#" if v else "." for v in row) for row in self.cells)


def kubernetes(g):
    """The helm wheel cut out of a filled heptagon, vertex up."""
    c, cy = 22, 22.8
    at = lambda r, k: (c + r * math.cos(math.radians(-90 + k * 360 / 7)), cy + r * math.sin(math.radians(-90 + k * 360 / 7)))
    g.polygon([at(21, k) for k in range(7)])
    g.ring(c, cy, 7, 10, 0)
    g.circle(c, cy, 3.6, 0)
    for k in range(7):
        g.line(c, cy, *at(15, k), 3.2, 0)
        g.circle(*at(15.2, k), 2.3, 0)


def terminal(g):
    """A terminal window: frame, title bar with three dots, and a >_ prompt."""
    g.rect(2, 6, 41, 38)
    g.rect(4, 12, 39, 36, 0)
    for x in (6, 10, 14):
        g.rect(x, 8, x + 1.9, 9.9, 0)
    g.line(9, 17, 17, 23, 2.6)
    g.line(17, 23, 9, 29, 2.6)
    g.rect(20, 28, 30, 30.6)


def neovim(g):
    """The Neovim N: two slanted bars joined by a diagonal."""
    g.polygon([(7, 10), (15, 3), (15, 41), (7, 34)])
    g.polygon([(29, 3), (37, 10), (37, 34), (29, 41)])
    g.polygon([(15, 3), (20, 3), (29, 33), (29, 41), (25, 41), (15, 11)])


def euro(g):
    """The euro sign: a C open to the right, crossed by two bars that reach past its left side."""
    cx, cy = 25, 22
    g.ring(cx, cy, 11, 17)
    g.polygon([(cx, cy), (44, cy - 13), (44, cy + 13)], 0)
    g.rect(3, 17, 29, 20.6)
    g.rect(3, 23.4, 27, 27)

ART = {"kubernetes": kubernetes, "terminal": terminal, "neovim": neovim, "euro": euro}

if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    if not args:
        print("\n".join(ART))
        sys.exit(0)
    grid = Grid()
    ART[args[0]](grid)
    out = grid.ascii()
    print(out.replace("#", "██").replace(".", "  ") if "--show" in sys.argv else out)
