#!/usr/bin/env python3
"""Builds article pages + the publications listing from content/articles/*.md.

Deliberately dependency-free (Python 3 standard library only) — no `pip
install` step, no requirements.txt, nothing for a future non-technical
maintainer to have to keep working. Frontmatter and markdown are both a
small, HAND-WRITTEN subset (flat key: value pairs; paragraphs, **bold**,
*italic*, [links](url), and > blockquotes) rather than real YAML/Markdown
parsers, since this only ever needs to read files THIS script also defines
the shape of.

Run from the repo root:
    python3 scripts/build_articles.py
"""

import html
import json
import os
import re
import sys
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CONTENT_DIR = ROOT / "content" / "articles"
OUTPUT_DIR = ROOT / "articles"
TEMPLATES_DIR = ROOT / "templates"

# The only categories this system manages — "Editions" (whole issues) is a
# separate, already-existing, hand-maintained concept (see index.html's own
# #publications section) and deliberately out of scope here.
CATEGORIES = ["interviews", "essays", "narratives", "outreach"]

REQUIRED_FIELDS = ["title", "category", "author", "designer", "illustration"]


class ContentError(Exception):
    """Raised for a problem in a specific content file — caught at the top
    level so the error message names the file, instead of a raw traceback."""


def read_current_asset_versions():
    """Reads the ?v=N cache-busting numbers straight out of index.html, so
    every generated page always matches whatever index.html is currently
    on — one source of truth, nothing to remember to keep in sync by hand."""
    index_html = (ROOT / "index.html").read_text(encoding="utf-8")
    css_match = re.search(r"css/style\.css\?v=(\d+)", index_html)
    js_match = re.search(r"js/main\.js\?v=(\d+)", index_html)
    if not css_match or not js_match:
        raise ContentError("Couldn't find css/style.css?v= or js/main.js?v= in index.html")
    return css_match.group(1), js_match.group(1)


def parse_frontmatter(text, filename):
    """Splits a content file into its frontmatter dict and markdown body.

    Frontmatter format is intentionally flat (no nested YAML) — just
    `---`, then one `key: value` per line, then closing `---`:

        ---
        title: My Article
        category: essays
        ---
        Body text goes here.

    The one structure this understands beyond a flat scalar is a YAML
    block sequence — what Decap's "list" widget (e.g. Works Cited) always
    writes: a `key:` line with nothing after the colon, followed by one
    "  - item" line per entry. That becomes a Python list; everything
    else stays a plain string.
    """
    if not text.startswith("---"):
        raise ContentError(f"{filename}: must start with a --- frontmatter block")
    parts = text.split("---", 2)
    if len(parts) < 3:
        raise ContentError(f"{filename}: frontmatter block isn't closed with a second ---")
    _, frontmatter_block, body = parts

    def unquote(value):
        # A value containing ": " (e.g. a title with a subtitle, "X: Y")
        # isn't valid UNQUOTED YAML — Decap CMS (a real YAML parser) will
        # wrap it in "..." when it writes the file, same as any contributor
        # typing it straight into the CMS form would need to. This parser
        # never needed that quoting itself (values are read as plain
        # text), but it still has to accept and strip it now that real
        # submissions arrive quoted — otherwise the literal quote marks
        # would render straight into the page.
        if len(value) >= 2 and value[0] == value[-1] and value[0] in "\"'":
            return value[1:-1]
        return value

    lines = frontmatter_block.splitlines()
    fields = {}
    i = 0
    while i < len(lines):
        lineno = i + 1
        line = lines[i].strip()
        i += 1
        if not line:
            continue
        if ":" not in line:
            raise ContentError(f"{filename}: frontmatter line {lineno} isn't 'key: value' — {line!r}")
        key, _, value = line.partition(":")
        key = key.strip()
        value = value.strip()
        if not value:
            items = []
            while i < len(lines) and lines[i].strip().startswith("- "):
                items.append(unquote(lines[i].strip()[2:].strip()))
                i += 1
            fields[key] = items if items else ""
            continue
        fields[key] = unquote(value)

    for field in REQUIRED_FIELDS:
        if not fields.get(field):
            raise ContentError(f"{filename}: missing required frontmatter field '{field}'")
    if fields["category"] not in CATEGORIES:
        raise ContentError(
            f"{filename}: category '{fields['category']}' must be one of {', '.join(CATEGORIES)}"
        )

    return fields, body.strip()


def format_date(date_str, filename):
    if not date_str:
        return None
    try:
        return datetime.strptime(date_str, "%Y-%m-%d")
    except ValueError:
        raise ContentError(f"{filename}: date '{date_str}' must be in YYYY-MM-DD format")


def render_inline(text):
    """Escapes raw HTML, then applies the one small set of inline markers
    this format supports. Order matters: escape first (safety), links
    before bold before italic (so ** is consumed before a bare * would
    otherwise grab half of it)."""
    text = html.escape(text, quote=False)
    text = re.sub(r"\[(.+?)\]\((.+?)\)", lambda m: f'<a href="{html.escape(m.group(2), quote=True)}">{m.group(1)}</a>', text)
    text = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", text)
    text = re.sub(r"\*(.+?)\*", r"<em>\1</em>", text)
    # ^1^ -> footnote-style superscript, e.g. a citation marker right
    # after the punctuation it follows. No toolbar button for this (Decap
    # has none built in) — a contributor types it directly, same as they
    # already would for **bold**/*italic* in raw-markdown mode.
    text = re.sub(r"\^(.+?)\^", r"<sup>\1</sup>", text)
    return text


def render_body_html(body):
    """Splits on blank lines into blocks; each block is either a
    blockquote (every line starts with "> ") or a plain paragraph. Single
    newlines WITHIN a block are joined with a space (soft-wrap), matching
    how a plain paragraph of prose reads.

    A block that's just a single ![alt](path) line becomes an inline
    <figure> — also something Decap's markdown widget can insert.

    Also recognizes ## / ### headers and "- " bullet lists — not just
    prose — since Decap CMS's own markdown widget can produce these even
    though this parser doesn't support the rest of full Markdown; without
    handling them, a contributor's list or heading would silently render
    as raw "- item" / "## Heading" text instead of breaking obviously."""
    blocks = re.split(r"\n\s*\n", body.strip())
    html_blocks = []
    for block in blocks:
        lines = block.splitlines()
        if not lines:
            continue
        stripped_first = lines[0].strip()
        if all(line.strip().startswith(">") for line in lines):
            quoted = " ".join(line.strip().lstrip(">").strip() for line in lines)
            html_blocks.append(f"        <blockquote><p>{render_inline(quoted)}</p></blockquote>")
        elif len(lines) == 1 and re.fullmatch(r"!\[(.*?)\]\((.+?)\)", stripped_first):
            m = re.fullmatch(r"!\[(.*?)\]\((.+?)\)", stripped_first)
            src = m.group(2)
            if not src.startswith(("/", "http://", "https://")):
                src = "/" + src
            html_blocks.append(
                f'        <figure class="article-page__figure"><img src="{html.escape(src, quote=True)}" '
                f'alt="{html.escape(m.group(1), quote=True)}" loading="lazy" /></figure>'
            )
        elif stripped_first.startswith("### "):
            html_blocks.append(f"        <h3>{render_inline(stripped_first[4:].strip())}</h3>")
        elif stripped_first.startswith("## "):
            html_blocks.append(f"        <h2>{render_inline(stripped_first[3:].strip())}</h2>")
        elif all(line.strip().startswith("- ") for line in lines):
            items = "\n".join(f"          <li>{render_inline(line.strip()[2:].strip())}</li>" for line in lines)
            html_blocks.append(f"        <ul>\n{items}\n        </ul>")
        else:
            joined = " ".join(line.strip() for line in lines if line.strip())
            html_blocks.append(f"        <p>{render_inline(joined)}</p>")
    return "\n".join(html_blocks)


def load_template(name):
    return (TEMPLATES_DIR / name).read_text(encoding="utf-8")


def fill(template, values):
    """Replaces every {{KEY}} in the template with values[KEY] — errors
    loudly if the template references a key that was never provided,
    rather than silently leaving a literal {{KEY}} in the published page."""
    def repl(match):
        key = match.group(1)
        if key not in values:
            raise ContentError(f"Template references unknown placeholder {{{{{key}}}}}")
        return str(values[key])

    return re.sub(r"\{\{(\w+)\}\}", repl, template)


def build_partial(name, base, js_version):
    return fill(load_template(name), {"BASE": base, "JS_VERSION": js_version})


def build_article(md_path, css_version, js_version, base_url):
    filename = md_path.name
    text = md_path.read_text(encoding="utf-8")
    fields, body = parse_frontmatter(text, filename)
    slug = md_path.stem

    date = format_date(fields.get("date", ""), filename)
    date_suffix = f" · {date.strftime('%B %Y')}" if date else ""

    # "true"/"false" as literal unquoted text — that's how Decap's boolean
    # widget serializes into this project's own flat key:value frontmatter
    # (see parse_frontmatter's own docstring; this isn't real YAML parsing).
    show_in_carousel = fields.get("show_in_carousel", "").strip().lower() == "true"

    illustration_caption_block = ""
    if fields.get("illustration_caption"):
        illustration_caption_block = (
            f'        <p class="article-page__illustration-caption">{html.escape(fields["illustration_caption"])}</p>'
        )

    # A separate field (a YAML list — see parse_frontmatter's own
    # docstring) rather than typed into Body, specifically so it always
    # renders at .article-page__works-cited's own smaller type instead of
    # depending on a contributor remembering to format it a particular
    # way inside the main markdown body.
    works_cited = fields.get("works_cited") or []
    works_cited_block = ""
    if works_cited:
        items_html = "\n".join(f"          <li>{render_inline(c)}</li>" for c in works_cited)
        works_cited_block = (
            '      <div class="article-page__works-cited">\n'
            '        <h2 class="article-page__works-cited-heading">Works Cited</h2>\n'
            '        <ol class="article-page__works-cited-list">\n'
            f"{items_html}\n"
            "        </ol>\n"
            "      </div>"
        )

    # Falls back to a generic line rather than shipping an empty meta
    # description/og:description when a contributor leaves "summary"
    # blank in the CMS — an empty tag is worse than a generic one, since
    # some crawlers then fall back to guessing a snippet from whatever
    # body text happens to render first.
    description = fields.get("summary", "").strip() or (
        f'{fields["title"]} — published in Word for Word, the University '
        "of Pennsylvania's undergraduate medical humanities journal."
    )
    canonical_url = f"{base_url}/articles/{slug}.html"
    og_image_url = base_url + "/" + fields["illustration"]

    # Built and serialized here (not via {{...}} placeholders like the
    # rest of this template's values) specifically so it goes through
    # JSON's own escaping rules (json.dumps), not fill()'s html.escape —
    # a raw ' or " inside e.g. an article's summary is exactly the kind
    # of thing a real submission will contain, and HTML-escaping it would
    # embed literal "&#x27;"/"&quot;" text INSIDE the JSON string values
    # here (a <script type="application/ld+json"> block is parsed as
    # plain JSON, not HTML, so those entities are never decoded back) —
    # confirmed live: Google's own rich-results output showed those raw
    # entity sequences verbatim in place of the real punctuation.
    # datePublished is only included when a real date exists — an
    # inaccurate one (e.g. today's build date) would be worse for a
    # reader/crawler than simply omitting it, and REQUIRED_FIELDS doesn't
    # mandate date.
    article_json_ld = {
        "@context": "https://schema.org",
        "@type": "Article",
        "headline": fields["title"],
        "author": {"@type": "Person", "name": fields["author"]},
        "publisher": {"@type": "Organization", "name": "Word for Word"},
        "image": og_image_url,
        "description": description,
        "mainEntityOfPage": canonical_url,
        **({"datePublished": date.strftime("%Y-%m-%d")} if date else {}),
        "isPartOf": {"@type": "Periodical", "name": "Word for Word"},
    }
    # </script> inside a JSON string value would otherwise prematurely
    # close the real <script> tag this gets embedded in — json.dumps has
    # no built-in HTML-safe mode, so this is the standard manual guard.
    article_json_ld_str = json.dumps(article_json_ld, indent=2, ensure_ascii=False).replace("</", "<\\/")

    values = {
        "TITLE": html.escape(fields["title"]),
        "CATEGORY_UPPER": fields["category"].upper(),
        "CATEGORY_URL": f"/{fields['category']}/",
        "AUTHOR": html.escape(fields["author"]),
        "DESIGNER": html.escape(fields["designer"]),
        "DATE_SUFFIX": date_suffix,
        "ILLUSTRATION_SRC": "/" + fields["illustration"],
        # The article art is at most 700px wide on desktop (900px column
        # minus padding) and full width minus 48px on phones.
        "ILLUSTRATION_SRCSET": phone_srcset_attrs(fields["illustration"], "(max-width: 720px) calc(100vw - 48px), 700px"),
        "ILLUSTRATION_ALT": html.escape(fields.get("illustration_alt", fields["title"])),
        "ILLUSTRATION_CAPTION_BLOCK": illustration_caption_block,
        "BODY_HTML": render_body_html(body),
        "WORKS_CITED_BLOCK": works_cited_block,
        "BASE": "/",
        "CSS_VERSION": css_version,
        "HEADER": build_partial("_header.html", "/", js_version),
        "FOOTER": build_partial("_footer.html", "/", js_version),
        "DESCRIPTION": html.escape(description, quote=True),
        "CANONICAL_URL": html.escape(canonical_url, quote=True),
        "OG_IMAGE_URL": html.escape(og_image_url, quote=True),
        "ARTICLE_JSON_LD": article_json_ld_str,
    }
    output_html = fill(load_template("article.html"), values)

    OUTPUT_DIR.mkdir(exist_ok=True)
    (OUTPUT_DIR / f"{slug}.html").write_text(output_html, encoding="utf-8")

    return {
        "slug": slug,
        "title": fields["title"],
        "category": fields["category"],
        "summary": fields.get("summary", ""),
        "illustration": fields["illustration"],
        "illustration_alt": fields.get("illustration_alt", fields["title"]),
        "date": date,
        "date_display": date.strftime("%B %Y") if date else "",
        "show_in_carousel": show_in_carousel,
        "carousel_image": fields.get("carousel_image", ""),
        "carousel_caption_color": fields.get("carousel_caption_color", "auto").strip().lower(),
        "carousel_title": fields.get("carousel_title", "").strip() or fields["title"],
        "carousel_shadow": fields.get("carousel_shadow", "").strip().lower(),
        "carousel_order": fields.get("carousel_order", "").strip(),
        "carousel_split": fields.get("carousel_split", "").strip().lower() != "false",
        "carousel_excerpt": fields.get("carousel_excerpt") or [],
        "carousel_excerpt_side": fields.get("carousel_excerpt_side", "").strip().lower(),
        "author": fields["author"],
        "volume": fields.get("volume", ""),
    }



def image_pixel_width(path):
    """Pixel width of a JPEG/PNG/WebP file, read from its header (standard
    library only, like the rest of this script). None if unreadable."""
    try:
        data = Path(path).read_bytes()[:256 * 1024]
    except OSError:
        return None
    if data[:8] == b"\x89PNG\r\n\x1a\n":
        return int.from_bytes(data[16:20], "big")
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        chunk = data[12:16]
        if chunk == b"VP8X":
            return int.from_bytes(data[24:27], "little") + 1
        if chunk == b"VP8L":
            return (int.from_bytes(data[21:23], "little") & 0x3FFF) + 1
        if chunk == b"VP8 ":
            return int.from_bytes(data[26:28], "little") & 0x3FFF
        return None
    if data[:2] == b"\xff\xd8":
        i = 2
        while i + 9 < len(data):
            if data[i] != 0xFF:
                i += 1
                continue
            marker = data[i + 1]
            if marker in (0xC0, 0xC1, 0xC2, 0xC3, 0xC5, 0xC6, 0xC7, 0xC9, 0xCA, 0xCB, 0xCD, 0xCE, 0xCF):
                return int.from_bytes(data[i + 7:i + 9], "big")
            i += 2 + int.from_bytes(data[i + 2:i + 4], "big")
    return None


def phone_srcset_attrs(rel_path, sizes):
    """srcset/sizes attributes that let the browser pick the ~1200px
    <name>-phone.webp copy sitting next to an image (when one exists)
    instead of always downloading the full-size original. Returns "" when
    there's no copy (e.g. a brand-new upload from /admin), which leaves a
    plain src exactly as before. The browser still picks the original
    whenever the slot needs more than 1200 real pixels (big retina
    screens), so nothing gets softer."""
    rel = Path(rel_path)
    phone_rel = str(rel.with_name(rel.stem + "-phone.webp"))
    if not (ROOT / phone_rel).exists():
        return ""
    full_w = image_pixel_width(ROOT / rel) or 2800
    phone_w = image_pixel_width(ROOT / phone_rel) or 1200
    if full_w <= phone_w:
        return ""
    phone_src = "/" + html.escape(phone_rel, quote=True)
    full_src = "/" + html.escape(str(rel), quote=True)
    return f' srcset="{phone_src} {phone_w}w, {full_src} {full_w}w" sizes="{sizes}"'


def build_article_teaser_cards(articles):
    """Shared by build_category_page (one category) and build_publications_page's
    "Articles" section (every category at once) — same card markup either
    way, just a different article list going in, always newest first."""
    cards = []
    for art in sorted(articles, key=lambda a: a["date"] or datetime.min, reverse=True):
        meta = art["date_display"] or ""
        cards.append(
            "        <a class=\"article-teaser\" href=\"/articles/{slug}.html\">\n"
            "          <div class=\"article-teaser__cover\">\n"
            "            <img src=\"/{illustration}\"{srcset} alt=\"{alt}\" loading=\"lazy\" decoding=\"async\" />\n"
            "          </div>\n"
            "          <p class=\"article-teaser__title\">{title}</p>\n"
            "          <p class=\"article-teaser__summary\">{summary}</p>\n"
            "          <p class=\"article-teaser__meta\">{meta}</p>\n"
            "        </a>".format(
                slug=art["slug"],
                illustration=html.escape(art["illustration"], quote=True),
                # Tiles are 3 across (2 on phones) and crop the art to 4:3
                # (object-fit: cover), so a wide illustration needs ~1.4x
                # the tile's width in pixels; these sizes include that.
                srcset=phone_srcset_attrs(
                    art["illustration"],
                    "(max-width: 720px) calc((100vw - 64px) * 0.7), calc((100vw - 264px) * 0.47)",
                ),
                alt=html.escape(art["illustration_alt"], quote=True),
                title=html.escape(art["title"]),
                summary=html.escape(art["summary"]),
                meta=html.escape(meta),
            )
        )
    return "\n".join(cards)


def build_category_page(category, articles_in_category, css_version, js_version, base_url):
    label = category.capitalize()
    if not articles_in_category:
        body = f'      <p class="publications-category__empty">More {label.lower()} coming soon.</p>\n'
    else:
        cards = build_article_teaser_cards(articles_in_category)
        body = '      <div class="article-teaser-grid">\n' + cards + "\n      </div>\n"

    values = {
        "CATEGORY": category,
        "LABEL": label,
        "LABEL_LOWER": label.lower(),
        "BODY_HTML": body,
        "BASE": "/",
        "CSS_VERSION": css_version,
        "HEADER": build_partial("_header.html", "/", js_version),
        "FOOTER": build_partial("_footer.html", "/", js_version),
        "DESCRIPTION": html.escape(
            f"Read {label.lower()} published by Word for Word, the University of "
            "Pennsylvania's undergraduate medical humanities journal.",
            quote=True,
        ),
        "CANONICAL_URL": html.escape(f"{base_url}/{category}/", quote=True),
        "OG_IMAGE_URL": html.escape(f"{base_url}/assets/images/Slogan.jpg", quote=True),
    }
    output_html = fill(load_template("category.html"), values)
    category_dir = ROOT / category
    category_dir.mkdir(exist_ok=True)
    (category_dir / "index.html").write_text(output_html, encoding="utf-8")


def build_publications_page(all_articles, css_version, js_version, base_url):
    if not all_articles:
        articles_body = '      <p class="publications-category__empty">More articles coming soon.</p>\n'
    else:
        cards = build_article_teaser_cards(all_articles)
        articles_body = '      <div class="article-teaser-grid">\n' + cards + "\n      </div>\n"

    values = {
        "BASE": "/",
        "CSS_VERSION": css_version,
        "HEADER": build_partial("_header.html", "/", js_version),
        "FOOTER": build_partial("_footer.html", "/", js_version),
        "ARTICLES_BLOCK": articles_body,
        "DESCRIPTION": html.escape(
            "Browse published volumes and articles from Word for Word, the "
            "University of Pennsylvania's undergraduate medical humanities journal.",
            quote=True,
        ),
        "CANONICAL_URL": html.escape(f"{base_url}/publications/", quote=True),
        "OG_IMAGE_URL": html.escape(f"{base_url}/assets/images/Slogan.jpg", quote=True),
    }
    output_html = fill(load_template("publications.html"), values)
    publications_dir = ROOT / "publications"
    publications_dir.mkdir(exist_ok=True)
    (publications_dir / "index.html").write_text(output_html, encoding="utf-8")


# A real, separate page from /publications/ (not the same content under
# 2 URLs) — the "Volumes" nav dropdown link points here directly, its
# own family page like interviews/essays/narratives/outreach rather than
# a redirect trick pointing back at /publications/#publications.
def build_volumes_page(css_version, js_version, base_url):
    values = {
        "BASE": "/",
        "CSS_VERSION": css_version,
        "HEADER": build_partial("_header.html", "/", js_version),
        "FOOTER": build_partial("_footer.html", "/", js_version),
        "DESCRIPTION": html.escape(
            "Browse every published volume of Word for Word, the University "
            "of Pennsylvania's undergraduate medical humanities journal.",
            quote=True,
        ),
        "CANONICAL_URL": html.escape(f"{base_url}/volumes/", quote=True),
        "OG_IMAGE_URL": html.escape(f"{base_url}/assets/images/Slogan.jpg", quote=True),
    }
    output_html = fill(load_template("volumes.html"), values)
    volumes_dir = ROOT / "volumes"
    volumes_dir.mkdir(exist_ok=True)
    (volumes_dir / "index.html").write_text(output_html, encoding="utf-8")


# Every hand-authored nav page — kept as a plain list here rather than
# derived from index.html's own nav markup (there's no reliable way to
# parse "which hrefs are real pages" back out of that HTML without
# essentially re-implementing a nav parser). Add to this by hand if a new
# permanent nav page is ever added; CATEGORIES + the articles loop below
# already cover everything that varies with content.
STATIC_PAGES = ["/", "/about/", "/get-involved/"]


def build_sitemap(all_articles):
    """Writes sitemap.xml at the repo root from the SAME site structure
    this script already tracks — one source of truth, so a new category
    page or a newly published article shows up here automatically instead
    of needing a second, hand-maintained list to remember. Reads the
    domain out of CNAME (rather than hardcoding it a second time here) for
    the same one-source-of-truth reason.

    Regenerated on every build like every other output in this file — see
    .gitignore's own comment on why these don't need to live in git
    history; the GitHub Actions workflow rebuilds it on every push."""
    domain = (ROOT / "CNAME").read_text(encoding="utf-8").strip()
    base_url = f"https://{domain}"

    urls = []
    for path in STATIC_PAGES:
        urls.append((f"{base_url}{path}", None))
    for category in CATEGORIES:
        urls.append((f"{base_url}/{category}/", None))
    urls.append((f"{base_url}/publications/", None))
    urls.append((f"{base_url}/volumes/", None))
    for article in sorted(all_articles, key=lambda a: a["date"] or datetime.min, reverse=True):
        lastmod = article["date"].strftime("%Y-%m-%d") if article["date"] else None
        urls.append((f"{base_url}/articles/{article['slug']}.html", lastmod))

    entries = []
    for loc, lastmod in urls:
        lastmod_tag = f"\n    <lastmod>{lastmod}</lastmod>" if lastmod else ""
        entries.append(f"  <url>\n    <loc>{html.escape(loc, quote=True)}</loc>{lastmod_tag}\n  </url>")

    sitemap_xml = (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        + "\n".join(entries)
        + "\n</urlset>\n"
    )
    (ROOT / "sitemap.xml").write_text(sitemap_xml, encoding="utf-8")


# How many featured articles the homepage carousel shows. initFeaturedCarousel()
# in main.js sizes the track to however many slides exist; only the CSS
# no-JS fallback on .featured-carousel__track/__slide assumes this number.
CAROUSEL_SLOTS = 6


def split_carousel_title(article):
    """Splits a title into the carousel's 2 caption lines — an italic
    kicker (featured-carousel__title-intro) and the headline — at its
    first ": ", " — " or " – ", keeping that punctuation on the kicker line
    ("The Consumptive's Kiss:" / "Tuberculosis & ..."). A title with
    neither comes back as ("", title): no kicker line. So does one with
    `carousel_split: false`, for titles whose dash is part of a single
    phrase ("How Upbringing Shapes Us – Literally"), not a subtitle."""
    title = article["carousel_title"]
    if not article["carousel_split"]:
        return "", title
    for sep, keep in ((": ", ":"), (" — ", " —"), (" – ", " –")):
        if sep in title:
            intro, main = title.split(sep, 1)
            return intro + keep, main
    return "", title


def carousel_edition_label(article):
    """"Finn Ryan, Edition 2" — author plus the volume's number (the
    carousel calls volumes "Editions")."""
    match = re.search(r"(\d+)", article["volume"])
    if match:
        return f"{article['author']}, Edition {match.group(1)}"
    return article["author"]


def build_carousel_slide_html(article, index, is_first):
    number = f"({index + 1:02d})"
    article_url = f"/articles/{article['slug']}.html"
    intro, main = split_carousel_title(article)
    intro_attr = f' data-title-intro="{html.escape(intro, quote=True)}"' if intro else ""
    title_attr = html.escape(main, quote=True)
    volume_attr = html.escape(carousel_edition_label(article), quote=True)
    image_src = "/" + html.escape(article["carousel_image"], quote=True)
    # Phones get a ~1200px copy (<name>-phone.webp next to the image) when
    # one exists: the originals are ~2800px / 1-1.5MB each, and decoding
    # all of them made iOS Safari drop and redraw content while scrolling.
    # No copy (e.g. a new upload from /admin) = same plain src as before.
    phone_rel = str(Path(article["carousel_image"]).with_name(Path(article["carousel_image"]).stem + "-phone.webp"))
    srcset_attr = ""
    if (ROOT / phone_rel).exists():
        phone_src = "/" + html.escape(phone_rel, quote=True)
        srcset_attr = f' srcset="{phone_src} 1200w, {image_src} 2800w" sizes="100vw"'
    alt_attr = html.escape(article["illustration_alt"], quote=True)
    hover_tiles = "\n".join(
        '              <div class="featured-carousel__hover-tile" aria-hidden="true"></div>' for _ in range(8)
    )
    slide_class = "featured-carousel__slide featured-carousel__slide--first" if is_first else "featured-carousel__slide"
    # Only the first slide gets the mask-reveal treatment (masks + the
    # mosaic-reveal class on its scrim) — matching the hand-authored
    # original: the other 3 only ever appear via a click, never a
    # scroll-into-view, so there's no "first paint" moment for them to
    # reveal into (see the original HTML comment this replaced).
    if is_first:
        masks = "\n".join(
            '              <div class="featured-carousel__mask" aria-hidden="true"></div>' for _ in range(8)
        )
        extra = (
            '            <div class="featured-carousel__scrim mosaic-reveal" aria-hidden="true"></div>\n'
            '            <div class="featured-carousel__masks">\n'
            f"{masks}\n"
            "            </div>\n"
        )
    else:
        extra = '            <div class="featured-carousel__scrim" aria-hidden="true"></div>\n'
    # "Carousel text color" override — "auto" (default) leaves it to the
    # brightness check in main.js (detectCarouselSlideTone()).
    tone = {"brown": "light", "cream": "dark"}.get(article["carousel_caption_color"])
    tone_attr = f' data-caption-tone="{tone}"' if tone else ""
    # "Carousel shadow: stronger" — a darker top gradient for mid-tone
    # images where the default one leaves the beige caption too close to
    # the image's own colors (see [data-scrim="strong"] in style.css).
    if article["carousel_shadow"] == "stronger":
        tone_attr += ' data-scrim="strong"'
    # "Carousel excerpt" — a paragraph or two from the article, set into
    # the illustration's own empty space on whichever side the image
    # leaves open (see .featured-carousel__excerpt in style.css).
    excerpt = article["carousel_excerpt"]
    if isinstance(excerpt, str):
        excerpt = [excerpt] if excerpt.strip() else []
    if excerpt:
        side = "right" if article["carousel_excerpt_side"] == "right" else "left"
        paragraphs = "\n".join(f"              <p>{html.escape(p)}</p>" for p in excerpt)
        extra += (
            f'            <div class="featured-carousel__excerpt featured-carousel__excerpt--{side}" aria-hidden="true">\n'
            f"{paragraphs}\n"
            "            </div>\n"
        )
    return (
        f'          <div class="{slide_class}"{intro_attr} data-title="{title_attr}" data-edition="{volume_attr}" '
        f'data-number="{number}" data-article-url="{article_url}"{tone_attr}>\n'
        f'            <img class="featured-carousel__photo" decoding="async"{srcset_attr} src="{image_src}" alt="{alt_attr}" />\n'
        f"{extra}"
        '            <div class="featured-carousel__hover-tiles">\n'
        f"{hover_tiles}\n"
        "            </div>\n"
        "          </div>"
    )


def build_carousel_html(all_articles):
    """Picks the CAROUSEL_SLOTS most-recent articles with "Feature in
    homepage carousel?" checked. Returns (None, count) — meaning: leave
    index.html's carousel exactly as it already is — unless there are
    enough. A half-replaced carousel (some real slides, some leftover
    placeholders) would look like a bug, not a deliberate in-progress
    state, so this is all-or-nothing rather than a partial swap."""
    candidates = [a for a in all_articles if a["show_in_carousel"] and a["carousel_image"]]
    # "Carousel position" (1-4) first, in that order; anything without one
    # fills the remaining slots newest-first.
    def position(a):
        return int(a["carousel_order"]) if a["carousel_order"].isdigit() else None
    candidates.sort(key=lambda a: a["date"] or datetime.min, reverse=True)
    candidates.sort(key=lambda a: (position(a) is None, position(a) or 0))
    chosen = candidates[:CAROUSEL_SLOTS]
    if len(chosen) < CAROUSEL_SLOTS:
        return None, len(chosen)

    slides_html = "\n".join(build_carousel_slide_html(a, i, i == 0) for i, a in enumerate(chosen))
    first = chosen[0]
    first_intro, first_main = split_carousel_title(first)
    intro_style = "" if first_intro else ' style="display: none"'
    caption_html = (
        f'        <a href="/articles/{first["slug"]}.html" class="featured-carousel__title mosaic-reveal mosaic-reveal--slide">'
        f'<span class="featured-carousel__title-intro"{intro_style}>{html.escape(first_intro)}</span>'
        f'<span class="featured-carousel__title-main">{html.escape(first_main)}</span></a>\n'
        f'        <a href="/publications/" class="featured-carousel__edition mosaic-reveal mosaic-reveal--slide">'
        f'{html.escape(carousel_edition_label(first))}</a>\n'
        '        <p class="featured-carousel__number mosaic-reveal mosaic-reveal--slide">(01)</p>'
    )
    return (slides_html, caption_html), len(chosen)


def replace_between_sentinels(text, start_sentinel, end_sentinel, new_content, filename):
    """Replaces everything strictly BETWEEN two exact, single-line sentinel
    comments (kept as-is) with new_content — the sentinels are plain fixed
    strings (not regex, not spanning any free-form prose), so a human can
    freely reword the explanatory comments around them without ever
    breaking this match. Preserves the end sentinel's own original
    indentation rather than assuming one fixed amount, since
    CAROUSEL_SLIDES:END and CAROUSEL_CAPTION:END sit at different depths."""
    start_at = text.find(start_sentinel)
    end_at = text.find(end_sentinel)
    if start_at == -1 or end_at == -1 or end_at < start_at:
        raise ContentError(f"{filename}: couldn't find {start_sentinel} ... {end_sentinel}")
    line_start = text.rfind("\n", 0, end_at) + 1
    end_indent = text[line_start:end_at]
    before = text[: start_at + len(start_sentinel)]
    after = text[end_at:]
    return f"{before}\n{new_content}\n{end_indent}{after}"


def update_homepage_carousel(all_articles):
    carousel, qualifying_count = build_carousel_html(all_articles)
    if carousel is None:
        print(
            f"Homepage carousel: {qualifying_count}/{CAROUSEL_SLOTS} articles marked "
            "\"Feature in homepage carousel?\" — leaving today's placeholder slides in place."
        )
        return

    slides_html, caption_html = carousel
    index_path = ROOT / "index.html"
    text = index_path.read_text(encoding="utf-8")
    text = replace_between_sentinels(text, "<!-- CAROUSEL_SLIDES:START -->", "<!-- CAROUSEL_SLIDES:END -->", slides_html, "index.html")
    text = replace_between_sentinels(text, "<!-- CAROUSEL_CAPTION:START -->", "<!-- CAROUSEL_CAPTION:END -->", caption_html, "index.html")
    index_path.write_text(text, encoding="utf-8")
    print(f"Homepage carousel: updated with the {CAROUSEL_SLOTS} most recent featured articles.")


INSTAGRAM_DATA_FILE = ROOT / "content" / "instagram_feed.json"
# Hand-maintained list of Collab posts that another account created and
# @pennword4word was only added to as a collaborator. Instagram's API
# never returns those in the account's own media list, so
# fetch_instagram.py can't pick them up. Each entry is shaped like a
# post in instagram_feed.json: permalink, timestamp, caption, and an
# image saved under assets/images/instagram-collab/ (a separate folder
# on purpose, because fetch_instagram.py's prune_stale_images() deletes
# anything in assets/images/instagram/ it didn't fetch itself).
INSTAGRAM_COLLAB_FILE = ROOT / "content" / "instagram_collab_posts.json"
INSTAGRAM_FEED_SIZE = 6


def instagram_post_time(post):
    """Sort key for mixing fetched and hand-added posts by date. Fetched
    posts carry Instagram's own "2026-09-01T23:02:46+0000"; hand-added
    ones may give just "2026-01-17", which is treated as midnight UTC."""
    stamp = post.get("timestamp", "")
    for fmt in ("%Y-%m-%dT%H:%M:%S%z", "%Y-%m-%d"):
        try:
            parsed = datetime.strptime(stamp, fmt)
            return parsed.replace(tzinfo=parsed.tzinfo or timezone.utc)
        except ValueError:
            continue
    return datetime.min.replace(tzinfo=timezone.utc)


def build_instagram_card_html(post):
    permalink = html.escape(post.get("permalink", "https://www.instagram.com/pennword4word/"), quote=True)
    image_src = "/" + html.escape(post["image"], quote=True)
    # First line only — real Instagram captions are often many lines/
    # hashtags long; the rest would just be dead weight in a data
    # attribute nobody scrolls through anyway.
    caption = post.get("caption", "").strip()
    first_line = caption.splitlines()[0] if caption else "View this post on Instagram."
    caption_attr = html.escape(first_line, quote=True)
    # No caption markup on the card itself — hovering shows it in the
    # STICKY TEXT PANEL instead (see .instagram-feed__hover-caption in
    # style.css and initInstagramHoverCaption() in main.js), per
    # explicit request/reference mockup, so the card only needs to carry
    # the text as a plain data attribute for that JS to read.
    return (
        f'          <a class="instagram-card" href="{permalink}" target="_blank" rel="noopener" data-caption="{caption_attr}">\n'
        f'            <div class="instagram-card__cover">\n'
        f'              <img src="{image_src}" alt="" loading="lazy" />\n'
        f'            </div>\n'
        f'          </a>'
    )


def build_instagram_columns_html(posts):
    """Splits posts alternately into 2 columns (even index -> left, odd
    -> right) for the staggered/masonry layout in the reference mockup —
    the right column's own vertical offset is pure CSS
    (.instagram-feed__col--offset), so this only needs to get the
    ALTERNATION right, not the actual stagger amount."""
    col_a = [p for i, p in enumerate(posts) if i % 2 == 0]
    col_b = [p for i, p in enumerate(posts) if i % 2 == 1]
    col_a_html = "\n".join(build_instagram_card_html(p) for p in col_a)
    col_b_html = "\n".join(build_instagram_card_html(p) for p in col_b)
    return (
        '        <div class="instagram-feed__col">\n'
        f'{col_a_html}\n'
        '        </div>\n'
        '        <div class="instagram-feed__col instagram-feed__col--offset">\n'
        f'{col_b_html}\n'
        '        </div>'
    )


def update_instagram_feed():
    """Mirrors update_homepage_carousel() above: reads
    content/instagram_feed.json (kept current by scripts/fetch_instagram.py
    on a schedule — see that script's own docstring) and injects the
    actual card HTML into index.html's "What's the word?" section. Same
    "leave the placeholders alone until there's real data" fallback as
    the carousel — this file doesn't exist at all until
    fetch_instagram.py has successfully run at least once.

    HIDE_INSTAGRAM_FEED (set by .github/workflows/deploy.yml, see its own
    comment) is a temporary, easy-to-flip kill switch for the live site
    only — per explicit request, the ENTIRE section (not just real posts
    — a visitor shouldn't see this WIP section exists at all yet) is
    removed outright on the deployed site, while a local build still
    shows it in full (this env var is never set there).
    content/instagram_feed.json itself is untouched either way —
    scripts/fetch_instagram.py keeps fetching on its own schedule
    regardless, so there's nothing to redo once this flag comes back
    out — the very next build without it will show the section again,
    already populated with whatever's been fetched in the meantime."""
    if os.environ.get("HIDE_INSTAGRAM_FEED") == "true":
        index_path = ROOT / "index.html"
        text = index_path.read_text(encoding="utf-8")
        text = replace_between_sentinels(text, "<!-- INSTAGRAM_SECTION:START -->", "<!-- INSTAGRAM_SECTION:END -->", "", "index.html")
        index_path.write_text(text, encoding="utf-8")
        print("Instagram feed: HIDE_INSTAGRAM_FEED is set — removed the whole section from this build.")
        return
    if not INSTAGRAM_DATA_FILE.exists():
        print(
            "Instagram feed: content/instagram_feed.json doesn't exist yet — "
            "leaving today's placeholder cards in place (see scripts/fetch_instagram.py)."
        )
        return

    data = json.loads(INSTAGRAM_DATA_FILE.read_text(encoding="utf-8"))
    posts = data.get("posts", [])
    if not posts:
        print("Instagram feed: content/instagram_feed.json has no posts — leaving today's placeholder cards in place.")
        return
    if INSTAGRAM_COLLAB_FILE.exists():
        collab_posts = json.loads(INSTAGRAM_COLLAB_FILE.read_text(encoding="utf-8")).get("posts", [])
        fetched_links = {p.get("permalink") for p in posts}
        posts = posts + [p for p in collab_posts if p.get("permalink") not in fetched_links]
    posts = sorted(posts, key=instagram_post_time, reverse=True)[:INSTAGRAM_FEED_SIZE]

    cards_html = build_instagram_columns_html(posts)
    index_path = ROOT / "index.html"
    text = index_path.read_text(encoding="utf-8")
    text = replace_between_sentinels(text, "<!-- INSTAGRAM_FEED:START -->", "<!-- INSTAGRAM_FEED:END -->", cards_html, "index.html")
    index_path.write_text(text, encoding="utf-8")
    print(f"Instagram feed: updated with the {len(posts)} latest posts.")


def main():
    css_version, js_version = read_current_asset_versions()
    # Read once here (rather than each place that needs it independently
    # re-reading CNAME, as build_sitemap below still does on its own) so
    # every per-page canonical/og:url this function builds is guaranteed
    # to agree with each other.
    base_url = f"https://{(ROOT / 'CNAME').read_text(encoding='utf-8').strip()}"

    md_files = sorted(CONTENT_DIR.glob("*.md"))
    all_articles = []
    for md_path in md_files:
        article = build_article(md_path, css_version, js_version, base_url)
        all_articles.append(article)
        print(f"Built articles/{article['slug']}.html")

    if not md_files:
        print("No content files found under content/articles/ — nothing to build.")

    by_category = {c: [a for a in all_articles if a["category"] == c] for c in CATEGORIES}
    for category in CATEGORIES:
        build_category_page(category, by_category[category], css_version, js_version, base_url)
        print(f"Built {category}/index.html")

    build_publications_page(all_articles, css_version, js_version, base_url)
    print("Built publications/index.html")

    build_volumes_page(css_version, js_version, base_url)
    print("Built volumes/index.html")

    build_sitemap(all_articles)
    print("Built sitemap.xml")

    update_homepage_carousel(all_articles)
    update_instagram_feed()

    # Live site only: ship style.css/main.js without their (very long)
    # comments. GitHub Actions sets GITHUB_ACTIONS=true, so the deploy
    # does this to its own throwaway copy; the repo and local previews
    # keep every comment. See scripts/strip_comments.py.
    if os.environ.get("GITHUB_ACTIONS") == "true":
        from strip_comments import strip_site_assets

        strip_site_assets()


if __name__ == "__main__":
    try:
        main()
    except ContentError as err:
        print(f"Content error: {err}", file=sys.stderr)
        sys.exit(1)
