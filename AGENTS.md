# Content studio: decks, then everything cut from them

This repo turns one idea into a set of pieces of content. The source is always an HTML slide deck in
the brand's style. Everything else comes from it: a PDF and PowerPoint, a web page, a LinkedIn
carousel, a native video for X and YouTube, and vertical cuts for Instagram and TikTok. The brand is
data (`brands/<id>/brand.json`), so the same engine produces content for any brand.

Read this file first, then `engine/components.md` before writing slides.

## Layout

```
AGENTS.md, README.md        how it works (this file) and the public face
brands/<id>/brand.json      the brand as data: name, URL, colours, fonts, mark, voice
brands/<id>/assets/         logo, mark and favicon SVGs
engine/                     deck-template.html, apply-style.py, plate-art.py, components.md
tools/                      check, export, phone, og, pages, record, publish (Node + Playwright; `npm install` once)
output/<project>/           one folder per piece of work:
  presentation/             index.html + media/ (the deck; this folder is the web page as-is)
  linkedin/                 carousel.html (4:5 pages), post.md, dist/ (PNGs + PDF)
  twitter/                  video walkthrough + post text
  ig-tiktok/                9:16 and 4:5 cuts
  youtube/                  the deck recorded with a voiceover, chapters, Shorts
output/_example/            the empty skeleton, kept with .gitkeep files
output/ai-at-work/          the example project (the only one tracked publicly; see the end)
```

`dist/` folders hold generated files (frames, PDF, PPTX) and are gitignored. Regenerate them with the
tools rather than editing them.

## The brand, as data

A deck's look comes from `brands/<id>/brand.json`. `engine/apply-style.py` writes it into every deck,
between the `brand:start` and `brand:end` comments in the CSS and the `brand:mark` comments in the
chrome. Edit the JSON, never the generated block.

| Field | What it sets |
|---|---|
| `id`, `name`, `short`, `url` | Identity. `url` is where the corner mark links. |
| `mark.svg`, `mark.label`, `mark.show` | The logo and name in the top right of every slide. The SVG may use the classes `g`, `c` and `r`, which are filled with `--rule`, `--ink` and `--stain` so the mark follows the theme. |
| `favicon` | An SVG inlined as the tab icon. |
| `fonts.import`, `fonts.display`, `fonts.body`, `fonts.mono` | A CSS `@import` URL for the web fonts, and the three font stacks. |
| `colors.light`, `colors.dark` | Every colour token, by name without the `--`. The names the template uses are the ones in `brands/move78/brand.json`; a new brand must define all of them. `stain` is the single accent. |
| `decoration` | `life` (Game of Life badges, dish and cultures) or `none`. |
| `voice` | Copy rules every text must follow, in slides, carousels and posts. |

To add a brand, copy `brands/move78/`, change the JSON and the SVGs, then set
`<meta name="deck-brand" content="<id>">` in a deck and run `python3 engine/apply-style.py`. A deck
can hide the corner mark with `<meta name="deck-mark" content="off">`.

## The process

1. **Brief.** Write down the audience, the one idea they leave with, the sections (3 to 7), the
   language, and whether the deck gets **hover definitions** (see below). Raise that last one every
   time: recommend it whenever the deck uses jargon or acronyms the audience may not know. Confirm the
   brief before writing slides.
2. **Deck.** Create `output/<project>/` from `output/_example/`, copy `engine/deck-template.html` to
   `presentation/index.html`, and write the slides with the components in `engine/components.md`.
   Media goes in `presentation/media/`. If the brief says yes to hover definitions, write the
   glossary once the slides are stable (step 2b).
2b. **Glossary (optional).** Terms in slide text get a dotted vermilion underline and a short
   definition on hover, so the reader never leaves the deck to look up TLS or RAG. The engine links the
   terms at runtime; the deck only names its glossary in the `<head>`:
   `<meta name="deck-glossary" content="media/glossary.js">`. That file sets
   `window.DECK_GLOSSARY = [{ id, term, forms, def, deck }]`: `forms` are the exact strings as they
   appear on the slides (forms with two or more capitals match case-sensitively; skip ordinary words
   with another meaning), `def` is one or two plain sentences in the brand voice, and `deck` optionally
   names another deck folder that covers the term (a link in the popover). Keep it in `media/` so
   `publish.mjs` carries it to the website. A series of decks can share one file in a folder beside
   them (`<meta … content="../../<series>-glossary/glossary.js">`), at the cost of publishing it separately. Format and matching
   rules: the "Glossary popovers" row in `engine/components.md`; the public example is
   `output/ai-at-work/presentation/media/glossary.js`.
3. **Check.** `node tools/check.mjs output/<project>/presentation/index.html` must print `ok` at the
   three desktop sizes and on the phone. Then look: open it in both themes (`T`), and read the phone
   version with `node tools/phone.mjs <deck> <dir>`. The check catches overflow, not ugliness.
4. **Export.** `node tools/export.mjs <deck>` writes `presentation/dist/` with one PNG per slide, a PDF
   and an image-only PPTX. Look at a few frames before sending.
5. **Web.** Add the description, canonical and Open Graph tags to the deck's `<head>` (see
   `output/ai-at-work/presentation/index.html`) and render the preview image with
   `node tools/og.mjs <deck>` into `media/og.png`. The `presentation/` folder, without `dist/`, is
   the page: copy it into a website's static folder with
   `node tools/publish.mjs output/<project>/presentation <static dir>/<path> --base /<path>/ --url <canonical>`,
   which leaves out `dist/` and media sources and makes media paths absolute.
   Divider slides need ids (`p1`, `p2`…) so a page around the deck can jump to a section. Re-run the
   copy after every change to the deck; never edit the copy on the site.
6. **Social cuts.** One folder per network, each built from the deck, not written from scratch:
   - **LinkedIn**: a PDF carousel. `linkedin/carousel.html` holds 1080×1350 `.page` sections (one idea
     each, body text at least 34 px, a cover with a hook, a last page with the link), rendered by
     `node tools/pages.mjs output/<project>/linkedin/carousel.html`. About 15 pages. `post.md` holds
     the post text and the document title.
   - **X**: a native 16:9 video of the deck itself, 2 to 4 minutes (non-Premium accounts cap at 2:20),
     one line of text above it. `node tools/record.mjs <deck> --slides 3,4,6 --look clean|sketch` records
     the chosen slides building themselves up: the title written in (typed with a caret, or outlined and
     then inked for `sketch`), boxes drawn as strokes, text and media revealed, while the deck's own
     animations and videos play. A virtual clock makes every frame exact, so the same command gives the
     same video. `clean` is the default look. `--stills 1,2.5` writes PNGs at those seconds to review a slide without rendering.
   - **YouTube**: the same recording at full length, chapters from the section dividers, Shorts from
     the code-made clips.
   - **Instagram and TikTok**: 4:5 carousels and 9:16 reels. Re-lay out the slides; don't letterbox
     16:9.

## Rules for every deck

- **Back after a jump.** Any jump that isn't next or previous (index cards, `<a href="#id">` links,
  the `I` key) goes through `jumpTo()` in the template, so <kbd>B</kbd>, Backspace and the browser's
  back button return to the slide you left. Keep the "B back" hint. Check it after changing navigation.
- **Both themes.** Slide-specific colours must be tokens (`var(--ink)`, `var(--stain-soft)`…) or come
  with a dark variant under `:root[data-theme="dark"]` and the `prefers-color-scheme` query. A fixed
  hex for text, or for anything next to the background, breaks in one of the themes.
- **Fits on one screen.** No slide scrolls on desktop. On phones the deck scrolls by design.
- **Copy.** Follow the brand's `voice`. Describe what agents do in general; name a product (Claude,
  ChatGPT, Gemini…) only as an example or in a comparison, the same way as any other product. Every
  fact has a source you could link. Demo businesses are fictional; no real client data, names or
  screenshots with personal chats.
- **Media.** Images in WebP, videos in H.264 MP4 without audio unless the sound matters. Code-made
  clips keep their source next to them (`media/motion/`), so they can be re-rendered in another
  language or brand.

## Private projects and the public repo

The public repo tracks the engine, the tools, the docs, the example brand, `output/_example/` and one
example project, `output/ai-at-work/`. Every other folder in `output/` is ignored:

```
output/*
!output/_example/
!output/ai-at-work/
```

So your own projects live in `output/` like any other, and the tools work on them, but git never
sees them. Never force-add one (`git add -f`) to the public repo.

## Commands

```bash
cd tools && npm install                                    # once: playwright-core (uses your Chrome)
python3 engine/apply-style.py                              # after changing the template or a brand
node tools/check.mjs output/<p>/presentation/index.html   # overflow at 3 sizes + phone
node tools/phone.mjs output/<p>/presentation/index.html /tmp/phone 3,7,12
node tools/export.mjs output/<p>/presentation/index.html  # PNG frames, PDF, PPTX into dist/
node tools/og.mjs output/<p>/presentation/index.html      # media/og.png for link previews
node tools/pages.mjs output/<p>/linkedin/carousel.html    # carousel PNGs + PDF into dist/
node tools/record.mjs output/<p>/presentation/index.html --slides 1,4,6 --look clean   # video into twitter/dist/
```

PDF needs ImageMagick (`magick`); the PPTX needs `uv` (it runs python-pptx).
