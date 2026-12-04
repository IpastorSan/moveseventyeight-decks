# Engine: deck template and components

The engine is one HTML file, `deck-template.html`: the style, the slide engine, the Game of Life engine
and one example of every component. Every deck is a copy of it with its own slides. The brand (colours,
fonts, favicon, corner mark) comes from `brands/<id>/brand.json` and is written into each deck by
`apply-style.py`. The process around it (projects, checks, exports, social formats) is in the root
`AGENTS.md`.

## Files

| Path | What it is |
|---|---|
| `deck-template.html` | The source of truth for style and behaviour. Start every new deck from a copy of it. |
| `apply-style.py` | Copies the template's `<style>`, chrome and `<script>` into every deck and fills in its brand. Run it after changing the template or a `brand.json`: `python3 engine/apply-style.py [deck.html ...]` |
| `plate-art.py` | Draws a topic's logo as Game of Life cells for the opening dish: `python3 engine/plate-art.py <topic> --show` to preview, without `--show` for the seed rows. Add a function per new topic. |

The Move78 brand in `brands/move78/` is the example brand: `brand.json` plus the logo, mark and favicon
SVGs, in the "Flow" look: off-white paper, graphite ink, one vermilion accent, Game of Life motifs.

## Making a new deck

1. Copy `deck-template.html` to `output/<project>/presentation/index.html`. Set `<title>` to
   `Topic: subtitle`; the part before the colon becomes the kicker label on every slide. Pick the brand
   with `<meta name="deck-brand" content="<id>">` (default `move78`). Draw the topic's logo with
   `plate-art.py` and paste the rows into the opening slide's x-plate block.
2. Replace the example slides with content. Don't edit the `<style>` or `<script>` in a deck: change
   the template and run `apply-style.py` so every deck stays the same. Slide-specific CSS goes in a
   `<style data-slide>` inside the slide, before its `h2`, with class names unique to that slide.
3. Run `node tools/check.mjs <deck>`: every slide fits at 1366×768, 1619×740 and 1920×1080, and the
   phone (scroll mode) has nothing wider than the screen. Keep code blocks to about 20 lines and 75
   characters.

## Phones: scroll mode

Below 700 px wide (or 500 px tall) the deck stops being a slideshow and becomes one scrolling page:
every slide shows, animations and videos start as a slide scrolls into view, grids with several columns
drop to one, and the corner mark sits at the top of the page. Nothing to do per deck; check it with
`node tools/phone.mjs <deck> <dir>`, which saves one screenshot per slide at 390 px.

## Markup

| Want | Write |
|---|---|
| Opening slide | `<section class="slide title-slide">` with a `.kicker` span, an `h1` ending in `<span class="dot">.</span>`, one `p`, and a `<script type="text/x-plate" data-chip="PLATE K8S">` block holding the topic's logo as rows of `#` and `.` (up to 54×54, from `plate-art.py`). The script lays it out as a hero with the live dish: the logo holds for 4 s, then grows, and is redrawn every 300 generations. Without the block the dish shows 78. |
| Closing slide | The last slide, also a `.title-slide`. The script turns it into a band (dark in dark mode, tinted paper in light mode) with a gliding culture behind it. |
| Index slide | `<section class="slide toc" id="indice">` with `<a href="#p1" class="card">` cards. Any `<a href="#id">` jumps to the slide with that `id`, so give section dividers ids (`p1`, `p2`…). <kbd>I</kbd> returns to the `.toc` slide; after any jump, <kbd>B</kbd>, Backspace or the browser back button returns to the slide you jumped from; `deck.html#id` opens a slide by id. |
| Product links | `<a class="ext" href="https://…" target="_blank" rel="noopener">Product</a>` inside slide text: inherits the text colour with a dotted underline and opens in a new tab. Link the first mention per slide, not inside `h1`/`h2`/`pre`/`code`. |
| Screenshot | `<figure class="shot"><img src="media/file.webp" alt="…"><figcaption>Claude · <b>Plugins</b></figcaption></figure>`. Media live in `media/` next to the deck. `style="--mh:50vh"` caps the height. Crop out sidebars with personal chats, emails and client names. |
| Before / after | `<div class="ba" style="--ar:4/5">` with a `figure`, `<span class="arrow">→</span>`, `figure`; each figure an `img` or `<video src muted loop playsinline>` plus a `figcaption`. |
| Gallery | `<div class="gallery" style="--cols:4; --ar:1/1">` of `figure`s. Videos restart whenever their slide opens. |
| Section divider | `<section class="slide divider">` with `<span class="num-big">01</span>` and a `<div>` holding the section `h2`, one `p`, and an `ol` of what the section covers. A band that follows the theme (dark, or tinted paper in light mode), huge vermilion numeral, a Life culture behind. Use 3 to 5 per deck. |
| Statement | `<section class="slide statement">` with one `h2` at masthead scale and one `p`. Wrap the key word in `<em>` (dotted vermilion underline) and end on `<span class="dot">.</span>`. One or two per deck, for the idea everything else hangs on. |
| Content slide | `<section class="slide">` starting with an `h2`. The script adds a kicker above it with a live petri badge and `Deck · 03 / 19`. Optional file name chip: `<span class="tag">file.yaml</span>` inside the `h2`. |
| Columns | `.grid.g2`, `.g3`, `.g4` |
| Card | `.card` with an `h3` and `p` or `ul`; `.card.key` for the one thing to remember on a slide (ink border, vermilion offset shadow). Use it once per slide at most. |
| Code | `<pre>` (dark window surface, copy button added). Highlight by hand: `<span class="c">` comment, `<span class="k">` key or keyword, `<span class="s">` string. Escape `<`, `>` and `&` everywhere. |
| Steps | `.flow` with one `<div><div>…</div></div>` per step; numbered 01, 02… (first in vermilion). |
| Table | plain `<table>` with `th` headers; `table.keys` for keymap tables. |
| Status | `<span class="pill bad">` (vermilion fill), `<span class="pill warn">` (dashed placeholder stripe) |
| Keys | `<kbd>Ctrl</kbd>` |
| Diagram | Put it on the bench: `.zone` (graph paper) holding `.box` nodes; `.loop` of `.step` boxes with `.arrow`s. |
| Big figures | `<div class="nums" style="--cols:5">` of `<div class="num"><i>label</i><b>Figure</b><span>one line</span></div>`: big Archivo figures on a 2 px ink rule. The figure can be a word (`Heals`) or a flag (`<b class="mono">-n</b>`). `<i>` is optional. One row per `.nums`; stack two for six items. |
| Annotated command | `<div class="anno">` of `<span class="seg"><b>get</b><i>verb</i></span>`: a command set large, each part on a rule with a one-word mono callout; `.seg.hl` puts the part that matters in vermilion. Keep callouts to a word or two. |
| Visual + text | `<div class="split">`: the visual left (wider), two or three lines or a card right. |
| Cell scene | `<div class="bench scene"><canvas data-scene="reconcile" aria-label="…"></canvas></div>`: an animated diagram in Life cells on the bench, restarting each time the slide opens. A pod is a 2×2 block; newborn cells are vermilion. Built in: `reconcile` (a pod dies, the controller replaces it), `rolling` (v1 → v2, one pod at a time), `service` (traffic to pods matching a label). Add a scene to `SCENES` in the template: `cols`, `rows`, `period` and `still` (the frame shown under reduced motion) in ms, and `draw(g, t)` using `g.pod`, `g.ghost`, `g.cell`, `g.box`, `g.line`, `g.text`. Always write the `aria-label`. |
| Glossary popovers | `<meta name="deck-glossary" content="path/glossary.js">` in the `<head>` opts a deck in. The script sets `window.DECK_GLOSSARY = [{ id, term, forms, def, deck }]`; the engine underlines the first use of each form per slide (not in titles, card `h3`, table heads, code, links or labels) and shows the definition on hover, pinned on click, with a link to the `deck` folder that covers it. Forms with two or more capitals match case-sensitively. Keep a deck's own glossary at `presentation/media/glossary.js` (so `publish.mjs` copies it); a series may share one file. When to add one: `AGENTS.md`, step 2b. |
| Deck-local scenes | A deck can add its own cell scenes without touching the template: put `<script>window.DECK_SCENES = { name: { cols, rows, period, still, draw(g, t) { … } } }</script>` before `<div class="progress">` (that part survives `apply-style.py`). `draw` can use the template's `ramp`, `colors` and the `g` painter. |
| Editor scenes (LazyVim) | `ciw` (a word's cells die and a new word grows in vermilion: operator + text object) and `whichkey` (Space fans out the leader groups, then `g` the git group), in the `scenes: lazyvim` block. For single-key annotated commands (`d i w`) use `<div class="anno keys">` so each callout gets room. |
| Cell scenes: unix | `pipeline` (log lines through `grep ERROR \| sort \| uniq -c`: info and warn drop out, errors group, then collapse into counts) and `signals` (SIGTERM cleans up its temp file and lock before exiting; SIGKILL leaves both behind). Code in the template's `/* ---- scenes: unix ---- */` block. |
| Cell scenes: autónomo | `factura` (1.000 base + IVA − retención: where each part goes), `iva` (a quarter of IVA charged and paid, netted on day 20), `year` (the tax year with each deadline lighting up), `casa` (home-office share of the bills: 15% of the flat × 30%), `irpf` (state + Madrid 2026 brackets on a 50.000 € base; vermilion is the tax). Code in the `/* ---- scenes: autonomo ---- */` block. The figures are 2026 rules: update them with the deck. |

## Rules from the brand

- One accent. Vermilion marks emphasis only: the headline period, kickers, newborn Life cells, the
  key card, the first step, failure pills. Everything else is ink and grey.
- Display type is Archivo pushed wide (`wdth` 108 to 125) and tight; body is Atkinson Hyperlegible
  Next; every label (kickers, chips, table heads, HUD) is IBM Plex Mono, uppercase and letter-spaced.
- Square corners: 2 px (3 px on code windows). Only dishes and badges are round.
- Game of Life is the only decoration. No icons, emoji, gradients or stock illustrations. A topic's
  logo appears only as the opening plate's seed, drawn in cells, never as an image. Don't draw the Go
  stones or the old blue.
- Copy follows brand.md's house rules: no em dashes, no exclamation points, no hype words, the first
  sentence carries a fact.
