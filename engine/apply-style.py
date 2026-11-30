#!/usr/bin/env python3
"""Sync decks with engine/deck-template.html and their brand.

For each deck it replaces the favicon, the <style> block and everything from the progress bar to
</html> (chrome + script) with the template's, then fills in the brand: colour tokens, fonts and
favicon from brands/<id>/brand.json, and the corner mark. Slide content is left alone.

A deck picks its brand with <meta name="deck-brand" content="move78"> (default: move78) and can hide
the corner mark with <meta name="deck-mark" content="off">.

    python3 engine/apply-style.py                                   # template + every deck in output/
    python3 engine/apply-style.py output/ai-at-work/presentation/index.html
"""
import json
import re
import sys
from pathlib import Path
from urllib.parse import quote

ENGINE = Path(__file__).resolve().parent
ROOT = ENGINE.parent
TEMPLATE = ENGINE / "deck-template.html"
DEFAULT_BRAND = "move78"

STYLE = re.compile(r"<style>.*?</style>", re.S)
TAIL = re.compile(r'<div class="progress".*</html>\s*', re.S)
WHEEL = re.compile(r'\s*<svg class="wheel".*?</svg>', re.S)
ICON = re.compile(r"(?:<!-- [^\n]*(?:logo|favicon)[^\n]*-->\n)?<link rel=\"icon\"[^>]*>\n?")
BRAND_CSS = re.compile(r"  /\* brand:start.*?/\* brand:end \*/", re.S)
MARK = re.compile(r"<!-- brand:mark -->.*?<!-- /brand:mark -->", re.S)


def meta(html, name, default):
    m = re.search(rf'<meta name="{name}" content="([^"]*)"', html)
    return m.group(1) if m else default


def load_brand(brand_id):
    folder = ROOT / "brands" / brand_id
    brand = json.loads((folder / "brand.json").read_text())
    brand["_dir"] = folder
    return brand


def tokens(d, indent):
    pairs = [f"--{k}: {v};" for k, v in d.items()]
    return "\n".join(indent + " ".join(pairs[i:i + 5]) for i in range(0, len(pairs), 5))


def brand_css(b):
    f = b["fonts"]
    light, dark = b["colors"]["light"], b["colors"]["dark"]
    css = [
        f"  /* brand:start (generated from brands/{b['id']}/brand.json by engine/apply-style.py; edit the JSON, not this) */",
        f'  @import url("{f["import"]}");' if f.get("import") else "",
        "",
        "  :root {",
        tokens(light, "    "),
        f'    --f-display: {f["display"]};\n    --f-body: {f["body"]};\n    --f-mono: {f["mono"]};',
        "    color-scheme: light;",
        "  }",
        "  @media (prefers-color-scheme: dark) {",
        '    :root:not([data-theme="light"]) {',
        tokens(dark, "      "),
        "      color-scheme: dark;",
        "    }",
        "  }",
        '  :root[data-theme="dark"] {',
        tokens(dark, "    "),
        "    color-scheme: dark;",
        "  }",
    ]
    if b.get("decoration", "life") == "none":
        css += [
            "  /* decoration: none (no Game of Life badges, dish or cultures) */",
            "  .kicker canvas, .band > canvas.culture, .title-slide .bench { display: none !important; }",
            "  .title-slide .hero { grid-template-columns: 1fr; }",
        ]
    css.append("  /* brand:end */")
    return "\n".join(css)


def favicon(b):
    svg = (b["_dir"] / b["favicon"]).read_text().strip()
    return (f'<!-- brand favicon: brands/{b["id"]}/{b["favicon"]} -->\n'
            f'<link rel="icon" type="image/svg+xml" href="data:image/svg+xml,{quote(svg, safe=" =:/;,")}">\n')


def mark(b, show):
    m = b.get("mark") or {}
    if not show or not m.get("show", True):
        return "<!-- brand:mark --><!-- /brand:mark -->"
    svg = (b["_dir"] / m["svg"]).read_text().strip()
    label = m.get("label", b["name"])
    href = f' href="{b["url"]}" target="_blank" rel="noopener"' if b.get("url") else ""
    return f'<!-- brand:mark --><a class="brand"{href} aria-label="{label}">{svg}<span>{label}</span></a><!-- /brand:mark -->'


def build(html, template):
    bid = meta(html, "deck-brand", DEFAULT_BRAND)
    show = meta(html, "deck-mark", "on") != "off"
    b = load_brand(bid)
    style = BRAND_CSS.sub(lambda _: brand_css(b), STYLE.search(template).group(0), count=1)
    tail = MARK.sub(lambda _: mark(b, show), TAIL.search(template).group(0), count=1)
    html = ICON.sub("", html)
    html = STYLE.sub(lambda _: favicon(b) + style, html, count=1)
    html = TAIL.sub(lambda _: tail, html, count=1)
    return WHEEL.sub("", html), bid


template = TEMPLATE.read_text()
# The template itself carries the default brand, so it renders on its own.
template, _ = build(template, template)
TEMPLATE.write_text(template)

decks = [Path(a).resolve() for a in sys.argv[1:]] or sorted(ROOT.glob("output/*/presentation/index.html"))
for deck in decks:
    html = deck.read_text()
    if not STYLE.search(html) or not TAIL.search(html):
        print(f"skip {deck.relative_to(ROOT)}: no <style> or progress/script tail")
        continue
    html, bid = build(html, template)
    deck.write_text(html)
    print(f"styled {deck.relative_to(ROOT)} ({bid})")
