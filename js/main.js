// Word for Word — skeleton interactivity

// This file is shared verbatim across every page, including generated
// article pages one folder deep (articles/<slug>.html — see
// templates/_header.html and scripts/build_articles.py). Every page now
// links assets via a root-absolute "/assets/..." path (see this repo's
// clean-URL restructuring), so a hardcoded "/assets/images/..." path
// resolves the same regardless of which folder depth the current page
// lives at — no per-page prefix needed here anymore.

// How far the hero has to scroll out of view (as a fraction of its own
// height) before it's treated as "left" for scroll-linked reset purposes.
// Shared between initIntroReveal() (seeding the hero asterisk's initial
// visibility on the intro/scroll handoff) and initHeroEyebrowExit() (the
// ongoing scroll-linked reset) — both need to agree on the same
// definition of "visible," or the seeded value on handoff could
// contradict what the ongoing check computes moments later.
const HERO_EXIT_THRESHOLD = 0.6;

// Used by initGetInvolvedLinkSwap() (the nav item) to point at the
// applications form. Not currently linked from initApplicationsToast()'s
// own toast — that one is plain text right now (see its own comment) —
// kept as a single named constant regardless, so re-adding a link there
// later doesn't mean hand-copying the URL back in.
const APPLICATIONS_FORM_URL = "https://forms.gle/FvvYMk5uPS1Q1AtG7";

// Only ever true when index.html's own inline <head> script (right after
// __pageLoadStart) found the one-shot sessionStorage flag set — meaning
// this navigation came from clicking the "Overview" nav link (see
// initNavPageFlash() below), not a fresh reload or the logo
// (initLogoSecretEntry() below). That script already added
// html.skip-intro-splash synchronously, hiding the elaborate splash
// before first paint (see style.css) — this constant just lets
// initIntroReveal() know to also shift the HERO's own entrance, instead
// of it still waiting out the (now invisible) splash's multi-second
// head start.
const SKIP_INTRO_SPLASH = document.documentElement.classList.contains("skip-intro-splash");
// True whenever there's no long elaborate splash for this page's own
// hero content to wait out — either it's not the homepage at all (only
// index.html ever has a real .intro-splash element) or it IS the
// homepage but skipping the splash (arrived via the Overview nav link).
// Both cases used to fall through to the FULL splash-length delay math
// below, leaving an abnormally long dead pause on a page whose hero
// otherwise has nothing multi-second to wait for — the quick page-flash
// (or nothing at all, on a secondary page's own fresh load) finishes in
// a fraction of that time.
const HAS_ELABORATE_SPLASH = !!document.querySelector(".intro-splash");
// Subtracted from every --intro-delay AND the final anchor timeout in
// initIntroReveal(), on top of the normal elapsed-time correction.
// Chosen so the EARLIEST --intro-delay in index.html (3220ms, the
// title's first word) lands a bit BEFORE the .page-flash screen (see
// style.css) finishes its own ~1.8s fade/hold/slide-away, not well
// after it — that element is fully hidden under the flash's own opaque
// cover the whole time regardless (see .page-flash's own comment: it
// never lets the real page show through, even mid-fade), so starting
// its .intro-reveal--slide-slow transition a little early just means
// MORE of it is still visibly left to play once the flash actually
// clears, instead of it only starting its motion after the flash is
// already gone.
//
// Was 2400 briefly, tuned against .intro-reveal--slide-slow's OLD 1.6s
// duration — when that duration got cut to 0.8s (its own permanent
// speed now, see that rule's own comment), 2400 started landing pieces
// so early that several finished their ENTIRE transition
// before the flash even cleared (confirmed live via getAnimations():
// the earliest piece's endTime was 1620ms, 180ms before the flash's own
// ~1800ms clear point) — reading as "no delay/animation at all," the
// opposite of this offset's whole purpose. 1800 re-anchors the earliest
// piece to start right around the flash's own clear point instead of
// well before it, so there's always a real, visible chunk of the
// (shorter) transition left to play once revealed — this number depends
// on --slide-slow's CURRENT duration and needs re-tuning again if that
// duration changes.
//
// Was 1300 before that (landing ~120ms after the flash cleared, back
// when --slide-slow was still 1.6s) — per explicit follow-up feedback
// that the whole sequence read as too slow to fully reveal, especially
// the LAST-arriving pieces (the eyebrows/asterisk): bumping this shifts
// the entire staggered choreography earlier as one block (preserving
// its existing relative timing exactly), so every piece lands closer to
// the flash's own clear point without changing how spaced-out they are
// from each other. The header's own entrance is separately driven by
// the html.show-page-flash CSS animation instead (fixed to start right
// at that same ~1.8s mark), so this offset's own effect on the header
// specifically is moot; only title/eyebrows/asterisk still depend on
// it. Applies equally to any OTHER page with its own hero content (see
// HAS_ELABORATE_SPLASH above) — same reasoning, no elaborate splash
// there either.
// html.page-flash-pre = this arrival's colour screen already faded in on
// the page we came from (see initNavPageFlash), so its 450ms fade is
// skipped here and everything after it runs 450ms sooner.
const PAGE_FLASH_PRE = document.documentElement.classList.contains("page-flash-pre");
const PAGE_FLASH_PRE_MS = PAGE_FLASH_PRE ? 450 : 0;
try { sessionStorage.removeItem("wfw-page-flash-pre"); } catch (e) {}
const SKIP_INTRO_SPLASH_OFFSET_MS = !HAS_ELABORATE_SPLASH || SKIP_INTRO_SPLASH ? 1800 - PAGE_FLASH_PRE_MS : 0;

// Always land at the top on a refresh/reload — without this, the browser's
// own scroll-restoration silently re-applies whatever scroll position was
// last recorded for this page before any of our JS (Lenis, reveal
// observers) gets a chance to run, which reads as "refreshing dropped me
// back in the middle of the page" instead of a clean reload. Setting this
// BEFORE DOMContentLoaded is what actually pre-empts the browser's own
// restore.
if ("scrollRestoration" in history) {
  history.scrollRestoration = "manual";
}
window.scrollTo(0, 0);

// Faster page-to-page clicks (2026-12-29): when the cursor rests on a
// link to another page of this site (~0.2s), the browser fetches that
// page's HTML ahead of time (Chrome/Edge "speculation rules"; other
// browsers ignore it and load as before). Fetch only, NOT prerender: a
// prerendered page would run its start-up code before the click and
// miss the "just clicked a nav link" flag the arrival flash reads.
// Files (PDFs, images) are left out.
(function addHoverPrefetch() {
  if (!(HTMLScriptElement.supports && HTMLScriptElement.supports("speculationrules"))) return;
  const files = ["pdf", "png", "jpg", "jpeg", "webp", "gif", "svg", "zip", "mp4"];
  const rules = document.createElement("script");
  rules.type = "speculationrules";
  rules.textContent = JSON.stringify({
    prefetch: [{
      where: { and: [
        { href_matches: "/*" },
        { not: { or: files.map((ext) => ({ href_matches: `/*.${ext}` })) } },
        { not: { selector_matches: "[target=_blank], [download]" } },
      ] },
      eagerness: "moderate",
    }],
  });
  document.head.appendChild(rules);
})();

document.addEventListener("DOMContentLoaded", () => {
  window.scrollTo(0, 0);
  initViewportFrameSync();
  initAnimatedFavicon();
  initPageFlashReady();
  initNavHighlight();
  initDropdownIndent();
  initLuxuryScroll();
  initHeroAsteriskPosition();
  initAboutHeroTitlePosition();
  initGetInvolvedLinkSwap();
  // Gated on whenIntroAssetsReady() — see that function's own comment.
  // Previously this whole block ran unconditionally on DOMContentLoaded,
  // which fires once parsing is done regardless of whether the splash's
  // own images have actually finished downloading — on a slow/cold
  // connection (reported live on the freshly-deployed site) that read as
  // a screen cutting in with its own asterisk/caption still missing,
  // popping in moments later mid-sequence. Until this resolves, the user
  // sees nothing but the intro splash's own plain cream background (see
  // .intro-splash in style.css: opacity:0 is the default for every
  // numbered asterisk/caption, only flipped by initSplashScreens() below)
  // — html.intro-scroll-locked (set synchronously before first paint, see
  // index.html's own inline <head> script) keeps the real page from being
  // scrolled into view underneath regardless of how long this wait takes.
  // A no-op (resolves immediately) on every page other than a fresh
  // homepage load, so this doesn't change timing anywhere else.
  whenIntroAssetsReady().then(() => {
    // initSplashScreens() now runs FIRST (was after initIntroReveal()) so
    // splashFinalLandedDelayMs is already set by the time initIntroReveal()
    // reads it — see that variable's own comment for why, and
    // initIntroReveal()'s own comment on the "floor" that reads it for the
    // actual bug this reorder fixes. It still also runs before
    // initIntroSplashHold(), for the original reason: that function reads
    // splashFinalLandedDelayMs too, instead of independently guessing when
    // the "00" screen lands.
    initSplashScreens();
    initIntroReveal();
    // Must run AFTER initIntroReveal() — it checks body.intro-finished
    // synchronously as a first resort (see its own comment), which that
    // call is what sets, on the (common, every-non-homepage-page) path
    // where it's set immediately rather than after a timeout.
    initApplicationsToast();
    initIntroSplashHold();
    initIntroScrollLock();
    // Reads the header's own --intro-delay, which initIntroReveal() just
    // set above (elapsed-time-corrected) — moved here (out of the
    // unconditional block below) specifically to preserve that same-task
    // ordering now that initIntroReveal() itself runs behind this promise
    // instead of unconditionally at DOMContentLoaded.
    initHeaderReady();
  });
  // Everything below is deferred one frame past the block above, per a
  // reported live symptom on a slow machine: the homepage's intro splash
  // showed its final "00" screen's text missing, then abruptly appearing
  // late. All ~19 init calls used to run synchronously in this one
  // DOMContentLoaded handler — a single long task blocking the main
  // thread for however long that whole block takes to execute. On a
  // fast machine that's imperceptible; on a slow one, if DOMContentLoaded
  // itself happens to fire close to the splash's own final cut-in time
  // (not unlikely — MIN_VISUAL_MS/the splash sequence both sit around
  // 2-2.5s, a plausible real DOMContentLoaded time on a slow load too),
  // this block's own execution can itself be the long task that delays
  // the browser from ever painting that final frame on schedule, then
  // "catches up" all at once once the block finishes — exactly the
  // "missing, then abruptly appears" symptom, self-inflicted by this
  // handler's own synchronous weight rather than anything external.
  // None of the functions below touch the splash/hero entrance sequence
  // itself (they're scroll-reveal setup, decorative marquee/cursor bits,
  // the section-4 carousel, nav dropdown, etc.) — nothing a user could
  // even reach yet, since html.intro-scroll-locked blocks scrolling and
  // the splash visually covers the whole page for several seconds
  // regardless. Deferring them by one frame costs nothing perceptible
  // and gives the browser a chance to paint in between. initRevealOnScroll()
  // reads --intro-delay too (on pages with no elaborate splash), but stays
  // correct here regardless of the above: whenIntroAssetsReady() resolves
  // as an immediate microtask on those pages, so initIntroReveal() has
  // already set it by the time THIS callback's own rAF fires.
  requestAnimationFrame(() => {
    // Must run before initRevealOnScroll() — that function's own
    // staggeredTargets query for .quote-block__mask needs these tiles to
    // already exist in the DOM.
    initQuoteBlockTiles();
    // Same reasoning — any filler squares it inserts need to already
    // exist so initRevealOnScroll()'s own .square query picks them up
    // and gives them a normal reveal (rather than them silently sitting
    // permanently invisible, never having been in that query's own
    // one-time snapshot).
    initAboutIntroOverflowRows();
    // After the overflow rows, so it measures the text tile's final size.
    initAboutIntroCovers();
    initRevealOnScroll();
    initFooterUnderlay();
    initSection4CarouselGate();
    initMosaicReveal();
    initQuoteBlockReveal();
    initSplitCtaReveal();
    initSplitCtaParallax();
    initSloganScale();
    initSloganRing();
    initPinGrowDemo();
    initGetInvolvedPinGrow();
    initBeyondPageTextReveal();
    // initBeyondPageMagneticImages(); // temporarily disabled per explicit request
    initHeroEyebrowExit();
    initMarqueeAsterisks();
    initMarqueeCentering();
    initCustomCursor();
    initDecorativeBoil();
    // After the boil, so its covers sit on top of the wobbling diamonds too.
    initFooterDiamondFade();
    initRoleTapReveal();
    initFeaturedCarousel();
    initCarouselReveal();
    initLogoSecretEntry();
    initNavPageFlash();
    initPublicationsDropdown();
    initMobileNavDropdown();
    initEditionLightbox();
    initInstagramHoverCaption();
    initInstagramColumnParallax();
    initPublicationFamilyTransitions();
    // Was switched off ("not necessary for this project"); back on, per
    // a later request, now holding the intro auto-skip toggle + "Play
    // intro". Homepage + non-public hosts only.
    initDevPanel();
    // Last on purpose — see this function's own comment on why it needs
    // to run after initHeroEyebrowExit() above has already registered
    // its OWN "introfinished" listener (that's the one that actually
    // reveals the hero asterisk; dispatching before it exists means it
    // never hears about it at all).
    initForceSkipHeroIntro();
  });
});

// Manages .nav__dropdown-is-open on .site-header via real JS state (a
// grace-period timer), rather than a live CSS :has(...:hover) condition
// — see .nav__dropdown-hover-zone's own CSS comment for exactly why a
// pure-CSS condition doesn't work here: the hover zone needs its own
// pointer-events to already be "auto" the instant the cursor leaves the
// trigger heading toward it, but a :has(trigger:hover) condition (which
// pointer-events would have to be keyed off) reverts to false in that
// SAME instant, since it's recomputed live on every mousemove — verified
// via Playwright (instrumenting pointer-events and :hover directly frame
// by frame) that this produces a real window where NEITHER element can
// be hovered, reported as the dropdown "jittering" as it starts to open.
// mouseenter on the trigger sets the class (and, in the same synchronous
// step, the zone's pointer-events) BEFORE the cursor ever needs to reach
// the zone; a real elapsed-time grace period (not a same-tick CSS
// recomputation) is what decides when it later reverts, so a fast-
// moving cursor crossing between the two never finds a moment where
// neither is hoverable.
// body.header-ready gates the Publications dropdown's own height
// transition (see that class in style.css) — separate from
// body.intro-finished above on purpose: that class's timing is tuned to
// protect the EYEBROW lines' scroll-exit handoff, which has nothing to
// do with the header, and reusing it here left a real gap where the
// header had visibly finished dropping in but the dropdown's own
// transition hadn't been enabled yet — hovering "Publications" in that
// window (a completely plausible thing for a fresh arrival to do)
// opened the dropdown with an instant height snap instead of animating.
// Driven off the header's own actual transitionend/animationend instead
// of a hardcoded delay, so it's automatically correct whether the
// header just sits there (no entrance at all — the common case for
// every non-homepage page on a fresh load), transitions in via
// .intro-reveal--drop (homepage, fresh load), or animates in via the
// html.show-page-flash-scoped animation (arrival via nav click) — and
// stays correct if any of those timings change later without needing a
// matching number here. The setTimeout fallback exists for
// prefers-reduced-motion (that media query sets `transition: none` on
// .intro-reveal--drop, so transitionend would otherwise never fire) and
// as a general safety net against any other case where neither event
// fires.

// Compensates for a gap between when html.show-page-flash gets set
// (synchronously, at the very top of <body>, before either external
// stylesheet — Google Fonts, this page's own css/style.css — has
// necessarily finished loading) and when the browser can actually FIRST
// PAINT that state. Google Fonts' stylesheet is render-blocking but
// loads independently of this page's own css/style.css, which is what
// actually defines every .page-flash keyframe below — once THAT
// stylesheet parses, the animations tied to html.show-page-flash are
// considered "applied" and start ticking immediately, even while the
// browser is still holding the actual paint back waiting on the (often
// slower, external) Google Fonts request. Reported live: navigating
// between pages, the flash's own short pop-in (a 360ms bounce) and even
// the header's drop-in had already finished ticking through that
// invisible gap by the time anything was actually visible. Gating every
// one of THOSE animations behind a 2nd class (page-flash-ready), added
// only after a real paint has happened (double rAF — same idiom
// initSplitCtaReveal() elsewhere in this file uses for the same reason),
// re-anchors their start to a point the user can actually see, however
// long that earlier, invisible gap turned out to be. html.show-page-
// flash ALONE still covers the real page instantly (see .page-flash's
// own opacity/visibility in the CSS, deliberately NOT gated on this) —
// only the animated portions wait.
// Keeps --real-vh (used by .viewport-frame and its corner patches/speck
// in style.css, in place of bottom:0) in sync with the ACTUAL visible
// viewport height, via the visualViewport API — per explicit report,
// mobile browsers resizing their address bar/toolbar while scrolling was
// leaving the cream frame's bottom edge visibly lagging/bouncing behind
// real content for a moment, since a plain `bottom:0` on position:fixed
// doesn't reliably repaint in sync with that resize on every device
// (documented mobile rendering quirk). visualViewport specifically fires
// its own resize/scroll events live DURING that toolbar animation
// (unlike plain window "resize", which mobile browsers often only fire
// once it settles), so re-reading its height on those is what actually
// tracks the transition smoothly instead of jumping at the end of it.
// Falls back to nothing (CSS's own 100vh fallback takes over) on
// browsers without visualViewport support.
// 2026-12-28 footer underlay: the footer stays still beneath the page
// and the page lifts off it like a sheet (see "Footer underlay" in
// style.css). Desktop only (the cream frame that sells the effect is
// hidden on phones), and only when the whole footer fits between the nav
// and the bottom of the window; otherwise the footer stays in the normal
// flow, as before. --footer-reveal = how far past the page's old footer
// position the visitor has scrolled (0 = sheet down, footer hidden;
// footer height + margin = fully revealed); the frame's bottom edge and
// the footer's clip both read it. Re-measured on resize and whenever the
// page's height changes (in-place Publications swaps, images loading).
function initFooterUnderlay() {
  const root = document.documentElement;
  const wide = window.matchMedia("(min-width: 721px)");
  let on = false;
  let space = 0; // footer height + bottom margin = the revealed strip
  let edge = 0; // page y where the sheet ends (the footer's old top)
  const cssPx = (name, fallback) =>
    parseFloat(getComputedStyle(root).getPropertyValue(name)) || fallback;

  const update = () => {
    if (!on) return;
    const reveal = Math.max(0, Math.min(space, window.scrollY + window.innerHeight - edge));
    root.style.setProperty("--footer-reveal", `${reveal.toFixed(1)}px`);
    root.style.setProperty("--footer-cover", `${(space - reveal).toFixed(1)}px`);
    root.classList.toggle("footer-lifting", reveal > 0);
  };

  const layout = () => {
    const footer = document.querySelector(".site-footer");
    const margin = cssPx("--page-margin", 10);
    const navHeight = cssPx("--nav-height", 70);
    // .site-footer is a 4:2 grid spanning the width inside the margins.
    const footerH = (root.clientWidth - 2 * margin) / 2;
    // Fits = with the footer fully revealed, the frame (top at the nav's
    // bottom) still has room for its own top and bottom borders above
    // the footer: footer + its bottom margin + 2 frame borders.
    const fits =
      !!footer && wide.matches && footerH + 3 * margin <= window.innerHeight - (navHeight - 2);
    if (fits !== on) {
      on = fits;
      root.classList.toggle("footer-underlay", on);
      if (on) {
        // Already sitting there under the page, so no tile-by-tile
        // entrance: mark every footer tile visible up front.
        footer.querySelectorAll(".square").forEach((el) => el.classList.add("is-visible"));
      } else {
        root.style.removeProperty("--footer-reveal");
        root.style.removeProperty("--footer-cover");
        root.style.removeProperty("--footer-h");
        root.classList.remove("footer-lifting");
      }
    }
    if (!on) return;
    root.style.setProperty("--footer-h", `${footerH}px`);
    space = footerH + margin;
    edge = root.scrollHeight - space;
    update();
  };

  layout();
  window.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", layout);
  if (window.ResizeObserver) new ResizeObserver(layout).observe(document.body);
  document.fonts.ready.then(layout);
}

// Footer checker diamonds fade in one by one, in random order, each time
// the footer is scrolled into view (per request 2026-12-29). The
// diamonds are one repeating mask (see .square--checker), so each one
// gets a cover: a plain --checker-a square over its cell, faded away
// after its own random delay. Covers come back (instantly, unseen) once
// the footer is fully hidden again, so the next visit replays it.
function initFooterDiamondFade() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const footer = document.querySelector(".site-footer");
  if (!footer) return;
  const tiles = [...footer.querySelectorAll(".square--checker")];
  if (!tiles.length) return;
  const GRID = 7; // matches the mask's 7x7 grid
  const SPREAD_MS = 1100; // last diamond starts by this
  const covers = [];
  tiles.forEach((tile) => {
    for (let i = 0; i < GRID * GRID; i++) {
      const cover = document.createElement("span");
      cover.className = "square__checker-cover";
      cover.style.left = `calc(100% / ${GRID} * ${i % GRID})`;
      cover.style.top = `calc(100% / ${GRID} * ${Math.floor(i / GRID)})`;
      tile.appendChild(cover);
      covers.push(cover);
    }
  });
  const shuffle = () =>
    covers.forEach((c) => c.style.setProperty("--cover-delay", `${Math.round(Math.random() * SPREAD_MS)}ms`));
  shuffle();
  const root = document.documentElement;
  let shown = false;
  const check = () => {
    // How much of the footer is on screen: the lifted strip in underlay
    // mode (footer is fixed), otherwise its normal place in the page.
    const h = footer.offsetHeight || 1;
    const visible = root.classList.contains("footer-underlay")
      ? parseFloat(root.style.getPropertyValue("--footer-reveal")) || 0
      : window.innerHeight - footer.getBoundingClientRect().top;
    if (!shown && visible > h * 0.35) {
      shown = true;
      footer.classList.add("diamonds-in");
    } else if (shown && visible <= 0) {
      shown = false;
      footer.classList.add("diamonds-resetting");
      footer.classList.remove("diamonds-in");
      shuffle();
      void footer.offsetHeight; // apply the instant reset before re-enabling the fade
      footer.classList.remove("diamonds-resetting");
    }
  };
  window.addEventListener("scroll", check, { passive: true });
  window.addEventListener("resize", check);
  check();
}

function initViewportFrameSync() {
  if (!window.visualViewport) return;
  const vv = window.visualViewport;
  function sync() {
    // vv.height reports the CURRENTLY VISIBLE height, which shrinks as
    // the user pinch/trackpad-zooms in — a real, intentional part of
    // the Visual Viewport API, but wrong for what --real-vh is actually
    // for here: .viewport-frame's own height should track a genuine
    // resize (mobile toolbar show/hide) but stay completely unaffected
    // by zoom, which is otherwise just content magnification, not a
    // change in how much real screen the frame has to cover. Without
    // correcting for it, zooming in shrank this value, which shrank the
    // frame, dragging its bottom edge upward — reported live as "I
    // would just see the entire bottom of the border because it was
    // drifting upwards." Multiplying back out by vv.scale (1 at rest,
    // so a no-op then) recovers the real, zoom-invariant height: at 2x
    // zoom vv.height has halved, and this un-halves it back to the true
    // figure a genuine resize would have reported.
    document.documentElement.style.setProperty("--real-vh", `${vv.height * vv.scale}px`);
  }
  sync();
  vv.addEventListener("resize", sync);
  vv.addEventListener("scroll", sync);
}

function initPageFlashReady() {
  if (!document.documentElement.classList.contains("show-page-flash")) return;
  // Asterisk boils until .page-flash
  // finishes sliding away — see startAsteriskBoil().
  const flash = document.querySelector(".page-flash");
  const stopBoil = startAsteriskBoil([...document.querySelectorAll(".page-flash__asterisk")], "asterisk-boil-flash");
  flash?.addEventListener("animationend", (e) => {
    if (e.target === flash && e.animationName === "page-flash-slide") stopBoil();
  });
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      document.documentElement.classList.add("page-flash-ready");
    });
  });
}

function initHeaderReady() {
  const header = document.querySelector(".site-header");
  if (!header) return;

  let settled = false;
  const markReady = () => {
    if (settled) return;
    settled = true;
    document.body.classList.add("header-ready");
    header.removeEventListener("transitionend", onDone);
    header.removeEventListener("animationend", onDone);
  };
  const onDone = (e) => {
    if (e.target === header) markReady();
  };

  const hasIntroReveal = header.classList.contains("intro-reveal--drop");
  const hasPageFlash = document.documentElement.classList.contains("show-page-flash");
  if (!hasIntroReveal && !hasPageFlash) {
    markReady();
    return;
  }
  header.addEventListener("transitionend", onDone);
  header.addEventListener("animationend", onDone);

  // Must never fire before the entrance it's covering for can actually
  // finish — a fixed 3000ms guess used to fire well before the homepage's
  // own .intro-reveal--drop transition (gated on --intro-delay, up to
  // ~4870ms) even STARTS. Since body.header-ready's own .site-header rule
  // declares its own `transition` shorthand (for `height`) at HIGHER
  // specificity than .intro-reveal--drop's, adding it early doesn't just
  // race harmlessly — it silently REPLACES the opacity/transform
  // transition outright (shorthand properties replace, not merge; see
  // that rule's own comment), snapping the header to fully visible with
  // no animation ever having played. Reading the header's own (already
  // elapsed-time-corrected, see initIntroReveal()) --intro-delay here
  // instead means this stays correct if that delay ever changes, rather
  // than needing a second hardcoded number kept in sync with it by hand.
  const introDelay = hasIntroReveal ? parseFloat(header.style.getPropertyValue("--intro-delay")) || 0 : 0;
  const pageFlashEnd = hasPageFlash ? 2250 - PAGE_FLASH_PRE_MS : 0; // 1.8s delay + 0.45s duration, see page-flash-header-drop
  const SAFETY_BUFFER_MS = 500;
  setTimeout(markReady, Math.max(introDelay + 450, pageFlashEnd) + SAFETY_BUFFER_MS);
}

// The Instagram feed's caption doesn't render on the card itself (see
// that section's own HTML comment) — hovering (or focusing, for
// keyboard users) a .instagram-card shows ITS OWN data-caption text
// inside the sticky text panel instead, per the reference mockup.
// Event-delegated on the whole section (one pair of listeners, not one
// per card) — same convention as initEditionLightbox()'s own click
// handling below. mouseover/mouseout (not mouseenter/mouseleave,
// neither of which bubble) is what makes delegation possible at all;
// the relatedTarget checks are what stop them firing again on every
// move between a card's own children (the cover div, the image) even
// though the cursor never actually left the card.
function initInstagramHoverCaption() {
  const feed = document.querySelector(".instagram-feed");
  const captionEl = document.querySelector(".instagram-feed__hover-caption");
  if (!feed || !captionEl) return;

  // .is-showing drives the caption's grow-then-text animation (see
  // .instagram-feed__hover-caption in style.css). It's only restarted
  // when a DIFFERENT card is entered: mouseover also fires on every
  // move between a card's own children, and replaying it on those
  // would make the box flicker.
  let currentCard = null;
  const show = (card) => {
    if (card === currentCard) return;
    currentCard = card;
    captionEl.textContent = card.dataset.caption || "";
    captionEl.classList.remove("is-showing");
    void captionEl.offsetWidth; // restart the animation
    captionEl.classList.add("is-showing");
    feed.classList.add("instagram-feed--hovering");
  };
  const hide = () => {
    currentCard = null;
    captionEl.classList.remove("is-showing");
    feed.classList.remove("instagram-feed--hovering");
  };

  feed.addEventListener("mouseover", (e) => {
    const card = e.target.closest(".instagram-card");
    if (card) show(card);
  });
  feed.addEventListener("mouseout", (e) => {
    const card = e.target.closest(".instagram-card");
    if (card && !card.contains(e.relatedTarget)) hide();
  });
  // focusin/focusout (unlike focus/blur) DO bubble, so these can be
  // delegated here the same way as the mouse pair above.
  feed.addEventListener("focusin", (e) => {
    const card = e.target.closest(".instagram-card");
    if (card) show(card);
  });
  feed.addEventListener("focusout", (e) => {
    const card = e.target.closest(".instagram-card");
    if (card && !card.contains(e.relatedTarget)) hide();
  });
}

// The 2nd (right) post column starts higher than the 1st (see
// .instagram-feed__col--offset's own negative margin-top in style.css)
// and, per explicit follow-up, should also drift slightly SLOWER than
// the 1st as the page scrolls, for "a staggered almost parallax
// sensation" — this is what adds that drift on top of the static CSS
// offset (a separate property — a transform here, margin-top there —
// so the two don't fight over the same one). 0.25, not 0.1 — bumped
// per explicit follow-up that the drift read as too subtle.
const INSTAGRAM_COL_PARALLAX_STRENGTH = 0.25;
// Caps how far the drift can grow — without this, scrolledPast (below)
// keeps growing for as long as the user keeps scrolling the REST OF THE
// PAGE, not just this section (rect.top only ever gets more negative
// the further down the page they go, with nothing to stop it once
// they've scrolled past this section entirely). Reported live: this
// let the column drift an unbounded amount, eventually dragging its
// posts down past .instagram-feed__more's own margin-top clearance and
// overlapping the "Browse more" button — widening that margin alone
// couldn't fix it, since the drift just kept growing to match/exceed
// whatever clearance was given. 150px is comfortably more than this
// column's own -25% starting offset (see .instagram-feed__col--offset
// in style.css) ever needs to visually catch up, so the effect still
// reads as a real, if capped, parallax drift.
const INSTAGRAM_COL_PARALLAX_MAX_PX = 150;
function initInstagramColumnParallax() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const col = document.querySelector(".instagram-feed__col--offset");
  const section = document.querySelector(".instagram-feed");
  if (!col || !section) return;

  const update = () => {
    // rect.top goes negative as the section scrolls up past the
    // viewport's own top edge — clamped to never go below 0 first, so
    // the column sits at its plain CSS starting offset (no added drift
    // yet) the whole time the section is still below the viewport,
    // rather than picking up a head start before it's even in view.
    // Also clamped at the top end (INSTAGRAM_COL_PARALLAX_MAX_PX *
    // strength — see that constant's own comment) so the drift stops
    // growing once it's reached its cap, instead of continuing forever
    // as the user scrolls past this section into later ones.
    const scrolledPast = Math.min(
      INSTAGRAM_COL_PARALLAX_MAX_PX / INSTAGRAM_COL_PARALLAX_STRENGTH,
      Math.max(0, -section.getBoundingClientRect().top)
    );
    col.style.transform = `translateY(${scrolledPast * INSTAGRAM_COL_PARALLAX_STRENGTH}px)`;
  };

  let ticking = false;
  const scheduleUpdate = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      update();
      ticking = false;
    });
  };

  update();
  window.addEventListener("scroll", scheduleUpdate, { passive: true });
  window.addEventListener("resize", scheduleUpdate);
}

// Lets a finished edition's publication-card (see the data-pdf attribute
// added to Volume 1's <article> in index.html/publications/index.html —
// deliberately NOT added to Volume 2/3's cards, which have no finished
// PDF to show yet) open as a click-through page-by-page viewer instead of
// sitting there doing nothing. The whole lightbox is built here rather
// than hand-written in every page's own HTML (same "generated, not
// duplicated" reasoning as the featured-carousel's indicators above) —
// one <article data-pdf="..."> is all a page needs to add to opt in.
//
// Rendering uses pdf.js (Mozilla's PDF renderer), loaded from a CDN only
// on first click rather than unconditionally at page load — this site
// already ships several multi-MB illustration images, and pdf.js itself
// plus a real edition PDF would add real weight to every single page
// load for a feature most visitors never open. Deferring the fetch to
// the actual click means that cost is only ever paid by someone who
// wants it.
function initEditionLightbox() {
  const PDFJS_VERSION = "3.11.174";
  const PDFJS_SCRIPT_URL = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${PDFJS_VERSION}/pdf.min.js`;
  const PDFJS_WORKER_URL = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${PDFJS_VERSION}/pdf.worker.min.js`;
  // Renders at 3x the page's native size so the canvas stays crisp on
  // retina displays even though CSS (.edition-lightbox__canvas) then
  // scales it back down to fit the viewport — was 2x, bumped to give
  // setZoomed()'s own full-screen-fill zoom (see its comment) enough
  // real pixels to upscale into without visibly blurring.
  const RENDER_SCALE = 3;

  let overlay = null;
  let canvasEl, pageWrapEl, titleEl, pageCountEl, prevBtn, nextBtn, closeBtn, fullscreenBtn;
  let pdfjsLoadPromise = null;
  let currentDoc = null;
  let currentDocUrl = null;
  let currentPage = 1;
  let lastShownPage = 1; // last page actually drawn on the canvas
  let renderToken = 0; // guards against a slow previous render landing after a newer one started
  let currentRenderTask = null; // pdf.js refuses a 2nd concurrent render() on the same canvas
  let lastFocusedEl = null;
  let isZoomed = false;
  let dragState = null; // {startX, startY, startScrollLeft, startScrollTop, moved} while a pointer is down
  let idleTimer = null;

  // 2.5s: long enough that turning a page or nudging the mouse toward a
  // button doesn't read as a flicker, short enough that it still
  // actually fades once someone's just sitting there reading.
  const FULLSCREEN_IDLE_MS = 2500;

  // Guarded on is-fullscreen — the UI never auto-hides in the normal
  // windowed view (only fullscreen's own "read the page, not the
  // chrome" framing calls for that), so this is a no-op there rather
  // than silently arming a timer that'd fade controls someone didn't
  // ask to have hidden.
  function armIdleTimer() {
    if (overlay) overlay.classList.remove("is-idle");
    clearTimeout(idleTimer);
    if (!overlay || !overlay.classList.contains("is-fullscreen")) return;
    idleTimer = setTimeout(() => overlay.classList.add("is-idle"), FULLSCREEN_IDLE_MS);
  }
  function clearIdleTimer() {
    clearTimeout(idleTimer);
    if (overlay) overlay.classList.remove("is-idle");
  }

  // Lower bound: guarantees a real zoom even in the unusual case neither
  // fill ratio below clears 1 (e.g. an oddly tiny page on a small
  // viewport). Upper bound: stays under RENDER_SCALE's 3x headroom over
  // the small, windowed (pre-zoom) fitted size — going all the way to 3x
  // would use up that ENTIRE margin, leaving nothing to spare before real
  // upscaling-past-rendered-pixels blur sets in.
  const MIN_ZOOM_SCALE = 1.7;
  const MAX_ZOOM_SCALE = 2.6;

  // The canvas's own fitted (unzoomed) size, measured once right before
  // setZoomed(true) applies a scale — kept around (rather than a plain
  // local variable) so applyZoomScale() below can reuse it without
  // re-measuring. Cleared back to null once fully zoomed back out, so
  // the NEXT zoom-in re-measures fresh rather than reusing a stale rect
  // from before a page turn, a window resize, or a fullscreen toggle
  // changed what "fitted size" even means.
  let zoomBaseRect = null;

  // Explicit px width/height (derived from zoomBaseRect), not a CSS
  // transform: a transform leaves the element's layout box (and so
  // .edition-lightbox__page-wrap's own scrollable overflow) at its
  // pre-transform size in some browsers, which would make the zoomed-in
  // page bigger to look at but impossible to pan around via scroll.
  // Setting real width/height instead grows the actual layout box, which
  // is what .edition-lightbox__page-wrap.is-zoomed's own overflow:auto
  // (see style.css) needs to have anything to scroll.
  function applyZoomScale(scale) {
    const clamped = Math.min(MAX_ZOOM_SCALE, Math.max(1, scale));
    const zoomed = clamped > 1;
    isZoomed = zoomed;
    pageWrapEl.classList.toggle("is-zoomed", zoomed);
    overlay.classList.toggle("is-zoomed", zoomed);
    canvasEl.style.cursor = zoomed ? "grab" : "zoom-in";
    if (zoomed) {
      canvasEl.style.width = `${zoomBaseRect.width * clamped}px`;
      canvasEl.style.height = `${zoomBaseRect.height * clamped}px`;
    } else {
      canvasEl.style.width = "";
      canvasEl.style.height = "";
      pageWrapEl.scrollTop = 0;
      pageWrapEl.scrollLeft = 0;
      zoomBaseRect = null;
    }
  }

  // The click-to-zoom toggle: jumps straight to a scale that FILLS the
  // screen (like object-fit: cover — the LARGER of the two fill ratios
  // below, so neither axis comes up short), not just the small windowed
  // fit enlarged by a flat multiplier — a flat multiplier off a page
  // that was already letterboxed down to fit 82vw/74vh could still land
  // smaller than the full viewport in both axes, defeating "fills the
  // whole screen" per explicit request. Trackpad pinch/ctrl-scroll is
  // deliberately NOT handled here (or anywhere else in this viewer) —
  // an earlier pass DID intercept it to scale the canvas directly, which
  // was reverted per explicit follow-up: that blocked the browser's own
  // native page-zoom, which is what was actually wanted ("the default
  // laptop behavior of freely zooming into a page"), not a custom
  // canvas-relative one. Leaving wheel/gesture events alone here is what
  // lets that native zoom reach the browser unobstructed.
  function setZoomed(zoomed) {
    if (zoomed === isZoomed) return;
    if (zoomed) {
      // Measured BEFORE any class toggling below, deliberately — the
      // .is-zoomed rules that follow strip the canvas's max-width/
      // max-height (see style.css), so measuring after would read its
      // native raster size (RENDER_SCALE=3x the page's real size) instead
      // of the small fitted display size this scale is actually meant to
      // multiply, landing on a wildly oversized canvas (confirmed live:
      // several thousand px, most of it scrolled off past the top-left
      // with no visible way back — this was the actual cause of "only
      // zooms into the top-left corner").
      zoomBaseRect = canvasEl.getBoundingClientRect();
      const fillScale = Math.max(window.innerWidth / zoomBaseRect.width, window.innerHeight / zoomBaseRect.height);
      applyZoomScale(Math.min(MAX_ZOOM_SCALE, Math.max(MIN_ZOOM_SCALE, fillScale)));
    } else {
      applyZoomScale(1);
    }
  }

  // Click-to-toggle and drag-to-pan share the same pointer gesture — this
  // is what actually distinguishes them: a genuine drag moves the pointer
  // more than DRAG_CLICK_THRESHOLD_PX before release, a plain click
  // doesn't. Using pointer events (not mouse+touch separately) covers
  // mouse, touch, and pen through one code path; touch-action:none on
  // the zoomed canvas (see style.css) stops the browser's own native
  // touch-scroll from also grabbing the same gesture, which would
  // otherwise fight this JS-driven scroll for control mid-drag.
  const DRAG_CLICK_THRESHOLD_PX = 6;

  function onCanvasPointerDown(e) {
    if (!isZoomed) return;
    dragState = {
      startX: e.clientX,
      startY: e.clientY,
      startScrollLeft: pageWrapEl.scrollLeft,
      startScrollTop: pageWrapEl.scrollTop,
      moved: false,
    };
    // Wrapped: real browsers can occasionally reject this (pointer
    // already gone by the time it's called — e.g. a fast synthetic
    // pointercancel, some Safari versions historically), and an
    // uncaught NotFoundError here would abort this handler before
    // dragState is ever read, breaking the click-vs-drag distinction
    // for that whole gesture. Losing capture just means a drag that
    // exits the canvas mid-gesture might stop tracking a bit early —
    // harmless compared to that.
    try {
      canvasEl.setPointerCapture(e.pointerId);
    } catch {}
  }
  function onCanvasPointerMove(e) {
    if (!dragState) return;
    const dx = e.clientX - dragState.startX;
    const dy = e.clientY - dragState.startY;
    if (!dragState.moved && Math.hypot(dx, dy) > DRAG_CLICK_THRESHOLD_PX) {
      dragState.moved = true;
      canvasEl.style.cursor = "grabbing";
    }
    if (dragState.moved) {
      pageWrapEl.scrollLeft = dragState.startScrollLeft - dx;
      pageWrapEl.scrollTop = dragState.startScrollTop - dy;
    }
  }
  function onCanvasPointerUp(e) {
    // No dragState at all (not zoomed, see onCanvasPointerDown's own
    // guard) means every pointerdown->pointerup on the canvas is a plain
    // click — always toggle zoom (on) in that case.
    const wasDrag = dragState ? dragState.moved : false;
    if (dragState) {
      try {
        canvasEl.releasePointerCapture(e.pointerId);
      } catch {}
      canvasEl.style.cursor = "grab";
      dragState = null;
    }
    if (!wasDrag) setZoomed(!isZoomed);
  }
  // A cancelled gesture (e.g. the OS interrupting a drag mid-swipe with
  // its own system gesture) never fires pointerup — without this,
  // dragState would just stay set, silently panning on the NEXT
  // unrelated pointermove that happens to fire before another real
  // pointerdown. No zoom toggle here: a cancel isn't a completed click.
  function onCanvasPointerCancel() {
    dragState = null;
    if (isZoomed) canvasEl.style.cursor = "grab";
  }

  function loadPdfJs() {
    if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
    if (pdfjsLoadPromise) return pdfjsLoadPromise;
    pdfjsLoadPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = PDFJS_SCRIPT_URL;
      script.onload = () => {
        window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER_URL;
        resolve(window.pdfjsLib);
      };
      script.onerror = () => reject(new Error("pdf.js failed to load"));
      document.head.appendChild(script);
    });
    return pdfjsLoadPromise;
  }

  function buildOverlay() {
    const el = document.createElement("div");
    el.className = "edition-lightbox";
    // Prev/next/close reuse the site's real .diamond-cta markup shape
    // (rotated-square diamond + .diamond-cta--tight sizing) — pure
    // stroke at rest, filling brown (--color-dark) on hover. (An earlier
    // pass tried a fancier "cream fill with the icon cut out as a hole
    // revealing the blurred backdrop" effect via an SVG mask — reverted
    // per explicit follow-up, it didn't read well live; this simpler
    // brown fill was the fallback offered at the time.)
    // Close/prev/next are direct children of the overlay itself
    // (siblings of .edition-lightbox__frame, not inside it) since
    // they're pinned to the actual SCREEN edges, not to the frame's own
    // (narrower) content column — see their own CSS.
    el.innerHTML = `
      <div class="edition-lightbox__backdrop"></div>
      <button type="button" class="edition-lightbox__fullscreen diamond-cta diamond-cta--tight" aria-label="Enter fullscreen">
        <span class="edition-lightbox__fullscreen-icon edition-lightbox__fullscreen-icon--enter" aria-hidden="true"></span>
        <span class="edition-lightbox__fullscreen-icon edition-lightbox__fullscreen-icon--exit" aria-hidden="true"></span>
      </button>
      <button type="button" class="edition-lightbox__close diamond-cta diamond-cta--tight" aria-label="Close">
        <span class="edition-lightbox__close-glyph"></span>
      </button>
      <button type="button" class="edition-lightbox__nav edition-lightbox__nav--prev diamond-cta diamond-cta--tight" aria-label="Previous page" disabled>
        <span class="arrow-glyph">
          <div class="edition-lightbox__nav-arrow" aria-hidden="true"></div>
        </span>
      </button>
      <button type="button" class="edition-lightbox__nav edition-lightbox__nav--next diamond-cta diamond-cta--tight" aria-label="Next page" disabled>
        <span class="arrow-glyph">
          <div class="edition-lightbox__nav-arrow" aria-hidden="true"></div>
        </span>
      </button>
      <div class="edition-lightbox__frame" role="dialog" aria-modal="true" aria-label="Edition viewer">
        <p class="edition-lightbox__title"></p>
        <div class="edition-lightbox__page-wrap">
          <div class="edition-lightbox__skeleton" aria-hidden="true"></div>
          <canvas class="edition-lightbox__canvas"></canvas>
        </div>
        <p class="edition-lightbox__page-count"></p>
      </div>
    `;
    document.body.appendChild(el);

    canvasEl = el.querySelector(".edition-lightbox__canvas");
    pageWrapEl = el.querySelector(".edition-lightbox__page-wrap");
    titleEl = el.querySelector(".edition-lightbox__title");
    pageCountEl = el.querySelector(".edition-lightbox__page-count");
    prevBtn = el.querySelector(".edition-lightbox__nav--prev");
    nextBtn = el.querySelector(".edition-lightbox__nav--next");
    closeBtn = el.querySelector(".edition-lightbox__close");
    fullscreenBtn = el.querySelector(".edition-lightbox__fullscreen");

    el.querySelector(".edition-lightbox__backdrop").addEventListener("click", closeLightbox);
    closeBtn.addEventListener("click", closeLightbox);
    prevBtn.addEventListener("click", () => goToPage(currentPage - 1));
    nextBtn.addEventListener("click", () => goToPage(currentPage + 1));
    canvasEl.style.cursor = "zoom-in";
    canvasEl.addEventListener("pointerdown", onCanvasPointerDown);
    canvasEl.addEventListener("pointermove", onCanvasPointerMove);
    canvasEl.addEventListener("pointerup", onCanvasPointerUp);
    canvasEl.addEventListener("pointercancel", onCanvasPointerCancel);
    fullscreenBtn.addEventListener("click", () => {
      // Toggling is deliberately just a request out to the browser, not
      // a class flip here — is-fullscreen only ever actually gets set
      // from the fullscreenchange listener below, which is the ONE
      // source of truth for whether we're really in fullscreen (it also
      // fires for exits this button had nothing to do with — Escape,
      // the browser's own fullscreen-exit chrome — so a class toggled
      // straight from this click would drift out of sync with reality
      // the first time someone left fullscreen any other way).
      if (document.fullscreenElement) document.exitFullscreen();
      else el.requestFullscreen().catch(() => {});
    });
    document.addEventListener("fullscreenchange", () => {
      const active = document.fullscreenElement === el;
      el.classList.toggle("is-fullscreen", active);
      fullscreenBtn.setAttribute("aria-label", active ? "Exit fullscreen" : "Enter fullscreen");
      // Fullscreen mode fits each WHOLE page to the screen (contain —
      // see .edition-lightbox.is-fullscreen .edition-lightbox__canvas in
      // style.css); the click-to-zoom feature deliberately overflows
      // instead (cover, for inspecting fine detail — see setZoomed()'s
      // own comment). Leaving a stale zoom active across THIS switch
      // would size the canvas off whichever base it was measured against
      // before the switch, mismatched against the new one.
      setZoomed(false);
      if (active) armIdleTimer();
      else clearIdleTimer();
    });
    // Auto-hide the UI/title (fullscreen only — see armIdleTimer()'s own
    // guard) after a stretch with no cursor activity, per explicit
    // request: a page filling the whole screen reads more like actually
    // looking at the page, not a viewer chrome, once the controls aren't
    // permanently sitting on top of it. pointerdown (not just
    // pointermove) also counts as activity — a click-to-zoom or a
    // prev/next tap without any preceding hover (a touch, or a mouse
    // that was already sitting still directly over a button) should
    // reset the timer too, not just wait for movement that never comes.
    el.addEventListener("pointermove", armIdleTimer);
    el.addEventListener("pointerdown", armIdleTimer);

    document.addEventListener("keydown", (e) => {
      if (!el.classList.contains("is-open")) return;
      if (e.key === "Escape") {
        // The browser's own fullscreen handling already exits fullscreen
        // on Escape by itself (fires the fullscreenchange listener
        // above) — closing the WHOLE lightbox on the same keystroke,
        // on top of that, would skip a step every fullscreen video
        // player's own convention trains people to expect: Escape backs
        // out one layer at a time, not both at once.
        if (document.fullscreenElement) return;
        closeLightbox();
      } else if (e.key === "ArrowLeft") goToPage(currentPage - 1);
      else if (e.key === "ArrowRight") goToPage(currentPage + 1);
    });

    return el;
  }

  // The page COUNT only ever needs the document's total page count (known
  // the instant getDocument() resolves, before any page is actually
  // rendered/rasterized) — updating it here, synchronously with
  // navigation, is what lets every page turn after the first feel instant
  // instead of showing a "Loading…" flash while pdf.js rasterizes pixels
  // it hasn't even started drawing yet.
  function updatePageUi(pageNum, totalPages) {
    pageCountEl.textContent = `${pageNum} / ${totalPages}`;
    prevBtn.disabled = pageNum <= 1;
    nextBtn.disabled = pageNum >= totalPages;
  }

  function renderPage(pageNum) {
    const doc = currentDoc;
    const token = ++renderToken;
    // Cancelling (rather than just ignoring) the still-running previous
    // render is what actually frees the canvas for THIS render to use —
    // the token check below only guards against a stale render's result
    // landing late, it doesn't stop pdf.js from still being mid-draw.
    if (currentRenderTask) {
      currentRenderTask.cancel();
      currentRenderTask = null;
    }
    // Only reachable now that pages download on demand (see getDocument()
    // in openLightbox()): if the connection drops before a page's bytes
    // arrive, step back to the last page that did show, so the counter
    // doesn't claim a page that isn't on screen and pressing next again
    // retries it.
    const onLoadFailed = (err) => {
      if (token !== renderToken) return;
      if (err && err.name === "RenderingCancelledException") return;
      currentRenderTask = null;
      docNeedsReopen = true;
      currentPage = lastShownPage;
      updatePageUi(lastShownPage, doc.numPages);
      pageCountEl.textContent = "Couldn't load that page. Check your connection and try again.";
    };
    doc.getPage(pageNum).then((page) => {
      if (token !== renderToken) return; // a newer page/doc was requested meanwhile
      const viewport = page.getViewport({ scale: RENDER_SCALE });
      canvasEl.width = viewport.width;
      canvasEl.height = viewport.height;
      const ctx = canvasEl.getContext("2d");
      const task = page.render({ canvasContext: ctx, viewport });
      currentRenderTask = task;
      task.promise.then(
        () => {
          if (token !== renderToken) return;
          currentRenderTask = null;
          // Only actually matters the first time (crossfades the shimmer
          // skeleton out) — a no-op re-add on every later page turn.
          pageWrapEl.classList.add("is-ready");
          lastShownPage = pageNum;
          prefetchPage(doc, pageNum + 1);
        },
        (err) => {
          // Rejects when cancel() above interrupts it — expected, not an
          // error, whichever render actually wins updates the canvas
          // instead.
          if (token !== renderToken) return;
          currentRenderTask = null;
          onLoadFailed(err);
        }
      );
    }, onLoadFailed);
  }

  // With range loading (see getDocument() in openLightbox()), a page's
  // bytes are only downloaded when it's first needed. Asking pdf.js for
  // the next page's operator list loads that page's images and fonts in
  // the background while someone is still reading the current one, so
  // turning the page doesn't wait on the network. One page ahead only,
  // so bytes stay close to what's actually read.
  const prefetched = new WeakMap(); // doc -> Set of page numbers
  function prefetchPage(doc, pageNum) {
    if (!doc || pageNum < 1 || pageNum > doc.numPages) return;
    let seen = prefetched.get(doc);
    if (!seen) prefetched.set(doc, (seen = new Set()));
    if (seen.has(pageNum)) return;
    seen.add(pageNum);
    doc
      .getPage(pageNum)
      .then((page) => page.getOperatorList())
      .catch(() => seen.delete(pageNum)); // a dropped connection: try again on the next turn
  }

  function openPdf(url) {
    return loadPdfJs().then((pdfjsLib) =>
      // Fetch only the pieces of the PDF the page being shown needs
      // (HTTP range requests, which GitHub Pages supports), instead of
      // pdf.js's default of streaming the WHOLE file in the background.
      // The edition PDFs are 22-66 MB. Measured 2026-12-26: opening
      // Volume 1 downloaded all 66 MB; now about 3 MB for page 1, plus
      // roughly 0.5-1.3 MB per page actually read. prefetchPage() below
      // keeps page turns quick by loading the next page early. Default
      // 64 KB chunks measured fastest on slow phone connections
      // (256 KB and 1 MB chunks were slower).
      pdfjsLib.getDocument({
        url,
        disableStream: true,
        disableAutoFetch: true,
      }).promise
    );
  }

  // Set when a page couldn't download (dropped connection). pdf.js keeps
  // that failure cached inside the open document, so the next page turn
  // reopens the edition (a few small requests) instead of failing forever.
  let docNeedsReopen = false;

  function goToPage(pageNum) {
    if (!currentDoc) return;
    const clamped = Math.min(Math.max(pageNum, 1), currentDoc.numPages);
    if (clamped === currentPage) return;
    // Reset before, not after, navigating — a stale zoomed-in px size
    // measured off the OLD page would otherwise briefly stretch/misfit
    // the new page's own canvas until the next render() replaces it.
    setZoomed(false);
    currentPage = clamped;
    updatePageUi(clamped, currentDoc.numPages);
    if (docNeedsReopen) {
      const stale = currentDoc;
      openPdf(currentDocUrl).then(
        (doc) => {
          if (currentDoc !== stale) return; // closed/switched meanwhile
          docNeedsReopen = false;
          currentDoc = doc;
          stale.destroy();
          renderPage(currentPage);
        },
        () => {
          if (currentDoc !== stale) return;
          currentPage = lastShownPage;
          pageCountEl.textContent = "Couldn't load that page. Check your connection and try again.";
        }
      );
      return;
    }
    renderPage(clamped);
  }

  function openLightbox(card) {
    const url = card.dataset.pdf;
    if (!overlay) overlay = buildOverlay();

    lastFocusedEl = document.activeElement;
    document.body.classList.add("edition-lightbox-open");
    titleEl.textContent = card.dataset.pdfTitle || "";
    setZoomed(false);
    // Same double-rAF idiom initPageFlashReady()/initSplitCtaReveal() use
    // elsewhere in this file for the identical problem: a style change
    // right after inserting a new element can get coalesced with that
    // insertion into one style pass, with no committed "before" state to
    // transition from, so the fade/scale/blur entrance silently never
    // plays — just jumps straight to the open state. A single forced
    // reflow (offsetHeight) was tried first here and still wasn't enough
    // (confirmed live: still snapping straight to fully-open with no
    // visible fade). One rAF fires before the browser has necessarily
    // PAINTED the frame it's scheduled against; only the 2nd rAF is
    // guaranteed to run after that real paint has landed, so THIS is the
    // first point it's actually safe to start the transition from.
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        overlay.classList.add("is-open");
        closeBtn.focus();
      });
    });

    if (currentDocUrl === url && currentDoc && !docNeedsReopen) {
      currentPage = 1;
      lastShownPage = 1;
      updatePageUi(1, currentDoc.numPages);
      renderPage(1);
      return;
    }

    // A different (or first-ever) edition: the shimmer skeleton is what
    // covers this wait, not page-count text — reset it so a PREVIOUSLY
    // opened edition's finished canvas doesn't flash in for a split
    // second before this one's own first page is ready.
    pageWrapEl.classList.remove("is-ready");
    pageCountEl.textContent = "";
    prevBtn.disabled = true;
    nextBtn.disabled = true;
    openPdf(url)
      .then((doc) => {
        if (currentDoc) currentDoc.destroy();
        docNeedsReopen = false;
        currentDoc = doc;
        currentDocUrl = url;
        currentPage = 1;
        lastShownPage = 1;
        updatePageUi(1, doc.numPages);
        renderPage(1);
      })
      .catch(() => {
        pageCountEl.textContent = "Couldn't load this edition — try again shortly.";
      });
  }

  function closeLightbox() {
    if (!overlay) return;
    // Otherwise closing the lightbox from INSIDE fullscreen would leave
    // the browser sitting in fullscreen with nothing of ours left in it
    // — the fullscreenchange listener's own el.classList.toggle("is-
    // fullscreen", ...) still runs once this resolves, so is-fullscreen
    // doesn't need clearing here too.
    if (document.fullscreenElement === overlay) document.exitFullscreen();
    overlay.classList.remove("is-open");
    document.body.classList.remove("edition-lightbox-open");
    setZoomed(false);
    if (lastFocusedEl) lastFocusedEl.focus();
  }

  // Delegated on document (not bound per-card): this used to be a plain
  // cards.forEach(...) loop, back when "every [data-pdf] card that will
  // ever exist on this page" was a fair assumption for a real, one-shot
  // page load. It no longer is — initPublicationFamilyTransitions()
  // swaps <main> in place for publications/essays/interviews/narratives/
  // outreach navigation without a real reload, so the publications hub's
  // own edition cards can appear (or reappear, as fresh DOM nodes with
  // no listeners of their own) well after this function's one-time call
  // at DOMContentLoaded. Delegation means new cards work automatically,
  // with no matching re-init call needed after a swap. buildOverlay()
  // above already only ever runs once (guarded by `if (!overlay)` in
  // openLightbox()), so this is the only part of this function that
  // actually needed to survive a card being replaced.
  document.addEventListener("click", (e) => {
    const card = e.target.closest("[data-pdf]");
    if (card) openLightbox(card);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    const card = e.target.closest("[data-pdf]");
    if (!card) return;
    e.preventDefault();
    openLightbox(card);
  });
}

// Bottom-right announcement toast. Its on/off switch, message and
// optional link live in content/announcement.json — edited by board
// members through the CMS at /admin ("Site settings → Announcement
// toast"), no code needed. Fetched live on every load (cache: no-store)
// rather than baked into the HTML, so a save in the CMS reaches the live
// site as soon as GitHub Pages redeploys, with no build step.
const ANNOUNCEMENT_URL = "/content/announcement.json";
const TOAST_AUTO_DISMISS_MS = 30000;

function loadAnnouncement() {
  return fetch(ANNOUNCEMENT_URL, { cache: "no-store" })
    .then((r) => (r.ok ? r.json() : null))
    .catch(() => null);
}

// Animates in once the intro sequence has genuinely finished
// (the homepage's own elaborate hero choreography, or — on every other
// page — the near-immediate point initIntroReveal() itself treats as
// "finished" there, see that function's own early-return for pages with
// no .intro-reveal elements), not on a fixed timer of its own that could
// land mid-hero and compete with it for attention. Self-dismisses after
// TOAST_AUTO_DISMISS_MS, or immediately on the close button — whichever
// comes first.
function initApplicationsToast() {
  loadAnnouncement().then((a) => {
    if (!a || !a.enabled || !String(a.message || "").trim()) return;
    // sessionStorage, not localStorage: "once per session" per explicit
    // request — reappears on a fresh visit (new tab/browser launch) but
    // not on every click to another page within the same visit, since
    // this is a plain multi-page site where every navigation re-runs this
    // function from scratch on load. sessionStorage persists across those
    // page loads (unlike an in-memory flag, which can't survive one) but
    // clears once the tab/browser closes, unlike localStorage. The key
    // includes the message itself, so a NEW announcement still shows to
    // someone who already dismissed the previous one this session.
    const sessionKey = `announcementToastShown:${a.message}`;
    try {
      if (sessionStorage.getItem(sessionKey)) return;
    } catch {}
    const show = () => {
      try {
        sessionStorage.setItem(sessionKey, "true");
      } catch {}
      showAnnouncementToast(a);
    };
    if (document.body.classList.contains("intro-finished")) show();
    else document.addEventListener("introfinished", show, { once: true });
  });
}

// Builds and animates one toast from an announcement object
// ({ message, link_text, link_url }). Also used by the dev panel's
// "Preview toast" button. Text is set via textContent, never innerHTML,
// so whatever gets typed into the CMS can't inject markup.
function showAnnouncementToast(a) {
  // Only ever one at a time (the dev preview can be clicked repeatedly).
  document.querySelectorAll(".applications-toast").forEach((old) => old.remove());
  {
    const el = document.createElement("div");
    el.className = "applications-toast";
    el.setAttribute("role", "status");
    el.innerHTML = `
      <div class="applications-toast__surface">
        <p class="applications-toast__text"></p>
        <button type="button" class="applications-toast__close" aria-label="Dismiss">
          <span class="applications-toast__close-glyph"></span>
        </button>
      </div>
    `;
    const textEl = el.querySelector(".applications-toast__text");
    textEl.textContent = String(a.message || "").trim();
    const linkText = String(a.link_text || "").trim();
    const linkUrl = String(a.link_url || "").trim();
    if (linkText && /^https?:\/\//i.test(linkUrl)) {
      const link = document.createElement("a");
      link.className = "applications-toast__link";
      link.href = linkUrl;
      link.target = "_blank";
      link.rel = "noopener";
      link.textContent = linkText;
      textEl.append(" ", link);
    }
    document.body.appendChild(el);

    // Real pixel values for the width grow — see .applications-toast's
    // own comment for why this is a real `width` transition rather than
    // clip-path or transform:scale. Measured immediately after insertion
    // (before anything below touches this element's style), same idiom
    // positionHeroAsterisk() uses elsewhere in this file: real rendered
    // values, not guessed numbers, so this holds up regardless of
    // viewport width or how long the message text ends up being.
    const naturalWidth = el.offsetWidth;
    const squareSize = el.offsetHeight;

    // The ≤480px breakpoint (see that media query in style.css) turns
    // this into a full-width bar via left/right, not a right-anchored
    // floating card — there's no "square growing into the corner" to
    // animate there (the bar already spans the full available width),
    // so this skips setting an inline `width` entirely on that
    // breakpoint and just leaves the opacity fade to run on its own.
    // Checked once up front (not re-checked on resize): this only
    // matters for THIS toast's one entrance animation, not for anything
    // that needs to keep tracking the breakpoint afterward.
    const isMobileBar = window.matchMedia("(max-width: 480px)").matches;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (!isMobileBar && !reduceMotion) {
      el.style.width = `${squareSize}px`;
    }

    let dismissTimer = null;
    let dismissed = false;
    function dismiss() {
      if (dismissed) return;
      dismissed = true;
      clearTimeout(dismissTimer);
      // Shrinks back to the exact same square it grew from, in step
      // with __text/__close fading out — mirrors the entrance instead
      // of leaving a full-width, empty-looking card sitting there while
      // only the text fades.
      if (!isMobileBar && !reduceMotion) el.style.width = `${squareSize}px`;
      el.classList.remove("is-open");
      // Matches the total entrance duration below (0.2s fade-in delay +
      // 0.6s width grow = 0.8s) — not read from CSS live since there's
      // nothing else on this page that needs the two kept in sync
      // automatically the way, say, setZoomed()'s own CSS-driven sizing
      // does.
      setTimeout(() => el.remove(), 800);
    }
    el.querySelector(".applications-toast__close").addEventListener("click", dismiss);
    dismissTimer = setTimeout(dismiss, TOAST_AUTO_DISMISS_MS);

    // Same double-rAF idiom used elsewhere in this file (openLightbox(),
    // initPageFlashReady()) for the identical problem: adding is-open in
    // the SAME task that just inserted the element can get coalesced
    // into one style pass with no committed "before" state to transition
    // from, silently skipping the fade/grow-in entirely.
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        el.classList.add("is-open");
        if (!isMobileBar && !reduceMotion) {
          el.style.width = `${naturalWidth}px`;
          // Clears the inline width once the grow has genuinely
          // finished, so this doesn't stay pinned to a stale measured
          // value if the viewport is resized later while the toast is
          // still showing — style.css's own max-width/left/right rules
          // take back over for anything after this point.
          setTimeout(() => {
            if (!dismissed) el.style.width = "";
          }, 800);
        }
      });
    });
  }
}

// Only on the real public domain: sends the nav's own "Get Involved" item
// straight to the applications form instead of the /get-involved/ page
// itself — that page is still a genuine work in progress, so visitors
// landing on pennwordforword.org shouldn't be able to reach it from the
// nav while it's unfinished. Everywhere else (localhost during
// development, the trycloudflare.com tunnel used for real-device
// testing, a future staging domain) keeps the plain in-site link, since
// those are for building/reviewing the page, not for the public to land
// on. Matched by href rather than by class/id — the link is hand-authored
// per page (index.html, about/index.html, get-involved/index.html) AND
// generated from templates/_header.html for the article/category pages,
// so this one selector covers all of them without needing a shared class
// added to each.
function initGetInvolvedLinkSwap() {
  const isPublicSite = /(^|\.)pennwordforword\.org$/.test(location.hostname);
  if (!isPublicSite) return;
  document.querySelectorAll('a[href$="get-involved/"]').forEach((a) => {
    a.href = APPLICATIONS_FORM_URL;
    a.target = "_blank";
    a.rel = "noopener";
    // The nav item itself also gets a small arrow that slides in on hover
    // (.nav__link-arrow in style.css), so visitors can tell it leaves the
    // site for the form instead of going to another page here.
    if (a.closest(".nav__links") && !a.querySelector(".nav__link-arrow")) {
      a.classList.add("nav__link--external");
      a.setAttribute("aria-label", "Get Involved (opens the application form in a new tab)");
      const arrow = document.createElement("span");
      arrow.className = "nav__link-arrow";
      arrow.setAttribute("aria-hidden", "true");
      a.appendChild(arrow);
    }
  });
}

// Testing-only tools, per explicit request — a small floating panel
// with a button that replays the homepage's own elaborate intro splash
// without needing to sit through it after every single reload while
// iterating on it. Gated on the SAME host check as
// initGetInvolvedLinkSwap() above, just inverted: that one runs ONLY on
// the real public domain, this one runs on every OTHER host (localhost,
// the trycloudflare tunnel, a future staging domain) — never on the
// live site real visitors see.
function initDevPanel() {
  const isPublicSite = /(^|\.)pennwordforword\.org$/.test(location.hostname);
  if (isPublicSite) return;
  // The intro only exists on the homepage, so the controls do too.
  if (!HAS_ELABORATE_SPLASH) return;

  const readAutoSkip = () => {
    try {
      return localStorage.getItem("wfw-dev-auto-skip") !== "0";
    } catch {
      return true;
    }
  };

  const el = document.createElement("div");
  el.className = "dev-panel";
  // data-dev-ui: doubletake's Shift+H hides it for clean screenshots.
  el.setAttribute("data-dev-ui", "");
  el.innerHTML = `
    <p class="dev-panel__label">Dev tools</p>
    <button type="button" class="dev-panel__button" data-dev="play">Play intro</button>
    <button type="button" class="dev-panel__button dev-panel__button--toggle" data-dev="auto"></button>
    <button type="button" class="dev-panel__button" data-dev="toast">Preview toast</button>
  `;
  document.body.appendChild(el);

  // Shows the toast right now with whatever content/announcement.json
  // currently says — even if it's switched off there, so a message can
  // be checked before turning it on for real. Doesn't touch the
  // once-per-visit memory, so the real toast still behaves normally.
  el.querySelector('[data-dev="toast"]').addEventListener("click", () => {
    loadAnnouncement().then((a) => {
      const message = a && String(a.message || "").trim();
      showAnnouncementToast(message ? a : { message: "(No announcement message set yet.)" });
    });
  });

  const autoBtn = el.querySelector('[data-dev="auto"]');
  const renderAuto = () => {
    const on = readAutoSkip();
    autoBtn.textContent = `Auto-skip intro: ${on ? "on" : "off"}`;
    autoBtn.setAttribute("aria-pressed", String(on));
  };
  renderAuto();

  // Remembered across reloads/tabs (localStorage) until flipped again.
  autoBtn.addEventListener("click", () => {
    try {
      localStorage.setItem("wfw-dev-auto-skip", readAutoSkip() ? "0" : "1");
    } catch {}
    renderAuto();
  });

  // One-shot: index.html's inline <head> script reads this on the very
  // next load, lets the full intro play that once, then clears it, so
  // the reload after that goes back to auto-skipping.
  el.querySelector('[data-dev="play"]').addEventListener("click", () => {
    sessionStorage.setItem("wfw-dev-play-intro", "1");
    window.scrollTo(0, 0);
    location.reload();
  });
}

// See index.html's own long comment (right where __pageLoadStart is set)
// for the 2 earlier approaches that were tried and failed here — this
// force-sets the fully-revealed END state directly instead of trying to
// make the real intro timers resolve any faster:
//   - Every .intro-reveal element's own --intro-delay zeroed AND
//     .is-visible added, so whatever transition it still has left
//     (opacity/transform, now with no delay) plays out almost instantly
//     instead of skipping straight to the resting frame with no
//     transition at all — a deliberate choice: an instant snap read as
//     jarring/broken on a first look, a quick (<1s) settle reads as
//     "sped up," which is what this is actually for.
//   - html.skip-intro-splash added directly (same class the real
//     "Overview" nav link flow already uses) to hide the elaborate
//     multi-screen splash overlay outright, since NOTHING about that
//     splash's own screens is useful to see over and over while testing
//     something else on the page.
//   - html.intro-scroll-locked removed (added unconditionally by
//     index.html's own inline <head> script whenever skip-intro-splash
//     ISN'T set there — which it never is for a plain load like this
//     one, since that flag lives in a DIFFERENT sessionStorage key) so
//     the page can actually scroll immediately.
//   - body.intro-finished added directly, same end state every OTHER
//     path (the real timer sequence, or scrolling past the hero) already
//     converges on eventually.
// Deliberately the LAST call in the bootstrap's own deferred rAF block
// (see that block's own comment on why this needs to run after
// initHeroEyebrowExit() specifically) — not any earlier, and not from
// the synchronous part of DOMContentLoaded above it either. 2 reasons:
//   - Unlike the skip-intro-splash flag check in index.html (which only
//     ever toggles a class on <html>, needing no real elements), this
//     needs the actual .intro-reveal elements to already exist in the
//     DOM to iterate them.
//   - body.intro-finished alone isn't the real signal the rest of the
//     page listens for — the REAL timer-driven sequence in
//     initIntroReveal() also dispatches a matching "introfinished"
//     CustomEvent once it sets that class, which initHeroEyebrowExit()
//     depends on hearing (not just the class existing) to do its own
//     first sync of the hero asterisk's visibility. Dispatching that
//     event before initHeroEyebrowExit() has even registered its own
//     listener for it — confirmed live by running this FIRST in the
//     bootstrap instead, before fixing it — means the asterisk never
//     hears about it and stays invisible indefinitely. Running this
//     LAST guarantees every listener across the bootstrap (that one
//     included) is already registered by the time this fires.
// The brief (well under 100ms on any real load) flash of the
// un-revealed state before this runs is an acceptable trade for a
// dev-only testing convenience.
function initForceSkipHeroIntro() {
  if (sessionStorage.getItem("wfw-dev-skip-intro") !== "1") return;
  sessionStorage.removeItem("wfw-dev-skip-intro");

  document.documentElement.classList.add("skip-intro-splash");
  document.documentElement.classList.remove("intro-scroll-locked");

  // Every --intro-delay SHIFTED by the same constant amount, not flattened
  // to a single "0ms" for all of them — a flat zero was tried first here,
  // reported live as "squished together": word1 -> "for" -> word2 ->
  // eyebrows -> asterisk is a deliberately STAGGERED cascade (3620 -> 3750
  // -> 4100 -> 4630/4870 -> 5030ms in the HTML), and collapsing every one
  // of those to the same delay makes them all start moving at once,
  // destroying the actual choreography this button exists to let someone
  // watch. Subtracting the GROUP's own minimum delay from every element
  // (including the asterisk wrap, added into the same pool below) keeps
  // every gap between them exactly as authored — only the long dead-air
  // BEFORE the earliest one (originally ~3.6s of nothing happening) is
  // what actually collapses, to near-instant.
  const delayEls = Array.from(document.querySelectorAll(".intro-reveal"));
  // Carries its own --intro-delay but isn't itself an .intro-reveal
  // element (see index.html's own comment on why: its hero-asterisk-
  // intro animation is unconditional from first paint, unlike the
  // squash-stretch/slide transitions above, which only ever activate
  // once their .intro-reveal sibling/child already has .is-visible) —
  // still needs to shift by the exact same amount as everything else to
  // keep ITS OWN place in the sequence relative to the rest.
  const asteriskWrap = document.querySelector(".hero__wordmark-asterisk-wrap");
  if (asteriskWrap) delayEls.push(asteriskWrap);

  const delays = delayEls.map((el) => parseFloat(el.style.getPropertyValue("--intro-delay")) || 0);
  const minDelay = Math.min(...delays);
  delayEls.forEach((el, i) => el.style.setProperty("--intro-delay", `${delays[i] - minDelay}ms`));
  document.querySelectorAll(".intro-reveal").forEach((el) => el.classList.add("is-visible"));

  // body.intro-finished alone isn't the real signal the rest of the
  // page listens for — initIntroReveal() itself also dispatches a
  // matching "introfinished" CustomEvent once it sets that class (see
  // that call's own comment on why: initHeroEyebrowExit() and others
  // depend on the event firing, not just the class existing, to do
  // their own first sync of things like the hero asterisk's visibility).
  // Skipping the event and only adding the class was tried first here —
  // confirmed live as the asterisk staying invisible indefinitely, since
  // nothing ever told its own listener to check. asteriskVisible mirrors
  // initIntroReveal()'s own computation exactly (same formula, see that
  // call site) — at page load, with nothing scrolled yet, this always
  // resolves true, but computing it for real rather than hardcoding true
  // keeps this correct if this ever runs any later than that.
  const hero = document.querySelector(".hero");
  let asteriskVisible = true;
  if (hero) {
    const rect = hero.getBoundingClientRect();
    asteriskVisible = Math.max(0, -rect.top) / rect.height < HERO_EXIT_THRESHOLD;
  }
  document.body.classList.add("intro-finished");
  document.dispatchEvent(new CustomEvent("introfinished", { detail: { asteriskVisible } }));

  // body.header-ready (initHeaderReady(), above) is a SEPARATE flag from
  // intro-finished — it gates the Publications dropdown's own hover-open
  // (see initPublicationsDropdown()'s own comment) and normally gets set
  // by a real transitionend/animationend firing on .site-header itself.
  // .site-header carries .intro-reveal (confirmed in index.html's own
  // markup) alongside .intro-reveal--drop, so the delay-shifting loop
  // above ALSO rewrites its --intro-delay mid-countdown, in the same
  // synchronous step as the .is-visible that's supposed to kick off its
  // transition — reported live as the header's own transitionend then
  // never firing at all, leaving header-ready permanently unset and the
  // Publications dropdown un-openable for the rest of the session (its
  // own setTimeout fallback in initHeaderReady() doesn't save this
  // either: it reads --intro-delay BEFORE this function ever runs, so
  // it's still counting down against the header's ORIGINAL, un-skipped
  // delay). Same fix as intro-finished above: force the flag directly
  // rather than trust a transition timer this function just interfered
  // with. Harmless if the real transitionend/animationend fires later
  // anyway — initHeaderReady()'s own markReady() just re-adds the same
  // class and cleans up its listeners as normal.
  document.body.classList.add("header-ready");
}

function initPublicationsDropdown() {
  const trigger = document.querySelector(".nav__item--publications");
  const header = document.querySelector(".site-header");
  const hoverZone = document.querySelector(".nav__dropdown-hover-zone");
  if (!trigger || !header || !hoverZone) return;

  // Landing on a page via ANY nav-link click (not just "Publications"
  // itself — e.g. "Overview") leaves the cursor resting wherever that
  // link was, and some browsers then fire a mouseenter on whatever ends
  // up under it as soon as layout settles, even with the mouse never
  // actually moving, reading as the dropdown snapping open uninvited.
  // Real hover intent requires the cursor to have actually traveled some
  // minimum distance since load first; a cursor that's merely resting
  // (however long) never satisfies this, no matter what synthetic events
  // fire. Once real movement happens at all, this stays satisfied for
  // the rest of the page's life — normal hovering afterward is
  // unaffected.
  const MOVE_THRESHOLD_PX = 8;
  // A real mouse/trackpad reports several slightly-different coalesced
  // positions in the first moments after ANY page settles — confirmed
  // as a real source of false positives here, not just a theoretical
  // one: a physically stationary mouse can still clear MOVE_THRESHOLD_PX
  // from pure hardware/OS jitter alone within that window, satisfying
  // this guard before the user has genuinely started moving toward
  // anything. Ignoring movement reported before this grace period closes
  // means the origin point (and everything measured against it) only
  // ever gets seeded from movement that's had a real chance to be
  // intentional.
  const IGNORE_MOVEMENT_BEFORE_MS = 200;
  const trackingStartedAt = performance.now() + IGNORE_MOVEMENT_BEFORE_MS;
  let hasMovedEnough = false;
  let originPoint = null;
  const trackMovement = (e) => {
    if (performance.now() < trackingStartedAt) return;
    if (!originPoint) {
      originPoint = { x: e.clientX, y: e.clientY };
      return;
    }
    if (Math.hypot(e.clientX - originPoint.x, e.clientY - originPoint.y) >= MOVE_THRESHOLD_PX) {
      hasMovedEnough = true;
      document.removeEventListener("mousemove", trackMovement);
    }
  };
  document.addEventListener("mousemove", trackMovement);

  // Matches the CSS close-curve's own no-longer-needed 160ms debounce
  // (removed from CSS — this timer replaces it, see that rule's comment).
  const CLOSE_GRACE_MS = 160;
  let closeTimer = null;

  const open = () => {
    if (!hasMovedEnough) return;
    // The header's own entrance (fade+drop on the homepage, or the
    // page-flash-driven drop on every other page — see initHeaderReady())
    // physically moves the trigger's own on-screen position while it
    // plays. Arriving via a nav-link click leaves the cursor resting
    // exactly where THAT link ends up, so if it happens to be near
    // "Publications" once the header settles, the trigger effectively
    // slides in UNDER a stationary cursor — several browsers fire a
    // genuine mouseenter for that, with a real (if tiny/incidental)
    // mousemove alongside it, which the movement guard above alone
    // can't tell apart from actual intent. Blocking opens until
    // body.header-ready is set (real completion, not a guess) removes
    // the root cause directly: there's no more moving trigger for a
    // resting cursor to end up under by the time this can ever fire.
    if (!document.body.classList.contains("header-ready")) return;
    clearTimeout(closeTimer);
    header.classList.add("nav__dropdown-is-open");
  };
  const scheduleClose = () => {
    clearTimeout(closeTimer);
    closeTimer = setTimeout(() => {
      header.classList.remove("nav__dropdown-is-open");
    }, CLOSE_GRACE_MS);
  };

  // Driven by a single delegated mousemove check (below), not per-element
  // mouseenter/mouseleave — 2 earlier versions tried variations of the
  // latter and both broke on the same underlying issue: mouseenter/leave
  // on an ANCESTOR only fires when the cursor truly enters/exits that
  // WHOLE subtree, not every time it moves between one of that
  // ancestor's own descendants and the ancestor's own "background" area
  // that no descendant covers. .nav__dropdown's own empty space (the
  // margin gutters beside each row, the bottom padding, the
  // illustration's own area) is exactly that case: once the cursor is
  // already somewhere inside .nav__dropdown (e.g. over a row), moving to
  // that empty background does NOT re-fire .nav__dropdown's own
  // mouseenter (already "entered"), but DOES fire the row's own
  // mouseleave — with nothing left to cancel the close it schedules.
  // Adding .nav__dropdown itself to an enter/leave listener list (the
  // 2nd attempt) didn't fix this for exactly that reason; confirmed live
  // both times, first as "closes while moving the cursor around inside
  // it," then as the identical bug surviving that attempted fix too.
  // Checking on every mousemove instead sidesteps the whole enter/leave
  // ancestry question — it doesn't matter which element the cursor was
  // JUST over, only which one it's over THIS instant. open()/
  // scheduleClose() are cheap to call redundantly (open() no-ops once
  // the class is already there; scheduleClose() just resets the same
  // timer), so calling one or the other on every move needs no extra
  // de-duplication.
  const isOverDropdownArea = (target) =>
    !!(target && target.closest && target.closest(".nav__item--publications, .nav__dropdown, .nav__dropdown-hover-zone"));
  document.addEventListener(
    "mousemove",
    (e) => {
      if (isOverDropdownArea(e.target)) open();
      else scheduleClose();
    },
    { passive: true }
  );
}

// Mobile hamburger trigger for .nav__mobile-dropdown (see that class's
// own comment in style.css for why this is a separate, simpler system
// from initPublicationsDropdown() above rather than reusing it — that
// one is built entirely around hover/mouseleave timing, which a tap
// target doesn't have. Plain toggle-on-click instead, closed by:
// re-tapping the trigger, Escape, tapping any link inside (real
// navigation follows anyway, but this keeps the panel from visibly
// still being "open" during the brief moment before the new page
// takes over), or the viewport growing back past the mobile
// breakpoint (so resizing a window/rotating a tablet never strands it
// open with no trigger visible to close it).
function initMobileNavDropdown() {
  const trigger = document.querySelector(".nav__hamburger");
  const panel = document.querySelector(".nav__mobile-dropdown");
  if (!trigger || !panel) return;

  const MOBILE_BREAKPOINT_PX = 720;
  const close = () => {
    panel.classList.remove("is-open");
    trigger.setAttribute("aria-expanded", "false");
  };
  const toggle = () => {
    const isOpen = panel.classList.toggle("is-open");
    trigger.setAttribute("aria-expanded", String(isOpen));
  };

  trigger.addEventListener("click", toggle);
  panel.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", close);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") close();
  });
  window.addEventListener("resize", () => {
    if (window.innerWidth > MOBILE_BREAKPOINT_PX) close();
  });
}

// Unadvertised entry point to the Decap CMS admin panel for club members —
// triple-clicking the nav logo opens it in a new tab, instead of the
// logo's own single-click "go home" behavior. Every click is intercepted
// (not just the 3rd) rather than relying on the native click event's own
// `detail` count: letting the 1st click's default <a href> navigation
// fire immediately would leave the current page before a 2nd/3rd click
// could ever be counted, especially on any page other than the homepage
// itself. Reimplementing "go home" ourselves after a short window with
// fewer than 3 clicks keeps ordinary single/double clicks behaving
// exactly as before.
function initLogoSecretEntry() {
  const logo = document.querySelector(".nav__logo");
  if (!logo) return;

  const homeHref = logo.getAttribute("href");
  const CLICK_WINDOW_MS = 500;
  let clickCount = 0;
  let resetTimer = null;

  logo.addEventListener("click", (e) => {
    e.preventDefault();
    clickCount++;
    clearTimeout(resetTimer);

    if (clickCount >= 3) {
      clickCount = 0;
      window.open("/admin/", "_blank");
      return;
    }

    resetTimer = setTimeout(() => {
      clickCount = 0;
      window.location.href = homeHref;
    }, CLICK_WINDOW_MS);
  });
}

// The 4 top-level nav links (Overview/Publications/About Us/Get
// Involved — the DIRECT <a> children of .nav__links > li, which
// excludes the Publications dropdown's own nested sub-links) each get
// their own quick .page-flash (see style.css) on arrival, themed to
// match the site's intro-splash screens 01-04 in that same order. The
// Publications dropdown's own 4 category links (Interviews/Essays/
// Narratives/Outreach — everything except "Volumes", which leads back
// to index.html, Overview's own page) share screen 02 with the
// Publications link itself, since they're all pages living under that
// same nav item — see templates/category.html's own inline script,
// which shows screen 02 with a caption matching whichever category you
// actually land on. Since every navigation here is a real full page
// load (no client-side routing), the only way to signal "which flash to
// show" across that reload is a one-shot sessionStorage flag, read and
// immediately cleared by the DESTINATION page's own inline script
// (right after __pageLoadStart on index.html; right at the top of
// <body> on every other page) — see those scripts + the
// html.show-page-flash rules in style.css for the other half of this.
// Overview (01) additionally still skips the elaborate homepage-only
// intro splash entirely (see html.skip-intro-splash in style.css)
// rather than playing both.
const NAV_PAGE_FLASH_SCREENS = ["01", "02", "03", "04"];
// No white flash between pages (2026-12-29): the plain cream cover the
// arriving page shows while its colour screen fades in read as a white
// flash. Instead, on the click, the colour fades in over the page being
// LEFT, then the browser moves on; the new page opens already in that
// colour (html.page-flash-pre) and carries on from there. Same total
// timing as before. Set by the per-link handlers below; read by the
// document-level click handler, which runs after them (and after the
// publications in-page swap, which it leaves alone).
let pendingPageFlash = null;
const PAGE_FLASH_OUT_MS = 450;
function initPageFlashOut() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  document.addEventListener("click", (e) => {
    const pending = pendingPageFlash;
    pendingPageFlash = null;
    if (!pending || e.defaultPrevented) return;
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const link = pending.link;
    if (!link.contains(e.target) || (link.target && link.target !== "_self")) return;
    const url = new URL(link.href, location.href);
    if (url.origin !== location.origin) return;
    e.preventDefault();
    sessionStorage.setItem("wfw-page-flash-pre", "1");
    const cover = document.createElement("div");
    cover.className = `page-flash-out page-flash--${pending.screen}`;
    cover.setAttribute("aria-hidden", "true");
    document.body.appendChild(cover);
    cover.getBoundingClientRect(); // start from transparent
    cover.classList.add("is-on");
    setTimeout(() => location.assign(url.href), PAGE_FLASH_OUT_MS);
  });
  // Coming BACK to this page (browser back button restores it as it was
  // left): take the colour cover off again.
  window.addEventListener("pageshow", (e) => {
    if (!e.persisted) return;
    document.querySelectorAll(".page-flash-out").forEach((el) => el.remove());
    sessionStorage.removeItem("wfw-page-flash-pre");
  });
}
function initNavPageFlash() {
  initPageFlashOut();
  const topLevelLinks = document.querySelectorAll(".nav__links > li > a");
  topLevelLinks.forEach((link, i) => {
    const screen = NAV_PAGE_FLASH_SCREENS[i];
    if (!screen) return;
    link.addEventListener("click", () => {
      sessionStorage.setItem("wfw-page-flash", screen);
      pendingPageFlash = { link, screen };
    });
  });

  // :not(:first-child) skips "Volumes" (see comment above).
  const categoryLinks = document.querySelectorAll(".nav__dropdown a:not(:first-child)");
  categoryLinks.forEach((link) => {
    link.addEventListener("click", () => {
      sessionStorage.setItem("wfw-page-flash", "02");
      pendingPageFlash = { link, screen: "02" };
    });
  });

  // Same flag, for same-site links OUTSIDE the nav entirely — CTA buttons
  // like section 1's "Learn more" (-> about.html) or the publications
  // "View more"/"Read our latest issue!" tiles. Without this, clicking
  // one of those arrives at its destination with no page-flash at all
  // (the nav is the only thing that ever set the flag), which reads as
  // that page's own splash being skipped. `.closest(".nav")` excludes the
  // header links above so this doesn't just redundantly re-set the same
  // flag a second time for them. index.html is deliberately left out of
  // this map — Overview's own flash (see NAV_PAGE_FLASH_SCREENS[0] above)
  // is paired with skip-intro-splash and stays scoped to the ONE
  // top-level "Overview" nav link, per explicit request (see
  // html.skip-intro-splash's own comment).
  // Clean directory-style paths (matching every real href on the site —
  // see index.html's own nav/CTA links) — this map originally used
  // "publications.html"-style keys, which no href on the site actually
  // has, so the lookup below never matched anything and every one of
  // these CTA links (section 1's "Learn more", the publications "View
  // more"/"Read our latest issue!" tiles, the featured carousel's
  // "Volume #" link) silently skipped the destination page's flash
  // entirely. Reported live via "View more" specifically, but the stale
  // keys meant this was broken for all of them, not just that one link.
  const PAGE_FLASH_SCREEN_BY_HREF = {
    "/publications/": "02",
    "/interviews/": "02",
    "/essays/": "02",
    "/narratives/": "02",
    "/outreach/": "02",
    "/about/": "03",
    "/get-involved/": "04",
  };
  document.querySelectorAll("a[href]").forEach((link) => {
    if (link.closest(".nav")) return;
    const screen = PAGE_FLASH_SCREEN_BY_HREF[link.getAttribute("href")];
    if (!screen) return;
    link.addEventListener("click", () => {
      sessionStorage.setItem("wfw-page-flash", screen);
      pendingPageFlash = { link, screen };
    });
  });
}

// Same directory-URL normalization initNavHighlight() does inline for
// the same reason (every real page here lives at a directory URL backed
// by that folder's own index.html, e.g. "/essays/", except article
// pages) — kept as its own small copy rather than shared, so this
// doesn't risk touching that function's own already-tuned logic.
function normalizePubFamilyPath(pathname) {
  let p = pathname;
  if (p.endsWith("/index.html")) p = p.slice(0, -"index.html".length);
  else if (p !== "/" && !p.endsWith("/") && !/\.[a-zA-Z0-9]+$/.test(p)) p += "/";
  return p;
}

const PUBLICATION_FAMILY_PATHS = ["/publications/", "/volumes/", "/interviews/", "/essays/", "/narratives/", "/outreach/"];
// PUBLICATION_FAMILY_PATHS alone only covers the 6 fixed pages — an
// individual article (/articles/<slug>.html) is just as much a lateral
// move within this same family (a teaser card linking into it from its
// category page, or its own "back" link returning), but there's no
// fixed list of every slug to enumerate. Every PUBLICATION_FAMILY_PATHS
// .includes(...) membership check in this system goes through this
// helper instead, so both kinds of destination are recognized the same
// way everywhere (the per-link setup filter below, the click-time
// "already here" check, and the popstate handler further down).
function isPublicationFamilyPath(path) {
  return PUBLICATION_FAMILY_PATHS.includes(path) || /^\/articles\/[^/]+\.html$/.test(path);
}
let pubFamilyTransitionInFlight = false;

// The 4-stripe transition, per explicit request: navigating BETWEEN
// publications/, interviews/, essays/, narratives/, and outreach/
// should feel like one continuously-loaded page, not 5 separate
// documents — but every one of those 5 needs to stay a fully real,
// independently loadable page (SEO, direct links, sharing, no-JS all
// still need to work exactly as before). So nothing about the actual
// pages changes; this is a pure progressive-enhancement layer that
// intercepts a click BETWEEN two of them, fetches the destination in
// the background, and swaps just the shared <main class="publications-
// main"> content in place — no real navigation/reload ever happens,
// which is what actually removes the "disconnective flash" a real
// cross-document navigation causes even though all 5 pages already
// share one identical shell. Arriving at any of these 5 pages from
// OUTSIDE the family (Overview, About, Get Involved) is untouched by
// any of this — that's still a real navigation with the regular flat
// "02" .page-flash screen, exactly as before; only lateral moves within
// the family are intercepted here.
//
// `scope` narrows which links get a click listener attached — omitted
// (the real, once-per-page-load call, from the DOMContentLoaded
// bootstrap) it's the whole document, but applyPublicationFamilySwap()
// below calls this a 2nd time after every swap, passing JUST the fresh
// <main> that call inserted. That distinction matters: the persistent
// header/nav links live OUTSIDE <main> and never get destroyed, so a
// document-wide re-scan on every swap would pile a redundant new click
// listener onto those same nav links each time (still harmless in
// practice, since navigateWithinPublicationFamily()'s own in-flight
// guard makes every extra firing a no-op, but pure waste that grows
// with every in-family page visited in one session). The <main> content
// itself is a genuinely fresh set of nodes every time, so no such
// re-scan concern applies there.
function initPublicationFamilyTransitions(scope) {
  const currentPath = normalizePubFamilyPath(location.pathname);
  if (!isPublicationFamilyPath(currentPath)) return;
  if (!document.querySelector("main")) return;

  (scope || document).querySelectorAll("a[href]").forEach((link) => {
    let url, destPath, destHref;
    try {
      url = new URL(link.href);
      destPath = normalizePubFamilyPath(url.pathname);
      destHref = link.href;
    } catch {
      return;
    }
    // Not a family destination at all — leave it as a completely
    // normal link.
    if (!isPublicationFamilyPath(destPath)) return;

    link.addEventListener("click", (e) => {
      // Modified/non-primary clicks (middle-click, cmd/ctrl-click to
      // open in a new tab, shift-click) must still behave like a
      // completely normal link — only a plain left-click gets
      // intercepted.
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      // Same page (e.g. an in-page "#" anchor) — checked HERE, live, at
      // click time, rather than by simply never attaching a listener
      // when destPath === currentPath above. Header/nav links persist
      // across every AJAX swap and are never re-scanned (see this
      // function's own comment below), so deciding "same page, skip"
      // once, at setup time, freezes that decision to whichever page was
      // current at the very first real page LOAD — going stale the
      // moment history.pushState (in applyPublicationFamilySwap) moves
      // the real URL elsewhere without a matching reload. Confirmed
      // live: landing on /interviews/ first, then swapping to /essays/
      // via the dropdown, left the "Interviews" nav link with no
      // listener at all (it matched currentPath back at that first,
      // now-stale check) — clicking it from /essays/ fell through to a
      // real navigation instead of ever reaching
      // navigateWithinPublicationFamily(), which is why its splash
      // showed the plain page-flash instead of the stripe cover.
      if (destPath === normalizePubFamilyPath(location.pathname)) return;
      e.preventDefault();
      navigateWithinPublicationFamily(destHref);
    });
  });

  // Only registered on the real, once-per-page-load call (scope is
  // undefined then) — this doesn't need re-registering after every
  // swap the way the link listeners above do; one popstate listener for
  // the page's whole lifetime is all this ever needs.
  if (scope) return;

  // Client-side pushState navigation (below) doesn't create a new
  // history entry the browser will ever reload on its own — back/
  // forward between 2 family pages needs its own handling. A real
  // reload is the simplest correct option: whichever URL was just
  // popped loads its own real, complete page (with no .page-flash,
  // since that flag is only ever set by initNavPageFlash()'s own click
  // handlers above, never by a history nav) rather than re-deriving the
  // swap/animation logic bidirectionally for a back-button edge case.
  window.addEventListener("popstate", () => {
    if (isPublicationFamilyPath(normalizePubFamilyPath(location.pathname))) location.reload();
  });
}

function navigateWithinPublicationFamily(href) {
  // One transition at a time — a 2nd click landing mid-transition (the
  // whole sequence runs ~1.7s) would otherwise stack a 2nd overlay on
  // top of the first and leave main.js's own bookkeeping (which fetch
  // "wins", when to remove which overlay) undefined.
  if (pubFamilyTransitionInFlight) return;
  pubFamilyTransitionInFlight = true;

  const fetchPromise = fetch(href)
    .then((res) => (res.ok ? res.text() : Promise.reject(new Error(String(res.status)))))
    // null signals "something went wrong" to the callers below, who
    // fall back to a completely plain real navigation — the same thing
    // that would've happened had this whole feature never intercepted
    // the click in the first place.
    .catch(() => null);

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduceMotion) {
    fetchPromise.then((html) => {
      pubFamilyTransitionInFlight = false;
      if (html == null) { location.href = href; return; }
      applyPublicationFamilySwap(html, href);
    });
    return;
  }

  const STRIPE_DURATION_MS = 450;
  const STRIPE_STAGGER_MS = 130;
  const LINGER_MS = 450;
  const COVER_DONE_MS = 3 * STRIPE_STAGGER_MS + STRIPE_DURATION_MS;

  const overlay = document.createElement("div");
  overlay.className = "pub-transition";
  overlay.innerHTML = `
    <div class="pub-transition__stripe pub-transition__stripe--1"></div>
    <div class="pub-transition__stripe pub-transition__stripe--2"></div>
    <div class="pub-transition__stripe pub-transition__stripe--3"></div>
    <div class="pub-transition__stripe pub-transition__stripe--4"></div>
  `;
  document.body.appendChild(overlay);
  const stripes = overlay.querySelectorAll(".pub-transition__stripe");

  // Same double-rAF idiom used elsewhere in this file (openLightbox(),
  // initPageFlashReady()) for the identical problem: toggling the very
  // first class in the SAME task that just inserted this element can
  // get coalesced into one style pass with no committed "before" state
  // to transition from, silently skipping straight to fully-grown.
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      stripes.forEach((stripe, i) => setTimeout(() => stripe.classList.add("is-grown"), i * STRIPE_STAGGER_MS));
    });
  });

  setTimeout(() => {
    fetchPromise.then((html) => {
      if (html == null) {
        pubFamilyTransitionInFlight = false;
        overlay.remove();
        location.href = href;
        return;
      }
      applyPublicationFamilySwap(html, href);
      setTimeout(() => {
        // Same top-to-bottom order as the entrance above, per explicit
        // request — stripe 1 (top) is the first to leave, revealing the
        // new page from the top of the screen downward. is-leaving flips
        // each stripe's own transform-origin to the right edge (see that
        // class in style.css) so the shrink away plays left-to-right,
        // same direction as the entrance grow, instead of mirroring it.
        stripes.forEach((stripe, i) => setTimeout(() => {
          stripe.classList.add("is-leaving");
          stripe.classList.remove("is-grown");
        }, i * STRIPE_STAGGER_MS));
        setTimeout(() => {
          overlay.remove();
          pubFamilyTransitionInFlight = false;
        }, COVER_DONE_MS);
      }, LINGER_MS);
    });
  }, COVER_DONE_MS);
}

// Swaps in the fetched page's <main> while the screen is fully covered,
// then re-wires exactly what that new content needs — deliberately NOT
// a full re-run of the DOMContentLoaded bootstrap at the top of this
// file. Most of those ~20 init calls either can't touch anything inside
// these 5 pages' own <main> (the homepage intro splash, the custom
// cursor, the hero asterisk, ...) or actively aren't safe to invoke a
// 2nd time in one session: initApplicationsToast() would register a 2nd
// "introfinished" listener (2 toasts stacking the next time it fires);
// initEditionLightbox() no longer needs re-running at all now that its
// card clicks are delegated (see that function's own comment) — calling
// it again would still build a 2nd overlay + duplicate PDF.js wiring,
// since buildOverlay() is only guarded within ONE call's own closure.
// initNavHighlight() and initRevealOnScroll() are the 2 exceptions:
// both take a fresh DOM snapshot every call with no lingering state a
// 2nd call could conflict with, and both are exactly what this swapped-
// in content needs (the correct nav underline for the new URL, and the
// scroll-reveal treatment for whatever .square/.publication-card/etc.
// elements just replaced the old ones).

// Brings a .hero that just arrived via applyPublicationFamilySwap()
// (currently only /publications/ own "Our Publications" title) straight
// to its settled, fully-revealed state — the elaborate real entrance
// this section gets on an actual page load (per-element .intro-reveal
// fades with multi-second delays, a scroll-linked eyebrow/title exit
// driven by initHeroEyebrowExit(), the asterisk respin) is built
// entirely around DOMContentLoaded-time state (body.intro-finished
// timing, the "introfinished" event's own payload, one-shot scroll/
// resize listeners captured against whichever .hero existed at that
// first load) that this function's own comment above already lists as
// unsafe to invoke a 2nd time. Replaying it faithfully for a hero
// inserted well after all of that already ran isn't a good fit for a
// mid-session AJAX arrival anyway — a slow multi-second fade makes
// sense once, on a fresh load, not every time someone clicks between
// family pages. So: every .intro-reveal descendant is snapped to its
// "is-visible" end state INSTANTLY (transition suspended for the swap,
// then restored, so nothing animates), and positionHeroAsterisk()/
// positionHeroWordmarkFor() — both cheap, idempotent, and already
// written to re-query the DOM live rather than trust cached references
// (see their own comments) — are called directly to correctly place the
// asterisk/"Our" image, without going through initHeroAsteriskPosition()
// (which would also attach a 2nd ResizeObserver + resize listener on
// top of the page's original ones). The one thing intentionally left
// alone is the scroll-linked eyebrow/title exit: with no re-run of
// initHeroEyebrowExit() for this hero, scrolling past it won't slide it
// away the way the original page's hero does — a static hero is a much
// smaller gap than a missing, stale, or scroll-locked one.
function revealSwappedHero(hero) {
  hero.querySelectorAll(".intro-reveal").forEach((el) => {
    el.style.transition = "none";
    el.classList.add("is-visible");
    el.offsetHeight; // flush the transition:none above before removing it
    el.style.transition = "";
  });
  restoreLetterKerning(hero);
  positionHeroAsterisk();
  positionHeroWordmarkFor();
  document.fonts.ready.then(() => {
    restoreLetterKerning(hero);
    positionHeroAsterisk();
    positionHeroWordmarkFor();
  });
}

function applyPublicationFamilySwap(html, href) {
  const parsed = new DOMParser().parseFromString(html, "text/html");
  // Plain "main" (not "main.publications-main") — article pages' own
  // <main> carries no class at all (they're part of this family now too,
  // see isPublicationFamilyPath()'s own comment), and every page this
  // system ever runs on has exactly one <main>, so a class filter here
  // was never actually load-bearing, just incidentally always true.
  const newMain = parsed.querySelector("main");
  const currentMain = document.querySelector("main");
  // Shape mismatch (a future page in this family stops using this same
  // shell, or the fetch somehow returned something unexpected) — bail
  // to a real navigation rather than show a broken/partial swap.
  if (!newMain || !currentMain) {
    location.href = href;
    return;
  }

  // .hero (currently only /publications/ own "Our Publications" title)
  // sits OUTSIDE <main> as a plain sibling, so replaceWith() below never
  // touches it on its own — handled explicitly here as its own swap,
  // AFTER newMain is actually in the live document (newMain.before()
  // just below needs a real parent to insert next to; before that
  // replaceWith() call, newMain is still a detached node straight out of
  // the parsed Document, with nothing to be "before"). 3 cases: gaining
  // one (adopted from the fetched document, since it comes from a
  // separate DOMParser Document and can't just be moved over as-is — see
  // revealSwappedHero()'s own comment for why its elaborate real-page-
  // load entrance is skipped rather than replayed), losing one (arriving
  // somewhere with no hero of its own — plain removal, no animation
  // involved), or neither (nothing to do).
  const currentHero = document.querySelector(".hero");
  const newHeroSource = parsed.querySelector(".hero");

  currentMain.replaceWith(newMain);
  document.title = parsed.title;
  history.pushState({ pubFamilyTransition: true }, "", href);

  if (newHeroSource) {
    const newHero = document.adoptNode(newHeroSource);
    if (currentHero) currentHero.replaceWith(newHero);
    else newMain.before(newHero);
    revealSwappedHero(newHero);
  } else if (currentHero) {
    currentHero.remove();
  }

  // Plain top-of-page for a normal family link — except the redirected
  // "Volumes" link (see initPublicationFamilyTransitions()'s own
  // comment), which points at a specific #publications section INSIDE
  // the page it just landed on rather than the page's own top. Goes
  // through Lenis (window.__wfwLenis, set by initLuxuryScroll()), not
  // the native window.scrollTo/Element.scrollIntoView — Lenis keeps its
  // own internal target scroll position and re-asserts it every
  // animation frame, so a native reset here was getting silently undone
  // on the very next frame: reported live as landing scrolled to
  // roughly wherever the OLD page had been scrolled to, with no way to
  // scroll back up past that point (Lenis kept pulling back toward its
  // own stale target), while scrolling further down still worked
  // (nothing stops it re-targeting forward). resize() runs first — Lenis
  // caches the document's scrollable height for its own math, and the
  // swap above can change that height substantially (a hero gained/lost,
  // a shorter/taller category body); without telling it to re-measure,
  // scrollTo(0, ...) right after can still clamp against the STALE,
  // pre-swap height. { immediate: true } is Lenis's own instant-jump
  // option — no animated scroll needed for a page swap that already
  // reads as an instant cut via the stripe cover. Falls back to the
  // native APIs when Lenis never loaded (see that function's own comment
  // on its CDN script possibly failing).
  const hash = new URL(href, location.href).hash;
  const hashTarget = hash && newMain.querySelector(hash);
  const lenis = window.__wfwLenis;
  if (lenis) lenis.resize();
  if (hashTarget) {
    if (lenis) lenis.scrollTo(hashTarget, { immediate: true });
    else hashTarget.scrollIntoView();
  } else if (lenis) {
    lenis.scrollTo(0, { immediate: true });
  } else {
    window.scrollTo(0, 0);
  }

  document.querySelectorAll(".nav__links a.is-active, .nav__dropdown a.is-active").forEach((a) => a.classList.remove("is-active"));
  initNavHighlight();
  initRevealOnScroll();

  // A family link is almost always clicked FROM inside the open dropdown
  // itself — with the cursor then sitting still over where that link
  // used to be, initPublicationsDropdown()'s own mousemove-driven close
  // never fires (nothing moved), so left alone the dropdown would still
  // be sitting open over the new page once the stripes clear, obstructing
  // it. Closing it here, right as the swap happens (still hidden behind
  // the covering stripes), means it's already gone by the time the
  // reveal finishes — the user can always re-open it as normal.
  document.querySelector(".site-header")?.classList.remove("nav__dropdown-is-open");

  // The links inside the FRESH <main> just swapped in are plain,
  // unintercepted anchors — scoped to newMain specifically (see this
  // function's own comment) so this doesn't ALSO re-scan the untouched,
  // already-wired header/nav links outside of it.
  initPublicationFamilyTransitions(newMain);
}

// vertical-align: middle centers an inline-block box against the
// font's X-HEIGHT (baseline + half the lowercase-letter height) — not
// its cap-height. The marquee text is all-caps, so a viewer reads
// "centered" as "centered against the capital letters," and x-height
// sits measurably below cap-height for any font. That gap is exactly
// why a vertical-align:middle asterisk reads as "too low" no matter how
// well-centered the glyph itself is within its own box — the box's
// POSITION on the line was the wrong thing. Fixed by abandoning
// vertical-align's keyword-based guess entirely: measure the track's
// actual rendered cap-height via canvas (real ink metrics, not an
// assumed ratio), then shift the glyph by exactly the difference
// between where vertical-align: baseline naturally puts its center
// (boxHeight/2 above the baseline) and where the capital letters' own
// visual center actually sits (capHeight/2 above the baseline).
function alignAsteriskToCapHeight(span, boxHeight, track) {
  document.fonts.ready.then(() => {
    const ctx = document.createElement("canvas").getContext("2d");
    const trackStyle = getComputedStyle(track);
    ctx.font = trackStyle.font || `${trackStyle.fontSize} ${trackStyle.fontFamily}`;
    const capHeight = ctx.measureText("H").actualBoundingBoxAscent;
    const shift = boxHeight / 2 - capHeight / 2;
    span.style.transform = `translateY(${shift}px)`;
  });
}

// Replaces the plain "*" characters in each marquee strip with the
// brown asterisk artwork (assets/images/Brown asterisk.png) instead of
// a bare text glyph or an SVG-built one — a plain raster image sidesteps
// font-metric/line-height quirks (baseline, x-height, glyph ink
// centering) entirely, leaving only the one real remaining problem
// (the box's vertical POSITION within the line), handled by
// alignAsteriskToCapHeight above. Splitting on the literal "*" preserves
// the surrounding &nbsp; spacing already baked into the HTML (it
// survives as plain U+00A0 characters in the split text nodes).
//
// Operates on each track's own child TEXT NODES only (not
// track.textContent as a whole) — every track now has real element
// children (.marquee-banner__word--* spans, one per face; see index.html)
// sitting between the "*" separators, and collapsing to textContent would
// flatten them to plain text, destroying their font overrides.
const MARQUEE_ASTERISK_SIZE = 14; // MUST match .marquee-asterisk img's height in style.css
function initMarqueeAsterisks() {
  const tracks = document.querySelectorAll(".marquee-banner__track");
  for (const track of tracks) {
    // Snapshot first — inserting/removing nodes while iterating the live
    // childNodes list would skip or repeat entries.
    for (const node of Array.from(track.childNodes)) {
      if (node.nodeType !== Node.TEXT_NODE || !node.data.includes("*")) continue;
      const parts = node.data.split("*");
      for (let i = 0; i < parts.length; i++) {
        track.insertBefore(document.createTextNode(parts[i]), node);
        if (i < parts.length - 1) {
          const span = document.createElement("span");
          span.className = "marquee-asterisk";
          const img = document.createElement("img");
          img.src = "/assets/images/Brown asterisk.png";
          img.alt = "";
          span.appendChild(img);
          track.insertBefore(span, node);
          alignAsteriskToCapHeight(span, MARQUEE_ASTERISK_SIZE, track);
        }
      }
      track.removeChild(node);
    }
  }
}

// text-align:center does NOT symmetric-center an overflowing
// .marquee-banner__track the way it might look like it should — that
// only holds for a line that FITS inside its container. Once the line
// is wider than the container (true of every marquee strip site-wide:
// white-space:nowrap + far more repeated words than fit any real
// viewport, by design), confirmed empirically (a standalone test case,
// same CSS) that it instead renders flush against the box's own left
// edge with the entire overflow spilling out to the right, not split
// evenly across both sides. Corrected the same way positionHeroAsterisk
// handles its own metric mismatch: measure each track's real rendered
// position, then nudge with a corrective transform, rather than trust a
// CSS assumption that doesn't hold here.
//
// Targets the MIDDLE Newsreader occurrence by index, not "whichever is
// nearest the viewport's center" (an earlier version) — proximity-based
// picking could land on an occurrence near either end of the repeating
// sequence depending on viewport width, leaving too few full cycles
// buffering ONE side and exposing the sequence's hard start/end as a
// visible gap (confirmed empirically at several widths). The middle
// occurrence always has the same number of full cycles on both sides
// regardless of viewport width, and centers just as exactly — every
// occurrence within one track is the identical word, so which specific
// one lands at dead-center is invisible to the eye.
function centerMarqueeTrack(track) {
  // Reset before measuring — otherwise a stale correction from a
  // previous run (e.g. before a resize) would be baked into this run's
  // own measurement, compounding instead of replacing it.
  track.style.transform = "none";
  const capsSpans = track.querySelectorAll(".marquee-banner__word--caps");
  if (!capsSpans.length) return;
  const target = capsSpans[Math.floor(capsSpans.length / 2)];
  const rect = target.getBoundingClientRect();
  const center = (rect.left + rect.right) / 2;
  const delta = window.innerWidth / 2 - center;
  track.style.transform = `translateX(${delta}px)`;
}

function centerMarqueeTracks() {
  for (const track of document.querySelectorAll(".marquee-banner__track")) {
    // .marquee-banner--scrolling tracks (currently just #get-involved's
    // test variant) drive their own position via a continuous CSS
    // animation (see that class in style.css) — this function's
    // corrective translateX is for the static illusion's fixed centering
    // and would fight (and get immediately overwritten by) that
    // animation, so skip it entirely here.
    if (track.closest(".marquee-banner--scrolling")) continue;
    centerMarqueeTrack(track);
  }
}

// Shared felt speed for every .marquee-banner--scrolling instance, in
// px/s — a single number here (rather than a fixed animation-duration in
// CSS) is what makes #get-involved and #publications move at the exact
// same visual pace despite having different (and differently long)
// content: each instance's own duration below is derived from ITS OWN
// track's real measured width divided by this constant, so a longer
// track takes proportionally longer per loop instead of covering the
// same distance in the same time and LOOKING faster.
// 20 (was effectively ~90 before this constant existed) — per explicit
// follow-up feedback that even the first slowdown was still too fast.
const MARQUEE_SCROLL_SPEED_PX_PER_S = 20;
function setMarqueeScrollMetrics() {
  const scrolls = document.querySelectorAll(".marquee-banner--scrolling .marquee-banner__scroll");
  for (const scroll of scrolls) {
    const track = scroll.querySelector(".marquee-banner__track");
    if (!track) continue;
    // This track's own real rendered width, NOT "50% of the container" —
    // see the CSS comment on .marquee-banner--scrolling .marquee-banner__scroll
    // for why the distinction matters (a reported visible reset at the
    // loop boundary, from sub-pixel drift between the two).
    const width = track.getBoundingClientRect().width;
    if (!width) continue;
    scroll.style.setProperty("--marquee-track-width", `${width}px`);
    scroll.style.animationDuration = `${width / MARQUEE_SCROLL_SPEED_PX_PER_S}s`;
  }
}

// Same measured-width-driven duration technique as setMarqueeScrollMetrics()
// above (see its own comment for why a JS-measured width beats a bare
// -50%/fixed duration), kept as a separate function/selector rather than
// widening that one's query to .partners__scroll — .partners now shares
// .marquee-banner--scrolling's own scroll-triggered REVEAL (the one-time
// fade-in), but its continuous-scroll elements are still their own
// .partners__scroll/.partners__track (not .marquee-banner__scroll/
// .marquee-banner__track), which setMarqueeScrollMetrics()'s query never
// matches — logo images need real vertical centering (a flex row), not
// the text marquees' inline/baseline layout, so they were never merged.
function setPartnersMarqueeMetrics() {
  const scroll = document.querySelector(".partners__scroll");
  if (!scroll) return;
  const track = scroll.querySelector(".partners__track");
  if (!track) return;
  const width = track.getBoundingClientRect().width;
  if (!width) return;
  scroll.style.setProperty("--marquee-track-width", `${width}px`);
  scroll.style.animationDuration = `${width / MARQUEE_SCROLL_SPEED_PX_PER_S}s`;
}

function initMarqueeCentering() {
  centerMarqueeTracks();
  setMarqueeScrollMetrics();
  setPartnersMarqueeMetrics();
  // Re-measure once the real webfonts (Newsreader/Instrument/Kapakana) are
  // actually in — same fallback-vs-real-font reflow reasoning as
  // positionHeroAsterisk. The logos themselves also affect
  // .partners__track's width once loaded (images have no intrinsic size
  // until decoded), so that gets its own settle-then-remeasure below too.
  document.fonts.ready.then(() => {
    centerMarqueeTracks();
    setMarqueeScrollMetrics();
  });
  const partnersTrack = document.querySelector(".partners__track");
  if (partnersTrack) {
    Promise.all(Array.from(partnersTrack.querySelectorAll("img"), whenImageSettled)).then(
      setPartnersMarqueeMetrics
    );
  }
  window.addEventListener("resize", () => {
    centerMarqueeTracks();
    setMarqueeScrollMetrics();
    setPartnersMarqueeMetrics();
  });
}

// Plays the one-time load-in sequence (title -> eyebrows -> nav), driven
// entirely by --intro-delay set per element in the HTML. Double rAF
// ensures the initial opacity:0 state is painted first, so this actually
// transitions instead of jumping straight to visible.
//
// Every --intro-delay is corrected here for time already spent waiting
// on external resources (Google Fonts, the Lenis CDN script — see the
// bare <script> at the very top of <head>) before this function even
// got to run: this function itself only runs on DOMContentLoaded, which
// doesn't fire until every blocking script — including that 3rd-party
// one — has finished loading. On a warm/cached load that's near-
// instant, so it's invisible; on a cold first load (no cached DNS/TLS
// to those hosts yet) it can take real time, and without this
// correction that entire delay gets ADDED on top of each element's
// already-intended --intro-delay, even though the splash's own
// CSS-only timeline (driven by animation-delay, not JS/DOMContentLoaded)
// finishes on schedule regardless — the hero title would then visibly
// lag the now-long-gone splash. Subtracting the elapsed time keeps every
// element anchored to real wall-clock time since navigation start
// instead of "whenever DOMContentLoaded happened to fire."
//
// (A first-paint-anchored version of this correction was tried instead
// of DOMContentLoaded, reasoning that DOMContentLoaded overcounts the
// script-fetch time paint never waited on — but that's backwards: the
// countdown this sets up can only ever start counting once THIS
// FUNCTION runs, which is itself gated by DOMContentLoaded regardless
// of what value gets written to --intro-delay. Anchoring the
// subtraction to paint time instead left the full original delay in
// place on top of a still-late DOMContentLoaded, measurably reproducing
// the ORIGINAL too-late bug on the same slow-Lenis test this comment
// block's fix was verified against — reverted back to DOMContentLoaded
// for that reason.)
//
// Also marks <body> once the whole sequence is genuinely done — see
// .hero__eyebrow-line's CSS: its scroll-linked exit state is scoped to
// body.intro-finished specifically so a fast scroll early on can't
// collide with the eyebrow lines' own intro entrance (both are "not
// .is-visible yet", but need different resting transforms — sliding up
// FROM below to arrive, vs. sliding further up to exit). CRITICAL: this
// timeout must fire AFTER the LATEST --intro-delay + its own
// transition-duration anywhere on the page finishes — currently the
// eyebrow lines themselves (4870ms delay + 1.6s slide-slow = 6470ms,
// +180ms buffer = 6650ms). Firing this too early cuts that transition
// off mid-flight (changing transition-delay while a transition is still
// running effectively breaks it), which looked like "the eyebrows don't
// move at all" when this was hardcoded to 5000ms. Update this number if
// those delays change again — it gets the same elapsed-time correction
// as everything else above, so 6650 is correct for BOTH the full and
// skip paths (the skip path's own SKIP_INTRO_SPLASH_OFFSET_MS is already
// baked into `elapsed`, shifting this anchor's effective real-world
// firing time by that same amount, same as every other delay here).
//
// The Publications dropdown's own height transition used to ALSO gate
// on body.intro-finished (see initHeaderReady() below for why that
// moved to its own, separate body.header-ready class instead) — this
// timeout firing late relative to the header actually finishing its
// entrance is exactly what caused that bug; don't reuse
// body.intro-finished for anything header-entrance-related again.
function initIntroReveal() {
  const introEls = document.querySelectorAll(".intro-reveal");
  if (!introEls.length) {
    // Secondary pages (articles, publications listing, etc.) have no
    // homepage intro sequence to choreograph against — nothing to wait
    // for, so body.intro-finished should be set immediately rather than
    // left unset forever. Plenty of sitewide CSS (e.g. the Publications
    // dropdown's own height transition) is gated on this class.
    document.body.classList.add("intro-finished");
    return;
  }

  // The hero title's squash-and-stretch entrance (.hero__wordmark-word/
  // --for-wrap, see style.css) targets the OUTER wrapper, not the inner
  // .hero__title-exit span/img that actually carries --intro-delay — a
  // CSS custom property set on a child isn't visible to a rule
  // targeting its ancestor, so the wrapper needs its OWN copy of that
  // same value. That copy used to be a second, hand-written
  // --intro-delay in the HTML, kept in sync with the inner one by hand;
  // now it's copied here at runtime instead (see the loop further down,
  // after introEls has already been corrected below) — one less place
  // to remember to update if these delays ever change again.
  //
  // The hero asterisk is timed the same way: instead of its own
  // independent, hand-recomputed --intro-delay (previously "word 2's
  // delay + ~930ms," manually redone by hand every time word 2's own
  // delay changed — reported live as exactly the fragile, easy-to-forget
  // upkeep this generated), its delay is now DERIVED directly from word
  // 2's own corrected delay further down, so retiming word 2 alone is
  // enough to keep the asterisk correctly synced to it.
  const timedEls = introEls;

  // + SKIP_INTRO_SPLASH_OFFSET_MS: 0 normally (no-op); when the splash
  // itself was skipped, this folds the "start earlier" shift into the
  // SAME subtraction already used for real elapsed-load-time correction
  // below (and into the final anchor timeout further down, which reuses
  // this same `elapsed`), rather than needing a second code path.
  const elapsed = Date.now() - (window.__pageLoadStart || Date.now()) + SKIP_INTRO_SPLASH_OFFSET_MS;
  // Floor for the correction below — reported live on a slow/cold load
  // (a hard reload hitting Google Fonts/the Lenis CDN fresh): once
  // `elapsed` alone exceeds an element's own --intro-delay, the plain
  // Math.max(0, ...) below clamps it to 0, so that element starts
  // fading in THE INSTANT is-visible is added, finishing a mere
  // ~0.8-1.6s later — while the splash's OWN hold (initIntroSplashHold(),
  // which starts at this same moment) can't possibly finish faster than
  // splashFinalLandedDelayMs (set by initSplashScreens(), run immediately
  // before this so the value is ready here), itself bounded BELOW by a
  // hard constant regardless of how large elapsed gets — see that
  // function's own SPLASH_SCREEN_MIN_HOLD_MS floor: 4 screen transitions
  // at a guaranteed minimum 550ms real gap each can never finish faster
  // than 2200ms, no matter how long asset loading took. --intro-delay
  // above has no equivalent lower bound (clamps all the way to 0), which
  // is the actual asymmetry: flooring it at splashFinalLandedDelayMs
  // closes that gap using the EXACT same number the splash itself is
  // bound by, rather than a separately-guessed constant that can drift
  // out of sync with it.
  //
  // A prior version floored this at splashFinalLandedDelayMs alone (matching
  // the splash's own screen-cascade floor, reasoning that landing on "00" is
  // the splash's "earliest possible clear time"). It isn't: initIntroSplashHold()
  // still holds "00" up for SPLASH_SCREEN_FINAL_HOLD_MS after it lands, and
  // THEN the splash needs its own INTRO_SPLASH_SLIDE_MS to physically slide
  // away — landing on "00" is only the start of that. Missing those two
  // terms meant the hero's floored delay could undercount the splash's real
  // remaining screen time by ~1.7s, letting the hero's fade+slide finish
  // (invisibly) before the splash actually cleared — confirmed live across
  // a range of elapsed values via getBoundingClientRect() on .intro-splash
  // itself. (A separate earlier attempt added only +SPLASH_SCREEN_MIN_HOLD_MS
  // here and made things worse — that's a DIFFERENT, smaller constant, 400ms
  // short of what's actually needed; the fix is these two terms specifically,
  // not any fixed buffer.)
  const splashReadyFloorMs = splashFinalLandedDelayMs + SPLASH_SCREEN_FINAL_HOLD_MS + INTRO_SPLASH_SLIDE_MS;
  // Was Math.max(0, original - elapsed, splashReadyFloorMs) applied to EACH
  // element independently — reported live as the hero title's pieces
  // sometimes all fading in together with no stagger, on the "Overview"
  // nav-link arrival specifically. Root cause: on that path, elapsed
  // already has SKIP_INTRO_SPLASH_OFFSET_MS (1800) folded in, and
  // splashReadyFloorMs lands at that same ~1800 by construction — so
  // word1's corrected delay (3620 - elapsed) crosses below the floor the
  // moment real load time exceeds roughly 0ms, which is nearly always.
  // Once word1 AND word2/the image ALSO cross below that SAME shared
  // floor (any real load time past ~150-500ms, well within normal
  // variance), Math.max clamped every one of them to the identical
  // 1800ms value independently — collapsing their whole relative stagger
  // (only 130-480ms apart to begin with) onto one instant. Subtracting
  // `elapsed` alone never causes this: every element shifts by the same
  // amount, so gaps between them are preserved. Only the independent
  // per-element floor clamp destroys those gaps. Fix: find how far
  // (if at all) the EARLIEST element's corrected delay sits below the
  // floor, then shift the WHOLE group later by that same single amount —
  // preserves every relative gap exactly, still guarantees nothing starts
  // before splashReadyFloorMs, and is a no-op (identical to the old
  // behavior) whenever nothing would have been floored anyway.
  const correctedDelays = [...timedEls].map(
    (el) => (parseFloat(el.style.getPropertyValue("--intro-delay")) || 0) - elapsed
  );
  const groupShiftMs = Math.max(0, splashReadyFloorMs - Math.min(...correctedDelays));
  timedEls.forEach((el, i) => {
    el.style.setProperty("--intro-delay", `${Math.max(0, correctedDelays[i] + groupShiftMs)}ms`);
  });

  // Squash-stretch wrappers copy their now-corrected delay straight from
  // their own inner .hero__title-exit child — see this function's own
  // earlier comment for why the wrapper needs a copy of this value at
  // all, and why it's derived here rather than hand-duplicated in HTML.
  const squashStretchWraps = document.querySelectorAll(".hero__wordmark-word, .hero__wordmark-for-wrap");
  for (const wrap of squashStretchWraps) {
    const inner = wrap.querySelector(".hero__title-exit");
    if (inner) wrap.style.setProperty("--intro-delay", inner.style.getPropertyValue("--intro-delay"));
  }

  // The asterisk pops in once word 2 has visibly settled: word 2's own
  // (already corrected, just-copied-onto-its-wrapper) delay, plus the
  // shared reveal transition's own duration, plus a small buffer so it
  // pops in just after word 2 finishes settling rather than the instant
  // it does. 800 matches .intro-reveal--slide-slow's own transition
  // duration — update both together if that duration ever changes.
  // Tightened 2026-12-11 (hero stagger compressed to ~55%): the asterisk
  // now pops in 510ms after word 2 STARTS (was 800 + 130 = 930ms), i.e.
  // while word 2 is still finishing its settle, keeping it in the same
  // place in the cascade (between eyebrow line 2 and line 3).
  const HERO_TITLE_TRANSITION_MS = 800;
  const HERO_ASTERISK_SETTLE_BUFFER_MS = -290;
  const asteriskWrap = document.querySelector(".hero__wordmark-asterisk-wrap");
  const word2Wrap = document.querySelector(".hero__wordmark-word--2");
  if (asteriskWrap && word2Wrap) {
    const word2Delay = parseFloat(word2Wrap.style.getPropertyValue("--intro-delay")) || 0;
    asteriskWrap.style.setProperty(
      "--intro-delay",
      `${word2Delay + HERO_TITLE_TRANSITION_MS + HERO_ASTERISK_SETTLE_BUFFER_MS}ms`
    );
    // .is-timed is what actually lets .hero__wordmark-asterisk-wrap's
    // entrance animation apply (see that rule's own comment in
    // style.css) — added here, in the same synchronous block that just
    // set the real --intro-delay above, so the animation can never start
    // (using a stale HTML-authored delay) before this correction lands.
    asteriskWrap.classList.add("is-timed");
  }

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      for (const el of introEls) el.classList.add("is-visible");
    });
  });

  setTimeout(() => {
    // Compute the hero asterisk's correct visibility BEFORE touching any
    // classes, and pass it along on the event instead of letting the
    // listener re-derive it. getBoundingClientRect() forces a
    // synchronous reflow — calling it AFTER body.intro-finished is added
    // but BEFORE the asterisk's own is-visible is toggled would let the
    // browser "see" and record a genuine (if momentary) in-between state
    // — finished, but not yet visible — as the CSS transition's actual
    // starting point. That's exactly what caused the hero asterisk to
    // visibly snap invisible and re-fade-in right as the intro finished,
    // even though the end state never numerically changed: reading
    // layout here, before either class changes, and letting the
    // listener apply the already-known answer with no layout reads of
    // its own, means there's no reflow wedged between the two class
    // mutations for the browser to treat as a real transition.
    const hero = document.querySelector(".hero");
    let asteriskVisible = true;
    if (hero) {
      const rect = hero.getBoundingClientRect();
      asteriskVisible = Math.max(0, -rect.top) / rect.height < HERO_EXIT_THRESHOLD;
    }
    document.body.classList.add("intro-finished");
    // initHeroEyebrowExit() listens for this to do its FIRST sync of the
    // hero asterisk specifically — see that function for why.
    document.dispatchEvent(new CustomEvent("introfinished", { detail: { asteriskVisible } }));
  }, Math.max(0, 6650 - elapsed + groupShiftMs, splashReadyFloorMs + 1600 + 180));
  // ^ + groupShiftMs: on a slow load, the correction above pushes EVERY
  // timed element back by that same shift (stagger kept intact), so the
  // latest-finishing reveal lands at 6650 - elapsed + groupShiftMs. The
  // floor term alone (below) only covers the EARLIEST element landing at
  // splashReadyFloorMs, not the later ones — confirmed live on a cold
  // load: this fired ~1.1s before the hero asterisk's own intro spin
  // (word 2's delay + 930ms, then 1.1s long) had finished, and
  // body.intro-finished's animation:none snapped it straight to rest
  // mid-spin.
  // Same slow-load floor as the --intro-delay correction above, and for
  // the same reason: 6650 (= the eyebrow lines' own 4870ms delay + their
  // 1.6s slide-slow duration + a 180ms buffer) assumes elapsed is small
  // enough that nothing above got floored. On a slow load where it
  // clamped every element's delay to splashReadyFloorMs instead, the
  // LATEST-finishing element also lands at that same floor, not 4870ms —
  // so this timeout needs the matching floor (splashReadyFloorMs + the
  // eyebrows' own 1.6s duration + the same 180ms buffer) or it fires
  // (and hands off to the scroll-linked system, which uses much shorter
  // delays — see initHeroEyebrowExit()) before the reveal it's supposed
  // to wait out has actually finished.
}

// Resolves once a real <img> has either loaded or failed — .complete is
// already true for images the browser finished (or never started, e.g.
// no src) BEFORE this runs, so those resolve instantly; anything still
// in flight is awaited via its own load/error event. Failure resolves
// (doesn't reject) deliberately: a single missing/broken asset should
// never be able to hold the splash hostage forever — see
// initIntroSplashHold()'s own hard timeout for the matching reasoning.
function whenImageSettled(img) {
  if (img.complete) return Promise.resolve();
  return new Promise((resolve) => {
    img.addEventListener("load", resolve, { once: true });
    img.addEventListener("error", resolve, { once: true });
  });
}

// Assets the intro splash's OWN JS-driven sequence needs before it's safe
// to start — the webfont the captions render in, plus all 5 numbered
// asterisks (1/2/3/4/final). 2/3/4 are CSS mask-image sources rather than
// <img> tags (see index.html's own prefetch script for why), so there's
// nothing in the DOM to pass to whenImageSettled() directly — a fresh
// Image() per URL is used to probe them instead; if the prefetch already
// populated the browser's cache for that URL, this resolves practically
// immediately. Same "resolve, never reject" shape as whenImageSettled,
// plus a hard timeout on the whole group — one slow/broken asset must
// never hold the ENTIRE intro (splash AND hero, both gated on this same
// promise in the DOMContentLoaded handler below) hostage forever. A no-op
// (resolves immediately) on any page other than a fresh homepage load —
// SKIP_INTRO_SPLASH means the splash is already force-hidden, and
// !HAS_ELABORATE_SPLASH means there's no splash here to begin with.
const INTRO_ASSETS_READY_TIMEOUT_MS = 8000;
function whenIntroAssetsReady() {
  if (SKIP_INTRO_SPLASH || !HAS_ELABORATE_SPLASH) return Promise.resolve();
  const asteriskUrls = [1, 2, 3, 4].map((n) => `/assets/images/Asterisk ${n}.png`);
  asteriskUrls.push("/assets/images/Asterisk - Default, Cream.png");
  const imagesReady = asteriskUrls.map((src) => whenImageSettled(Object.assign(new Image(), { src })));
  return Promise.race([
    Promise.all([document.fonts ? document.fonts.ready : Promise.resolve(), ...imagesReady]),
    new Promise((resolve) => setTimeout(resolve, INTRO_ASSETS_READY_TIMEOUT_MS)),
  ]);
}

// Transition moments for screens 01/02/03/04/final — moment[i] is BOTH
// "screen i cuts in" AND "screen i-1 hides" (a deliberate no-gap flash-
// straight-into-each-other look, per earlier explicit request — there
// is no separate "hide time," each screen's hide IS the next one's cut).
// 01-04 sped up relative to one another per explicit request (450ms each,
// was ~550-720) — the 04->00 moment (last entry) deliberately keeps its
// original spacing so "00" itself, the mic-drop beat, doesn't feel rushed.
const SPLASH_SCREEN_CUT_DELAYS_MS = [0, 450, 900, 1350, 1900];
// Per-TRANSITION floor on real time between two consecutive screen swaps
// (indexed by transition, i.e. MIN_HOLD_MS[i-1] gates moment i — see the
// comment inside initSplashScreens() below for why a floor exists at
// all). Was a single scalar (550, before that 400, before that 220)
// applied to every transition alike; now split so 01-04 can speed up
// without also rushing the 04->00 handoff, which stays at the original
// 550. All 5 screens play the same 120ms-delay + 240ms bounce-in (see
// .intro-splash__asterisk--1.is-cut etc. in style.css, 360ms total) —
// 450 leaves a ~90ms settled buffer after the bounce finishes in the
// worst-case (every moment clamped) slow-load scenario, comfortably
// above the ~40ms that was previously reported as reading like a skipped
// screen (see the old single-550 comment this replaced). The final
// (04->00) floor is untouched at 550, preserving its old ~190ms buffer.
const SPLASH_SCREEN_MIN_HOLD_MS = [450, 450, 450, 550];
// How long the FINAL "00" screen specifically must stay up once it lands
// before initIntroSplashHold() is allowed to consider the splash ready to
// slide away — separate from SPLASH_SCREEN_MIN_HOLD_MS above, which only
// guarantees a real gap BETWEEN screens 01-04, not any dwell time on 00
// itself once it's the one showing. Without this, a slow-enough load lets
// initIntroSplashHold()'s own MIN_VISUAL_MS-elapsed correction clamp to
// (or below) splashFinalLandedDelayMs, so "ready to slide" can fire in the
// same instant "00" lands — reported live as "skips past 00 way too
// quickly." 700ms — longer than the 550ms inter-screen floor since this
// is the one screen a viewer is actually meant to read/register, not just
// glimpse in passing like 01-04.
const SPLASH_SCREEN_FINAL_HOLD_MS = 700;
// Matches .intro-splash.is-ready-to-slide's own `intro-splash-slide 1s`
// duration in style.css — how long the splash itself takes to physically
// slide off-screen once initIntroSplashHold() decides it's ready. Read by
// initIntroReveal()'s own splashReadyFloorMs below: splashFinalLandedDelayMs
// alone only covers "00 has landed," not the FINAL_HOLD dwell on top of it
// or this slide-away afterward — omitting this (an earlier version of that
// floor did) let the hero's floored --intro-delay under-count how long the
// splash is ACTUALLY still covering the screen, so on a moderately slow
// load (elapsed ~1.2s+, not just the extreme all-clamped case) the hero's
// entire fade+slide could finish while still hidden behind the still-up
// splash — confirmed live via getBoundingClientRect() on .intro-splash
// itself: the hero read opacity:1 before the splash had physically left
// the viewport, so it just "popped in already done" the instant the splash
// cleared, no visible motion. Update this if that CSS duration ever
// changes.
const INTRO_SPLASH_SLIDE_MS = 1000;
// Set by initSplashScreens() to the ACTUAL real delay (ms from
// DOMContentLoaded) at which the final/00 screen lands, once computed
// below. initIntroSplashHold() reads this — instead of independently
// re-deriving its own guess at when the splash sequence finishes — so
// the two can never disagree about when it's safe to start sliding the
// splash away. Requires initSplashScreens() to run BEFORE
// initIntroSplashHold() (see the DOMContentLoaded handler's call
// order).
let splashFinalLandedDelayMs = 0;

// Hand-drawn "line boil" for the site's asterisks — the intro splash's
// and the page-flash screens' (both replaced CSS translate jitters), the
// hero wordmark's, section 3's, the inset tiles', and the cursor companion's, all per explicit
// request. An SVG filter warps each asterisk's edges with a noise pattern;
// re-rolling that noise's seed every frameMs is what makes the outline
// look redrawn. These 4 numbers are the knobs for how rough it looks:
const ASTERISK_BOIL = {
  // How tightly the edges kink. Higher = many small kinks (scratchier),
  // lower = a few broad, gentle bends. Per CSS px, so tied to the
  // splash asterisks' own ~29px size — 0.12 means roughly 1 bend per 8px.
  frequency: 0.12,
  // Layers of noise. 1 = one smooth wobble; 2-3 add finer grit on top,
  // which is what gives the codepen its broken-up, scratchy lines.
  detail: 1,
  // How far edges get pushed, in CSS px — each edge shifts up to half
  // this in either direction.
  strength: 3.5,
  // ms between redraws (the codepen's own rate).
  frameMs: 150,
};

// Builds (once per id) the hidden <svg><filter> a boil points at. Made
// here rather than written into each page's HTML since the cursor and
// page-flash asterisks live on every page. Each caller gets its OWN
// filter id so stopping one (the splash) never freezes another (the
// cursor) that's still running.
// `margin` = how far past the element's own box (as a fraction of its
// size) the filter still draws. Anything outside that gets clipped, so
// the cursor (whose asterisk rotates + grows past its tiny 18px box)
// passes a much bigger margin than the default.
function ensureBoilFilter(id, margin = 0.2) {
  const existing = document.getElementById(id);
  if (existing) return existing;
  const NS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("width", "0");
  svg.setAttribute("height", "0");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  // Out of the layout flow, so it never takes up space anywhere.
  svg.style.position = "absolute";
  const filter = document.createElementNS(NS, "filter");
  filter.id = id;
  // Room past the element's own box for edges pushed outward.
  filter.setAttribute("x", `${-margin * 100}%`);
  filter.setAttribute("y", `${-margin * 100}%`);
  filter.setAttribute("width", `${(1 + margin * 2) * 100}%`);
  filter.setAttribute("height", `${(1 + margin * 2) * 100}%`);
  const noise = document.createElementNS(NS, "feTurbulence");
  noise.setAttribute("type", "fractalNoise");
  const displace = document.createElementNS(NS, "feDisplacementMap");
  displace.setAttribute("in", "SourceGraphic");
  displace.setAttribute("xChannelSelector", "R");
  displace.setAttribute("yChannelSelector", "G");
  filter.append(noise, displace);
  svg.appendChild(filter);
  document.body.appendChild(svg);
  return filter;
}

// Starts boiling every element in `targets` (one element or a list)
// through filter `id`, and returns a function that stops it. `overrides`
// swaps in different values for any of ASTERISK_BOIL's knobs (e.g. a
// gentler strength) for just this one boil. No-op
// (returns a no-op) under prefers-reduced-motion or with nothing to boil,
// leaving the asterisks perfectly still.
function startAsteriskBoil(targets, id, overrides = {}) {
  const els = [].concat(targets).filter(Boolean);
  if (!els.length) return () => {};
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return () => {};
  const settings = { ...ASTERISK_BOIL, ...overrides };
  // Safari doesn't repaint an element when only the <filter> it points
  // at changes (the new seed), so anything whose own pixels don't
  // otherwise change (the hero asterisk's wrap) froze on frame 1 there
  // (2026-12-11). In Safari each boil gets TWO identical filters and
  // every tick re-points the elements at the other one: changing the
  // CSS filter value itself is something Safari does repaint for.
  const isSafari = /^((?!chrome|chromium|crios|fxios|edg|opr|android).)*safari/i.test(navigator.userAgent);
  const filters = [ensureBoilFilter(id, settings.margin)];
  if (isSafari) filters.push(ensureBoilFilter(`${id}-alt`, settings.margin));
  for (const f of filters) {
    f.querySelector("feDisplacementMap").setAttribute("scale", settings.strength);
    const n = f.querySelector("feTurbulence");
    n.setAttribute("baseFrequency", settings.frequency);
    n.setAttribute("numOctaves", settings.detail);
  }
  let activeId = id;
  // hoverOnly: each element wobbles only while the mouse is over it
  // (the nav links), instead of nonstop.
  const hovered = new Set();
  if (settings.hoverOnly) {
    els.forEach((el) => {
      // hoverFrom: which element's hover starts it, when that's not the
      // wobbled element itself (the dropdown's text spans wobble while
      // their whole row is hovered).
      // hoverFrom may also return several triggers; hoverIf(el, trigger)
      // can veto a given hover (the nav underline only wobbles when the
      // hovered link is the current page's, the one it sits under).
      const triggers = [].concat(settings.hoverFrom ? settings.hoverFrom(el) : el);
      for (const trigger of triggers) {
        trigger.addEventListener("mouseenter", () => {
          if (settings.hoverIf && !settings.hoverIf(el, trigger)) return;
          hovered.add(el);
          el.style.filter = `url(#${activeId})`;
        });
        trigger.addEventListener("mouseleave", () => {
          hovered.delete(el);
          el.style.filter = "";
        });
      }
    });
  } else {
    els.forEach((el) => (el.style.filter = `url(#${activeId})`));
  }
  // Only redraws while at least one of its elements is actually on
  // screen and the tab is in front. Each redraw makes the browser
  // repaint the wobbled element, and Safari does that work on the main
  // processor (Chrome hands it to the graphics card), so ~11 wobbles
  // redrawing nonstop, mostly off-screen, were a big part of Safari
  // feeling laggy. Paused ones just hold their last frame, which nobody
  // can see anyway.
  const onScreen = new Set();
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) onScreen.add(entry.target);
      else onScreen.delete(entry.target);
    }
  });
  els.forEach((el) => observer.observe(el));
  let seed = 1;
  const timer = setInterval(() => {
    if (document.hidden || onScreen.size === 0) return;
    if (settings.hoverOnly && hovered.size === 0) return;
    seed += 1;
    const next = filters[seed % filters.length];
    next.querySelector("feTurbulence").setAttribute("seed", seed);
    if (filters.length > 1) {
      activeId = next.id;
      const live = settings.hoverOnly ? hovered : els;
      live.forEach((el) => (el.style.filter = `url(#${activeId})`));
    }
  }, settings.frameMs);
  const stop = () => {
    clearInterval(timer);
    observer.disconnect();
    els.forEach((el) => (el.style.filter = ""));
  };
  // For a boiled element whose artwork grows/shrinks (the cursor on
  // hover): keeps the wobble proportional to its size — s× bigger
  // artwork gets s× bigger edge pushes and s× broader bends — instead
  // of the same fixed-px wobble on a bigger shape.
  let lastScale = 1;
  stop.setScale = (s) => {
    // Skips tiny changes so a slow ease doesn't rebuild the filter
    // every single frame.
    if (Math.abs(s - lastScale) < 0.03) return;
    lastScale = s;
    for (const f of filters) {
      f.querySelector("feDisplacementMap").setAttribute("scale", settings.strength * s);
      f.querySelector("feTurbulence").setAttribute("baseFrequency", settings.frequency / s);
    }
  };
  return stop;
}

// Drives ALL 5 intro-splash screens (1/2/3/4/final) through ONE unified
// mechanism — a plain .is-cut opacity toggle, scheduled via setTimeout,
// instead of each screen running its own independent animation-delay/
// steps(1) CSS animation against the shared document timeline.
//
// That per-screen CSS approach held up fine for the general "slow
// connection" case (see the git history for the throttled-network
// investigation that originally shaped this system), but NOT under
// sustained CPU throttling: confirmed live (6x CPU throttle via CDP)
// that document.timeline.currentTime can already report "we're well
// past everything" while the renderer itself hasn't yet caught up
// repainting an EARLIER screen's own CSS animation to match — i.e. two
// independent screens, each independently animating against the same
// document timeline, CAN visibly disagree about where "now" is when the
// browser is struggling to keep up. That showed up exactly as reported:
// the final screen's text rendering on top of screen 4, overlapping.
//
// Reading document.timeline.currentTime ONCE here and scheduling every
// TRANSITION off that same snapshot removes the possibility entirely —
// there is only one JS-owned notion of "now" for the whole sequence.
// Scheduled per TRANSITION MOMENT, not per screen's cut/hide separately:
// an earlier version scheduled each screen's cut and each screen's hide
// as their OWN independent setTimeout calls — even when both happened
// to share the identical computed delay (screen N's hide === screen
// N+1's cut, by design), those are still two separate timer tasks, and
// nothing guarantees a browser can't process a paint between two
// "simultaneously due" timers, especially under load. Reported live as
// a brief blank flash right before screen 00. Grouping "hide the
// previous screen" and "cut the next one" into ONE callback per moment
// closes that gap the same way pairing asterisk+caption in one screen's
// own callback already did — there's no point inside one synchronous
// callback for the browser to paint a frame in the middle of it.
//
// Every moment also carries a MINIMUM real hold (SPLASH_SCREEN_MIN_HOLD_MS)
// on top of its elapsed-corrected ideal delay: on a very slow/cold load
// (this script not even starting until well after navigation — e.g. a
// dev server that had to cold-compile on the first hit of the day),
// `elapsed` can already exceed every momentMs above, which used to
// clamp EVERY Math.max(0, momentMs - elapsed) to 0 — all 5 screens
// toggling within one synchronous burst of back-to-back zero-delay
// timers, with no paint happening in between. The browser then only
// ever actually renders whichever screen was toggled LAST ("00"/final)
// — screens 01-04 get their classes added and removed again before a
// frame ever shows them. Reported live as "a split-second glimpse of
// 00, none of the preceding splashes visible." Per explicit follow-up
// feedback, the splash must always visibly start on 01 no matter what —
// higher priority than keeping the sequence's total length constant, so
// each step is now scheduled at least that transition's own
// SPLASH_SCREEN_MIN_HOLD_MS entry after the previous one ACTUALLY fired
// (not just after its own ideal moment), guaranteeing a real paintable
// gap between every swap even in the all-clamped-to-0 case. On a
// normal-speed load this floor is still the actual binding constraint
// (not a no-op) — SPLASH_SCREEN_CUT_DELAYS_MS's own deltas are set equal
// to each transition's floor precisely so the two agree, rather than the
// floor silently overriding a larger intended gap.
//
// Trade-off, deliberately accepted: screen 1 no longer appears before
// DOMContentLoaded (it used to, as pure CSS, independent of JS) — on a
// connection so slow that DOMContentLoaded itself is delayed, the cream
// background now just shows a bit longer first. Chosen over the
// alternative (visibly overlapping/gapping screens under load) per
// explicit feedback that the latter is the higher-priority failure mode.
function initSplashScreens() {
  // Same guard as initIntroSplashHold() — the whole splash is already
  // force-hidden via the html.skip-intro-splash CSS rule, so there's
  // nothing for this to usefully schedule.
  if (SKIP_INTRO_SPLASH) return;
  const splash = document.querySelector(".intro-splash");
  const screens = [1, 2, 3, 4, "final"].map((n) => ({
    asterisk: document.querySelector(`.intro-splash__asterisk--${n}`),
    caption: document.querySelector(`.intro-splash__caption--${n}`),
  }));
  if (!splash || !screens.every((s) => s.asterisk && s.caption)) return;
  // Boils through every screen, final/00 included (per explicit request),
  // and only stops once the splash has fully slid off-screen — no point
  // re-rolling a filter nobody can see.
  const stopBoil = startAsteriskBoil(document.querySelector(".intro-splash__asterisk-wrap"), "asterisk-boil-intro");
  splash.addEventListener("animationend", (e) => {
    if (e.target === splash && e.animationName === "intro-splash-slide") stopBoil();
  });

  const lastMomentIndex = SPLASH_SCREEN_CUT_DELAYS_MS.length - 1;
  const elapsed = (document.timeline.currentTime || 0) + SKIP_INTRO_SPLASH_OFFSET_MS;
  let scheduledDelay = 0;
  for (const [i, momentMs] of SPLASH_SCREEN_CUT_DELAYS_MS.entries()) {
    const prev = screens[i - 1];
    const next = screens[i];
    const idealDelay = Math.max(0, momentMs - elapsed);
    // Never schedule sooner than SPLASH_SCREEN_MIN_HOLD_MS after the
    // PREVIOUS moment's own scheduled (not ideal) delay — guarantees a
    // real gap even when every idealDelay above has collapsed to 0.
    scheduledDelay = i === 0 ? idealDelay : Math.max(idealDelay, scheduledDelay + SPLASH_SCREEN_MIN_HOLD_MS[i - 1]);
    if (i === lastMomentIndex) splashFinalLandedDelayMs = scheduledDelay;
    setTimeout(
      () => {
        if (prev) {
          prev.asterisk.classList.remove("is-cut");
          prev.caption.classList.remove("is-cut");
        }
        next.asterisk.classList.add("is-cut");
        next.caption.classList.add("is-cut");
        // The cream->red background crossfade happens at this SAME
        // moment (landing on the final/00 screen) — see the CSS
        // comment on .intro-splash for why this is a plain inline style
        // set here, in the same callback, rather than a second
        // independently-timed CSS animation.
        if (i === lastMomentIndex) splash.style.backgroundColor = "var(--color-red)";
      },
      scheduledDelay
    );
  }
}

// Keeps the intro splash lingering on its final "00" logo screen until
// the page is ACTUALLY ready, instead of sliding away on a fixed
// 2480ms timer regardless — that fixed timer is what let a slow
// connection show the splash (and the hero's own CSS-driven asterisk)
// finish right on schedule while the JS-driven main content
// (initIntroReveal()'s title/eyebrows/nav, gated on DOMContentLoaded)
// was still stuck invisible behind it, so the splash cleared onto a
// still-blank page. Waits for the LATER of two things:
//   1. The original minimum visual time (2480ms, elapsed-corrected the
//      same way every other intro timing on this page is) — so on a
//      normal connection this behaves EXACTLY as before, no added
//      delay. On a slow load where initSplashScreens() had to fire its
//      whole sequence in a rapid burst, this naturally clamps to 0 extra
//      wait — nothing left to protect once every screen's own state is
//      already settled.
//   2. Real readiness: fonts AND every <img> the hero itself reveals
//      (wordmark "for", hero asterisk, nav logo) finished loading —
//      avoids revealing the title in a fallback font/missing image and
//      then visibly popping in the instant the splash clears (exactly
//      the "skips a step" symptom on a slow connection: fonts.ready can
//      resolve fine while these plain <img> loads are still pending,
//      since they're a completely separate load path). Capped at a
//      hard 8s timeout so a genuinely broken/never-loading resource
//      can't hold the splash forever.
// DOMContentLoaded itself isn't part of the readiness race here: this
// function only runs from inside that event's own handler, so by
// construction it's already true by the time this code executes.
function initIntroSplashHold() {
  const splash = document.querySelector(".intro-splash");
  // Already force-hidden by the html.skip-intro-splash CSS rule (see
  // style.css) — no point racing fonts/timers to reveal a splash that's
  // permanently opacity:0 either way.
  if (!splash || SKIP_INTRO_SPLASH) return;

  const MIN_VISUAL_MS = 2480; // matches the slide-away delay this replaces
  const READY_TIMEOUT_MS = 8000;

  // document.timeline.currentTime, NOT Date.now() - window.__pageLoadStart
  // — see initSplashScreens()'s own comment for the full story: a
  // Date.now()-based proxy can drift from the real document timeline
  // under exactly the conditions (something delaying THIS SCRIPT's own
  // execution specifically) this elapsed-time correction exists for.
  const elapsed = document.timeline.currentTime || 0;
  // Math.max against splashFinalLandedDelayMs (set by initSplashScreens(),
  // which runs before this — see the DOMContentLoaded handler's call
  // order): on a slow/cold load where the screen-cut sequence needed its
  // own SPLASH_SCREEN_MIN_HOLD_MS floor to guarantee 01-04 are each
  // actually visible (see that function's comment), the "00" screen can
  // land LATER than this MIN_VISUAL_MS constant assumes. Without this,
  // the splash could start sliding away before "00" has even cut in —
  // sliding away mid-sequence, on top of whichever screen happened to be
  // showing.
  //
  // splashFinalLandedDelayMs alone only guarantees "00" has LANDED by
  // the time this resolves — not that it's been VISIBLE for any real
  // stretch afterward. On a slow enough load, MIN_VISUAL_MS - elapsed
  // clamps to 0 (or below splashFinalLandedDelayMs) at the exact same
  // time "00" lands, so minVisualTime and the screen-cut can resolve in
  // the same instant: "00" never actually gets looked at before
  // is-ready-to-slide fires (readiness is frequently already true by
  // this point too, having had the whole rest of the sequence to
  // settle) — reported live as "skips past 00 way too quickly," still
  // reproducing even after flooring initIntroReveal()'s own delays
  // against splashFinalLandedDelayMs (a related but DIFFERENT bug — that
  // one was about the HERO finishing before the splash could clear, not
  // about "00" itself getting a real dwell). SPLASH_SCREEN_FINAL_HOLD_MS
  // adds that missing floor: "00" must stay up at least this long after
  // landing, regardless of how clamped everything upstream got.
  const minVisualTime = new Promise((resolve) => {
    setTimeout(
      resolve,
      Math.max(0, MIN_VISUAL_MS - elapsed, splashFinalLandedDelayMs + SPLASH_SCREEN_FINAL_HOLD_MS)
    );
  });
  const heroImages = document.querySelectorAll(".hero img, .nav__logo img");
  const readiness = Promise.race([
    Promise.all([
      document.fonts ? document.fonts.ready : Promise.resolve(),
      ...Array.from(heroImages).map(whenImageSettled),
    ]),
    new Promise((resolve) => setTimeout(resolve, READY_TIMEOUT_MS)),
  ]);

  Promise.all([minVisualTime, readiness]).then(() => {
    splash.classList.add("is-ready-to-slide");
    // Rapidfire brown/grey cascade underneath (see .intro-splash-layer
    // in style.css) — triggered off THIS real moment now, not a fixed
    // guess from page load, which is what let a slow-enough connection
    // (one that actually triggers this hold) skip the whole cascade
    // silently: those old fixed delays could already have elapsed
    // before the splash even started sliding. 500ms/700ms preserve the
    // exact same relationship the old fixed delays were going for —
    // half of .intro-splash's own 1s slide, then half of brown's own
    // 0.4s slide — just anchored to whenever THIS actually fires
    // instead of assuming it's always ~1930ms after page load.
    const brownLayer = document.querySelector(".intro-splash-layer--brown");
    const greyLayer = document.querySelector(".intro-splash-layer--grey");
    if (brownLayer) setTimeout(() => brownLayer.classList.add("is-triggered"), 500);
    if (greyLayer) setTimeout(() => greyLayer.classList.add("is-triggered"), 700);
  });
}

// Removes html.intro-scroll-locked (see style.css) once the splash has
// ACTUALLY finished sliding away — not a fixed guess at a duration, so
// this stays correct even if any of the intro's own timings change
// later. The grey layer (.intro-splash-layer--grey) is the last of the
// 3 stacked full-screen layers to clear (see the HTML/CSS comments
// above the splash for the brown/grey "rapidfire cascade" order), so
// its own slide finishing is the exact moment the real page is fully
// uncovered and safe to scroll again. No-op if the splash was skipped
// entirely (see SKIP_INTRO_SPLASH above) — nothing was ever locked to
// unlock, since the html.intro-scroll-locked class is only added in the
// first place when NOT skipping (see index.html's own inline <head>
// script).
function initIntroScrollLock() {
  if (SKIP_INTRO_SPLASH) return;
  const greyLayer = document.querySelector(".intro-splash-layer--grey");
  if (!greyLayer) return;
  greyLayer.addEventListener(
    "animationend",
    () => {
      document.documentElement.classList.remove("intro-scroll-locked");
    },
    { once: true }
  );
}

// Pins the hero asterisk to the actual top-right corner of the "d" in
// the second "Word" (measured via .hero__wordmark-d-anchor, a plain
// marker span around just that letter), instead of the CSS fallback
// (top: 50%; right: -13%, a %-of-.hero__wordmark-wrap position). That
// CSS-only position can't track the glyph reliably: .hero__wordmark-wrap's
// width and the word's own font-size are two INDEPENDENT clamp()s with
// different viewport breakpoints (1000/1727px vs 700/1293px), so they're
// only proportional to each other in the narrow band where both happen
// to be unclamped at once — outside it, one is pinned while the other
// keeps scaling, and the asterisk drifts off the "d" by tens of px.
// Measuring the real glyph sidesteps that mismatch entirely.
// Vertical translate component of an element's OWN current transform —
// read-only, no mutation. Used to recover the PERMANENT design nudges
// (see positionHeroAsterisk) without ever touching a live element's
// class/transition state.
function getTranslateY(el) {
  const t = getComputedStyle(el).transform;
  if (!t || t === "none") return 0;
  return new DOMMatrix(t).m42;
}

// Walks the offsetParent chain from `el` up to (not including) `ancestor`,
// summing offsetTop/offsetLeft — el's LAYOUT position relative to
// ancestor, with every `transform` anywhere in between completely
// ignored (offsetTop/Left are pre-transform layout values; transform is
// purely a paint-time effect and never factors into them, including an
// element's OWN transform).
function offsetRelativeTo(el, ancestor) {
  let top = 0;
  let left = 0;
  for (let node = el; node && node !== ancestor; node = node.offsetParent) {
    top += node.offsetTop;
    left += node.offsetLeft;
  }
  return { top, left };
}

function positionHeroAsterisk() {
  const wrap = document.querySelector(".hero__wordmark-wrap");
  const anchor = document.querySelector(".hero__wordmark-d-anchor");
  const asteriskWrap = document.querySelector(".hero__wordmark-asterisk-wrap");
  if (!wrap || !anchor || !asteriskWrap) return;

  // offsetTop/Left (not getBoundingClientRect) for the anchor: the "d"'s
  // own ancestor (.hero__title-exit) carries a scroll-linked
  // translateY(-100px) exit transform, live only while scrolled away —
  // getBoundingClientRect bakes that in if measured at the wrong moment
  // (confirmed live: a 100px vertical error that then just sits there,
  // since nothing re-measures on scroll alone). An earlier attempt fixed
  // this by temporarily forcing that ancestor into its resting state
  // (toggling classes + transition:none) before reading — but that
  // MUTATES the live element, and doing so while its own class-triggered
  // reveal transition hadn't started yet (still inside its
  // transition-delay countdown) or was mid-flight forced it to snap
  // instantly to its target instead of resuming — confirmed live: it
  // permanently broke the word's intended 3700ms-delayed slide-in
  // entrance, since the interrupted transition has nothing left to
  // finish once restored. offsetTop/Left is read-only and sidesteps
  // the whole problem: it ignores every transform up the chain
  // (including that exit one) with zero risk of touching anything live.
  //
  // Ignoring ALL transforms also drops the PERMANENT design nudges
  // sitting in the same ancestor chain (.hero__wordmark-placeholder's
  // translateY(-10px), .hero__wordmark-word--2's translateY(-3px) —
  // both always-on, no class toggle involved, so reading them via
  // getComputedStyle is safe: a plain read, no mutation, can't interfere
  // with anything's timeline). Added back explicitly below. Neither of
  // these transforms is horizontal, so LEFT was never affected by any
  // of this — anchor.offsetWidth/offsetLeft is used as-is.
  //
  // The TOP reference is word2's own box, not anchor's — confirmed by
  // direct measurement that .hero__wordmark-d-anchor (the bare "d" span)
  // renders a taller box than its parent word (250px vs. word2's own
  // 192px at one tested size, via both getBoundingClientRect AND this
  // same offsetTop-based method — not a transform artifact, a genuine
  // per-element line-box difference for this specific glyph/font
  // combination), padded evenly above and below. Reading anchorTop from
  // the inner span put the whole calculation ~29px above where the word
  // actually renders — confirmed live as the asterisk reading as
  // floating too far above the letter rather than sitting near it, at
  // every viewport size (the padding scales with font-size, so it never
  // showed up as a "some sizes only" bug). word2's own box has no such
  // inflation (it's what line-height: 1 is actually controlling), so
  // it's the reliable reference for vertical position. Horizontal still
  // reads from the "d" span specifically (anchorRight below) — that's
  // legitimately about the glyph's own right edge, and wasn't affected
  // by this (word2's right edge ends at the same point regardless).
  const anchorOffset = offsetRelativeTo(anchor, wrap);
  const placeholder = document.querySelector(".hero__wordmark-placeholder");
  const word2 = document.querySelector(".hero__wordmark-word--2");
  const word2Offset = offsetRelativeTo(word2, wrap);
  const permanentNudgeY =
    (placeholder ? getTranslateY(placeholder) : 0) + (word2 ? getTranslateY(word2) : 0);
  const anchorTop = word2Offset.top + permanentNudgeY;
  const anchorRight = anchorOffset.left + anchor.offsetWidth;

  // asteriskWrap's own size still needs offsetWidth/Height, not
  // getBoundingClientRect — its `transform` briefly holds a scale/rotate
  // mid-flight during its pop-in and its scroll-triggered respin (see
  // .is-respinning below), and a rotated getBoundingClientRect returns
  // the enlarged axis-aligned box of that rotation, not its plain size.
  const asteriskWidth = asteriskWrap.offsetWidth;
  const asteriskHeight = asteriskWrap.offsetHeight;

  // Straddles the "d"'s top-right corner: the asterisk's BOTTOM edge (its
  // inner edge, the one nearest the letter) is pinned a fixed STRADDLE_Y
  // below the glyph's own top edge, and the box then grows/shrinks
  // upward from that fixed edge as --hero-asterisk-size's own clamp
  // changes its rendered size — see initHeroAsteriskPosition()'s
  // ResizeObserver, which re-runs this on exactly that kind of resize.
  //
  // This used to instead center the box on a fixed point (anchorTop + a
  // down-nudge) and let it grow symmetrically around that center. That
  // meant a BIGGER asterisk always sat deeper into the letter than a
  // smaller one, even at a viewport width where the glyph itself wasn't
  // changing size at all: confirmed by direct measurement across
  // 700-3200px viewports (Playwright, real rendered layout, intro
  // splash skipped) — the vertical overlap between the asterisk box and
  // the glyph's own box grew from ~30px to ~41px purely from
  // --hero-asterisk-size's clamp(28.6px, 2.86vw, 49.4px) growing, over a
  // range where the glyph's own clamp(104px, 14.85vw, 192px) had
  // already hit its ceiling and stopped growing entirely — i.e. the
  // asterisk visibly crept further up into the letter on wide/"long"
  // screens even though the letter itself was no longer changing size.
  // Anchoring the inner edge instead of the center removes asteriskHeight
  // from the overlap equation completely: whatever size the box renders
  // at, its bottom edge — the only edge that can ever actually reach the
  // letter — sits at the exact same spot relative to the glyph, so the
  // overlap can't grow no matter how big either element renders.
  //
  // Horizontal positioning (left, below) keeps the ORIGINAL fixed-point-
  // plus-clearance approach — only the vertical "moves too far up as it
  // grows" symptom was ever reported, and same-axis reasoning doesn't
  // carry over: the glyph's own width (used for clearanceX) and the
  // asterisk's own width both still move together closely enough in
  // practice that this wasn't observed to drift the same way.
  const STRADDLE_Y = 30;
  // Right-nudge bumped repeatedly per explicit follow-up feedback:
  // +2 -> +4 -> +5 -> +6 -> +9.
  //
  // The reusable --compact hero (see its own comment in style.css —
  // publications.html today, about.html/get-involved.html potentially
  // later) carries an extra modifier class for a small nudge (right +
  // down) on top of the shared positioning above — kept as an addition
  // here rather than a fork of this whole function, since everything
  // else about the positioning (anchor glyph, wrap, offsets) is meant to
  // work exactly like the homepage's.
  const isCompact = asteriskWrap.classList.contains("hero__wordmark-asterisk-wrap--compact");
  const extraRight = isCompact ? 4 : 0;
  const extraUp = isCompact ? -6 : 0;
  // Extra clearance scaled to the "d" glyph's OWN current rendered
  // width rather than a flat px constant — per explicit request, so the
  // asterisk never visibly touches the letter no matter how big the
  // word itself renders horizontally. Tying the buffer to
  // anchor.offsetWidth means it grows and shrinks right along with the
  // letter, so "slightly further away" keeps holding at any glyph size.
  const clearanceX = anchor.offsetWidth * 0.08;
  asteriskWrap.style.top = `${anchorTop + STRADDLE_Y - extraUp - asteriskHeight}px`;
  asteriskWrap.style.left = `${anchorRight - asteriskWidth / 2 + 9 + extraRight + clearanceX}px`;
  asteriskWrap.style.right = "auto";
}

// Same root problem as positionHeroAsterisk() above (.hero__wordmark-wrap's
// width and the words' own font-size are independent clamp()s that only
// stay proportional to each other in a narrow band), applied to the "for"
// image overlay instead of the asterisk. That overlay used to just be
// flex-centered in the wrap plus a small fixed-pixel nudge
// (transform: translate(5px, 7px) in the CSS, still there as a no-JS
// fallback) — tuned by eye at desktop size. Below that band the nudge
// itself doesn't shrink with the box, so it reads as an increasingly
// large downward drift the smaller the viewport gets — confirmed live,
// reported as the image sitting noticeably too low specifically on
// phone widths. This measures where "Word"/"Wor d" actually landed and
// centers the image on the real midpoint between them instead of
// guessing, so it holds regardless of viewport size, same as the
// asterisk fix.
function positionHeroWordmarkFor() {
  const forWrap = document.querySelector(".hero__wordmark-for-wrap");
  const wrap = forWrap && forWrap.closest(".hero__wordmark-wrap");
  const script = forWrap && forWrap.querySelector(".hero__wordmark-for");
  const word2 = wrap && wrap.querySelector(".hero__wordmark-word--2");
  if (!wrap || !script || !word2) return;
  const word1 = wrap.querySelector(".hero__wordmark-word--1");

  // Same offsetTop/Left-based approach as positionHeroAsterisk() above —
  // ignores every transform up the chain (transient scroll-exit ones
  // included), then adds back only the PERMANENT design nudges
  // (.hero__wordmark-placeholder's translateY(-10px) and each word's own
  // translateY) via getTranslateY, a plain read with no risk of
  // interrupting any live transition. See that function's own comment
  // for the full reasoning.
  const placeholder = wrap.querySelector(".hero__wordmark-placeholder");
  const placeholderNudge = placeholder ? getTranslateY(placeholder) : 0;
  const serifSize = parseFloat(getComputedStyle(word2).fontSize) || 0;

  // 2026-12-28: the cursive word is live Dynalight text placed from her
  // Figma frames. data-script-dx = how far right of the serif word's
  // centre the cursive word's centre sits, and data-script-top = where
  // its top sits below the serif word's top, both in units of the serif
  // word's font size (Figma numbers / serif size; see .hero__wordmark-for
  // in style.css). Measured from the element's natural (pre-transform)
  // spot, so the result is the same whenever this runs.
  const dx = parseFloat(forWrap.dataset.scriptDx) || 0;
  const scriptPos = offsetRelativeTo(script, wrap);
  const word2Pos = offsetRelativeTo(word2, wrap);
  const word2Top = word2Pos.top + placeholderNudge + getTranslateY(word2);
  const translateX =
    word2Pos.left + word2.offsetWidth / 2 + dx * serifSize -
    (scriptPos.left + script.offsetWidth / 2);

  let translateY;
  if (word1 && forWrap.dataset.scriptTop === undefined) {
    // Homepage: centred on the real midpoint between "Word" and "Word"
    // (Figma's "for" sits within 0.3px of that midpoint).
    const word1Bottom =
      offsetRelativeTo(word1, wrap).top +
      word1.offsetHeight +
      placeholderNudge +
      getTranslateY(word1);
    const midpoint = (word1Bottom + word2Top) / 2;
    translateY = midpoint - (scriptPos.top + script.offsetHeight / 2);
  } else {
    const topRatio = parseFloat(forWrap.dataset.scriptTop) || 0;
    translateY = word2Top + topRatio * serifSize - scriptPos.top;
  }

  // --squash-base has to be kept in sync with this same value: it's the
  // base the intro squash-stretch entrance animation composes with (see
  // @keyframes hero-title-squash-stretch), and that animation OVERRIDES
  // a plain `transform` for as long as it's running.
  const transformValue = `translate(${translateX.toFixed(1)}px, ${translateY.toFixed(1)}px)`;
  forWrap.style.transform = transformValue;
  forWrap.style.setProperty("--squash-base", transformValue);
}

// Safari (WebKit) drops the font's kerning at every element boundary, so
// splitting "Word" into one .hero__title-letter span per letter (for the
// per-letter entrance) renders it noticeably looser there than the same
// text as one run — measured ~12px wider at 192px ("Wo" loses its tuck
// entirely). Chrome kerns across spans, so it's unaffected. This measures
// both versions off-screen (a plain text run vs. the same letters split
// into spans) and gives each letter a margin-left equal to the difference,
// in em so it keeps scaling with the clamp()'d font-size on resize. Where
// the browser already kerns across spans the difference is 0 and nothing
// changes. Idempotent — measures throwaway clones, never the live letters
// — so it's safe to re-run once the real web font has loaded.
function restoreLetterKerning(scope = document) {
  scope.querySelectorAll(".hero__title-exit--lettered").forEach((word) => {
    const letters = [...word.querySelectorAll(".hero__title-letter")];
    if (letters.length < 2) return;
    const cs = getComputedStyle(word);
    const fontSize = parseFloat(cs.fontSize);
    if (!fontSize) return;

    const probe = document.createElement("div");
    probe.setAttribute("aria-hidden", "true");
    probe.style.cssText =
      "position:absolute;left:-9999px;top:0;visibility:hidden;white-space:nowrap;";
    ["fontFamily", "fontSize", "fontWeight", "fontStyle", "fontStretch",
     "letterSpacing", "fontKerning", "fontFeatureSettings",
     "fontVariationSettings"].forEach((prop) => { probe.style[prop] = cs[prop]; });
    const plain = document.createElement("div");
    plain.textContent = letters.map((l) => l.textContent).join("");
    const split = document.createElement("div");
    letters.forEach((l) => {
      const s = document.createElement("span");
      s.style.position = "relative";
      s.textContent = l.textContent;
      split.appendChild(s);
    });
    probe.append(plain, split);
    document.body.appendChild(probe);

    const textNode = plain.firstChild;
    const range = document.createRange();
    const plainLeft = plain.getBoundingClientRect().left;
    const splitLeft = split.getBoundingClientRect().left;
    let offset = 0;
    const deltas = letters.map((_, i) => {
      range.setStart(textNode, offset);
      range.setEnd(textNode, offset + letters[i].textContent.length);
      offset += letters[i].textContent.length;
      const kerned = range.getBoundingClientRect().left - plainLeft;
      const unkerned = split.children[i].getBoundingClientRect().left - splitLeft;
      return kerned - unkerned;
    });
    probe.remove();

    letters.forEach((letter, i) => {
      // Word 2's "d" sits inside .hero__wordmark-d-anchor — shift the
      // anchor itself, so the box positionHeroAsterisk() measures moves
      // with the glyph instead of the glyph overhanging it.
      const parent = letter.parentElement;
      const target =
        parent !== word && parent.firstElementChild === letter ? parent : letter;
      const margin = i === 0 ? 0 : deltas[i] - deltas[i - 1];
      target.style.marginLeft =
        Math.abs(margin) < 0.25 ? "" : `${(margin / fontSize).toFixed(4)}em`;
    });
  });
}

function initHeroAsteriskPosition() {
  const wrap = document.querySelector(".hero__wordmark-wrap");
  const anchor = document.querySelector(".hero__wordmark-d-anchor");
  const word1 = document.querySelector(".hero__wordmark-word--1");
  const word2 = document.querySelector(".hero__wordmark-word--2");
  restoreLetterKerning();
  positionHeroAsterisk();
  positionHeroWordmarkFor();
  // Re-measure once the real web font is actually in — same fallback-vs-
  // real-font reflow reasoning as initNavHighlight()'s placeIndicator.
  document.fonts.ready.then(() => {
    restoreLetterKerning();
    positionHeroAsterisk();
    positionHeroWordmarkFor();
  });
  // Both a ResizeObserver AND the window "resize" event — deliberately
  // redundant (positionHeroAsterisk is cheap and idempotent, so firing
  // twice for the same change is harmless). Neither alone covers every
  // case: ResizeObserver reacts to the OBSERVED element's own box
  // changing size, which is smoother than "resize" during a continuous
  // drag (that event is coarsely throttled by the browser) — but
  // .hero__wordmark-wrap's width (clamp(220px, 22vw, 380px)) sits
  // clamped flat at its 220px minimum for any viewport under 1000px,
  // so ResizeObserver watching just the wrap never fires again anywhere
  // in that whole range even though the word's font-size
  // (clamp(104px, 14.85vw, 192px), a DIFFERENT breakpoint, 700px) is
  // still actively changing size in part of it — confirmed live: a
  // single 900px->700px resize left the asterisk stuck at its stale
  // 900px position, since the wrap's own box genuinely never resized.
  // Observing the anchor covers that (its box does change with
  // font-size), and "resize" covers it unconditionally regardless of
  // which element's box happens to change. Same reasoning applies to
  // positionHeroWordmarkFor(), so word1/word2 are observed too — it
  // depends on both of them independently, not just the anchor inside
  // word2.
  const positionAll = () => {
    positionHeroAsterisk();
    positionHeroWordmarkFor();
  };
  if (window.ResizeObserver && wrap) {
    const ro = new ResizeObserver(positionAll);
    ro.observe(wrap);
    if (anchor) ro.observe(anchor);
    if (word1) ro.observe(word1);
    if (word2) ro.observe(word2);
  }
  window.addEventListener("resize", positionAll);
}

// Centers about.html's own text+image hero title group (see .hero__
// wordmark-wrap--about's own long comment in style.css) within the hero
// section. Same root problem as positionHeroAsterisk() above — two
// independent clamp()s (the word's font-size, the wrap's width) only
// stay proportional to each other in a narrow viewport band — so a
// static px correction only stays correct in whatever band it was tuned
// against; a real live measurement is required everywhere else. No-op
// on every other page (none of them carry .hero__wordmark-wrap--about).
//
// Targets the EYEBROWS' own vertical center, not .hero's raw geometric
// center — confirmed live these are NOT the same point: .hero--compact
// reserves padding-top for the fixed nav (calc(var(--nav-height) + 40px))
// before align-content:center centers the grid row in what's left, so
// the row (wrap + eyebrows) actually sits BELOW .hero's own midpoint,
// not on it. An earlier version of this function targeted .hero's own
// center directly and landed the title 55px above where the eyebrows
// (and every other compact hero's title) actually sit — matched hero's
// abstract center, but read as visibly uncentered next to its own
// eyebrows. The eyebrows carry no transform of their own, so they're a
// clean, always-correct stand-in for "where this grid row really is."
//
// text/img's own positions are measured via offsetTop (like
// positionHeroAsterisk() above), NOT getBoundingClientRect() — text's
// inner .hero__title-exit span and img itself both carry the page-load
// reveal's OWN transient slide-in transform (--intro-delay-gated,
// translateY(140px) -> none). getBoundingClientRect() would capture
// WHATEVER that transform happens to be at the exact moment this runs;
// called early (this function's own first call fires well before
// --intro-delay elapses, same reasoning as positionHeroAsterisk()'s own
// early call) that's the PRE-reveal position, not the resting one —
// reported live as exactly that: the title landing correctly centered,
// then visibly teleporting once a LATER call (fonts.ready/
// introfinished, after the reveal has actually finished) recomputed the
// real position. offsetTop is pre-transform layout — immune to that
// transient slide either way — with each element's own PERMANENT design
// nudge (word--2's -3px, the for-wrap's own -48%) added back via
// getTranslateY(), safe to read even mid squash-stretch entrance
// animation since that only ever animates scale, never touches the
// translate component held in --squash-base (see that keyframe's own
// comment). Net effect: correct on every single call, regardless of
// timing, instead of only once the reveal has settled. */
function positionAboutHeroTitle() {
  const wrap = document.querySelector(".hero__wordmark-wrap--about");
  if (!wrap) return;
  const hero = wrap.closest(".hero");
  const eyebrows = hero ? hero.querySelectorAll(".hero__eyebrow") : null;
  const text = wrap.querySelector(".hero__wordmark-word--2");
  const forWrap = wrap.querySelector(".hero__wordmark-for-wrap");
  const img = wrap.querySelector(".hero__wordmark-for");
  if (!hero || !eyebrows || !eyebrows.length || !text || !forWrap || !img) return;

  // Clear any previous correction before measuring — otherwise a second
  // call (resize, fonts.ready) would measure an already-corrected
  // position and compound the offset instead of recomputing it fresh.
  wrap.style.transform = "none";
  positionHeroWordmarkFor(); // the cursive word's spot feeds the measurement below
  const wrapRect = wrap.getBoundingClientRect(); // wrap itself carries no transient transform
  const textTop = offsetRelativeTo(text, wrap).top + getTranslateY(text);
  const textBottom = textTop + text.offsetHeight;
  const imgTop = offsetRelativeTo(img, wrap).top + getTranslateY(forWrap);
  const imgBottom = imgTop + img.offsetHeight;
  const combinedTop = wrapRect.top + Math.min(textTop, imgTop);
  const combinedBottom = wrapRect.top + Math.max(textBottom, imgBottom);
  const combinedCenter = (combinedTop + combinedBottom) / 2;

  const eyebrowCenters = Array.from(eyebrows, (el) => {
    const r = el.getBoundingClientRect();
    return r.top + r.height / 2;
  });
  const targetCenter = eyebrowCenters.reduce((a, b) => a + b, 0) / eyebrowCenters.length;
  wrap.style.transform = `translateY(${targetCenter - combinedCenter}px)`;
}

// Called very early (see initHeroAsteriskPosition()'s own call site) —
// deliberately BEFORE text/img's own --intro-delay (~3220-3420ms) has
// elapsed, while both are still sitting at their plain declared (not
// yet animating) transforms, so this first read can safely use
// getBoundingClientRect() directly with no risk of measuring a
// transient mid-transition value. fonts.ready normally resolves well
// before that delay too. The "introfinished" listener is a final
// safety-net re-measure for the rare case fonts.ready itself was slow
// enough to land inside the reveal's own animating window — by the time
// introfinished fires (~6.65s), every reveal transition/animation on
// the page has already finished and is holding its resting state, so
// this last correction is always measuring something stable.
//
// Deferred one animation frame past the event itself — NOT called
// directly as the listener. initHeroEyebrowExit() has its OWN
// "introfinished" listener (registered later, since it's set up behind
// whenIntroAssetsReady() while this one runs unconditionally near the
// top of DOMContentLoaded) that's what actually adds .is-visible to the
// hero asterisk; DOM listeners for the same event fire in registration
// order, so this one would otherwise run FIRST, forcing a reflow (via
// getBoundingClientRect() inside positionAboutHeroTitle()) at the exact
// moment body.intro-finished is set but the asterisk's own is-visible
// isn't yet — the browser then commits that transitional
// "not-visible-yet" state (body.intro-finished
// .hero__wordmark-asterisk-wrap:not(.is-visible), an instant opacity:0/
// translateY(-100px) blip) as a REAL painted frame, instead of it being
// invisibly batched away with the very next mutation like it would be
// otherwise. Reported live as the asterisk visibly vanishing for over a
// second right as the intro sequence finished, then fading back in —
// the exact reflow-hazard class of bug .hero__wordmark-asterisk-wrap's
// own "introfinished" handling was already written carefully to avoid,
// reintroduced here by this listener's own forced reflow racing ahead
// of it. Deferring past a rAF lets every same-tick "introfinished"
// listener (including that one) finish its own class mutations first,
// so this reads the fully-settled result instead of a half-applied one.
function initAboutHeroTitlePosition() {
  const wrap = document.querySelector(".hero__wordmark-wrap--about");
  if (!wrap) return;
  positionAboutHeroTitle();
  document.fonts.ready.then(positionAboutHeroTitle);
  document.addEventListener(
    "introfinished",
    () => requestAnimationFrame(positionAboutHeroTitle),
    { once: true }
  );
  window.addEventListener("resize", positionAboutHeroTitle);
  if (window.ResizeObserver) {
    const ro = new ResizeObserver(positionAboutHeroTitle);
    ro.observe(wrap);
  }
}

// About page section 1's merged "What is Word for Word?" tile spans 2
// columns x 2 rows (see about/index.html), sized entirely off real
// content (#about-intro's own aspect-ratio:auto/grid-auto-rows:auto in
// style.css) while every OTHER square sharing rows 1-2 stays pinned to a
// real 1:1 (its own column width). Column width shrinks continuously as
// the viewport narrows; the text's own real height (font-size/padding/
// gap are all fixed, matching the rest of the site's body copy — see
// the CSS comment on #about-intro .square--cream for why that's
// deliberate, not an oversight) does not shrink to match. Below a real
// but width-dependent point, the text no longer fits its 2-row budget,
// and since #about-intro's rows are content-sized, rows 1-2 stretch
// past what the true-square tiles sharing them need — stranding those
// tiles with a growing gap of blank background below them (confirmed
// live before this existed: an 855px gap at 800px wide).
// Per explicit request, the fix is NOT to shrink the text (that read as
// inconsistent with the rest of the page's fixed type scale) but to
// grow the SECTION instead: when the text is measured to need more than
// its 2-row budget, this inserts whole extra grid rows right above the
// section's last (always-decorative) row — 2 new filler squares in the
// row's own left 2 columns (columns 3-4 are simply left to the merged
// text tile's own now-larger row-span, no separate markup needed there)
// — until the budget catches up. Below the site's shared 720px mobile
// breakpoint the grid drops to 2 columns and #about-intro's own mobile
// remap (see style.css) already gives the text tile a full-width row
// entirely alone, sized to content with no sibling to gap against — so
// this deliberately does nothing there, beyond cleaning up any filler
// rows a wider layout had added.
// About page section 1 (doubletake 2026-12-12): the text tile starts out
// hidden under ordinary-looking tiles, so the grid arrives looking fully
// tiled while it's still at the bottom of the screen; once the text area
// has scrolled up past the middle of the viewport, those tiles fade away
// one by one, in reading order, revealing the copy behind them. Once per
// visit, never re-covered. Built here (not in the HTML) because the text
// tile's height depends on its content: it can span more than 2 rows
// (see initAboutIntroOverflowRows), so this measures it and fills it
// with true squares, 2 across. Off on phones (the text tile is a single
// full-width block there) and under reduced motion.
const ABOUT_INTRO_COVER_COLORS = ["dark", "tan", "grey", "red"];
const ABOUT_INTRO_COVER_IN_STEP_MS = 45; // same spacing as the grid's own tiles
const ABOUT_INTRO_COVER_OUT_STEP_MS = 150;
const ABOUT_INTRO_COVER_IN_MS = 350; // matches .about-intro__cover's fade-in
const ABOUT_INTRO_UNCOVER_AT = 0.5; // text tile's top this far up the viewport
function initAboutIntroCovers() {
  const tile = document.querySelector("#about-intro > .square--cream");
  if (!tile) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const isPhone = window.matchMedia("(max-width: 720px)");

  const layer = document.createElement("div");
  layer.className = "about-intro__covers";
  layer.setAttribute("aria-hidden", "true");
  tile.appendChild(layer);

  let state = "hidden"; // hidden -> in -> out
  let inStartedAt = 0;
  const build = () => {
    if (state === "out") return;
    const r = tile.getBoundingClientRect();
    if (!r.width) return;
    const rows = Math.max(1, Math.round(r.height / (r.width / 2)));
    if (layer.children.length === rows * 2) return;
    layer.style.gridTemplateRows = `repeat(${rows}, 1fr)`;
    layer.replaceChildren();
    for (let i = 0; i < rows * 2; i++) {
      const cover = document.createElement("div");
      cover.className = `about-intro__cover about-intro__cover--${ABOUT_INTRO_COVER_COLORS[i % ABOUT_INTRO_COVER_COLORS.length]}`;
      if (state === "in") cover.classList.add("is-in");
      layer.appendChild(cover);
    }
  };
  build();

  // Covers appear WITH the text tile's own scroll-reveal, starting at
  // its --reveal-delay so they land in step with the rest of the grid.
  const showCovers = () => {
    if (state !== "hidden") return;
    state = "in";
    inStartedAt = performance.now();
    const base = parseFloat(tile.style.getPropertyValue("--reveal-delay")) || 0;
    [...layer.children].forEach((cover, i) => {
      cover.style.setProperty("--cover-delay", `${base + i * ABOUT_INTRO_COVER_IN_STEP_MS}ms`);
      cover.classList.add("is-in");
    });
    check();
  };
  const uncover = () => {
    state = "out";
    // If the user scrolled down fast, let the covers finish arriving first.
    const covers = [...layer.children];
    const base = parseFloat(tile.style.getPropertyValue("--reveal-delay")) || 0;
    const fullyInAt = inStartedAt + base + (covers.length - 1) * ABOUT_INTRO_COVER_IN_STEP_MS + ABOUT_INTRO_COVER_IN_MS;
    const wait = Math.max(0, fullyInAt - performance.now());
    covers.forEach((cover, i) => {
      cover.style.setProperty("--cover-delay", `${Math.round(wait + i * ABOUT_INTRO_COVER_OUT_STEP_MS)}ms`);
      cover.classList.add("is-out");
    });
    window.removeEventListener("scroll", onScroll);
  };
  const check = () => {
    ticking = false;
    if (state !== "in") return;
    if (isPhone.matches) return;
    if (tile.getBoundingClientRect().top < window.innerHeight * ABOUT_INTRO_UNCOVER_AT) uncover();
  };
  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(check);
  };

  if (tile.classList.contains("is-visible")) showCovers();
  else new MutationObserver((_, observer) => {
    if (!tile.classList.contains("is-visible")) return;
    observer.disconnect();
    showCovers();
  }).observe(tile, { attributes: true, attributeFilter: ["class"] });
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", build);
}

const ABOUT_INTRO_BASE_CREAM_ROWS = 2;
const ABOUT_INTRO_BASE_LAST_ROW = 3;
// Per-row recipes for whatever gets inserted, left tile then right tile
// — a mix of plain solid squares and checker pairs, all colors/pairs
// already used elsewhere in this exact section (see about/index.html's
// own #about-intro squares), rather than inventing new ones. All-checker
// read as too busy once more than one row was needed (reported live);
// mixing in solids breaks that up. Cycles by row (index 0, 1, 0, 1, ...)
// for however many extra rows actually end up needed.
const ABOUT_INTRO_FILLER_ROWS = [
  {
    left: { solid: "square--red" },
    right: { checker: { a: "var(--color-tan)", b: "var(--color-red)" } },
  },
  {
    left: { checker: { a: "var(--color-grey)", b: "var(--color-tan)" } },
    right: { solid: "square--grey" },
  },
];
function initAboutIntroOverflowRows() {
  const section = document.querySelector("#about-intro");
  const cream = section ? section.querySelector(".square--cream") : null;
  if (!section || !cream) return;

  const recompute = () => {
    // Full reset first — idempotent regardless of how many times this
    // has run before, or in which direction the viewport just moved.
    // Everything below is derived fresh from this baseline every time,
    // rather than trying to track a running delta.
    for (const filler of section.querySelectorAll(".square--intro-filler")) {
      filler.remove();
    }
    // The section's 8 real decorative squares, in source order, always
    // exactly these 8 once every filler above is gone — querying by
    // "not cream, not filler" rather than caching a reference is what
    // makes this safe to call repeatedly. The last 4 are always the
    // section's real last row (see about/index.html): this is what
    // "right above the last row" is anchored to.
    const decorative = Array.from(section.querySelectorAll(".square:not(.square--cream):not(.square--intro-filler)"));
    const lastRow = decorative.slice(-4);
    cream.style.gridRow = `1 / span ${ABOUT_INTRO_BASE_CREAM_ROWS}`;
    for (const el of lastRow) {
      el.style.gridRow = String(ABOUT_INTRO_BASE_LAST_ROW);
    }

    // Below the mobile breakpoint, #about-intro's own CSS remap already
    // gives .square--cream a full-width row entirely to itself (see
    // style.css) — nothing here can gap against a sibling it no longer
    // shares a row with, so there's nothing left to do once the reset
    // above has cleared out any fillers from a wider layout.
    if (window.innerWidth <= 720) {
      // Clears a px value the desktop branch below may have set on a
      // previous, wider call — inline styles beat an external rule of
      // any specificity, so a stale one here would silently defeat
      // .square-grid--4col's own mobile grid-auto-rows:auto reset
      // (style.css), which isn't !important since it's never had
      // anything inline to out-rank before now.
      section.style.gridAutoRows = "";
      return;
    }

    const colWidth = decorative[0].getBoundingClientRect().height;
    const creamHeight = cream.getBoundingClientRect().height;
    if (!colWidth) return;
    // Locks every row (not just newly-inserted ones) to this ONE
    // measured value instead of leaving grid-auto-rows on the CSS's own
    // plain "auto" (each row then sizing independently off its own
    // decorative squares' own aspect-ratio:1/1) — reported live:
    // real-Safari-only, a hairline gap between rows, since that leaves
    // N separate aspect-ratio-in-an-auto-grid computations (one per
    // row) free to round a fraction of a pixel apart from each other,
    // same root cause as the site-footer bug fixed alongside this one
    // (see that rule's own comment in style.css) — the fix there was a
    // single container-level aspect-ratio instead of N independent
    // ones, which isn't available to reuse here (the cream tile's real
    // content genuinely needs auto height, which is the whole reason
    // this section doesn't use that approach — see #about-intro's own
    // aspect-ratio:auto in style.css), so this achieves the same "one
    // shared computation, not N independent ones" outcome a different
    // way: one real measurement, then every row explicitly pinned to
    // that exact value. Harmless alongside each square's own
    // aspect-ratio:1/1 (style.css) — they already agree numerically,
    // this just removes any chance of them being asked to agree twice.
    section.style.gridAutoRows = `${colWidth}px`;
    const neededRows = Math.ceil(creamHeight / colWidth);
    const extraRows = neededRows - ABOUT_INTRO_BASE_CREAM_ROWS;
    if (extraRows <= 0) return;
    // Grow the tile's own span to match — creamHeight above was measured
    // at the base 2-row span, which is exactly why it can overflow in
    // the first place; the filler rows created below only fill in
    // columns 1-2 of the new rows, so without this, columns 3-4 of
    // those same rows are left as genuine empty grid cells (no content
    // sizing them, no content filling them) — the exact gap this whole
    // function exists to close, just relocated one row down instead of
    // actually closed.
    cream.style.gridRow = `1 / span ${neededRows}`;

    // initRevealOnScroll() only ever sees the .square elements that
    // exist at its own one-time setup query (see the call site in the
    // DOMContentLoaded handler) — this function runs before it so
    // fillers created on THIS, the very first call, are included in
    // that query and get a completely normal scroll-triggered reveal
    // like any other square. But a filler created by a LATER call (e.g.
    // document.fonts.ready below, which can easily resolve before the
    // page has ever been scrolled) isn't in that snapshot, and checkAll()
    // there only ever iterates its own captured list — such a filler
    // could never earn .is-visible on its own, staying invisible forever
    // even once genuinely scrolled into view (confirmed live: reported
    // as the tiles only ever appearing after an actual resize, since
    // that's the only other thing that recreates them, at a point when
    // the page has typically already been scrolled). revealFillersIfInView()
    // below is a small dedicated check, entirely independent of that
    // snapshot, that this function keeps running on every scroll/resize
    // for exactly this reason — every filler still gets a real
    // scroll-triggered reveal, it just isn't riding on the shared one.
    for (let i = 0; i < extraRows; i++) {
      const row = ABOUT_INTRO_BASE_CREAM_ROWS + 1 + i;
      const recipe = ABOUT_INTRO_FILLER_ROWS[i % ABOUT_INTRO_FILLER_ROWS.length];
      [
        { col: 1, spec: recipe.left },
        { col: 2, spec: recipe.right },
      ].forEach(({ col, spec }) => {
        const filler = document.createElement("div");
        filler.className = spec.solid ? `square ${spec.solid} square--intro-filler` : "square square--checker square--intro-filler";
        filler.setAttribute("aria-hidden", "true");
        filler.style.gridColumn = String(col);
        filler.style.gridRow = String(row);
        if (spec.checker) {
          filler.style.setProperty("--checker-a", spec.checker.a);
          filler.style.setProperty("--checker-b", spec.checker.b);
        }
        section.insertBefore(filler, lastRow[0]);
      });
    }
    for (const el of lastRow) {
      el.style.gridRow = String(ABOUT_INTRO_BASE_LAST_ROW + extraRows);
    }
  };

  // Same "in view" threshold checkAll() in initRevealOnScroll() uses —
  // deliberately independent of it rather than sharing it (see
  // recompute()'s own comment above), so it works no matter how many
  // times fillers have been destroyed and recreated since the page
  // loaded. Cheap enough (a class check/add per currently-existing
  // filler, no measurement of its own beyond the section's one rect) to
  // run on every scroll frame.
  const revealFillersIfInView = () => {
    const rect = section.getBoundingClientRect();
    if (rect.top >= window.innerHeight * 0.9) return;
    for (const filler of section.querySelectorAll(".square--intro-filler:not(.is-visible)")) {
      filler.classList.add("is-visible");
    }
  };

  let ticking = false;
  const scheduleRecompute = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      recompute();
      revealFillersIfInView();
      ticking = false;
    });
  };

  recompute();
  revealFillersIfInView();
  document.fonts.ready.then(() => {
    recompute();
    revealFillersIfInView();
  });
  window.addEventListener("resize", scheduleRecompute);
  window.addEventListener("scroll", revealFillersIfInView, { passive: true });
}

// Highlights the nav link for the page currently loaded (each link is a
// real separate page, not a same-page section) with a static underline
// under that link only.
function initNavHighlight() {
  const topLevelLinks = Array.from(document.querySelectorAll(".nav__links > li > a"));
  const dropdownLinks = Array.from(document.querySelectorAll(".nav__dropdown a"));
  const indicator = document.querySelector(".nav__indicator");
  const header = document.querySelector(".site-header");
  if (!topLevelLinks.length || !indicator) return;

  // Every real page here lives at a directory URL (e.g. "/about/",
  // "/interviews/") backed by that folder's own index.html — matching
  // the nav's own literal href values — except article pages, which are
  // genuine standalone files (articles/<slug>.html). Stripping a
  // trailing "index.html" (and re-adding the trailing slash) makes
  // "/about/" and "/about/index.html" both resolve to the same
  // currentPath as the nav's "/about/" href.
  // This used to compare against location.pathname.split("/").pop(),
  // which is "" for every directory URL (nothing follows the trailing
  // slash) and fell back to the literal string "index.html" — a value
  // that never matches any real href below, so the indicator always
  // fell through to topLevelLinks[0] (Overview) no matter which page
  // was actually loaded.
  let currentPath = location.pathname;
  if (currentPath.endsWith("/index.html")) currentPath = currentPath.slice(0, -"index.html".length);
  else if (currentPath !== "/" && !currentPath.endsWith("/") && !/\.[a-zA-Z0-9]+$/.test(currentPath)) currentPath += "/";

  // Article pages, publications/ itself, and every category page under
  // the dropdown (interviews/, essays/, ...) all count as
  // "Publications*" for the TOP-LEVEL indicator — the dropdown's own
  // matching sub-link (if any) gets its own SEPARATE underline below,
  // in ADDITION to this one, not instead of it (see that block's own
  // comment for why "Volumes" never qualifies here).
  const isArticlePage = location.pathname.includes("/articles/");
  const isPublicationsFamily =
    isArticlePage || currentPath === "/publications/" || dropdownLinks.some((link) => link.getAttribute("href") === currentPath);
  const activeTopLink =
    (isPublicationsFamily && topLevelLinks.find((link) => link.getAttribute("href") === "/publications/")) ||
    topLevelLinks.find((link) => link.getAttribute("href") === currentPath) ||
    topLevelLinks[0];
  activeTopLink.classList.add("is-active");

  // The dropdown's own sub-link matching the CURRENT page (e.g.
  // "Interviews" while on /interviews/) gets its own underline too —
  // see .nav__dropdown a.is-active in style.css. "Volumes" never matches
  // since its own href is an in-page anchor on the homepage
  // ("/#publications"), not a distinct currentPath of its own.
  const activeDropdownLink = dropdownLinks.find((link) => link.getAttribute("href") === currentPath);
  if (activeDropdownLink) activeDropdownLink.classList.add("is-active");

  // getBoundingClientRect() (viewport-relative, then subtracted against
  // the indicator's own container) rather than offsetLeft/offsetWidth —
  // offsetLeft is relative to the nearest POSITIONED ancestor, which
  // silently changes per-link: .nav__item--publications has its own
  // position:relative (needed as .nav__dropdown's containing block, see
  // that HTML comment), making IT the offsetParent for "Publications*"
  // specifically, while every other link's offsetParent stays whatever
  // it was before — so offsetLeft measured 0 (relative to that link's
  // own now-positioned <li>) instead of its true position in the bar,
  // placing the indicator at the wrong spot only when Publications was
  // the active link. getBoundingClientRect() is immune to this: it's
  // real rendered geometry, independent of the offsetParent chain.
  // Homepage only — see .site-header's own intro-reveal--drop-staggered
  // comment for why this specific class only ever exists there. The
  // underline should appear LAST in that page's own staggered nav
  // entrance, growing lengthwise from 0 rather than the plain "already
  // there from frame one" every other page keeps.
  const isStaggeredNav = !!(header && header.classList.contains("intro-reveal--drop-staggered"));

  const placeIndicator = () => {
    const containerRect = indicator.parentElement.getBoundingClientRect();
    const linkRect = activeTopLink.getBoundingClientRect();
    // Excludes the trailing .nav__link-asterisk (only "Publications*"
    // has one) from the indicator's own width — per explicit request,
    // the underline should never extend under the asterisk itself.
    const asterisk = activeTopLink.querySelector(".nav__link-asterisk");
    const width = asterisk ? asterisk.getBoundingClientRect().left - linkRect.left : linkRect.width;
    indicator.style.left = `${linkRect.left - containerRect.left}px`;
    // Always kept current via the custom property, even on pages that
    // never read it (harmless) — the homepage's own CSS
    // (.site-header.intro-reveal--drop-staggered .nav__indicator) binds
    // `width` to THIS, only once .is-revealed is added (see below).
    indicator.style.setProperty("--indicator-width", `${width}px`);
    // Every OTHER page keeps setting the real width directly, same as
    // always — no staggered entrance to grow into there. On the
    // homepage this MUST be skipped: an inline style always overrides a
    // stylesheet rule regardless of specificity, so setting it here
    // would defeat that CSS's own width:0 starting state outright.
    if (!isStaggeredNav) indicator.style.width = `${width}px`;
  };

  placeIndicator();

  if (isStaggeredNav) {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Reveals the underline once the LAST staggered nav item (see
    // .nav-entrance-item in index.html) has genuinely finished its own
    // entrance — reacting to that real event instead of guessing a
    // matching delay in CSS (e.g. via --intro-delay) on purpose: this
    // property also needs to update normally on a real window resize
    // (see the "resize" listener below), and baking a multi-second
    // "wait for the intro" delay into the SAME transition would make
    // THAT recalculation wait through the exact same delay every time
    // too, reproducing a "resize, then it jumps several seconds later"
    // bug for something that should update instantly.
    const staggeredItems = document.querySelectorAll(".nav__links > li.nav-entrance-item");
    const lastItem = staggeredItems[staggeredItems.length - 1];
    if (reduceMotion || !lastItem) {
      indicator.classList.add("is-revealed");
    } else {
      lastItem.addEventListener(
        "transitionend",
        (e) => {
          if (e.target !== lastItem) return;
          // Small beat after the last item settles, matching the ~90-
          // 140ms breathing room already used between THAT item's own
          // stagger and its neighbors, rather than chaining instantly.
          setTimeout(() => indicator.classList.add("is-revealed"), 100);
        },
        { once: true }
      );
    }
  }

  // Re-measure once the real web font (Newsreader, a local file, not
  // preloaded) is actually in — if it's still showing its fallback at
  // the point this function first runs, the link measures at the
  // FALLBACK font's width, and the indicator gets sized/positioned to
  // match that. Once Newsreader swaps in moments later, the link reflows
  // to its real (usually narrower) width, but nothing re-measures the
  // indicator, leaving it visibly off — intermittently, since whether
  // the swap has already happened by the time this runs depends on
  // font-cache state, same root cause as the earlier cold-load timing
  // bug elsewhere in this file.
  document.fonts.ready.then(placeIndicator);
  window.addEventListener("resize", placeIndicator);
}

// Aligns .nav__dropdown's rows with 2 different nav links at once, per
// explicit follow-up request: each row's leading "(0N)" number lines up
// with "Overview" (the leftmost link), while the asterisk+text after it
// lines up with "Publications" itself — 2 separate reference points, not
// 1. getBoundingClientRect() rather than offsetLeft — same reasoning
// initNavHighlight()'s placeIndicator() above already relies on: it's
// real rendered geometry, immune to whichever element happens to be the
// offsetParent. No subtraction against a container rect needed for
// --nav-dropdown-indent (unlike placeIndicator()) — .nav__dropdown itself
// has no padding/border of its own, so its content box starts at the
// same point getBoundingClientRect() already measures from (the
// viewport's own left edge), and margin-left is resolved in that same
// coordinate space.
function initDropdownIndent() {
  const overview = document.querySelector(".nav__links > li:first-child > a");
  const trigger = document.querySelector(".nav__item--publications > a");
  const dropdown = document.querySelector(".nav__dropdown");
  if (!overview || !trigger || !dropdown) return;

  const measure = () => {
    const overviewLeft = overview.getBoundingClientRect().left;
    const triggerLeft = trigger.getBoundingClientRect().left;
    dropdown.style.setProperty("--nav-dropdown-indent", `${overviewLeft}px`);
    // .nav__dropdown-number's own flex-basis (see style.css) — the gap
    // between where the row itself starts (Overview's position, above)
    // and where the number column ENDS, which is exactly where
    // .nav__dropdown-asterisk/-text need to start (Publications' own
    // position) for both alignments to hold at once.
    dropdown.style.setProperty("--nav-dropdown-number-width", `${triggerLeft - overviewLeft}px`);
  };

  measure();
  // Same font-swap-reflow reasoning as placeIndicator()'s own
  // document.fonts.ready call above — both links are Newsreader too.
  document.fonts.ready.then(measure);
  window.addEventListener("resize", measure);
}

// Real Safari (desktop or iPhone/iPad). Chrome, Edge, Firefox and Android
// browsers all put "Safari" in their user-agent string too, so they're
// excluded by name.
const IS_SAFARI = /^((?!chrome|chromium|crios|fxios|edg|opr|android).)*safari/i.test(navigator.userAgent);

// Replaces native scroll with Lenis smoothing — a light per-frame lerp
// that takes the edge off native scroll without the floaty, animate-to-
// target feel that duration/easing-based smoothing gives on continuous
// wheel input. Falls back to native scroll silently if the CDN script
// didn't load.
// Lenis loads with the `async` attribute (see index.html) specifically
// so a slow/blocked request to its CDN can't delay DOMContentLoaded (and
// therefore the whole intro reveal) the way a plain blocking <script>
// would — but that means it can genuinely still be in flight by the
// time this runs. The inline `onload` on that <script> tag dispatches
// "lenisready" once it actually arrives; retry once instead of just
// giving up on smooth-scroll for the rest of the session.
function initLuxuryScroll() {
  // Off in Safari only, per explicit request (2026-12-11 confirmed:
  // Safari-only, Chrome and others keep Lenis). Safari uses plain native
  // scrolling; in-page # links still glide via its own smooth scroll.
  if (IS_SAFARI) {
    for (const link of document.querySelectorAll('a[href^="#"]')) {
      link.addEventListener("click", (e) => {
        const target = document.querySelector(link.getAttribute("href"));
        if (!target) return;
        e.preventDefault();
        target.scrollIntoView({ behavior: "smooth" });
      });
    }
    return;
  }
  if (typeof Lenis === "undefined") {
    window.addEventListener("lenisready", initLuxuryScroll, { once: true });
    return;
  }

  const lenis = new Lenis({
    // Was 0.18, which read as laggy on a Mac trackpad (already smooths
    // natively); 0.4 then felt too snappy, so this is the middle ground.
    lerp: 0.28, // higher = snappier/closer to native, lower = smoother/heavier
    smoothWheel: true,
  });
  // Exposed so applyPublicationFamilySwap() can reset scroll position
  // THROUGH Lenis after swapping in a new page's <main> (a native
  // window.scrollTo() there gets overridden by Lenis's own target).
  window.__wfwLenis = lenis;

  function raf(time) {
    lenis.raf(time);
    requestAnimationFrame(raf);
  }
  requestAnimationFrame(raf);

  for (const link of document.querySelectorAll('a[href^="#"]')) {
    link.addEventListener("click", (e) => {
      const target = document.querySelector(link.getAttribute("href"));
      if (!target) return;
      e.preventDefault();
      lenis.scrollTo(target, { duration: 1, easing: (t) => 1 - (1 - t) ** 3 });
    });
  }
}

// Fades each square / card / block / image-mask into place as it enters
// the viewport (pure opacity, no motion), with a pronounced stagger —
// each subsequent sibling waits noticeably longer, for a slow, dramatic,
// floaty cascade rather than a quick uniform fade-in.
//
// Observation is deferred until the user's first scroll: the intro
// sequence should own the initial load, so main content must never
// fade in just because it happened to already be in the viewport on
// page load — only once the user actually scrolls.
//
// Resets (never "done for good"): scrolling a tile far enough away —
// above OR below the viewport, regardless of whether it's already
// been seen — resets it, so scrolling back re-triggers the fade-in.
//
// Computed directly from getBoundingClientRect() on scroll (rAF-
// throttled) rather than IntersectionObserver — an earlier
// IntersectionObserver-based version occasionally left a tile that
// was clearly on-screen without "is-visible", which direct
// computation avoids entirely by re-deriving the correct state every
// frame instead of relying on the browser's own (batched, not
// necessarily per-frame) intersection notifications. Also makes the
// reset buffer easy to reason about in plain pixels: a tile only
// resets once it's a full viewport-height past whichever edge it
// exited — comfortably lenient, not "reset the instant it's offscreen."
// TEMPORARY per explicit request: scrolling far enough away from an
// already-revealed tile/mask/card and back should NOT re-trigger its
// fade-in — once revealed, stays revealed. Flip back to `true` to
// restore the original re-trigger-on-re-entry behavior. Scoped to just
// this one flag (not a removed farAway branch) so reverting is a
// one-line change. Does NOT touch the hero's own scroll exit/re-entry
// (initHeroEyebrowExit() below) — that's a separate system entirely and
// was never part of this one, which is exactly why the hero keeps
// re-triggering while everything else now doesn't.
const REVEAL_RETRIGGER_ENABLED = false;

// Splits the "Slogan" banner (assets/images/Slogan.jpg, 3600x1837) into
// an evenly-sized tile grid at runtime, generating the mask <div>s
// initRevealOnScroll() below stagger-reveals — same "mask panels fade
// out to unveil the photo underneath" trick as .image-mosaic__mask (see
// that section's own CSS comment), per explicit request that this image
// assemble in tile-by-tile on scroll instead of fading in as one flat
// rectangle. Generated here rather than hand-written in HTML because
// .quote-block is reused verbatim across 6 separate pages (index/about/
// get-involved/templates/{publications,article,category}.html) — one
// shared tile count instead of near-identical divs duplicated 6 times,
// which could quietly drift out of sync across pages if ever changed by
// hand in only some of them.
//
// 4 columns x 2 rows (was 6x3 — per explicit follow-up feedback that 18
// tiles read as too small/fussy; 8 bigger tiles reads more like a
// deliberate mosaic): Slogan.jpg's own aspect ratio (3600/1837 ~= 1.96)
// is closest to a whole-number grid at 4:2 (=2.0, ~2% off — invisible in
// practice) without visibly distorting into non-square tiles — the exact
// same column:row = width:height convention .featured-carousel's own
// 4x2 grid already uses for its own 4:2(=2.0)-ratio container.
const QUOTE_BLOCK_TILE_COLS = 4;
const QUOTE_BLOCK_TILE_ROWS = 2;
// Builds one COLS x ROWS grid layer (either the reveal masks or the
// hover-glow tiles — same dimensions, different child class) and appends
// it to `image`. Shared so the two grids can never drift out of sync
// with each other or with QUOTE_BLOCK_TILE_COLS/ROWS.
function buildQuoteBlockTileGrid(image, wrapperClass, tileClass) {
  const wrapper = document.createElement("div");
  wrapper.className = wrapperClass;
  wrapper.style.gridTemplateColumns = `repeat(${QUOTE_BLOCK_TILE_COLS}, 1fr)`;
  wrapper.style.gridTemplateRows = `repeat(${QUOTE_BLOCK_TILE_ROWS}, 1fr)`;
  for (let i = 0; i < QUOTE_BLOCK_TILE_COLS * QUOTE_BLOCK_TILE_ROWS; i++) {
    const tile = document.createElement("div");
    tile.className = tileClass;
    tile.setAttribute("aria-hidden", "true");
    wrapper.appendChild(tile);
  }
  image.appendChild(wrapper);
}
function initQuoteBlockTiles() {
  const images = document.querySelectorAll(".quote-block__image");
  for (const image of images) {
    // Idempotent — harmless if this ever runs twice for the same image.
    if (image.querySelector(".quote-block__masks")) continue;
    buildQuoteBlockTileGrid(image, "quote-block__masks", "quote-block__mask");
    // Per-cell hover glow (per explicit request, once the photo was
    // split into tiles) — same .image-mosaic__hover-tile pattern, a
    // separate grid layer above the masks rather than a hover rule ON
    // the masks themselves, since a mask's opacity is already spoken
    // for by the scroll-reveal (fades to 0 permanently once revealed —
    // see .quote-block__mask.is-visible) and can't also carry a hover
    // background without the two fighting over the same property.
    buildQuoteBlockTileGrid(image, "quote-block__hover-tiles", "quote-block__hover-tile");
  }
}

function initRevealOnScroll() {
  // .split-cta__illustration-tile (not .split-cta itself — see the CSS
  // comment above this same selector list) is what gives section 3's
  // illustration box its tile-by-tile cascade: 4 tiles sharing one
  // parent, same stagger math as any other square-grid.
  // .slogan-preview .split-cta__text-line was here too — dropped per
  // explicit request to remove the slogan's own scroll-reveal entirely;
  // it now just sits permanently visible via a plain CSS override (see
  // that selector in style.css) instead of waiting on this system.
  const staggeredTargets = document.querySelectorAll(
    ".square, .split-cta__illustration-tile, .image-mosaic__mask, .featured-carousel__mask, .quote-block__mask, .publication-card, .marquee-banner--scrolling, .beyond-page__img, .team-bio, #about-intro .square--cream .split-cta__text-line"
  );
  // .partners used to be tracked separately here (a single-unit reveal
  // that must never get a --reveal-delay) — now that it shares
  // .marquee-banner--scrolling's own reveal with #get-involved/
  // #publications (per explicit request), it's picked up by the query
  // above like any other instance of that class; no separate tracking
  // needed.
  // .featured-carousel__mask is EXCLUDED from checkAll()'s own viewport
  // check below (though it stays in staggeredTargets so the stagger loop
  // right below still gives it a normal --reveal-delay among its own 8
  // siblings) — see initSection4CarouselGate() further down, which is
  // what actually adds is-visible to these now. Section 4's carousel
  // sits directly beneath that section's own square-grid with no gap, so
  // on most viewport heights BOTH are "in view" per this function's own
  // generous 10%-90% window at the same scroll position — confirmed
  // live: the carousel's tiles (0-600ms stagger among themselves) could
  // start fading in while the GRID's own later tiles (also 0-600ms, but
  // a SEPARATE, unrelated stagger) were still mid-cascade, reading as
  // "the carousel appeared before the row above it finished" even though
  // it's visually below. Gating the carousel on the grid's own LAST tile
  // actually finishing (a real transitionend chain, not two independent
  // viewport checks racing) is what the DOM order visually implies should
  // happen regardless of how fast/slow the user scrolls past both.
  const viewportTargets = Array.from(staggeredTargets).filter(
    (el) => !el.classList.contains("featured-carousel__mask")
  );
  const targets = viewportTargets;
  if (!targets.length) return;

  // Stagger is normalized to a shared TOTAL cascade span per group
  // (600ms end-to-end, divided across that group's own sibling count)
  // rather than a flat per-item ms — a flat value doesn't generalize:
  // section 1's squares span 4 GRID ROWS, so most of their "tile by
  // tile" cascade already comes from tiles at different rows entering
  // the viewport at genuinely different scroll moments, seconds apart;
  // the footer (3 cells) is a single ROW, so all siblings enter the
  // viewport in the exact same instant — the artificial per-item delay
  // is the ONLY thing that can stagger them at all. A flat 40-100ms/step
  // gave section 1's 10+ siblings a full second of spread while giving
  // a 3-item row almost none — reported as the footer "acting like one
  // long rectangle" instead of tiles. Normalizing to a fixed total span
  // means every group gets a comparably obvious cascade regardless of
  // how many siblings it has.
  // Was 600 — shortened per explicit request (tiles across the site
  // fading in too slowly, both per tile and one-after-another).
  const CASCADE_SPAN_MS = 350;
  for (const el of staggeredTargets) {
    const siblings = Array.from(el.parentElement.children);
    const index = siblings.indexOf(el);
    const step = siblings.length > 1 ? CASCADE_SPAN_MS / (siblings.length - 1) : 0;
    el.style.setProperty("--reveal-delay", `${Math.round(index * step)}ms`);
  }

  // Override: .site-footer__center sits in the footer's DOM order
  // alongside the 4 real squares (checker, dark, dark, checker), so the
  // generic per-parent stagger above treats it as just one more sibling
  // in that same 0..600ms spread. Start it at the SAME delay as the 3rd
  // square (index 2) — the content should already be under way by the
  // time that square begins, not wait for the whole sequence to finish.
  const footerCenter = document.querySelector(".site-footer__center");
  if (footerCenter) {
    const footerSquares = document.querySelectorAll(".site-footer .square:not(.site-footer__center)");
    const thirdSquare = footerSquares[2];
    const thirdSquareDelay = thirdSquare ? parseFloat(thirdSquare.style.getPropertyValue("--reveal-delay")) || 0 : 0;
    footerCenter.style.setProperty("--reveal-delay", `${thirdSquareDelay}ms`);
  }

  // Override: .marquee-banner--scrolling (the sponsor/partner marquee on
  // every page, plus #get-involved/#publications on index.html) is
  // always a single, standalone full-width section — not one of several
  // visually-simultaneous siblings the generic per-parent stagger above
  // is meant for. That loop still indexes it by its position among
  // <main>'s own top-level section children (an accident of how many
  // sections happen to precede it, unrelated to any real stagger group).
  // On about.html this handed .partners a 600ms delay (3rd of <main>'s
  // 3 children) — long enough that the footer's OWN tiles just below it
  // (mostly <525ms, entering the viewport at nearly the same scroll
  // position) finished fading in before the marquee's delay had even
  // elapsed, reading as "the footer animates in before the sponsor
  // marquee" despite the marquee sitting earlier in the DOM. Forcing 0ms
  // removes that accidental lag; the marquee still fades in as its own
  // flat unit (see the CSS comment above .marquee-banner--scrolling), it
  // just does so the instant ITS OWN rect crosses the reveal threshold
  // instead of waiting on an unrelated number.
  for (const marquee of document.querySelectorAll(".marquee-banner--scrolling")) {
    marquee.style.setProperty("--reveal-delay", "0ms");
  }

  // Section 3's illustration tiles are 2 rows (row 1: the full-height
  // pair, DOM index 0-1; row 2: the half-height pair below, index 2-3 —
  // see the HTML comment above .split-cta__illustration-tiles), not 4
  // independently-staggered siblings — the generic per-parent loop above
  // still gives them 0/200/400/600ms (indexed by DOM order among all 4),
  // which reads as an ODD, uneven stagger once both rows reveal at the
  // same triggered moment (see the piggyback below): row 1's own two
  // tiles arrive 200ms apart from EACH OTHER, then row 2's own two tiles
  // ALSO arrive 200ms apart from each other, rather than each row
  // reading as one clean beat. Override: both tiles in a row share ONE
  // delay — row 1 together, row 2 together 300ms later.
  const splitCtaTiles = document.querySelectorAll(".split-cta__illustration-tile");
  if (splitCtaTiles.length === 4) {
    // Tile by tile (doubletake 2026-12-11), like the square-grid
    // sections: 0/150/300/450ms. The last tile lands on
    // SPLIT_CTA_ARTWORK_DELAY_MS, which initSplitCtaReveal reads to
    // bring in the flower + text at the same moment as before.
    const step = SPLIT_CTA_ARTWORK_DELAY_MS / 3;
    splitCtaTiles.forEach((tile, i) => tile.style.setProperty("--reveal-delay", `${Math.round(i * step)}ms`));
  }

  // Match the Overview illustration's delay and stagger the two photos.
  const beyondPageImg1 = document.querySelector(".beyond-page__img--1");
  const beyondPageImg2 = document.querySelector(".beyond-page__img--2");
  if (beyondPageImg1 && beyondPageImg2) {
    beyondPageImg1.style.setProperty("--reveal-delay", `${SPLIT_CTA_ARTWORK_DELAY_MS}ms`);
    beyondPageImg2.style.setProperty("--reveal-delay", `${SPLIT_CTA_ARTWORK_DELAY_MS + 120}ms`);
  }

  // Per explicit request, row 2 should just naturally follow row 1 once
  // triggered, not need its OWN extra scroll to bring its (physically
  // lower, so later-entering-the-viewport) rect into view — checkAll()
  // below has row 2 piggyback on row 1's own scroll state instead of
  // checking its own rect. The --reveal-delay override above is what
  // actually spaces the two rows apart visually once they share the
  // same is-visible moment.
  const splitCtaRow1 = splitCtaTiles[0];
  const splitCtaRow2 = new Set([splitCtaTiles[2], splitCtaTiles[3]].filter(Boolean));

  let ticking = false;
  // Square-grid tiles stagger by ARRIVAL, not DOM position (doubletake
  // 2026-12-11: section 1's last row "hangs, then the tiles come in
  // almost all at once"). The DOM-index delays above gave row 4 the
  // longest wait (~300ms) even though it's also the last to scroll in,
  // while rows 1-3, usually revealed together on the first scroll,
  // were only ~23ms apart. Now each batch of tiles that enters view in
  // the same check cascades from 0ms, GRID_ARRIVAL_STEP_MS apart.
  // One running queue per grid (not a fresh count per check): tiles
  // revealed by a LATER scroll step used to start at 0ms and overtake
  // tiles still waiting from the step before, scrambling the order
  // (doubletake follow-up 2026-12-11). Each tile now gets the next free
  // slot after the previous one; a slot already in the past means 0ms.
  const GRID_ARRIVAL_STEP_MS = 45;
  const GRID_ARRIVAL_MAX_MS = 450;
  const gridNextSlot = new Map();
  const checkAll = () => {
    const vh = window.innerHeight;
    const now = performance.now();
    const gridArrivals = [];
    const splitCtaRow1Rect = splitCtaRow1 ? splitCtaRow1.getBoundingClientRect() : null;
    const beyondPageImg1Rect = beyondPageImg1?.getBoundingClientRect();
    for (const el of targets) {
      let rect = el === beyondPageImg1 || el === beyondPageImg2 ? beyondPageImg1Rect : null;
      if (splitCtaRow2.has(el)) rect = splitCtaRow1Rect;
      rect ??= el.getBoundingClientRect();
      // Was `rect.top < vh * 0.9 && rect.bottom > vh * 0.1` — the lower
      // bound excluded anything that had ALREADY scrolled fully past the
      // top of the viewport, not just anything not yet reached. checkAll()
      // only runs on real "scroll" events (not a continuous per-frame
      // loop), so a single fast scroll (a trackpad flick, Lenis's own
      // inertia, a scrollbar-track jump, etc.) can carry an element clean
      // through this "currently entering" window between two sampled
      // positions — it never gets marked, and since
      // REVEAL_RETRIGGER_ENABLED is false there's nothing to retry it
      // later. Confirmed live: a fast scroll into section 4 left the
      // square-grid's first row (already scrolled past, rect.bottom well
      // above 0) stuck at opacity:0 forever — which permanently broke
      // initSection4CarouselGate() below, since that gate waits on EVERY
      // grid tile's own transitionend before ever revealing the carousel,
      // and a tile that never became is-visible never fires one. Dropping
      // the lower bound means "has scrolled at least this far" is enough,
      // in either direction — an element already passed gets marked
      // visible the next time checkAll() runs (even from that same fast
      // scroll's own trailing "scroll" event), instead of staying invisible
      // until the user happens to scroll back up over it again.
      const inView = rect.top < vh * 0.9;
      const farAway = rect.bottom < -vh * 1.5 || rect.top > vh * 2.5;
      // Guarded with contains() now — calling classList.add()/remove()
      // for a token that's already (not) present still fires a genuine
      // MutationObserver "attributes" mutation, even though the
      // resulting class string is unchanged (a real, surprising browser
      // behavior, not a spec violation on our part). This ran
      // UNCONDITIONALLY on every scroll frame for every tracked target,
      // so anything watching one of these elements' class via
      // MutationObserver (see initSplitCtaReveal()) was getting fired
      // dozens of times per second for the ENTIRE duration of active
      // scrolling, not once when visibility genuinely changed —
      // confirmed via direct instrumentation: a single continuous
      // scroll produced ~80 redundant callbacks in 1.4s, each one
      // cancelling and rescheduling initSplitCtaReveal()'s pending
      // reveal, so it could only ever fire once scrolling had been
      // fully still for a longer stretch than its own delay — read as
      // "waits for the whole section to finish, then a big pause."
      if (inView) {
        if (!el.classList.contains("is-visible")) {
          // Grid cells (squares AND the image mosaic's pieces, which
          // fill the left half of section 1's rows 2-4) are queued and
          // revealed after this loop, in reading order.
          const grid = el.closest(".square-grid");
          if (grid && el.matches(".square-grid > .square, .image-mosaic__mask")) {
            gridArrivals.push({ el, grid, top: rect.top, left: rect.left });
          } else {
            el.classList.add("is-visible");
          }
        }
      } else if (farAway && REVEAL_RETRIGGER_ENABLED) {
        if (el.classList.contains("is-visible")) el.classList.remove("is-visible");
      }
    }
    // Reading order: row by row (tops within a few px count as one row),
    // then left to right within the row.
    gridArrivals.sort((a, b) => (Math.abs(a.top - b.top) > 8 ? a.top - b.top : a.left - b.left));
    for (const { el, grid } of gridArrivals) {
      const slot = Math.max(now, gridNextSlot.get(grid) || 0);
      const delay = Math.min(slot - now, GRID_ARRIVAL_MAX_MS);
      gridNextSlot.set(grid, now + delay + GRID_ARRIVAL_STEP_MS);
      el.style.setProperty("--reveal-delay", `${Math.round(delay)}ms`);
      el.classList.add("is-visible");
    }
    ticking = false;
  };

  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(checkAll);
  };
  // The "wait for the user's first scroll" deferral above this function
  // exists so the homepage's own elaborate intro sequence isn't
  // competing with square-grid content fading in simultaneously just
  // because it happened to already be in the viewport — but that
  // reasoning is specific to pages that HAVE such an intro (only
  // index.html ever does). On any other page (publications.html,
  // about.html, get-involved.html, category/article pages), there's no
  // load-owning sequence to protect, so content already in view on
  // arrival (e.g. publications.html's Volumes cards, now visible without
  // scrolling since the hero got shorter) should just reveal immediately
  // instead of sitting there inert until the user scrolls at all.
  if (HAS_ELABORATE_SPLASH) {
    window.addEventListener(
      "scroll",
      () => {
        checkAll();
        window.addEventListener("scroll", onScroll, { passive: true });
        window.addEventListener("resize", onScroll, { passive: true });
      },
      { once: true, passive: true }
    );
  } else {
    // Still shouldn't beat THIS page's own hero to the punch, if it has
    // one (publications.html/about.html/get-involved.html all do) —
    // reading the (already-corrected — initIntroReveal() runs before
    // this, in the same DOMContentLoaded handler) --intro-delay values
    // directly means this stays in sync automatically if that timing
    // ever changes again, rather than needing a second hardcoded number
    // kept in step with it by hand. 0 (checkAll() runs immediately) on
    // any page with no .intro-reveal elements at all (category/article
    // pages) — nothing there to wait for either.
    const introEls = document.querySelectorAll(".intro-reveal");
    let maxHeroDelay = 0;
    for (const el of introEls) {
      const delay = parseFloat(el.style.getPropertyValue("--intro-delay")) || 0;
      if (delay > maxHeroDelay) maxHeroDelay = delay;
    }
    const HERO_REVEAL_DURATION_MS = 800; // matches .intro-reveal--slide-slow's own duration
    setTimeout(checkAll, introEls.length ? maxHeroDelay + HERO_REVEAL_DURATION_MS : 0);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
  }
}

// The hero eyebrow lines, the "Word for Word" title pieces, AND the hero
// asterisk all key off the SAME shared trigger — the HERO SECTION's own
// bounding rect, 5% of its height scrolled out of view — rather than each
// element's individual position, so everything crosses the threshold at
// exactly the same scroll amount and exits/returns as one unit. What
// makes the eyebrow lines specifically read as "line by line" instead of
// one paragraph-block moving at once is purely CSS: the 2nd line in each
// eyebrow block carries a small extra transition-delay (see the
// nth-child rule under body.intro-finished .hero__eyebrow-line in the
// CSS), so line 1 is visibly already moving before line 2 starts — the
// title/asterisk have no such stagger (see .hero__title-exit and
// .hero__wordmark-asterisk-wrap in the CSS). Scrolling back up past that
// same 5% point brings everything back, same stagger in reverse. See
// body.intro-finished .hero__eyebrow-line / .hero__title-exit /
// .hero__wordmark-asterisk-wrap in the CSS for why this only takes
// effect once the page-load intro has genuinely finished.
//
// The eyebrow lines and title pieces are toggled EAGERLY (check() runs
// immediately, not deferred to the user's first scroll like
// initRevealOnScroll()'s targets) — safe for them because their entrance
// is a CSS *transition* (opacity/transform + transition-delay), which
// respects its own delay regardless of when "is-visible" gets toggled.
//
// The hero asterisk is toggled SEPARATELY, and ONLY once
// body.intro-finished is actually set — not before. Its entrance is a
// CSS *animation* (hero-asterisk-intro), and animations only take effect
// once their own delay elapses; before that, the element's appearance
// falls back to plain (non-animation) rules. Toggling "is-visible" on it
// early would make the page's generic, unscoped ".is-visible { opacity:
// 1 }" rule win that fallback (equal specificity, later in the
// cascade) — showing the asterisk fully in-place from frame one instead
// of hidden and waiting to pop in, which is exactly the "starts out
// already in place instead of sliding up and fading in" regression an
// earlier, eager-for-everything version of this function caused. Not
// toggling it AT ALL, on the other hand, reproduces the ORIGINAL bug
// ("asterisk disappears after it spins in") — body.intro-finished
// .hero__wordmark-asterisk-wrap:not(.is-visible) would match an element
// that had simply never been checked.
//
// The FIRST asterisk sync doesn't call check() itself — it applies the
// visibility value initIntroReveal() already computed and passed on the
// "introfinished" event's detail, rather than re-deriving it here via
// another getBoundingClientRect() call. Doing that read here (after
// body.intro-finished is already set) would reintroduce a forced-
// reflow hazard: the browser would "see" and record a genuine —
// finished, but not-yet-visible — in-between state as the transition's
// real starting point, which is exactly what caused the asterisk to
// visibly snap invisible and re-fade-in right at the intro/scroll-exit
// handoff even though the end state never numerically changed.
function initHeroEyebrowExit() {
  const hero = document.querySelector(".hero");
  const alwaysEls = document.querySelectorAll(".hero__eyebrow-line, .hero__title-exit");
  const asterisk = document.querySelector(".hero__wordmark-asterisk-wrap");
  if (!hero || (!alwaysEls.length && !asterisk)) return;

  // Gates the respin-on-reset flourish below, not just the resting
  // opacity/transform: prefers-reduced-motion already forces
  // .hero__wordmark-asterisk-wrap's animation to none in CSS (see
  // style.css), but .is-respinning's selector is MORE specific than
  // that override (3 classes vs. 1), so it would still win and
  // re-enable the spin if left to CSS alone. Simplest fix is to never
  // add the class in the first place, same as every other
  // motion-gated feature on this page.
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let ticking = false;
  // Was asterisk-only; now also gates alwaysEls (eyebrow-line/title-exit)
  // below — see that guard's own comment for why. Renamed to make clear
  // it's a whole-system handoff flag, not an asterisk-specific one.
  let scrollLinkedReady = false;
  // Tracks the asterisk's PREVIOUS visibility so the respin below only
  // fires on an actual hidden->visible transition (scrolling back up
  // into the hero after having scrolled away) — not on every scroll
  // tick while it's already sitting visible. Seeded properly once
  // scrollLinkedReady flips true (see the "introfinished" listener
  // below), not here — before that point the asterisk isn't being
  // toggled at all yet, so there's no real "previous" state to track.
  let asteriskWasVisible = false;
  // Guards against a real reported bug: the respin plays once correctly,
  // then plays AGAIN on its own about a second later. Root cause,
  // confirmed by directly tracing every classList call through a real
  // Lenis-driven scroll: outFraction (and so `visible`) can cross the
  // exact HERO_EXIT_THRESHOLD line more than once in quick succession —
  // Lenis's own easing settles asymptotically rather than landing
  // exactly on a final value in one step, so a scroll gesture that ends
  // very close to the threshold can leave it oscillating a few pixels
  // either side of the line for a brief tail as it settles (confirmed
  // separately: forcing rapid crossings back and forth reproduces
  // repeated respins on demand). asteriskWasVisible alone only catches
  // "did the LAST frame agree with this one" — it has no memory of a
  // respin that already just fired, so a crossing back over the line
  // moments later still reads as a brand new hidden->visible transition
  // and fires again. Tracking the last trigger's own timestamp instead
  // and requiring the full respin cycle (1.15s delay + 1.1s animation,
  // see .is-respinning in style.css) to have actually finished first
  // closes that gap without weakening the real, intentional feature this
  // system provides: a genuine re-entry seconds later (the actual "2nd/
  // 3rd/etc." case initHeroEyebrowExit() is built to support) still gets
  // its own fresh respin, since by then the previous cycle is long done.
  const RESPIN_COOLDOWN_MS = 2250;
  let lastRespinTriggerTime = -Infinity;

  // Tracks whether the hero was ever scrolled out of view BEFORE the
  // intro sequence's own ~6.65s timeline finishes — a real scenario,
  // not just a dev-testing one: plenty of people scroll well before a
  // page-load animation is done. Without this, a user who scrolls down
  // and back up to the hero DURING that window sees the asterisk just
  // silently sitting there fully visible once intro-finished fires —
  // the "introfinished" handler below deliberately SNAPS straight to
  // the computed visibility with no transition/respin at all (see its
  // own comment: reading layout mid-flight there caused a worse bug,
  // a visible invisible-then-refade flash). That shortcut is correct
  // for the common case (never left the hero at all), but wrong for
  // "scrolled away and came back before intro finished" — which is
  // exactly a hidden->visible transition and deserves the same
  // reveal+respin every OTHER re-entry gets. This flag is what lets the
  // handler tell those two cases apart.
  let scrolledAwayBeforeReady = false;
  const preReadyScrollCheck = () => {
    if (scrollLinkedReady) {
      window.removeEventListener("scroll", preReadyScrollCheck);
      return;
    }
    const rect = hero.getBoundingClientRect();
    if (Math.max(0, -rect.top) / rect.height >= HERO_EXIT_THRESHOLD) scrolledAwayBeforeReady = true;
  };
  const check = () => {
    const rect = hero.getBoundingClientRect();
    const outFraction = Math.max(0, -rect.top) / rect.height;
    const visible = outFraction < HERO_EXIT_THRESHOLD;
    // Gated on scrollLinkedReady for the same reason the asterisk already
    // was: body.intro-finished is what scopes the CSS that makes exit
    // always instant (transition-duration:0s — see style.css), so a fast
    // scroll down-then-up BEFORE intro-finished has no such protection —
    // is-visible gets removed then re-added within the SAME real 0.8s
    // transition window, with no paint in between to commit the
    // "removed" state. The browser then has nothing to transition FROM,
    // so it doesn't restart the animation at all: the element just
    // freezes at whatever opacity/transform it happened to be mid-flight
    // through the ORIGINAL page-load reveal. Reported live: the very
    // FIRST scroll-down-then-up (which, on a fresh reload, reliably
    // lands inside this pre-intro-finished window) silently slides but
    // never fades; every later cycle — always well after intro-finished
    // — works fine. Leaving alwaysEls untouched until scrollLinkedReady
    // mirrors what the asterisk already does correctly: the page-load
    // reveal (driven purely by each element's own --intro-delay) plays
    // out undisturbed, and the scroll-linked system only starts touching
    // these classes once the CSS protection for it actually exists.
    // Per explicit follow-up ("the retrigger animation... is just too
    // much"), this whole scroll-linked system is disabled below — but as
    // a one-WAY add instead of deleting/no-op-ing the listeners outright.
    // A plain toggle (the old behavior) both showed things on scroll-in
    // AND hid them again on scroll-out, which is what made the whole
    // exit-then-reveal-then-respin cycle repeat every single time the
    // hero scrolled in and out of view. Only ever ADDING is-visible means
    // that once shown, nothing here ever hides or re-plays anything for
    // it again — while still correctly handling the one real edge case
    // that needs a live check at all: a visitor who scrolls past the
    // hero WHILE the page-load intro is still finishing (scrollLinkedReady
    // only flips true at intro-finished — see that gate's own comment)
    // needs the FIRST scroll-into-view to still genuinely add is-visible,
    // or these elements would be stuck invisible forever, never having
    // been shown at all.
    if (scrollLinkedReady && visible) {
      for (const el of alwaysEls) el.classList.add("is-visible");
    }
    if (asterisk && scrollLinkedReady && visible) {
      asterisk.classList.add("is-visible");
      if (
        !asteriskWasVisible &&
        !reduceMotion &&
        performance.now() - lastRespinTriggerTime > RESPIN_COOLDOWN_MS
      ) {
        lastRespinTriggerTime = performance.now();
        asterisk.classList.remove("is-respinning");
        void asterisk.offsetWidth;
        asterisk.classList.add("is-respinning");
      }
      asteriskWasVisible = visible;
    }
    ticking = false;
  };

  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(check);
  };

  check();
  window.addEventListener("scroll", preReadyScrollCheck, { passive: true });
  document.addEventListener(
    "introfinished",
    (e) => {
      // Always SHOWN once the intro finishes, wherever the page happens to
      // be scrolled — per explicit request, the hero animates in exactly
      // once per page load and never again. This used to toggle to the
      // hero's current on-screen state instead, so anyone who scrolled
      // away while the ~7s intro was still finishing got the hero hidden
      // the moment it ended, then the whole entrance (plus an asterisk
      // respin) replayed when they scrolled back up. Everything here
      // already played its page-load entrance by now (CSS timers run
      // whether or not it's on screen), so there's nothing left unseen.
      for (const el of alwaysEls) el.classList.add("is-visible");
      scrollLinkedReady = true;
      if (asterisk) asterisk.classList.add("is-visible");
      asteriskWasVisible = true;
    },
    { once: true }
  );
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll, { passive: true });
}

// Gates section 4's carousel masks on that SAME section's own square-
// grid tiles genuinely finishing first — see the comment on
// viewportTargets inside initRevealOnScroll() for why this exists (the
// carousel sits directly below the grid with no gap, so both can be
// "in view" per that function's own check at the same scroll position,
// letting the carousel's independent stagger start before the grid's
// own later tiles had finished theirs).
//
// Deterministic (MutationObserver), NOT transitionend — an earlier
// version counted each tile's own "transitionend" and waited for all 8.
// Reported live as "carousel doesn't appear" on a slow machine: under
// real main-thread congestion, a style change and its own computed-
// style read can land in the same recalc with no paint in between, so
// the opacity transition never actually STARTS — and a transition that
// never starts never fires transitionend. REVEAL_RETRIGGER_ENABLED is
// false, so nothing ever retries that tile, and this gate's doneCount
// could get stuck below gridTiles.length forever, permanently hiding
// the carousel. MutationObserver instead watches the class attribute
// directly — that mutation is real and synchronous the instant
// checkAll() calls classList.add("is-visible"), regardless of whether a
// transition/paint ever follows it.
//
// checkAll() (in initRevealOnScroll()) adds is-visible to every
// qualifying tile in ONE synchronous pass per scroll event — once the
// user has scrolled far enough for the whole grid to be "in view" at
// once, all 8 tiles get is-visible in that same instant, regardless of
// each one's own --reveal-delay. is-visible landing on a tile does NOT
// mean it has started fading in yet — that's gated by transition-delay:
// var(--reveal-delay), which can be up to 600ms later. A PREVIOUS
// version of this gate waited for is-visible alone (no further buffer)
// and revealed the carousel the instant all 8 tiles had it — which, per
// the above, can be near-instantly, well before row 2's tiles (the
// larger --reveal-delay values) have even started fading in. Reported
// live as "carousel appears too early — even before the second row of
// its own section."
//
// A version before THAT waited for is-visible PLUS the slowest tile's
// own --reveal-delay PLUS its full 700ms transition duration — reported
// live as the opposite, "abnormally late."
//
// This gate's actual job is narrower than either of those: only stop
// the carousel's own fade from STARTING before the grid's slowest tile
// has ALSO started (so it never visibly precedes any grid tile), without
// also waiting for that tile's fade to fully finish first. Waiting for
// is-visible PLUS the slowest —reveal-delay (not also its 700ms
// transition) is exactly that — the carousel starts fading in at the
// same moment the grid's last tile does, reading as one continuous
// cascade instead of arriving early or arriving after a pause.
function initSection4CarouselGate() {
  const gridTiles = document.querySelectorAll(".square-grid--flush-bottom .square");
  const carouselMasks = document.querySelectorAll(".featured-carousel__mask");
  if (!gridTiles.length || !carouselMasks.length) return;

  const pending = new Set(gridTiles);
  let maxDelay = 0;

  for (const tile of gridTiles) {
    const mo = new MutationObserver(() => {
      if (!tile.classList.contains("is-visible")) return;
      mo.disconnect();
      pending.delete(tile);
      maxDelay = Math.max(maxDelay, parseFloat(tile.style.getPropertyValue("--reveal-delay")) || 0);
      if (pending.size > 0) return;
      setTimeout(() => {
        for (const mask of carouselMasks) mask.classList.add("is-visible");
      }, maxDelay);
    });
    mo.observe(tile, { attributes: true, attributeFilter: ["class"] });
  }
}

// Reveals `targets` in sync with `tile` itself starting to fade in —
// per explicit request that overlay content (captions, scrims) should
// feel like part of its tile's own reveal, not a separate step arriving
// after the tile (or a whole group of tiles) finishes. Deliberately NOT
// "transitionstart", despite that reading as the obvious event to use:
// initSplitCtaReveal() already hit this exact wall (see its own comment)
// — transitionstart/transitionrun has a long history of unreliable
// support (Safari in particular), so an earlier version of THIS reveal
// system very likely never fired its intended early trigger at all.
// Same fix here: read the tile's own --reveal-delay (set deterministically
// by initRevealOnScroll()'s stagger math) the moment checkAll() adds
// is-visible to it, then schedule `targets` on that exact same delay —
// deterministic on every browser, no event-support gamble.
function revealWithTile(tile, targets) {
  if (!tile || !targets.length) return;
  const mo = new MutationObserver(() => {
    if (!tile.classList.contains("is-visible")) return;
    mo.disconnect();
    const delay = parseFloat(tile.style.getPropertyValue("--reveal-delay")) || 0;
    setTimeout(() => {
      // Double rAF (same idiom as initIntroReveal()/initSplitCtaReveal(),
      // same reason) — guarantees targets' opacity:0 starting state has
      // genuinely painted at least once before flipping to is-visible, so
      // a 0ms (or coalesced-into-the-same-frame) delay can't skip the
      // transition outright.
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          for (const el of targets) el.classList.add("is-visible");
        });
      });
    }, delay);
  });
  mo.observe(tile, { attributes: true, attributeFilter: ["class"] });
}

// Masks are a 2-col x 3-row grid in DOM/source order, so index 4/5 are
// the bottom row — the exact 2 tiles the scrim and both captions (all
// bottom-anchored, see their own CSS) visually sit over. Pairing each
// piece of overlay content with that specific tile (rather than the
// mosaic's own "all 6 masks, then scrim, then captions" chain this
// replaced) is what makes the shadow/caption feel like it arrives WITH
// its tile instead of as an afterthought once the whole grid is done.
function initMosaicReveal() {
  const mosaics = document.querySelectorAll(".image-mosaic");
  if (!mosaics.length) return;

  for (const mosaic of mosaics) {
    const masks = mosaic.querySelectorAll(".image-mosaic__mask");
    const scrim = mosaic.querySelector(".image-mosaic__scrim");
    const captionLeft = mosaic.querySelector(".image-mosaic__caption--left");
    const captionRight = mosaic.querySelector(".image-mosaic__caption--right");
    if (masks.length < 6 || !scrim) continue;

    const [bottomLeft, bottomRight] = [masks[4], masks[5]];
    revealWithTile(bottomLeft, [scrim, captionLeft].filter(Boolean));
    revealWithTile(bottomRight, [captionRight].filter(Boolean));
  }
}

// Chains .quote-block__overlay's own reveal off the LAST tile (bottom-
// right — the one whose cascade delay/viewport entry finishes last) —
// same revealWithTile() helper initMosaicReveal() above uses, so the
// text card only starts fading in once the photo has genuinely finished
// assembling, not a fixed guessed delay layered on top of a whole-image
// fade (that's no longer a thing here — see the CSS comment on
// .quote-block). No-op on the 5 pages that reuse .quote-block without
// an overlay (about/get-involved/publications/article/category) — the
// querySelector for it just returns null there.
function initQuoteBlockReveal() {
  const blocks = document.querySelectorAll(".quote-block");
  for (const block of blocks) {
    const masks = block.querySelectorAll(".quote-block__mask");
    const overlay = block.querySelector(".quote-block__overlay");
    if (!masks.length || !overlay) continue;
    revealWithTile(masks[masks.length - 1], [overlay]);
  }
}

// The scroll-tracked backdrop tile schedules a shared reveal for the
// illustration and text. CSS staggers the text lines from that point.
const SPLIT_CTA_ARTWORK_DELAY_MS = 450;
// Big asterisk pops in first, small one chases it — same succession the
// user asked for, using the hero wordmark's own pop-in keyframes
// (hero-asterisk-intro) rather than a new animation.
const SPLIT_CTA_ASTERISK_STAGGER_MS = 180;
function initSplitCtaReveal() {
  const section = document.querySelector(".split-cta");
  if (!section) return;

  const tiles = section.querySelectorAll(".split-cta__illustration-tile");
  const illustration = section.querySelector(".split-cta__illustration");
  const textLines = section.querySelectorAll(".split-cta__text-line");
  const asteriskLarge = section.querySelector(".split-cta__illustration-asterisk-wrap--large");
  const asteriskSmall = section.querySelector(".split-cta__illustration-asterisk-wrap--small");
  if (!tiles.length || !illustration) return;

  const revealIllustration = () => illustration.classList.add("is-visible");
  const revealTextLines = () => {
    for (const line of textLines) line.classList.add("is-visible");
  };
  let asteriskTimer = null;
  const revealAsterisks = () => {
    if (asteriskLarge) asteriskLarge.classList.add("is-visible");
    asteriskTimer = setTimeout(() => {
      if (asteriskSmall) asteriskSmall.classList.add("is-visible");
    }, SPLIT_CTA_ASTERISK_STAGGER_MS);
  };
  const hideAll = () => {
    illustration.classList.remove("is-visible");
    for (const line of textLines) line.classList.remove("is-visible");
    if (asteriskLarge) asteriskLarge.classList.remove("is-visible");
    if (asteriskSmall) asteriskSmall.classList.remove("is-visible");
  };

  // Last tile: its --reveal-delay (450ms) is when the flower + text come in.
  const triggerTile = tiles[tiles.length - 1];
  let showTimer = null;

  // Kept bidirectional (not a one-shot MutationObserver that disconnects
  // after its first fire, as an earlier version did) — the tile itself
  // is scroll-reset by initRevealOnScroll() like every other tile
  // (scrolling far enough away removes its own is-visible so scrolling
  // back re-triggers it), but this function used to only ever listen
  // for the FIRST time that happened, so the illustration/text stayed
  // visible forever afterward regardless of scroll position. Now this
  // mirrors the tile's own state every time it changes, either
  // direction, matching how every other reveal on this page resets.
  // Tracks the last state this function actually acted on — defense in
  // depth alongside the checkAll() fix (see initRevealOnScroll()): even
  // with that fix, this guards against ever re-scheduling/re-hiding for
  // a mutation that didn't represent a genuine visibility change, rather
  // than trusting every MutationObserver callback to mean exactly that.
  let lastKnownVisible = null;
  const sync = () => {
    const nowVisible = triggerTile.classList.contains("is-visible");
    if (nowVisible === lastKnownVisible) return;
    lastKnownVisible = nowVisible;

    clearTimeout(showTimer);
    clearTimeout(asteriskTimer);
    if (nowVisible) {
      const delay = parseFloat(triggerTile.style.getPropertyValue("--reveal-delay")) || 0;
      showTimer = setTimeout(() => {
        // Double rAF (same idiom initIntroReveal() already uses, same
        // reason) guarantees the illustration's initial opacity:0 state
        // has genuinely been painted at least once before flipping to
        // is-visible. Needed now specifically because trigger delay can
        // be 0 (see triggerTile above) — a setTimeout(fn, 0) alone isn't
        // guaranteed to land after a real paint, so the browser can
        // coalesce "set opacity:0" and "set opacity:1" into the same
        // frame and skip the transition outright, popping straight to
        // the end state with no visible animation at all.
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            revealIllustration();
            revealTextLines();
            revealAsterisks();
          });
        });
      }, delay);
    } else {
      hideAll();
    }
  };

  sync();
  const observer = new MutationObserver(sync);
  observer.observe(triggerTile, { attributes: true, attributeFilter: ["class"] });
}

// Section 3's image + its 2 asterisks drift slightly against the page as
// it scrolls by, per explicit request. Rides on 2 SEPARATE transform-only
// wrappers, .split-cta__parallax--image (the artwork) and
// .split-cta__parallax--asterisks (both asterisk wraps) — see the HTML
// comment above them for why this needs its own wrapper(s) rather than
// applying translateY directly to .split-cta__illustration or the
// asterisk wraps themselves. 2 layers, not 1 shared one, specifically so
// the asterisks can drift at their own slower rate than the image, per
// explicit follow-up request ("have the asterisks move slightly slower
// than the img... so they're staggered") — both are driven off the SAME
// underlying scroll position (.split-cta__illustration-wrap's own rect,
// which neither layer's own translateY ever moves, since that's the
// wrap 2 levels up, not either parallax layer) so they stay in sync,
// just scaled by a different strength constant each.
//
// 0.08 originally, bumped to 0.3 ("can't really see it at all"), brought
// back down to 0.18 ("reduce how far down section 3's img travels"), and
// down again to 0.1 per a further follow-up ("moves too much when
// scrolling") — the asterisk layer stays at exactly half this (was, and
// still is, half of whatever the image's own value is) so the staggered
// feel is preserved at the new, smaller scale too.
// Briefly bumped to 1 ("full, un-damped scroll speed") while tying this
// to the pin-grow prototype, then reverted per explicit follow-up
// report: at strength 1, translateY(rawOffset * 1) exactly CANCELS the
// reference's own scroll-driven drift (rawOffset is itself
// viewportCenter - referenceCenter), which pins the image dead-center
// in the viewport forever instead of freeing it — the opposite of
// "unconstrained," and why it read as "a completely pinned object that
// always remains on screen." Reverting to a small strength is what lets
// it keep moving (mostly) with normal scroll — arriving and scrolling
// away like anything else, per the original "revert that" request —
// while still keeping a little of its own drift.
const SPLIT_CTA_IMAGE_PARALLAX_STRENGTH = 0.1;
const SPLIT_CTA_ASTERISK_PARALLAX_STRENGTH = 0.05;
// rawOffset (see update() below) is positive once the reference has
// drifted DOWN from its resting position — i.e. past the viewport's own
// center, still scrolling down — which is specifically when both layers
// should start fading, per explicit request ("when scrolling down and
// the img moves farther down, it begins fading"). Negative rawOffset
// (approaching center from below) stays fully opaque. Both layers share
// this SAME fade curve (not each layer's own, slower-moving-for-the-
// asterisks offset) so the 2 fade in lockstep — only the translateY
// itself is staggered, per the request above, not the fade timing, which
// was never asked to be staggered too.
// FADE_RANGE_PX is how much downward drift of the REFERENCE (past
// FADE_START_PX below) it takes to go from fully opaque to MIN_OPACITY —
// was 90, then 240 (tuned against the image's own 0.3-scaled offset) —
// raised again to 500 per explicit follow-up ("fading to 0 way too
// quickly"). Measured against the unscaled rawOffset rather than either
// layer's own scaled offset, so this constant means the same thing
// regardless of how the 2 strength constants above are tuned later.
const SPLIT_CTA_FADE_RANGE_PX = 500;
// How much downward drift happens BEFORE the fade even starts — per an
// earlier follow-up ("triggers too early... only when I've scrolled down
// a little further"). Below this, opacity stays pinned at 1 regardless
// of rawOffset; past it, fading follows the FADE_RANGE_PX curve above.
const SPLIT_CTA_FADE_START_PX = 100;
// Floor — per explicit follow-up ("shouldn't ever fully fade away"), the
// image + asterisks now bottom out here instead of continuing to 0, no
// matter how far past FADE_START_PX + FADE_RANGE_PX the section scrolls.
const SPLIT_CTA_MIN_OPACITY = 0.35;
function initSplitCtaParallax() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const reference = document.querySelector(".split-cta__illustration-wrap");
  const imageLayer = document.querySelector(".split-cta__parallax--image");
  const asteriskLayer = document.querySelector(".split-cta__parallax--asterisks");
  if (!reference || !imageLayer || !asteriskLayer) return;

  const update = () => {
    const rect = reference.getBoundingClientRect();
    const referenceCenter = rect.top + rect.height / 2;
    const viewportCenter = window.innerHeight / 2;
    const rawOffset = viewportCenter - referenceCenter;

    const fadeProgress = Math.max(0, Math.min(1, (rawOffset - SPLIT_CTA_FADE_START_PX) / SPLIT_CTA_FADE_RANGE_PX));
    const opacity = String(1 - fadeProgress * (1 - SPLIT_CTA_MIN_OPACITY));

    // Mobile: the drift itself removed per explicit request (read as
    // unwanted "parallax scrolling motion" there) — the scroll-linked
    // fade alone stays, on every viewport size.
    const isMobile = window.innerWidth <= 720;
    imageLayer.style.transform = isMobile ? "none" : `translateY(${rawOffset * SPLIT_CTA_IMAGE_PARALLAX_STRENGTH}px)`;
    imageLayer.style.opacity = opacity;
    asteriskLayer.style.transform = isMobile ? "none" : `translateY(${rawOffset * SPLIT_CTA_ASTERISK_PARALLAX_STRENGTH}px)`;
    asteriskLayer.style.opacity = opacity;
  };

  let ticking = false;
  const scheduleUpdate = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      update();
      ticking = false;
    });
  };

  update();
  window.addEventListener("scroll", scheduleUpdate, { passive: true });
  window.addEventListener("resize", scheduleUpdate);
}

// The slogan text (.slogan-preview__text, both homepage and About page)
// grows as it scrolls up toward the viewport's own center, then LOCKS at
// its max size rather than shrinking back down as it continues scrolling
// past — per explicit request ("what is it called when... something
// grows bigger until it hits a maximum and lets you scroll past it,"
// i.e. a scroll-linked scale, the same idea behind Apple's own product-
// page scroll-zooms). Deliberately targets .slogan-preview__text itself
// (the <p>), not its own children (.split-cta__text-line spans) — those
// already own their OWN transform (translateY, for the separate fade-
// slide-up entrance reveal — see that class's own comment), so scaling
// them too would fight that; the parent has no transform of its own to
// collide with, and a parent's transform composes fine with whatever
// its children are independently doing.
const SLOGAN_MIN_SCALE = 0.85;
// Was 1.15 (~23px on the 20px base) — raised per explicit request for a
// bigger max size (~32px).
const SLOGAN_MAX_SCALE = 1.6;
// How much scroll distance the grow phase spans, as a fraction of the
// viewport's own height — not a fixed px value, so this reads the same
// relative "pace" regardless of viewport size.
const SLOGAN_GROWTH_RANGE_VH = 0.6;
function initSloganScale() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const targets = document.querySelectorAll(".slogan-preview__text");
  if (!targets.length) return;

  const update = () => {
    const viewportCenter = window.innerHeight / 2;
    const growthRange = window.innerHeight * SLOGAN_GROWTH_RANGE_VH;
    for (const target of targets) {
      const rect = target.getBoundingClientRect();
      const center = rect.top + rect.height / 2;
      // Positive while the text is still below center (approaching);
      // clamped to 0 the instant it reaches/passes center, so `progress`
      // below latches at 1 (max scale) from that point on regardless of
      // how much further it scrolls — the "lets you scroll past it"
      // part, not just a symmetric grow-then-shrink.
      const distanceToCenter = Math.max(0, center - viewportCenter);
      const progress = 1 - Math.min(1, distanceToCenter / growthRange);
      const scale = SLOGAN_MIN_SCALE + (SLOGAN_MAX_SCALE - SLOGAN_MIN_SCALE) * progress;
      target.style.transform = `scale(${scale})`;
    }
  };

  let ticking = false;
  const scheduleUpdate = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      update();
      ticking = false;
    });
  };

  update();
  window.addEventListener("scroll", scheduleUpdate, { passive: true });
  window.addEventListener("resize", scheduleUpdate);
}

// Homepage slogan ring (.slogan-ring — see its comment in style.css).
// 1. Splits each [data-slogan-split] line into one span per letter,
//    each with its own --i index, so the letters can fade in one after
//    another (the CSS staggers them by --i). Each line also gets a
//    --line-delay so the 4 lines start one after another rather than
//    all at once. The real sentence is kept in a screen-reader-only
//    span so assistive tech doesn't read it letter by letter.
// 2. Adds .is-revealed the first time the section is well into view
//    (tiles fade in, text slides up) — once only, never reversed.
// 3. Toggles .is-onscreen so the slow CSS spin only runs while the
//    section is actually visible.
const SLOGAN_RING_FIRST_LINE_DELAY_MS = 350;
const SLOGAN_RING_LINE_GAP_MS = 380;
function initSloganRing() {
  const section = document.querySelector(".slogan-ring");
  if (!section) return;

  // Every line gets a start delay; only [data-slogan-split] lines (the
  // big title) are split into letters — the subtitle fades in line by
  // line, since the per-letter version lagged there.
  // The subtitle's 2nd line follows its 1st line closely (150ms instead
  // of the full line gap) so the subtitle reads as one beat.
  let lineDelay = SLOGAN_RING_FIRST_LINE_DELAY_MS;
  section.querySelectorAll(".slogan-ring__line").forEach((line, lineIndex) => {
    if (lineIndex > 0) {
      const prev = line.previousElementSibling;
      const inSubAfterFirst = line.closest(".slogan-ring__sub") && prev;
      lineDelay += inSubAfterFirst ? 150 : SLOGAN_RING_LINE_GAP_MS;
    }
    line.style.setProperty("--line-delay", `${lineDelay}ms`);
  });
  section.querySelectorAll("[data-slogan-split]").forEach((line) => {
    const text = line.textContent.trim();
    line.textContent = "";
    const sr = document.createElement("span");
    sr.className = "slogan-ring__sr";
    sr.textContent = text;
    const visual = document.createElement("span");
    visual.setAttribute("aria-hidden", "true");
    Array.from(text).forEach((ch, i) => {
      const span = document.createElement("span");
      span.className = "slogan-ring__char";
      span.style.setProperty("--i", i);
      span.textContent = ch;
      visual.appendChild(span);
    });
    line.append(sr, visual);
  });

  // Hovering an artwork tile makes it wobble — the same hover-only
  // "boil" the nav links use (startAsteriskBoil), at the default
  // asterisk strength since these are much bigger than nav text.
  startAsteriskBoil(
    [...section.querySelectorAll(".slogan-ring__tile")],
    "asterisk-boil-slogan-tile",
    { hoverOnly: true }
  );
  // The asterisks are the reverse, per explicit request: they wobble
  // constantly (like the boiling asterisks elsewhere on the site) and
  // hold still only while hovered.
  const asteriskBoilId = "asterisk-boil-slogan-asterisk";
  const asteriskImgs = [...section.querySelectorAll(".slogan-ring__asterisk img")];
  let asteriskBoilReady = false;
  asteriskImgs.forEach((img) => {
    img.addEventListener("mouseenter", () => (img.style.filter = ""));
    img.addEventListener("mouseleave", () => {
      if (asteriskBoilReady) img.style.filter = `url(#${asteriskBoilId})`;
    });
  });
  watchSloganRingHover(section);

  const reveal = () => {
    section.classList.add("is-revealed");
    const lastSubtitleLine = section.querySelector(".slogan-ring__sub .slogan-ring__line:last-child");
    if (!lastSubtitleLine || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    // Defer SVG filter repaints until the last subtitle has finished moving.
    const finish = (event) => {
      if (event.target !== lastSubtitleLine || event.propertyName !== "transform") return;
      lastSubtitleLine.removeEventListener("transitionend", finish);
      lastSubtitleLine.removeEventListener("transitioncancel", finish);
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      startAsteriskBoil(asteriskImgs, asteriskBoilId);
      asteriskBoilReady = true;
      asteriskImgs.find((img) => img.matches(":hover"))?.dispatchEvent(new MouseEvent("mouseenter"));
    };
    lastSubtitleLine.addEventListener("transitionend", finish);
    lastSubtitleLine.addEventListener("transitioncancel", finish);
  };

  if (!("IntersectionObserver" in window)) {
    reveal();
    section.classList.add("is-onscreen");
    return;
  }

  const stage = section.querySelector(".slogan-ring__stage") || section;
  new IntersectionObserver(
    (entries, observer) => {
      if (entries.some((e) => e.isIntersecting)) {
        reveal();
        observer.disconnect();
      }
    },
    { threshold: 0.35 }
  ).observe(stage);

  new IntersectionObserver((entries) => {
    section.classList.toggle("is-onscreen", entries[entries.length - 1].isIntersecting);
  }).observe(section);
}

// Browsers only fire mouseenter/mouseleave when the MOUSE moves — not
// when the element moves under a still cursor. The ring is always
// spinning, so a tile could slide under a resting pointer and never
// "notice" (no wobble), or slide away and keep wobbling. This re-checks
// what's actually under the last known pointer position every 100ms
// (only while the pointer is inside the section) and sends the matching
// mouseenter/mouseleave itself, which startAsteriskBoil() listens for.
function watchSloganRingHover(section) {
  const ring = section.querySelector(".slogan-ring__ring");
  if (!ring || !window.matchMedia("(hover: hover)").matches) return;
  let x = 0;
  let y = 0;
  let inside = false;
  let current = null;
  const setCurrent = (next) => {
    if (next === current) return;
    if (current) current.dispatchEvent(new MouseEvent("mouseleave"));
    current = next;
    if (current) current.dispatchEvent(new MouseEvent("mouseenter"));
  };
  section.addEventListener("pointermove", (e) => {
    x = e.clientX;
    y = e.clientY;
    inside = true;
  });
  section.addEventListener("pointerleave", () => {
    inside = false;
    setCurrent(null);
  });
  setInterval(() => {
    if (!inside || document.hidden) return;
    const hit = document.elementFromPoint(x, y);
    // An artwork tile counts as one unit (its outer box is what wobbles);
    // an asterisk is its own <img>.
    const target =
      hit && ring.contains(hit)
        ? hit.closest(".slogan-ring__tile") || (hit.tagName === "IMG" ? hit : null)
        : null;
    setCurrent(target);
  }, 100);
}

// EXPERIMENTAL scroll-pin-and-grow prototype — see the HTML comment
// above .pin-grow-spacer in index.html for the full reasoning/scope
// (a standalone element, not the real section 3 black tile box, per
// explicit request to try this effect without risking that element's
// own carefully-tuned setup).
//
// The PIN itself is plain CSS (.pin-grow-sticky's own position:sticky —
// see that rule's comment); this only computes GROWTH progress and
// sizes/positions .pin-grow-box accordingly, interpolating from the
// real section 3 black bg's (.split-cta__illustration-wrap) own current
// on-screen rect up to .featured-carousel's own real, measured
// footprint.
// Thresholds for the carousel-preview content (see the HTML comment
// above .pin-grow-box in index.html) — the caption/photo fade in once
// the box is already substantially grown (not from the very start, when
// it's still small), and the 2 nav diamonds fade in later still, near
// the very end of the grow — "while it's reaching its full size," per
// the original request, not throughout the whole thing.
const PIN_GROW_CONTENT_THRESHOLD = 0.5;
const PIN_GROW_NAV_THRESHOLD = 0.85;
function initPinGrowDemo() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const spacer = document.querySelector(".pin-grow-spacer");
  const sticky = document.querySelector(".pin-grow-sticky");
  const box = document.querySelector(".pin-grow-box");
  const startRef = document.querySelector(".split-cta__illustration-wrap");
  const targetRef = document.querySelector(".featured-carousel");
  if (!spacer || !sticky || !box || !startRef || !targetRef) return;

  let startRect = null;
  let endRect = null;

  // Re-measured on resize (viewport size, and wherever .featured-
  // carousel itself currently renders, both change there) — NOT on
  // scroll, since neither the start proportions nor the carousel's own
  // rect depend on scroll position itself (only .pin-grow-box's OWN
  // interpolated rect, computed in update() below, does).
  const measure = () => {
    const vh = window.innerHeight;
    // position:sticky only pins the VERTICAL axis — .pin-grow-sticky's
    // own horizontal position/width stay exactly whatever normal
    // in-flow layout already gives it, same as any non-sticky block.
    // That's already inset from the true viewport by body's own
    // `padding: var(--page-margin)` (applies to every normal-flow
    // element, this one included) — so .pin-grow-sticky's own box,
    // measured here, is ALREADY the "safe" horizontal width; adding
    // pageMargin again on top of it (an earlier version of this did)
    // double-counted that inset, reported live as the box rendering
    // measurably right-of-center. containerRect.left is what LOCAL x:0
    // (where .pin-grow-box's own left:0 would land) corresponds to in
    // TRUE viewport terms — needed below to convert .featured-carousel's
    // own viewport-relative rect into this element's LOCAL coordinate
    // space (position:absolute here resolves against .pin-grow-sticky's
    // own padding box, not the viewport). Vertically there's no
    // equivalent conversion needed: sticky's own `top:0` IS defined in
    // true-viewport terms while genuinely stuck, so plain viewport-
    // relative math (below, for safeTop/safeBottom) already lines up. */
    const containerRect = spacer.getBoundingClientRect();
    const containerLeft = containerRect.left;
    const containerWidth = containerRect.width;

    // The fixed nav bar (--nav-height) and .viewport-frame's own border
    // (--page-margin, on all 4 sides — see that rule's own `border:
    // var(--page-margin) solid` — including a SECOND one at the very
    // top, on top of the nav bar itself) both eat into the visible area
    // — centering this box against the FULL 0-vh viewport (as an even
    // earlier version did) let it sit high enough to visibly poke
    // through/behind both. Centering within this safe box instead —
    // real content's own vertical bounds, not the raw viewport's —
    // keeps it clear of both.
    const rootStyle = getComputedStyle(document.documentElement);
    const navHeight = parseFloat(rootStyle.getPropertyValue("--nav-height")) || 0;
    const pageMargin = parseFloat(rootStyle.getPropertyValue("--page-margin")) || 0;
    const safeTop = navHeight + pageMargin;
    const safeBottom = vh - pageMargin;

    // The real box's own width/left are scroll-independent (normal-flow
    // layout inside a fixed 2-column split, not itself parallaxed) so
    // measuring it live is accurate regardless of current scroll
    // position — only its TOP moves as the page scrolls. "user starts
    // with section 3 perfectly centered" is the reference frame the
    // follow-up request describes this starting position against, so
    // top is computed as where the real box WOULD sit if the viewport's
    // vertical center were centered on it, rather than read live off
    // whatever the current scroll position happens to be.
    const sr = startRef.getBoundingClientRect();
    startRect = {
      width: sr.width,
      height: sr.height,
      left: sr.left - containerLeft,
      top: (vh - sr.height) / 2,
    };
    const tr = targetRef.getBoundingClientRect();
    endRect = {
      width: tr.width,
      height: tr.height,
      left: tr.left - containerLeft,
      top: safeTop + (safeBottom - safeTop - tr.height) / 2,
    };
  };

  const update = () => {
    if (!startRect || !endRect) return;
    // Was based on .pin-grow-spacer's own rect (0 only once
    // .pin-grow-sticky started sticking, i.e. once it had ALREADY
    // scrolled all the way to the top of the viewport) — reported live
    // as a real delay: the box sat fully visible, but frozen at its
    // small starting size, for the entire ~100vh it took to scroll from
    // first appearing at the bottom of the screen up to that point.
    // Using .pin-grow-sticky's OWN rect instead fixes this at the root:
    // BEFORE it's stuck, this element is a plain normal-flow block
    // sitting at the very top of the tall .pin-grow-spacer, so its own
    // getBoundingClientRect().top naturally decreases from
    // window.innerHeight (the instant it first peeks into view at the
    // bottom) down to 0 (the instant it becomes stuck) as part of
    // perfectly ordinary scrolling — no separate "entry" spacer or
    // extra math needed to expose that motion, it's already there for
    // free. Growth now happens smoothly THROUGHOUT that natural
    // scroll-in instead of only after it. Once genuinely stuck, this
    // formula stays pinned at exactly 1 for the whole hold — position:
    // sticky holds stickyRect.top at exactly 0 by definition for as
    // long as it's stuck, and (vh - 0) / vh is exactly 1 — falling out
    // of the same formula with no extra branch needed. After release
    // (scrolled past, rect.top goes negative), it clamps back to 1
    // rather than extrapolating past it.
    const stickyRect = sticky.getBoundingClientRect();
    const progress = Math.max(0, Math.min(1, (window.innerHeight - stickyRect.top) / window.innerHeight));
    box.style.width = `${startRect.width + (endRect.width - startRect.width) * progress}px`;
    box.style.height = `${startRect.height + (endRect.height - startRect.height) * progress}px`;
    box.style.left = `${startRect.left + (endRect.left - startRect.left) * progress}px`;
    box.style.top = `${startRect.top + (endRect.top - startRect.top) * progress}px`;

    // Threshold-based, not a separate progress mapping of their own —
    // simple show/hide toggles rather than continuously scrubbing THEIR
    // own opacity/transform in lockstep with scroll, so reversing
    // direction (scrolling back up) cleanly un-reveals them via the same
    // CSS transition rather than needing its own reverse-scrub logic.
    box.classList.toggle("is-content-visible", progress >= PIN_GROW_CONTENT_THRESHOLD);
    box.classList.toggle("is-nav-visible", progress >= PIN_GROW_NAV_THRESHOLD);
  };

  let ticking = false;
  const scheduleUpdate = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      update();
      ticking = false;
    });
  };
  const remeasureAndUpdate = () => {
    measure();
    update();
  };

  remeasureAndUpdate();
  window.addEventListener("scroll", scheduleUpdate, { passive: true });
  window.addEventListener("resize", remeasureAndUpdate);
}

// Get Involved's own scroll-pin-grow image reveal — see the HTML
// comment above .gi-reveal-spacer (index.html... actually
// get-involved/index.html) for the full concept. Same locking/growing
// SHAPE of the math as initPinGrowDemo() above (a sticky box lerping
// from a measured start rect to a measured end rect off the same
// scroll-progress formula), but purpose-built: this also interpolates
// rotation (45deg diamond -> 0deg rectangle), border-radius (sharp ->
// rounded), and the image's own blur (blurred -> sharp), none of which
// the carousel-preview prototype needed.
const GI_REVEAL_BORDER_RADIUS_END = 15;
const GI_REVEAL_ROTATE_START_DEG = 45;
const GI_REVEAL_BLUR_START_PX = 20;
// Rotation bulges the box's visual footprint beyond its own top/height
// (see the |cos|+|sin| margin factor below) enough that, on tall
// viewports, a corner can poke up into .site-header's own fixed band
// mid-transition and get clipped by it (.site-header sits at
// z-index:100, painted above .gi-reveal-sticky's default un-set
// z-index). Bumping above 100 ONLY while actively mid-transition (see
// midTransition below) and dropping back to the CSS default the rest
// of the time keeps the reveal below the nav both before it starts and
// once it's fully settled into its final rectangle.
const GI_REVEAL_NAV_Z_INDEX = 101;
// The closed-applications overlay (scrim/caption/logo) doesn't wait for
// rawProgress to hit a literal 1 — per explicit follow-up request (first
// 0.95, still too late), it should already be showing well before the
// box finishes settling into its final rectangle, not only once every
// last bit of motion has stopped.
const GI_REVEAL_OVERLAY_THRESHOLD = 0.8;
// The 4x2 hover tiles only respond to hover once the box is at least
// this far through growing to its full size — per explicit request, so
// tiles don't flash on the still-rotating/growing diamond. Compared
// against the eased `progress` (what actually drives the box's size),
// not rawProgress.
const GI_REVEAL_TILES_HOVER_THRESHOLD = 0.9;
// How wide (in rawProgress) the logo's own scroll-proportional
// scale/rotate/fade window is, ending exactly at
// GI_REVEAL_OVERLAY_THRESHOLD — see the logo's own block in update()
// for the full reasoning.
const GI_REVEAL_LOGO_RANGE = 0.2;
// Scale at the very start of that window (rawProgress ==
// GI_REVEAL_OVERLAY_THRESHOLD - GI_REVEAL_LOGO_RANGE) — matches
// hero-asterisk-intro's own scale(0.25) starting point.
const GI_REVEAL_LOGO_SCALE_HIDDEN = 0.25;
// Rotation (degrees, clockwise/rightward) at that same starting point,
// unwinding to 0 as the logo lands.
const GI_REVEAL_LOGO_ROTATE_HIDDEN_DEG = 90;
// Ease-out power applied to the logo's own scroll fraction (see its own
// block in update()) — a PLAIN linear map of scroll position to scale/
// rotation/opacity lost the quick-pop-then-settle feel hero-asterisk-
// intro originally had (reported live as "what happened to its intro
// animation"); this restores that same fast-start/slow-finish shape
// while staying scroll-driven (so it still reverses smoothly on the way
// back up, which the original fixed-duration CSS animation couldn't).
const GI_REVEAL_LOGO_EASE_POWER = 3;
// Ease-OUT curve applied to the raw scroll progress before every
// interpolation below (size, position, rotation, border-radius, blur)
// — was ease-IN (t^3), reversed per explicit follow-up request ("starts
// fast, ends slow and smooth" instead of "starts slow, speeds up").
// 1 - (1-t)^3 ("easeOutCubic") is the standard reverse of that same
// power curve — fast initial change that decelerates into its resting
// state, still a plain power curve rather than a true parametric
// cubic-bezier(x1,y1,x2,y2) solve (visually reads the same for this
// purpose without needing a numeric solver). Bump this up for a more
// pronounced fast-start/slow-finish, or down toward 1 for something
// closer to linear. Was 3 (cubic) — dropped to 2 (quadratic) because
// cubic's tail is flat enough that ~30% of the fixed scroll runway
// (see GI_REVEAL_DELAY_VH/GROWTH_VH below) produced under 3% of visible
// change, reading as a dead hold even though progress was still
// technically advancing. Quadratic keeps the same fast-start/slow-finish
// shape with a shorter flat tail.
const GI_REVEAL_EASE_POWER = 2;
// How much scrolling (in viewport-heights) happens before the box
// starts transitioning at all, and how much it takes once it does —
// both measured off .gi-reveal-spacer's own CONTINUOUSLY-updating rect
// in update() below, not .gi-reveal-sticky's — sticky's own top freezes
// at 0 for the entire time it's genuinely stuck, so driving progress
// off that (an earlier attempt did) caps how much total delay+growth
// scroll distance is even possible at "at most 1 viewport height,"
// no matter how these 2 constants are tuned. The spacer's rect keeps
// changing for as long as the user keeps scrolling through it,
// including while sticky is stuck, which is what actually lets these 2
// phases run longer than a single viewport height — per repeated
// explicit follow-up that the transition both started too early and
// needed to be noticeably slower once it began.
// DELAY: pure scroll-in, spent entirely at the small diamond's own
// start state, nothing moving yet. Was 100 (a full extra viewport,
// lining up with roughly when the box finishes its natural scroll-in
// and becomes genuinely stuck) — trimmed down per explicit follow-up,
// so growth now starts a bit before it's fully locked in place rather
// than exactly at that point.
const GI_REVEAL_DELAY_VH = 70;
// GROWTH: how long the actual transition takes once it starts. See
// .gi-reveal-spacer's own CSS height for how this (together with
// DELAY above) determines exactly how much "stuck" scroll runway that
// spacer needs — sized to finish growth with ZERO leftover hold, so
// there's no forced pause once the box reaches full size before the
// page lets you keep scrolling normally.
const GI_REVEAL_GROWTH_VH = 150;
function initGetInvolvedPinGrow() {
  // Reduced motion: no growth animation, but the box (and the caption/
  // logo/tiles inside it) still needs sizing — its width/height only
  // ever come from this function — so skip straight to the fully-grown
  // end state instead of bailing out entirely.
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const spacer = document.querySelector(".gi-reveal-spacer");
  const sticky = document.querySelector(".gi-reveal-sticky");
  const box = document.querySelector(".gi-reveal-box");
  const image = document.querySelector(".gi-reveal-image");
  const scrim = document.querySelector(".gi-reveal-scrim");
  const caption = document.querySelector(".gi-reveal-caption");
  const logoWrap = document.querySelector(".gi-reveal-logo-wrap");
  const hoverTiles = document.querySelector(".gi-reveal-hover-tiles");
  if (!spacer || !sticky || !box || !image) return;

  let startRect = null;
  let endRect = null;
  // Tracks whether the "fully grown" overlay (scrim/caption/logo) is
  // currently shown, so update() below only toggles it on an actual
  // crossing of rawProgress===1, not every frame while already there —
  // same bidirectional show/hide-on-scroll-away behavior as every other
  // reveal on this page (see revealWithTile()/initSplitCtaReveal()).
  let overlayShown = false;
  // Separate from overlayShown above — tracks specifically whether the
  // logo has already handed off to its own .is-settling CSS bounce (see
  // that class's own comment), so update() only adds/removes that class
  // on an actual crossing, not every frame.
  let logoSettled = false;

  const measure = () => {
    const vh = window.innerHeight;
    // Same reasoning as initPinGrowDemo()'s own measure(): .gi-reveal-
    // sticky's own rendered width/left (normal in-flow layout, already
    // inset by body's own page-margin) is what LOCAL x:0 corresponds to
    // in true-viewport terms, needed to convert the page's own content
    // width into this element's local coordinate space.
    const containerRect = spacer.getBoundingClientRect();
    const containerLeft = containerRect.left;
    const containerWidth = containerRect.width;

    const rootStyle = getComputedStyle(document.documentElement);
    const navHeight = parseFloat(rootStyle.getPropertyValue("--nav-height")) || 0;
    const pageMargin = parseFloat(rootStyle.getPropertyValue("--page-margin")) || 0;
    const safeTop = navHeight + pageMargin;
    const safeBottom = vh - pageMargin;

    // Diamond size matches a real .diamond-cta button's own clamp(70px,
    // 9.3vw, 130px) exactly (see that rule in style.css) — replicated
    // here in JS since no actual diamond-cta instance exists on this
    // page to measure live the way initPinGrowDemo() measures a real
    // .split-cta__illustration-wrap.
    const diamondSize = Math.min(130, Math.max(70, window.innerWidth * 0.093));
    // window.innerWidth/2, NOT containerWidth/2 — per explicit report
    // that the diamond started "offset to the left." containerWidth is
    // the CONTENT COLUMN's own width (inset by body's page-margin),
    // and centering within THAT instead of the true viewport is only
    // equivalent if the column itself happens to be perfectly
    // viewport-centered — computing against the real viewport center
    // (then converting into this element's local coordinate space by
    // subtracting containerLeft, same as every other left value here)
    // is what actually guarantees "dead-center in the page" regardless
    // of the content column's own positioning.
    startRect = {
      width: diamondSize,
      height: diamondSize,
      left: window.innerWidth / 2 - containerLeft - diamondSize / 2,
      top: (vh - diamondSize) / 2,
    };

    // End size matches .featured-carousel's own 4:2 aspect ratio (see
    // that rule in style.css) at the page's full content width — no
    // real featured-carousel exists on this page either, so this is
    // computed the same way rather than measured live.
    const endWidth = containerWidth;
    const endHeight = endWidth / 2;
    endRect = {
      width: endWidth,
      height: endHeight,
      left: 0,
      top: safeTop + (safeBottom - safeTop - endHeight) / 2,
    };

  };

  const update = () => {
    if (!startRect || !endRect) return;
    // spacer's rect, not sticky's — see GI_REVEAL_DELAY_VH's own
    // comment for why: this keeps changing for the entire scroll
    // through the spacer (delay AND growth both), where sticky's own
    // top would freeze at 0 the moment it's genuinely stuck.
    const spacerRect = spacer.getBoundingClientRect();
    const scrolledPastEntry = window.innerHeight - spacerRect.top;
    const delayPx = (GI_REVEAL_DELAY_VH / 100) * window.innerHeight;
    const growthPx = (GI_REVEAL_GROWTH_VH / 100) * window.innerHeight;
    const rawProgress = reduceMotion ? 1 : Math.max(0, Math.min(1, (scrolledPastEntry - delayPx) / growthPx));
    // Eased, not raw — see GI_REVEAL_EASE_POWER's own comment. Every
    // interpolation below (size, position, rotation, border-radius,
    // blur) reads this ONE eased value, so the whole effect eases
    // together rather than some pieces staying linear.
    const progress = 1 - Math.pow(1 - rawProgress, GI_REVEAL_EASE_POWER);

    // See GI_REVEAL_NAV_Z_INDEX's own comment — only elevated while
    // actively transitioning (strictly between start and end), back to
    // the CSS default otherwise.
    const midTransition = rawProgress > 0 && rawProgress < 1;
    sticky.style.zIndex = midTransition ? String(GI_REVEAL_NAV_Z_INDEX) : "";

    // Reverted per explicit follow-up ("the delayed elongation looks
    // awful") — width and height both track the same plain progress
    // schedule again, same as before the squareProgress/elongateProgress
    // split that briefly replaced this.
    const width = startRect.width + (endRect.width - startRect.width) * progress;
    const height = startRect.height + (endRect.height - startRect.height) * progress;
    box.style.width = `${width}px`;
    box.style.height = `${height}px`;
    box.style.left = `${startRect.left + (endRect.left - startRect.left) * progress}px`;
    box.style.top = `${startRect.top + (endRect.top - startRect.top) * progress}px`;
    box.style.borderRadius = `${GI_REVEAL_BORDER_RADIUS_END * progress}px`;

    // angle drives BOTH the box's own rotation (diamond -> rectangle)
    // and the image's exact opposite (see below) — one shared value,
    // not 2 independently-tracked ones, so they can never drift out of
    // sync with each other.
    const angle = GI_REVEAL_ROTATE_START_DEG * (1 - progress);
    box.style.transform = `rotate(${angle}deg)`;

    // Image now enlarges TOGETHER with the box, starting the instant
    // the box does — per explicit follow-up (was fixed at a constant
    // size throughout, per the original spec; that's since changed).
    // Sized to the box's own current width/height (above) times a
    // margin factor, NOT a plain 1:1 match — a box rotated by `angle`
    // has a larger axis-aligned bounding box than its own un-rotated
    // width/height (a 45deg square's diagonal is √2x its side), so
    // without this the image would be too small to fully cover the
    // rotated window during the diamond phase, exposing the box's own
    // background color at the corners. |cos|+|sin| is the EXACT bulge
    // factor for a box rotated by `angle` (1 at angle=0, √2 at
    // angle=45) — using the real trig value here, not a linear guess,
    // is what guarantees this holds at every point through the
    // rotation, not just the 2 endpoints. At progress=1, angle=0, so
    // this factor is exactly 1 and the image lands at exactly the
    // box's own end size — "ends the transition at the correct size,"
    // per explicit request.
    const angleRad = (angle * Math.PI) / 180;
    const marginFactor = Math.abs(Math.cos(angleRad)) + Math.abs(Math.sin(angleRad));
    image.style.width = `${width * marginFactor}px`;
    image.style.height = `${height * marginFactor}px`;

    // Counter-rotates against the box's own rotation (same composition
    // as .diamond-cta > .arrow-glyph elsewhere on this page) so the
    // photo itself stays upright throughout instead of visibly
    // spinning along with the diamond. translate(-50%,-50%) keeps it
    // centered on the box's own current center regardless of the
    // image's own current (now also changing) width/height above.
    image.style.transform = `translate(-50%, -50%) rotate(${-angle}deg)`;
    image.style.filter = `blur(${GI_REVEAL_BLUR_START_PX * (1 - progress)}px)`;

    // rawProgress (not the eased `progress`) — this only needs to know
    // how far through the actual scroll distance the box is, regardless
    // of how the eased value maps to it. See GI_REVEAL_OVERLAY_THRESHOLD's
    // own comment for why this fires before rawProgress reaches a literal 1.
    const fullyGrown = rawProgress >= GI_REVEAL_OVERLAY_THRESHOLD;
    if (hoverTiles) {
      hoverTiles.classList.toggle("is-hoverable", progress >= GI_REVEAL_TILES_HOVER_THRESHOLD);
    }
    if (fullyGrown && !overlayShown) {
      overlayShown = true;
      if (scrim) scrim.classList.add("is-visible");
      if (caption) caption.classList.add("is-visible");
    } else if (!fullyGrown && overlayShown) {
      overlayShown = false;
      if (scrim) scrim.classList.remove("is-visible");
      if (caption) caption.classList.remove("is-visible");
    }

    // Logo: two different drivers, handed off right at fullyGrown — see
    // .gi-reveal-logo-wrap's own comment in style.css for the full
    // reasoning (short version: a pure scroll-position map alone reads
    // as an instant snap on a normal-speed scroll, no matter how the
    // curve is eased, since nothing about it takes real TIME — reported
    // live as the intro animation itself going missing). While still
    // short of the threshold, JS drives opacity/scale/rotation directly
    // off rawProgress every frame (scoped to its own GI_REVEAL_LOGO_RANGE-
    // wide window ending at GI_REVEAL_OVERLAY_THRESHOLD) — this is what
    // makes scrolling back up unwind it proportionally, exactly like
    // before. The INSTANT rawProgress reaches the threshold, JS stops
    // touching transform at all and hands off to .is-settling (a real,
    // fixed-duration CSS bounce — see that class's own comment) for the
    // actual felt "landing." Scrolling back out from settled removes
    // .is-settling and JS immediately resumes driving transform itself
    // from wherever the settle animation happened to leave it (its own
    // 100% keyframe matches JS's own resting values exactly, so there's
    // no jump either direction at the handoff).
    if (logoWrap) {
      if (fullyGrown) {
        if (!logoSettled) {
          logoSettled = true;
          logoWrap.style.opacity = "1";
          logoWrap.style.transform = "";
          logoWrap.classList.add("is-settling");
        }
      } else {
        if (logoSettled) {
          logoSettled = false;
          logoWrap.classList.remove("is-settling");
        }
        const logoRangeStart = GI_REVEAL_OVERLAY_THRESHOLD - GI_REVEAL_LOGO_RANGE;
        const logoRawT = Math.max(0, Math.min(1, (rawProgress - logoRangeStart) / GI_REVEAL_LOGO_RANGE));
        // Eased, not the raw scroll fraction directly — see
        // GI_REVEAL_LOGO_EASE_POWER's own comment for why.
        const logoProgress = 1 - Math.pow(1 - logoRawT, GI_REVEAL_LOGO_EASE_POWER);
        const logoScale = GI_REVEAL_LOGO_SCALE_HIDDEN + (1 - GI_REVEAL_LOGO_SCALE_HIDDEN) * logoProgress;
        // Positive (clockwise/rightward) at the hidden end, unwinding to
        // 0 as it approaches the threshold — composes with
        // .gi-reveal-logo's own separate, constant 6deg resting tilt
        // (see that rule's comment) rather than replacing it.
        const logoRotate = GI_REVEAL_LOGO_ROTATE_HIDDEN_DEG * (1 - logoProgress);
        logoWrap.style.opacity = String(logoProgress);
        logoWrap.style.transform = `scale(${logoScale}) rotate(${logoRotate}deg)`;
      }
    }
  };

  let ticking = false;
  const scheduleUpdate = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      update();
      ticking = false;
    });
  };
  const remeasureAndUpdate = () => {
    measure();
    update();
  };

  remeasureAndUpdate();
  if (!reduceMotion) window.addEventListener("scroll", scheduleUpdate, { passive: true });
  window.addEventListener("resize", remeasureAndUpdate);
}

// Start the backdrop at the first photo's scroll trigger. The text and
// asterisk use the same entrance delay as that photo.
function initBeyondPageTextReveal() {
  const textLines = document.querySelectorAll(".split-cta--beyond-page .split-cta__text-line");
  const asteriskWrap = document.querySelector(".beyond-page__asterisk-wrap");
  const triggerImg = document.querySelector(".beyond-page__img--1");
  const circle = document.querySelector(".beyond-page__circle");
  if (!textLines.length || !triggerImg) return;

  const revealTextLines = () => {
    for (const line of textLines) line.classList.add("is-visible");
  };
  const hideTextLines = () => {
    for (const line of textLines) line.classList.remove("is-visible");
  };
  const revealAsterisk = () => {
    if (asteriskWrap) asteriskWrap.classList.add("is-visible");
  };
  const hideAsterisk = () => {
    if (asteriskWrap) asteriskWrap.classList.remove("is-visible");
  };

  let showTimer = null;
  let lastKnownVisible = null;
  const sync = () => {
    const nowVisible = triggerImg.classList.contains("is-visible");
    if (nowVisible === lastKnownVisible) return;
    lastKnownVisible = nowVisible;

    clearTimeout(showTimer);
    circle?.classList.toggle("is-grown", nowVisible);
    if (nowVisible) {
      showTimer = setTimeout(() => {
        revealTextLines();
        revealAsterisk();
      }, SPLIT_CTA_ARTWORK_DELAY_MS);
    } else {
      hideTextLines();
      hideAsterisk();
    }
  };

  sync();
  const observer = new MutationObserver(sync);
  observer.observe(triggerImg, { attributes: true, attributeFilter: ["class"] });
}

// About page "Beyond the Page" outreach photos — a subtle magnetic-
// REPULSION effect per explicit request: approaching/hovering a photo
// nudges it slightly AWAY from the cursor (opposite of the usual
// "magnetic" attraction pattern). Driven by a continuous per-frame lerp
// toward a target offset — same technique initCustomCursor() below uses
// for its own floaty drag (curX/curY easing toward mouseX/mouseY every
// frame) — rather than setting the target directly and letting a CSS
// `transition` retarget on every raw mousemove event; the latter is what
// made an earlier version of this feel jerky (each new mousemove cuts
// off the previous transition mid-flight and restarts easing from
// wherever it happened to be). A low LERP factor is what gives it a
// floaty, lagging quality instead of tracking the cursor immediately.
// Applied via the plain `transform` property (translate(px,px)),
// deliberately NOT the standalone `translate`/`rotate` properties these
// same elements already use for their scroll-entrance slide/tilt (see
// .beyond-page__img's own CSS comment) — individual transform
// properties compose with `transform` automatically (CSS Transforms
// Level 2), so this coexists without either system needing to know
// about the other.
const BEYOND_PAGE_MAGNETIC_RADIUS = 320; // px from a photo's center before it reacts at all — expanded per explicit request
const BEYOND_PAGE_MAGNETIC_MAX_OFFSET = 30; // px — expanded per explicit request, but still deliberately capped, not a real relocation
const BEYOND_PAGE_MAGNETIC_LERP = 0.06; // low = floaty/lagging; see this function's own comment
function initBeyondPageMagneticImages() {
  const images = document.querySelectorAll(".beyond-page__img");
  if (!images.length) return;

  const state = Array.from(images, () => ({ curX: 0, curY: 0 }));
  let mouseX = null;
  let mouseY = null;

  document.addEventListener(
    "mousemove",
    (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
    },
    { passive: true }
  );

  function raf() {
    images.forEach((img, i) => {
      const s = state[i];
      let targetX = 0;
      let targetY = 0;
      if (mouseX !== null) {
        const rect = img.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const dx = cx - mouseX;
        const dy = cy - mouseY;
        const dist = Math.hypot(dx, dy);
        if (dist > 0 && dist < BEYOND_PAGE_MAGNETIC_RADIUS) {
          const strength = 1 - dist / BEYOND_PAGE_MAGNETIC_RADIUS;
          targetX = (dx / dist) * strength * BEYOND_PAGE_MAGNETIC_MAX_OFFSET;
          targetY = (dy / dist) * strength * BEYOND_PAGE_MAGNETIC_MAX_OFFSET;
        }
      }
      s.curX += (targetX - s.curX) * BEYOND_PAGE_MAGNETIC_LERP;
      s.curY += (targetY - s.curY) * BEYOND_PAGE_MAGNETIC_LERP;
      img.style.transform = `translate(${s.curX.toFixed(2)}px, ${s.curY.toFixed(2)}px)`;
    });
    requestAnimationFrame(raf);
  }
  requestAnimationFrame(raf);
}

// Custom cursor decoration: a small Instrument Serif asterisk that
// trails the REAL cursor (which stays visible — this doesn't replace
// it) with a floaty, lagging "drag", attached near the tail end of the
// pointer rather than sitting on top of the tip. Split into a wrap
// (real cursor position, via a lerp'd translate set directly in the
// rAF loop below) + inner glyph (the continuous hero-asterisk-spin
// animation) for the same reason the hero asterisk and square-corner
// asterisks are split the same way: a CSS `animation` that touches
// `transform` fully REPLACES an element's own transform rather than
// composing with it, so putting the position translate and the spin on
// the SAME element would fight each other. Skipped entirely under
// prefers-reduced-motion (this is a constantly-spinning, constantly-
// moving decoration attached to the user's own pointer — exactly the
// kind of motion that setting is meant to suppress) and on touch/coarse
// pointers (no real mouse to trail).
// Hero wordmark asterisk, section 3's 2 illustration asterisks, and the
// square tiles' inset asterisks (.square__inset-asterisk-wrap), and the
// About page's "Beyond the Page" asterisk, and the Publications
// dropdown's illustration asterisks boil nonstop too, as does the
// footer wordmark, per explicit request. On the wraps, not the spinning
// asterisks inside, for the same reason as the cursor's (see
// initCustomCursor()): the wobble stays put while the asterisk turns.
function initDecorativeBoil() {
  // Safari (seen in a 2026-12-11 screen recording): a filter on the wrap
  // never reaches the asterisk spinning inside it, because Safari draws
  // a CSS-animated child on its own separate layer, so the hero asterisk
  // showed no wobble at all. In Safari the wobble goes on the spinning
  // asterisk itself instead (its pattern then turns with it).
  const isSafari = /^((?!chrome|chromium|crios|fxios|edg|opr|android).)*safari/i.test(navigator.userAgent);
  const boilTarget = (wrap) => {
    if (!wrap || !isSafari) return wrap;
    const spinner = wrap.firstElementChild;
    return spinner && getComputedStyle(spinner).animationName !== "none" ? spinner : wrap;
  };
  startAsteriskBoil(
    [
      document.querySelector(".hero__wordmark-asterisk-wrap"),
      ...document.querySelectorAll(".split-cta__illustration-asterisk-wrap"),
      ...document.querySelectorAll(".square__inset-asterisk-wrap"),
      document.querySelector(".beyond-page__asterisk-wrap"),
      ...document.querySelectorAll(".nav__dropdown-visual-asterisk-wrap"),
    ].map(boilTarget),
    "asterisk-boil-hero"
  );
  // Footer's "Word for Word*" wordmark (one PNG, no spin of its own, so
  // the boil goes straight on the img). Its own filter at half strength —
  // the asterisks' full 3.5 read as too wobbly across the lettering, per
  // explicit follow-up.
  startAsteriskBoil(document.querySelector(".site-footer__title"), "asterisk-boil-wordmark", { strength: 1.75 });
  // Homepage "What else?" dark box: a much subtler boil than the
  // asterisks, per the 2026-12-11 Figma — broad, gentle bends (0.05)
  // that move its edges only ~1.5px either way, so it reads as a
  // hand-cut shape breathing rather than shaking. On the wrapper, not
  // the tiles, since their clip-path would trim the outward pushes.
  // margin 0.03 = ~20px of room past a ~740px box, plenty for 1.5px.
  startAsteriskBoil(document.querySelector(".split-cta__illustration-bg"), "asterisk-boil-split-cta-bg", { strength: 3, frequency: 0.05, margin: 0.03 });
  // Homepage section 1 tile 7's "—word for word." line — same boil as
  // the cursor companion, per explicit request. Its own filter id so it
  // can be dialed down separately if the lettering reads too wobbly.
  startAsteriskBoil(document.querySelector(".square__footnote"), "asterisk-boil-footnote");
  // One diamond per checker tile wobbles, picked at random on each page
  // load, per explicit doubletake request ("randomly and sparsely").
  // The checker's diamonds are one repeating mask (see .square--checker
  // in style.css), so no single one can be wobbled. Instead this lays a
  // copy over one random cell: the cell's background color covers the
  // real diamond underneath, and a wobbling diamond sits on top. 7 =
  // the mask's 7x7 grid (mask-size: calc(100% / 7) in style.css).
  const CHECKER_GRID = 7;
  // Round 2 ("not noticeable enough; wobblier, and a little less
  // sparse"): 3 diamonds per tile instead of 1, always 3 different cells.
  const CHECKER_BOILS_PER_TILE = 3;
  const checkerDiamonds = [...document.querySelectorAll(".square--checker")].flatMap((tile) => {
    const cells = new Set();
    while (cells.size < CHECKER_BOILS_PER_TILE) cells.add(Math.floor(Math.random() * CHECKER_GRID * CHECKER_GRID));
    return [...cells].map((cellIndex) => {
      const cell = document.createElement("span");
      cell.className = "square__checker-boil";
      cell.style.left = `calc(100% / ${CHECKER_GRID} * ${cellIndex % CHECKER_GRID})`;
      cell.style.top = `calc(100% / ${CHECKER_GRID} * ${Math.floor(cellIndex / CHECKER_GRID)})`;
      // The wobble goes on this wrap, not on the diamond itself: the
      // diamond's clip-path cuts AFTER a filter, which would trim off
      // every edge pushed outward.
      const wrap = document.createElement("span");
      wrap.className = "square__checker-boil-wrap";
      const diamond = document.createElement("span");
      diamond.className = "square__checker-boil-diamond";
      wrap.appendChild(diamond);
      cell.appendChild(wrap);
      tile.appendChild(cell);
      return wrap;
    });
  });
  // Wobblier than the asterisks (round 2): edges pushed nearly twice as
  // far (6 vs 3.5), in broader bends (0.07 vs 0.12) so each ~50px diamond
  // visibly warps as a whole shape instead of just fuzzing at its edges.
  // margin 0.4 leaves room past the diamond's box for the bigger pushes.
  startAsteriskBoil(checkerDiamonds, "asterisk-boil-checker", { strength: 6, frequency: 0.07, margin: 0.4 });
  // Nav links (top bar + Publications dropdown) wobble while hovered,
  // per explicit doubletake request. Half strength like the footer
  // wordmark: the full 3.5 is a lot for 20px lettering.
  startAsteriskBoil(
    [...document.querySelectorAll(".nav__links > li > a")],
    "asterisk-boil-nav",
    { strength: 1.75, hoverOnly: true }
  );
  // The current page's underline (.nav__indicator, a separate element,
  // not part of the link) wobbles along with its link while that link is
  // hovered, per explicit request 2026-12-12. Same strength/frequency as
  // the links so the two read as one. Listens on every nav link and only
  // reacts when the hovered one is .is-active, so it stays right if the
  // active page changes without a reload. margin 3: the line is ~1px
  // tall, so the filter needs room several times its height to show the
  // up/down wobble instead of clipping it flat.
  startAsteriskBoil(
    document.querySelector(".nav__indicator"),
    "asterisk-boil-nav-indicator",
    {
      strength: 1.75,
      hoverOnly: true,
      margin: 3,
      hoverFrom: () => [...document.querySelectorAll(".nav__links > li > a")],
      hoverIf: (el, trigger) => trigger.classList.contains("is-active"),
    }
  );
  // Every button's arrow wobbles while that button is hovered, per
  // explicit doubletake request. On the whole .arrow-glyph (both arrow
  // images), so it's the arrow that crossfades in on hover that's
  // seen wobbling. Same strength as the cursor/asterisks.
  startAsteriskBoil(
    [...document.querySelectorAll(".arrow-glyph")],
    "asterisk-boil-arrow",
    { hoverOnly: true, hoverFrom: (el) => el.closest("a, button") || el }
  );
  // Dropdown rows: only the text pieces wobble, not the whole <a>. Each
  // row's divider line is the <a>'s own ::after, which a filter on the
  // <a> would wobble too, per explicit follow-up.
  startAsteriskBoil(
    [...document.querySelectorAll(".nav__dropdown > a > span")],
    "asterisk-boil-nav-dropdown",
    { strength: 1.75, hoverOnly: true, hoverFrom: (el) => el.closest("a") }
  );
}

function initCustomCursor() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

  const wrap = document.createElement("div");
  wrap.className = "custom-cursor-wrap";
  wrap.setAttribute("aria-hidden", "true");
  // Reuses the hero's own asterisk artwork (a plain PNG, rotated via
  // the same hero-asterisk-spin animation the hero itself uses) rather
  // than building a glyph from an SVG <text> element. Contrast against
  // whatever background it's over comes from mix-blend-mode (see CSS),
  // not a JS-driven src swap between 2 fixed color variants — the swap
  // approach needed elementFromPoint + a background-color allowlist on
  // every mousemove, and the transition between the 2 fixed colors was
  // an abrupt, discrete jump rather than a true per-pixel contrast fix.
  const glyph = document.createElement("img");
  glyph.src = "/assets/images/Asterisk - Default.png";
  glyph.alt = "";
  glyph.className = "custom-cursor-asterisk";
  wrap.appendChild(glyph);
  document.body.appendChild(wrap);
  // Boils for as long as the page is open. On the wrap, not the glyph,
  // so the wobble stays put on screen while the asterisk spins under it
  // (on the glyph, the noise would just rotate along with it).
  // margin 1 = the filter draws a full asterisk-width past every side
  // of the 18px box. At the old 20% the asterisk's tips got clipped
  // whenever it was mid-rotation (corners stick out ~1.4x) and grown
  // by the spin/hover scale (up to ~1.7x), per explicit report.
  // margin 0.1: the wrap's own padding (style.css) now holds the grown
  // asterisk, so the filter only needs a few px for the wobble itself.
  const cursorBoil = startAsteriskBoil(wrap, "asterisk-boil-cursor", { margin: 0.1 });

  // Fades out while the pointer is genuinely away from the browser
  // viewport (moved off-screen, or the user switched to another
  // window/app) rather than idling at its last real position — per
  // explicit request, that read as awkward, a stray asterisk just
  // sitting there with nothing controlling it. mouseleave/mouseenter on
  // <html> (not `window`, which has no such events; not `document`,
  // whose own mouseleave/enter don't fire reliably the same way across
  // browsers) is the standard cross-browser way to detect the pointer
  // actually crossing the viewport's own edge. No re-sync needed for
  // when it fades back in: raf() below already re-reads the real
  // mouseX/mouseY every frame regardless of this class, so the glyph is
  // already sitting at the correct live position the instant it's
  // visible again.
  document.documentElement.addEventListener("mouseleave", () => wrap.classList.add("is-away"));
  document.documentElement.addEventListener("mouseenter", () => wrap.classList.remove("is-away"));

  // Offset toward the tail end of a standard pointer (which points up-
  // left, tip at the exact mouse position) — down-right of the cursor,
  // just barely overlapping it rather than sitting right underneath.
  // The translate(-50%,-50%) below makes (curX+OFFSET_X, curY+OFFSET_Y)
  // the WRAP'S OWN CENTER, not its top-left corner — without that, this
  // offset would need to separately account for half the glyph's own
  // size just to keep the visible asterisk positioned consistently, and
  // silently drift further away every time the glyph's size changes.
  const OFFSET_X = 20;
  const OFFSET_Y = 24;
  // Lower = more lag/"drag" before catching up to the real cursor.
  // Was bumped to 0.4 earlier to fight a perceived "orbiting" during
  // circular mouse motion — that turned out to be a red herring (the
  // user confirmed live it wasn't actually visible), and the real bug
  // was the glyph.src reassignment thrashing every mousemove event
  // elsewhere in this function (now fixed), which was starving this
  // rAF loop of frames and made the lag look like it had disappeared
  // entirely. Reverted to the original, intentionally floaty value.
  const LERP = 0.14;

  // Real, actually-clickable elements only — not decorative hover targets
  // like .diamond-cta or .square, which already use cursor: default.
  // .nav__item--publications is the one deliberate addition to that rule,
  // per explicit request ("hovering on the publications should trigger
  // cursor companion hover state") — the <li> itself isn't an <a>/
  // <button>, but its whole box functions as one (it holds the real
  // "Publications" link, is itself the dropdown's hover trigger, and its
  // own padding/the dropdown-hover-zone gap around the literal link text
  // are all still meant to read as "hovering the nav item"), so it's
  // named explicitly rather than trying to widen the a[href]/button
  // check itself.
  function isClickablePoint(x, y) {
    const node = document.elementFromPoint(x, y);
    return !!node?.closest("a[href], button, .nav__item--publications");
  }

  // 1.5 originally, bumped to 2.2 ("enlarge even more" on hover), then
  // brought back down per a further follow-up asking for a smaller
  // hover size.
  const HOVER_SCALE = 1.7;
  // The glyph is laid out at its max size (style.css, 49px) and drawn at
  // this fraction of it, so it looks 18px at rest and is never stretched
  // past its own layout size (which looked blurry in Safari).
  const CURSOR_GLYPH_LAYOUT_PX = 49;
  const CURSOR_GLYPH_BASE_SCALE = 18 / CURSOR_GLYPH_LAYOUT_PX;
  const SCALE_LERP = 0.25;

  // Spin speed reacts to how fast the REAL mouse is moving (not the
  // lagged follower position — that would add a second delay on top of
  // this one and feel sluggish to react). BASE_DEG_PER_SEC matches the
  // old fixed "8s per rotation" CSS animation this replaces. A fast flick
  // adds up to MAX_BOOST_DEG_PER_SEC on top of that, smoothed by
  // SPIN_LERP so it eases in on a flick and back out again once the
  // mouse slows — the same lerp-toward-a-target pattern already used for
  // position and hover-scale above, just applied to angular speed.
  const BASE_DEG_PER_SEC = 45;
  const SPEED_TO_BOOST = 0.15; // extra deg/sec of spin per px/sec of mouse speed
  const MAX_BOOST_DEG_PER_SEC = 650;
  const SPIN_LERP = 0.35;
  // At 18px, while ALSO chasing a fast-moving cursor, a pure rotation-
  // speed difference isn't perceivable on its own (confirmed: isolated
  // and enlarged, 45deg/sec vs 650deg/sec is obviously different; on
  // the real small, moving glyph it wasn't). Pairing the spin-up with a
  // size pulse — reusing angularSpeed, already smoothed by SPIN_LERP
  // above, as the single source of truth for "how sped up right now" —
  // makes the reaction to speed unmistakable at actual cursor size.
  const SPEED_SCALE_BOOST = 0.6; // extra scale at max angular boost

  // Click burst: adds straight into the SAME per-frame angular-speed
  // system as the mouse-flick boost above, instead of a separately
  // `animation`-driven layer with its own fixed duration — that older
  // approach (a CSS keyframe on a separate wrapper div) had a hard stop
  // the instant the animation ended, which read as an abrupt cut rather
  // than settling into the constant spin. clickBoost instead lerps
  // toward 0 every frame, same as everything else here, so it has no
  // "end" to be abrupt about — it just asymptotically fades into
  // whatever angularSpeed already is.
  const CLICK_BOOST_DEG_PER_SEC = 3600; // instantaneous spike per click
  const CLICK_BOOST_LERP = 0.08; // lower = longer tail before it's imperceptible

  let mouseX = -100;
  let mouseY = -100;
  let curX = -100;
  let curY = -100;
  let started = false;
  let targetScale = 1;
  let curScale = 1;
  let prevMouseX = mouseX;
  let prevMouseY = mouseY;
  let angularSpeed = BASE_DEG_PER_SEC;
  let clickBoost = 0;
  let rotationDeg = 0;
  let lastFrameTime = null;
  // Per explicit request: the spin should come to a smooth stop while
  // hovering a clickable element, then smoothly pick back up once the
  // pointer leaves it — reusing the SAME per-frame lerp (SPIN_LERP,
  // below) already used for flick-boost/decay, just toward a target of
  // 0 instead of the mouse-speed-derived one, rather than a separate
  // instant on/off. isHoveringClickable is deliberately its own flag
  // (not derived from targetScale === HOVER_SCALE) so it stays correct
  // even if these 2 concerns are tuned independently later.
  let isHoveringClickable = false;

  const updateHoverState = (x, y) => {
    isHoveringClickable = isClickablePoint(x, y);
    targetScale = isHoveringClickable ? HOVER_SCALE : 1;
  };

  window.addEventListener(
    "mousemove",
    (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      if (!started) {
        curX = mouseX;
        curY = mouseY;
        started = true;
      }
      updateHoverState(e.clientX, e.clientY);
    },
    { passive: true }
  );

  // Per explicit follow-up: hovering a clickable element, then scrolling
  // WITHOUT moving the mouse, left the companion stuck in its hover
  // state — the page moves under a stationary cursor, so the real
  // element at that same (mouseX, mouseY) screen point can change (or
  // stop being clickable) without a single mousemove event ever firing
  // to notice. Scroll itself doesn't move the pointer, so mouseX/mouseY
  // stay exactly what the last real mousemove left them at — re-running
  // the same elementFromPoint check against that same, still-accurate
  // screen position is what needs to happen here, not a position update.
  // Unthrottled (no rAF/ticking gate), matching this file's own
  // revealFillersIfInView() precedent for a per-scroll check this cheap
  // (a single elementFromPoint + closest call).
  window.addEventListener(
    "scroll",
    () => {
      if (!started) return;
      updateHoverState(mouseX, mouseY);
    },
    { passive: true }
  );

  // Additive (not reset) — a rapid double-click stacks a second spike on
  // top of whatever's left of the first instead of restarting it, so
  // repeat clicks feel like they're compounding rather than each one
  // clipping the last.
  window.addEventListener(
    "click",
    () => {
      clickBoost += CLICK_BOOST_DEG_PER_SEC;
    },
    { passive: true }
  );

  function raf(time) {
    if (lastFrameTime === null) lastFrameTime = time;
    const dt = (time - lastFrameTime) / 1000;
    lastFrameTime = time;

    const mouseSpeed = dt > 0 ? Math.hypot(mouseX - prevMouseX, mouseY - prevMouseY) / dt : 0;
    prevMouseX = mouseX;
    prevMouseY = mouseY;
    // 0 while hovering a clickable element — same lerp below eases the
    // spin down to a stop instead of cutting it off, and eases it back
    // up again the instant isHoveringClickable clears (see that flag's
    // own comment above).
    const targetAngularSpeed = isHoveringClickable
      ? 0
      : BASE_DEG_PER_SEC + Math.min(mouseSpeed * SPEED_TO_BOOST, MAX_BOOST_DEG_PER_SEC);
    angularSpeed += (targetAngularSpeed - angularSpeed) * SPIN_LERP;
    clickBoost += (0 - clickBoost) * CLICK_BOOST_LERP;
    rotationDeg = (rotationDeg + (angularSpeed + clickBoost) * dt) % 360;
    // Clamped to 0 at the low end — without this, angularSpeed dipping
    // below BASE_DEG_PER_SEC while hovering/stopping would make this
    // negative, silently SHRINKING the glyph via speedScale at exactly
    // the moment HOVER_SCALE (above, on the wrap) is trying to enlarge
    // it. This was never reachable before hovering could drive
    // angularSpeed below BASE_DEG_PER_SEC at all, so the original
    // formula never needed the clamp.
    const speedScale = 1 + (Math.max(0, angularSpeed - BASE_DEG_PER_SEC) / MAX_BOOST_DEG_PER_SEC) * SPEED_SCALE_BOOST;
    curX += (mouseX - curX) * LERP;
    curY += (mouseY - curY) * LERP;
    curScale += (targetScale - curScale) * SCALE_LERP;
    // Hover scale lives on the GLYPH (inside the boil filter), not on the
    // wrap (which carries the filter). Scaling the wrap stretched the
    // already-drawn 18px wobble up like a zoomed-in small image, which
    // read as blurry on hover, per explicit report. Here the asterisk is
    // drawn at its real enlarged size first, then wobbled, and
    // setScale() grows the wobble to match so it stays proportional.
    const totalScale = speedScale * curScale;
    glyph.style.transform = `rotate(${rotationDeg}deg) scale(${totalScale * CURSOR_GLYPH_BASE_SCALE})`;
    cursorBoil.setScale?.(totalScale);
    wrap.style.transform = `translate(${curX + OFFSET_X}px, ${curY + OFFSET_Y}px) translate(-50%, -50%)`;
    requestAnimationFrame(raf);
  }
  requestAnimationFrame(raf);
}

// Roles grid (Interviewer/Columnist/Editor/Designer) reveals its
// description on :hover in CSS — no help at all on a device with no
// real hover. Gated to hover-incapable devices only (same feature
// query initCustomCursor() uses, just negated): on a real mouse, hover
// already does this, and layering a click toggle on top there too
// would let a tap-then-move-away leave a tile stuck open. Listens on
// the whole tile, not just .square__role-tap-btn (that's purely a
// visual "tap me" affordance, styled in style.css) — a bigger touch
// target than a 32px diamond, and any tap inside the tile (including
// the button itself) bubbles up to this one listener.
function initRoleTapReveal() {
  if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

  const tiles = document.querySelectorAll(".square--role-reveal");
  for (const tile of tiles) {
    tile.addEventListener("click", () => {
      tile.classList.toggle("is-tapped");
    });
  }
}

// Builds a plain, always-fully-visible stand-in for a slide, for the
// loop-continuity clones below — NOT a blind cloneNode(true). The real
// .featured-carousel__slide--first carries one-time reveal machinery (8
// mask tiles, mosaic-reveal classes on its scrim) that only ever gets
// wired up ONCE, on the ORIGINAL element, by initCarouselReveal(); a
// naive clone of it would carry the SAME masks/mosaic-reveal classes
// but with nothing driving them, so it'd sit permanently in whatever
// pre-reveal (masked-over, invisible scrim) state it happened to be
// cloned in — exactly wrong for something that needs to always look
// identical to the finished slide. Every OTHER real slide already has
// no reveal machinery at all (see the HTML comment above the carousel),
// so this just mirrors that same plain shape regardless of which slide
// it's standing in for. No title/edition/number here — those live on
// the one shared caption outside the track now (see initFeaturedCarousel()),
// carried forward via the source slide's own data-title/data-title-intro/
// data-edition/data-number attributes instead of a cloned element.
function buildCarouselLoopClone(sourceSlide) {
  const clone = document.createElement("div");
  clone.className = "featured-carousel__slide";
  clone.setAttribute("aria-hidden", "true");
  clone.dataset.title = sourceSlide.dataset.title ?? "";
  clone.dataset.titleIntro = sourceSlide.dataset.titleIntro ?? "";
  clone.dataset.edition = sourceSlide.dataset.edition ?? "";
  clone.dataset.number = sourceSlide.dataset.number ?? "";
  clone.dataset.articleUrl = sourceSlide.dataset.articleUrl ?? "#";
  if (sourceSlide.dataset.captionTone) clone.dataset.captionTone = sourceSlide.dataset.captionTone;
  if (sourceSlide.dataset.scrim) clone.dataset.scrim = sourceSlide.dataset.scrim;

  const photo = sourceSlide.querySelector(".featured-carousel__photo");
  const placeholder = sourceSlide.querySelector(".featured-carousel__photo-placeholder");
  if (photo) {
    const img = document.createElement("img");
    img.className = "featured-carousel__photo";
    // Keep the phone-size copy (srcset) instead of forcing the full-size
    // original on phones.
    if (photo.srcset) { img.srcset = photo.srcset; img.sizes = photo.sizes; }
    img.src = photo.src;
    img.alt = "";
    clone.appendChild(img);
  } else if (placeholder) {
    const div = document.createElement("div");
    div.className = "featured-carousel__photo-placeholder";
    div.setAttribute("aria-hidden", "true");
    clone.appendChild(div);
  }

  const scrim = document.createElement("div");
  scrim.className = "featured-carousel__scrim";
  scrim.setAttribute("aria-hidden", "true");
  clone.appendChild(scrim);

  const hoverTiles = document.createElement("div");
  hoverTiles.className = "featured-carousel__hover-tiles";
  for (let i = 0; i < 8; i++) {
    const tile = document.createElement("div");
    tile.className = "featured-carousel__hover-tile";
    tile.setAttribute("aria-hidden", "true");
    hoverTiles.appendChild(tile);
  }
  clone.appendChild(hoverTiles);

  return clone;
}

// Section 4's carousel: prev/next move .featured-carousel__track by one
// slide-width via transform. A truly infinite loop, not just wrapping
// the index — clicking "next" on the last real slide used to jump
// straight back to translateX(0), a visible reverse slide all the way
// across the track. Instead, a clone of the first slide is appended
// after the last (and a clone of the last is prepended before the
// first), so continuing past either end slides CONTINUOUSLY into that
// clone — visually identical to the real slide it's a copy of — and
// only once that motion finishes does it snap (transition:none, no
// visible jump) back to the real slide sitting in the same spot,
// closing the loop invisibly.
// Pale-illustration handling for the carousel: the caption/nav/indicators
// are tan-on-a-dark-scrim by default, which washes out over a very light
// image. Each slide's photo is sampled once (tiny canvas, same-origin so
// getImageData is allowed) over just the areas the UI actually sits on —
// the title block top-left, the 2 nav diamonds' strips, and the bottom
// strip (number + indicators) — and anything brighter than this on a
// 0-1 luminance scale flips that slide to brown UI + a light scrim.
// Measured against the current illustrations: 0.96 for Philosophy of
// Practice (brown), 0.2-0.6 for most others, and 0.70 for the mid-tone
// beige/pink How Upbringing and Physician Burnout images, which were
// preferred with the default tan text — so the cutoff sits at 0.8.
// A slide's data-caption-tone="light"/"dark" (from the article's
// carousel_caption_color field — see build_articles.py) skips
// detection entirely, for images the average gets wrong.
const CAROUSEL_LIGHT_THRESHOLD = 0.8;
let carouselToneCanvas = null;
function measureCarouselPhotoLuminance(photo) {
  const W = 64;
  const H = 32;
  if (!carouselToneCanvas) carouselToneCanvas = document.createElement("canvas");
  carouselToneCanvas.width = W;
  carouselToneCanvas.height = H;
  const ctx = carouselToneCanvas.getContext("2d", { willReadFrequently: true });
  // Same crop object-fit:cover shows on screen (centered), so the
  // sampled areas line up with what's actually behind the text.
  const iw = photo.naturalWidth;
  const ih = photo.naturalHeight;
  const boxRatio = photo.clientWidth && photo.clientHeight ? photo.clientWidth / photo.clientHeight : 2;
  let sw = iw;
  let sh = iw / boxRatio;
  if (sh > ih) {
    sh = ih;
    sw = ih * boxRatio;
  }
  ctx.drawImage(photo, (iw - sw) / 2, (ih - sh) / 2, sw, sh, 0, 0, W, H);
  const data = ctx.getImageData(0, 0, W, H).data;
  const regionLuminance = (x0, x1, y0, y1) => {
    let total = 0;
    let count = 0;
    for (let y = Math.floor(y0 * H); y < Math.ceil(y1 * H); y++) {
      for (let x = Math.floor(x0 * W); x < Math.ceil(x1 * W); x++) {
        const i = (y * W + x) * 4;
        total += (0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]) / 255;
        count++;
      }
    }
    return count ? total / count : 0;
  };
  const title = regionLuminance(0, 0.55, 0, 0.35);
  const rest =
    (regionLuminance(0, 0.12, 0.4, 0.6) + regionLuminance(0.88, 1, 0.4, 0.6) + regionLuminance(0.3, 1, 0.82, 1)) / 3;
  // Title weighted heavier — it's the most text, and the most important.
  return 0.6 * title + 0.4 * rest;
}
function detectCarouselSlideTone(slide, onDone) {
  const apply = (tone) => {
    slide.dataset.tone = tone;
    slide.classList.toggle("is-light", tone === "light");
    onDone();
  };
  const override = slide.dataset.captionTone;
  if (override === "light" || override === "dark") {
    apply(override);
    return;
  }
  const photo = slide.querySelector(".featured-carousel__photo");
  if (!photo) return;
  const measure = () => {
    let tone = "dark";
    try {
      tone = measureCarouselPhotoLuminance(photo) > CAROUSEL_LIGHT_THRESHOLD ? "light" : "dark";
    } catch (e) {
      // Unreadable image (e.g. a cross-origin src) — keep the default tan UI.
    }
    apply(tone);
  };
  if (photo.complete && photo.naturalWidth) measure();
  else photo.addEventListener("load", measure, { once: true });
}

function initFeaturedCarousel() {
  const track = document.querySelector(".featured-carousel__track");
  const prevBtn = document.querySelector(".featured-carousel__nav--prev");
  const nextBtn = document.querySelector(".featured-carousel__nav--next");
  if (!track || !prevBtn || !nextBtn) return;

  const carousel = document.querySelector(".featured-carousel");
  const captionTitle = document.querySelector(".featured-carousel__title");
  const captionTitleIntro = document.querySelector(".featured-carousel__title-intro");
  const captionTitleMain = document.querySelector(".featured-carousel__title-main");
  const captionEdition = document.querySelector(".featured-carousel__edition");
  const captionNumber = document.querySelector(".featured-carousel__number");

  const realSlides = Array.from(track.children);
  const realCount = realSlides.length;
  if (realCount < 2) return;

  track.appendChild(buildCarouselLoopClone(realSlides[0]));
  track.insertBefore(buildCarouselLoopClone(realSlides[realCount - 1]), track.firstChild);

  // CSS's own width:400%/flex:0 0 25% are sized for exactly 4 real
  // slides (a sane fallback if this script ever failed to run) — now
  // that there are 2 more (the clones), both need to match the ACTUAL
  // total instead.
  const totalSlides = realCount + 2;
  track.style.width = `${totalSlides * 100}%`;
  for (const slide of track.children) {
    slide.style.flex = `0 0 ${100 / totalSlides}%`;
  }

  // Index 1 (not 0) — the prepended clone occupies slot 0, so the real
  // first slide starts at slot 1.
  let index = 1;

  const render = (animate) => {
    track.style.transition = animate ? "" : "none";
    track.style.transform = `translateX(-${index * (100 / totalSlides)}%)`;
    if (!animate) {
      // Forces the browser to actually apply transition:none before the
      // NEXT render() call re-enables it — otherwise the snap itself
      // could get caught by the real transition and animate visibly,
      // exactly the reverse-slide this exists to avoid.
      track.getBoundingClientRect();
    }
  };
  render(false);

  // The shared caption (see the HTML comment above the carousel)
  // crossfades its own text to match whichever slide is now active —
  // completely decoupled from the track's transform transition, so it
  // fades in place instead of physically sliding past with the image.
  // 500ms, not some shorter value, to actually MATCH the real opacity
  // transition duration these elements get from .mosaic-reveal--slide in
  // style.css (they carry that class too, for the one-time scroll
  // reveal) — swapping text any earlier than the fade-out's own real
  // duration means it happens mid-fade, at partial opacity, which reads
  // as a jarring flash-swap rather than a clean crossfade.
  const CAPTION_FADE_MS = 500;
  // See detectCarouselSlideTone() above. Toggled from applyCaption, i.e.
  // at the midpoint of the caption crossfade while the text is invisible,
  // so the tan <-> brown swap never shows mid-fade.
  let activeSlide = null;
  const applyTone = () => {
    if (!carousel || !activeSlide) return;
    carousel.classList.toggle("is-light-slide", activeSlide.dataset.tone === "light");
    // "Carousel shadow: stronger" slides also get a glow behind the nav
    // diamonds (see .is-strong-scrim-slide in style.css).
    carousel.classList.toggle("is-strong-scrim-slide", activeSlide.dataset.scrim === "strong");
  };
  const applyCaption = (slide) => {
    activeSlide = slide;
    applyTone();
    if (captionTitle) {
      // Edition's own href (-> publications.html) is static and set once
      // in the HTML — only the title's target changes per-slide.
      captionTitle.href = slide.dataset.articleUrl || "#";
    }
    if (captionTitleIntro) {
      const intro = slide.dataset.titleIntro ?? "";
      captionTitleIntro.textContent = intro;
      // Hidden entirely (not left empty) for slides with no intro — the
      // still-placeholder ones today — so they read as a single headline
      // line instead of a blank line sitting above it.
      captionTitleIntro.style.display = intro ? "" : "none";
    }
    if (captionTitleMain) captionTitleMain.textContent = slide.dataset.title ?? "";
    if (captionEdition) captionEdition.textContent = slide.dataset.edition ?? "";
    if (captionNumber) captionNumber.textContent = slide.dataset.number ?? "";
  };
  applyCaption(track.children[index]);
  // The edition line's CSS `top` assumes a 2-line title. Titles that
  // fit on 1 line (or wrap to 3) would leave it floating too far below
  // (or overlapping), so pin it just under the title's real height
  // instead. A ResizeObserver catches every cause of a height change —
  // new slide text, viewport resize, webfont swap — and since text only
  // changes mid-crossfade, the jump happens while it's invisible.
  if (captionTitle && captionEdition && "ResizeObserver" in window) {
    const EDITION_GAP_PX = 10;
    const placeEdition = () => {
      captionEdition.style.top = `${captionTitle.offsetTop + captionTitle.offsetHeight + EDITION_GAP_PX}px`;
    };
    new ResizeObserver(placeEdition).observe(captionTitle);
    placeEdition();
  }
  for (const slide of track.children) {
    detectCarouselSlideTone(slide, () => {
      if (slide === activeSlide) applyTone();
    });
  }

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const crossfadeCaptionTo = (slide) => {
    if (!carousel || reduceMotion) {
      applyCaption(slide);
      return;
    }
    carousel.classList.add("is-caption-fading");
    window.setTimeout(() => {
      applyCaption(slide);
      carousel.classList.remove("is-caption-fading");
    }, CAPTION_FADE_MS);
  };

  // Clicking faster than the track's own 0.6s transform transition used
  // to let `index` overshoot its valid 0..totalSlides-1 range: retargeting
  // an in-flight CSS transition to a new value never fires transitionend
  // for the interrupted one, so the wraparound-snap logic below could go
  // multiple clicks without ever running. Once `index` overshot,
  // track.children[index] was undefined, which crashed crossfadeCaptionTo
  // mid-fade and left the caption permanently stuck at opacity:0 (see the
  // is-caption-fading rule) — the "goes blank" bug. Ignoring nav clicks
  // until the current transition actually settles keeps `index` always
  // valid, which fixes the caption bug at its root instead of just
  // guarding around a bad index.
  let isAnimating = false;

  // Bottom-center diamond indicators (see .featured-carousel__indicator
  // in style.css) — one per REAL slide, never per clone, built here
  // instead of hand-written in the HTML so the count can't drift out of
  // sync with the actual slide total. Clicking one jumps straight to
  // that slide: indicator i corresponds to track.children[i + 1], since
  // slot 0 is the prepended clone (see the `index` comment above).
  const indicatorsContainer = document.querySelector(".featured-carousel__indicators");
  const indicatorButtons = indicatorsContainer
    ? realSlides.map((_, i) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "featured-carousel__indicator";
        btn.setAttribute("role", "tab");
        btn.setAttribute("aria-label", `Go to slide ${i + 1}`);
        btn.addEventListener("click", () => goToSlide(i));
        indicatorsContainer.appendChild(btn);
        return btn;
      })
    : [];
  // `index` ranges over the clone-padded track (0..totalSlides-1); this
  // maps it back to which REAL slide (0-based) is actually showing,
  // wrapping the same way the transitionend snap below does — so the
  // active dot stays correct even mid-wraparound, when `index` is
  // briefly sitting in a clone slot (0 or totalSlides-1).
  const updateIndicators = () => {
    if (!indicatorButtons.length) return;
    const activeRealIndex = ((index - 1) % realCount + realCount) % realCount;
    indicatorButtons.forEach((btn, i) => {
      const isActive = i === activeRealIndex;
      btn.classList.toggle("is-active", isActive);
      btn.setAttribute("aria-selected", isActive ? "true" : "false");
    });
  };
  updateIndicators();

  const goToSlide = (i) => {
    const targetIndex = i + 1;
    if (isAnimating || targetIndex === index) return;
    isAnimating = true;
    index = targetIndex;
    render(true);
    crossfadeCaptionTo(track.children[index]);
    updateIndicators();
  };

  track.addEventListener("transitionend", (e) => {
    if (e.propertyName !== "transform") return;
    if (index === totalSlides - 1) {
      index = 1;
      render(false);
    } else if (index === 0) {
      index = realCount;
      render(false);
    }
    isAnimating = false;
  });

  prevBtn.addEventListener("click", () => {
    if (isAnimating) return;
    isAnimating = true;
    index -= 1;
    render(true);
    crossfadeCaptionTo(track.children[index]);
    updateIndicators();
  });
  nextBtn.addEventListener("click", () => {
    if (isAnimating) return;
    isAnimating = true;
    index += 1;
    render(true);
    crossfadeCaptionTo(track.children[index]);
    updateIndicators();
  });
}

// Same "overlay content arrives with its own tile" fix as
// initMosaicReveal() above (see revealWithTile()'s own comment for the
// full reasoning), applied to section 4's carousel. Masks are a 4-col x
// 2-row grid in DOM/source order, so index 0 is the top-left tile —
// directly under .featured-carousel__title/--edition (both top-left-
// anchored, see their own CSS) — and index 7 is the bottom-right tile,
// under .featured-carousel__number (bottom-right-anchored). The scrim
// darkens top-down (see its own CSS gradient), matching the top row, so
// it reveals alongside that same top-left tile. Nav buttons aren't tied
// to any tile position (persistent controls, not photo-relative) — kept
// grouped with title/edition since that's the trigger they always
// shared. Only wired up for .featured-carousel__slide--first: the other
// 3 slides have no masks/scrim to pair with (see the HTML comment above
// the carousel) since they're never scrolled into view, only clicked into.
function initCarouselReveal() {
  const slide = document.querySelector(".featured-carousel__slide--first");
  if (!slide) return;

  const masks = slide.querySelectorAll(".featured-carousel__mask");
  const scrim = slide.querySelector(".featured-carousel__scrim");
  // Title/edition/number now live outside any slide (see the HTML
  // comment above the carousel) — queried at the document level, not
  // scoped to `slide`, since they're no longer its descendants.
  const title = document.querySelector(".featured-carousel__title");
  const edition = document.querySelector(".featured-carousel__edition");
  const number = document.querySelector(".featured-carousel__number");
  const navButtons = document.querySelectorAll(".featured-carousel__nav");
  // Also a persistent, photo-position-agnostic control — same reasoning
  // as navButtons above, so it's grouped with them rather than either
  // tile.
  const indicators = document.querySelector(".featured-carousel__indicators");
  if (masks.length < 8 || !scrim) return;

  revealWithTile(masks[0], [scrim, title, edition, ...navButtons, indicators].filter(Boolean));
  revealWithTile(masks[7], [number].filter(Boolean));
}

// Browser-tab icon cycles through the same asterisks as the homepage
// splash (01-04) plus the real red logo asterisk, each shown for the
// same beat, on a continuous loop — a tiny echo of the splash. Works by
// swapping the <link rel="icon"> href on a timer (animated GIF favicons
// only play in Firefox). Chrome/Firefox/Edge honor the swaps; Safari
// mostly caches the first icon, so it just shows the static logo. Frames
// are the splash PNGs padded to squares (Favicon frame N.png) so the
// non-square asterisks don't get stretched. Skipped entirely for
// prefers-reduced-motion.
//
// 2026-12-26: the page HTML now lists ONLY the logo (favicon.ico +
// favicon-logo-192.png), so Google's search results show the logo, not
// the asterisk (it used to pick the asterisk). This function then turns
// the tab icon into the asterisk for real visitors: it drops the logo
// links and adds its own. Crawlers are skipped so they keep seeing the
// logo even when they run the page's scripts.
function initAnimatedFavicon() {
  if (/bot|crawl|spider|slurp|google|lighthouse/i.test(navigator.userAgent)) return;
  const logoLink = document.querySelector('link[rel="icon"][href*="favicon-logo-192.png"]');
  if (!logoLink) return;
  const base = logoLink.getAttribute("href").replace(/favicon-logo-192\.png$/, "");
  document.querySelectorAll('link[rel="icon"]').forEach((l) => l.remove());
  const link = document.createElement("link");
  link.rel = "icon";
  link.type = "image/png";
  link.href = base + "Favicon.png";
  document.head.appendChild(link);
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const frames = [
    { src: base + "Favicon frame 1.png", holdMs: 550 },
    { src: base + "Favicon frame 2.png", holdMs: 550 },
    { src: base + "Favicon frame 3.png", holdMs: 550 },
    { src: base + "Favicon frame 4.png", holdMs: 550 },
    { src: base + "Favicon.png", holdMs: 550 },
  ];
  // Preload so the first loop doesn't flash a blank icon.
  frames.forEach((f) => { new Image().src = f.src; });
  let i = frames.length - 1;
  const tick = () => {
    i = (i + 1) % frames.length;
    link.href = frames[i].src;
    setTimeout(tick, frames[i].holdMs);
  };
  setTimeout(tick, frames[i].holdMs);
}
