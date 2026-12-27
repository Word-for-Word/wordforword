#!/usr/bin/env python3
"""Strip comments from css/style.css and js/main.js for the live site only.

Why: about three quarters of style.css and two thirds of main.js are
comments. They're useful while editing, but every visitor downloaded
them too (the site has no minifier). style.css blocks the first paint
of every page, so its size is time people stare at a blank screen on a
slow phone connection.

build_articles.py calls strip_site_assets() only when it runs inside
GitHub Actions (the deploy), so the files in the repo, and on your own
computer, keep every comment. Standard library only, like the rest of
scripts/.

What gets removed:
  - CSS: every /* ... */ comment (text inside quotes is left alone).
  - JS: only whole lines that are a // comment. Code lines, strings,
    template literals and regexes are never touched, so behaviour can't
    change. A small scanner tracks quotes, `template literals`, /* */
    blocks and regex literals so a line that merely looks like a comment
    inside a multi-line template literal is kept.

Run by hand to see the savings without changing anything:
    python3 scripts/strip_comments.py --dry-run
"""

import gzip
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CSS_PATH = ROOT / "css" / "style.css"
JS_PATH = ROOT / "js" / "main.js"


def strip_css_comments(css):
    out = []
    i, n, quote = 0, len(css), None
    while i < n:
        c = css[i]
        if quote:
            out.append(c)
            if c == "\\" and i + 1 < n:
                out.append(css[i + 1])
                i += 2
                continue
            if c == quote:
                quote = None
            i += 1
            continue
        if c in "\"'":
            quote = c
            out.append(c)
            i += 1
            continue
        if css.startswith("/*", i):
            end = css.find("*/", i + 2)
            i = n if end < 0 else end + 2
            continue
        out.append(c)
        i += 1
    text = "".join(out)
    text = re.sub(r"[ \t]+\n", "\n", text)  # trailing spaces left behind
    text = re.sub(r"\n{2,}", "\n", text)  # blank lines left behind
    return text


# A "/" starts a regex (not division) when the last real character before
# it is one of these, or it's the first thing on the line / after a keyword.
_REGEX_PREV = set("(,=:[!&|?{};+-*%<>~^")
_REGEX_KEYWORDS = ("return", "typeof", "case", "do", "else", "in", "of", "new", "delete", "void", "throw", "yield", "await")


def strip_js_comment_lines(js):
    """Drops whole-line // comments that sit in plain code (not inside a
    string, template literal, block comment or regex)."""
    lines = js.split("\n")
    kept = []
    # Scanner state carried across lines:
    #   stack: list of "`" (inside template text) / "{" (inside ${ } code)
    #   block: inside /* */
    stack, block = [], False
    prev = ""  # last significant code character (for the regex heuristic)
    prev_word = ""
    for line in lines:
        in_code_at_start = not block and (not stack or stack[-1] == "{")
        if in_code_at_start and line.lstrip().startswith("//"):
            continue  # whole-line comment in code: drop it
        kept.append(line)
        i, n = 0, len(line)
        quote = None
        while i < n:
            c = line[i]
            if block:
                end = line.find("*/", i)
                if end < 0:
                    i = n
                else:
                    block = False
                    i = end + 2
                continue
            if stack and stack[-1] == "`":
                if c == "\\":
                    i += 2
                    continue
                if c == "`":
                    stack.pop()
                    prev = "`"
                    i += 1
                    continue
                if line.startswith("${", i):
                    stack.append("{")
                    i += 2
                    continue
                i += 1
                continue
            if quote:
                if c == "\\":
                    i += 2
                    continue
                if c == quote:
                    quote = None
                    prev = c
                i += 1
                continue
            if c in "\"'":
                quote = c
                i += 1
                continue
            if c == "`":
                stack.append("`")
                i += 1
                continue
            if line.startswith("//", i):
                break  # rest of the line is a comment
            if line.startswith("/*", i):
                block = True
                i += 2
                continue
            if c == "/" and (prev == "" or prev in _REGEX_PREV or prev_word in _REGEX_KEYWORDS):
                # regex literal: skip to its closing / (handles [..] classes)
                j, in_class = i + 1, False
                while j < n:
                    d = line[j]
                    if d == "\\":
                        j += 2
                        continue
                    if d == "[":
                        in_class = True
                    elif d == "]":
                        in_class = False
                    elif d == "/" and not in_class:
                        break
                    j += 1
                i = j + 1
                prev = "/"
                prev_word = ""
                continue
            if c == "{" and stack:
                stack.append("{")
            elif c == "}" and stack and stack[-1] == "{":
                stack.pop()
            if not c.isspace():
                if c.isalnum() or c in "_$":
                    m = re.match(r"[A-Za-z0-9_$]+", line[i:])
                    prev_word = m.group(0)
                    prev = prev_word[-1]
                    i += len(prev_word)
                    continue
                prev, prev_word = c, ""
            i += 1
        if quote:
            # An unterminated quote at line end can't happen in valid JS;
            # bail out rather than guess, keeping the file untouched.
            raise ValueError("unbalanced quote while scanning main.js")
    if block or stack:
        raise ValueError("unbalanced comment/template while scanning main.js")
    return "\n".join(kept)


def _gz(text):
    return len(gzip.compress(text.encode("utf-8"), 6))


def strip_site_assets(dry_run=False):
    for path, fn in ((CSS_PATH, strip_css_comments), (JS_PATH, strip_js_comment_lines)):
        original = path.read_text(encoding="utf-8")
        try:
            stripped = fn(original)
        except ValueError as e:
            print(f"{path.relative_to(ROOT)}: left as is ({e})")
            continue
        print(
            f"{path.relative_to(ROOT)}: {len(original) // 1024} KB -> {len(stripped) // 1024} KB "
            f"({_gz(original) // 1024} KB -> {_gz(stripped) // 1024} KB gzipped)"
            + (" [dry run]" if dry_run else "")
        )
        if not dry_run:
            path.write_text(stripped, encoding="utf-8")


if __name__ == "__main__":
    strip_site_assets(dry_run="--dry-run" in sys.argv)
