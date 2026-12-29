# Word for Word — design principles

How the Word for Word website is meant to look and behave, and the rules that keep it that way.
Read this before changing the site's layout, styles or code. If you use an AI coding assistant, point it at this file too.

For everyday content updates (articles, the announcement pop-up), use the editor at
[pennwordforword.org/admin](https://pennwordforword.org/admin). See the [README](../README.md).

---

## 1. Who the site is for

| | |
|---|---|
| **Readers** | People reading the club's publications: essays, interviews, narratives, outreach. |
| **Future members & contributors** | People deciding whether to join, submit or get involved. |
| **Partners** | Organizations featured or collaborating with the club. |
| **Editors** | Club members update content through `/admin`. Content belongs in `content/`, not hard-coded into pages, so non-coders can keep editing it. |

## 2. The signature motif: the square grid

The site's look is built from rows of tiles. **Every tile is a true 1:1 square** (or exactly the multiple of squares it spans).

- **Never stretch or resize tiles** (aspect-ratio, height, width) to fix a layout bug. That breaks the motif.
- The grid's own `aspect-ratio` (columns : rows, set with `.square-grid--rows-N`) plus `grid-auto-rows: 1fr` is what keeps rows square.
  When a grid's row count changes, update its `--rows-N` modifier to match.
- If text doesn't fit in a tile, fix the composition instead. For example, give the text tile more rows, move which tile sits where,
  shorten the copy, or widen the tile's span. These change the look, so check with the web/design lead first.

**Padding rule:** when a tile's padding is uneven, **side (left/right) padding is always bigger than top/bottom**.
To save height, reduce top/bottom first. Shrinking the sides makes lines wrap more, which costs height anyway.

## 3. Palette & type

| Token | Value | Use |
|---|---|---|
| `--color-dark` | `#60362A` | backdrop, footer, deep text |
| `--color-red` | `#B93E2D` | brand accent tile |
| `--color-tan` | `#F1D7BC` | warm cream tile |
| `--color-cream` | `#F9F5EC` | lightest tile / page background |
| `--color-grey` | `#9A9EAA` | muted blue-grey tile |

| Role | Font |
|---|---|
| Display / titles | Instrument Serif (`--font-display`) |
| Body | Newsreader (`--font-body`) |
| Script accents | Dynalight (hero title words, scrolling banners, the homepage "Designer" role tile) |

Use the color and font variables rather than typing new hex codes or font names.

## 4. Visual rules

- **No drop shadows.** They read as cheap and muddy against this flat, tiled look. To separate things, use a thin hairline ring
  (`box-shadow: 0 0 0 0.5px rgba(0,0,0,.12)`) or a change of tone.
- **Never stretch art or photos** to fill space. Show more of the image, or rethink the layout.
- **Rotations from Figma:** Figma's rotation numbers are the **opposite sign** of CSS `rotate()`. A Figma `5°` is CSS `rotate(-5deg)`.
- **Phones:** nothing may stick out past the screen edge or let the page slide sideways. Check pages at 320px, 360px and 390px wide.

## 5. Credits

Credits on the site are public, so they must be exact.
- An article's illustrator is the name on that article's own **"art by NAME"** line in the volume PDF.
- If there's no such line, ask the editor. Never guess from who sent the file.

## 6. Code guardrails

- **Cache-busting:** pages load `css/style.css?v=N` and `js/main.js?v=N`. After editing either file, raise N in `index.html`,
  `about/index.html` and `get-involved/index.html`. Then run `python3 scripts/build_articles.py`, which copies the numbers into the generated pages.
  Otherwise returning visitors keep seeing the old cached version. Hard-refresh (Cmd+Shift+R) when checking a change.
- **Generated pages** (`articles/`, `publications/`, `essays/`, `interviews/`, `narratives/`, `outreach/`, `volumes/`) are rebuilt
  automatically on every push. Edit `templates/` and `content/`, never the generated output.
- **Local preview:** `python3 scripts/dev_server.py` (port 5511, with browser caching turned off).
- **Publishing:** pushing to `main` publishes the live site within a few minutes.
- **Temporarily hidden:** on the Publications page, the Spotlight section, quote block and partner logos are hidden
  (`templates/publications.html`, marked `TEMPORARY`). Un-hide them once Spotlight has real content.
- **Favicon:** the page HTML lists only the logo (`favicon.ico` and `assets/images/favicon-logo-192.png`), so search
  results show the logo. `initAnimatedFavicon()` in `main.js` switches the browser tab to the animated red asterisk for
  visitors. Don't add the asterisk back as an HTML `<link rel="icon">`: Google chose it over the logo for months.
- **Don't reset `transform` wholesale.** Many elements need a transform to look right: the carousel's diamond buttons are
  squares turned 45°, and the progress diamonds are centred with `translateX(-50%)`. When switching off a slide-in
  animation, reset `transform` only on the classes that actually slide.
- **Nothing may stick out past the screen edge, not even invisible layers.** Phones widen the whole page to fit anything
  that overflows (even with `overflow-x: clip` on `html`), and visitors can then drag the page sideways. This includes
  spinning or masked decorations whose hidden corners extend past the edge: clip them with `overflow: clip` on their
  own box.
- **Hero title cursive words are live text, not images.** "for", "Us", "Our" and "Get" use Dynalight (free, Open Font
  License) so they come in letter by letter. Their size and spot are ratios of the serif word's size taken from her Figma
  frames (`data-script-dx` / `data-script-top` on `.hero__wordmark-for-wrap`, placed by `positionHeroWordmarkFor()`).
  To move one, change those numbers, not a fixed px nudge. The cream outline is a separate copy of the letters behind
  the red ones; keep both copies' letters and delays identical.
- **The footer sits beneath the page on desktop.** The page slides up off it, and the cream frame's bottom edge rides
  up with the page (`initFooterUnderlay()` + "Footer underlay" in style.css). It only switches on when the whole footer
  fits under the nav; phones and short windows keep the footer in the normal flow. The page's length is unchanged, so
  don't add extra bottom spacing to "make room" for the footer.
