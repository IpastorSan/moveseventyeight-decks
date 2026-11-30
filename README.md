# moveseventyeight-decks

Write a slide deck once, as a single HTML file in your brand, and cut it into everything else: a PDF
and PowerPoint, a web page that works on phones, a LinkedIn carousel, and a video for X and YouTube where
every slide builds itself up. Built to be driven by a coding agent: the process is written down in
[`AGENTS.md`](AGENTS.md), and every step has a command that checks the result.

![The example deck's cover](docs/cover.png)

## The example: "What AI can do for your team"

An 88-slide deck on what an AI agent is, what it can touch, what it costs, and how a team uses it for
documents, images, video and ads. It lives in [`output/ai-at-work/`](output/ai-at-work/).

![Eight slides from the example deck](docs/slides.jpg)

On a phone the same file becomes one scrolling page, and animations and videos start as each slide
scrolls into view.

![The deck on a phone](docs/phone.jpg)

Its LinkedIn cut is a 13-page 4:5 carousel built from the first two sections.

![The first four carousel pages](docs/linkedin.jpg)

For X and YouTube, `tools/record.mjs` turns chosen slides into an MP4 where each slide builds itself up:
the title types in, boxes are drawn, text and media are revealed, and the deck's own animations play.

## How it works

- **The brand is data.** `brands/<id>/brand.json` holds the colours (light and dark), fonts, logo,
  favicon and voice rules. `engine/apply-style.py` writes them into every deck. Change the JSON and
  every deck follows.
- **One engine.** `engine/deck-template.html` is the style, the slide engine and an example of every
  component: cards, steps, tables, before/after media, galleries, annotated commands, animated
  diagrams. Each deck is a copy with its own slides, still one self-contained HTML file.
- **One folder per project.** `output/<project>/` holds `presentation/` (the deck and its media,
  ready to serve as a web page) and one folder per network: `linkedin/`, `twitter/`, `ig-tiktok/`,
  `youtube/`. Start from `output/_example/`.
- **Checked by machine, then by eye.** `tools/check.mjs` fails if any slide overflows at three screen
  sizes or anything is wider than a phone. The other tools render what you need to look at.

## Quick start

```bash
cd tools && npm install && cd ..        # playwright-core; it uses your installed Chrome
mkdir -p output/my-deck && cp -r output/_example/* output/my-deck/
cp engine/deck-template.html output/my-deck/presentation/index.html
# write the slides (see engine/components.md), then:
python3 engine/apply-style.py
node tools/check.mjs output/my-deck/presentation/index.html
node tools/export.mjs output/my-deck/presentation/index.html   # PNGs, PDF, PPTX in dist/
node tools/record.mjs output/my-deck/presentation/index.html --slides 1,3,4   # a video
```

Keys in a deck: arrows or space to move, `B` back after a jump, `I` index, `T` light/dark, `F`
fullscreen. On touch screens, swipe.

## Make it yours

Copy `brands/move78/` to `brands/<you>/`, change `brand.json` (colours for light and dark, fonts, name,
URL, voice rules) and the SVGs, and point a deck at it with `<meta name="deck-brand" content="<you>">`.
Set `"decoration": "none"` if you don't want the Game of Life motifs. Your projects in `output/` are
gitignored, so they stay private unless you choose otherwise.

## Requirements

Node 18+, Google Chrome (or `npx playwright-core install chromium`), Python 3, ImageMagick for PDFs and
`uv` for the PowerPoint export.

## License

MIT for the engine, tools, template and docs (see [`LICENSE`](LICENSE)). The Move78 name, logo and
look in `brands/move78/`, and the example deck's content, are there as an example: use them to learn
from, not as your own identity.
