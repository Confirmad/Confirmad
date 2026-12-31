#!/usr/bin/env python3
"""
Static i18n build for the ConfirMad site.

Reads i18n/content/<lang>.json (one file per language) and
i18n/templates/<page>.html.tmpl (one template per translated page),
and writes the finished static HTML files into the repo root (English)
and /es/, /it/, /fr/ subfolders.

Run this from the repo root after editing any template or content
JSON, before committing:

    python3 i18n/build.py

This script has no dependencies beyond the Python standard library.
"""
import datetime
import hashlib
import html as htmllib
import json
import re
import subprocess
import sys
from pathlib import Path
from urllib.parse import quote

ROOT = Path(__file__).resolve().parent.parent
CONTENT_DIR = ROOT / "i18n" / "content"
TEMPLATES_DIR = ROOT / "i18n" / "templates"

# Pages that are NOT generated from a template (hand-maintained static HTML)
# but still need the confirmad-build meta tag kept in sync on every build,
# so a stale CDN/edge cache in front of any one of them is easy to spot:
# every page on the live site should report the same value. This is the
# short hash of the commit this build ran against (i.e. HEAD's parent once
# you commit the output) - good enough to prove "these pages were built
# together", which is all the check in README/Santiago's instructions needs.
STATIC_PAGES = [
    "sample-report.html",
    "es/sample-report.html",
    "it/sample-report.html",
    "fr/sample-report.html",
    "terminos.html",
    "privacidad.html",
    "aviso-legal.html",
    "cookies.html",
    "modelo-desistimiento.html",
    "gracias.html",
    "404.html",
]

BUILD_META_RE = re.compile(
    r'<meta name="confirmad-build" content="[^"]*">'
)

# Lets a hand-maintained static page (currently just gracias.html) embed the
# canonical plans object for every language, without being pulled into the
# per-language template/build loop. Keeps plan names/prices there sourced
# from the same i18n/content/<lang>.json files as everywhere else, instead
# of a hand-typed duplicate that can drift out of sync. The start/end
# comment markers (rather than matching the JSON blob itself) are what make
# this idempotent across rebuilds, the same way BUILD_META_RE is: every run
# replaces whatever is currently between them, not just a pristine [] on
# the first run, so a later price change still reaches this page.
ALL_PLANS_RE = re.compile(
    r"/\*ALL_PLANS_JSON_START\*/.*?/\*ALL_PLANS_JSON_END\*/", re.S
)


ORG_BLOCK_RE = re.compile(
    r'<script type="application/ld\+json">\s*\{\s*"@context": "https://schema.org",\s*"@type": "LocalBusiness".*?</script>',
    re.S,
)


ACCENT_PATH = ROOT / "i18n" / "accent.css"
CONFIG_TAG_RE = re.compile(r'<script src="/config\.js(?:\?v=[0-9a-f]+)?"></script>\n?')
EVENTS_TAG_RE = re.compile(r'<script src="/cm-events\.js(?:\?v=[0-9a-f]+)?" defer></script>\n?')
ACCENT_RE = re.compile(r'<style id="cm-accent">.*?</style>\n?', re.S)


def inject_accent(html):
    """Put the shared accent styles right before </head> (after the page's
    own <style>, so they win), replacing any earlier copy."""
    css = ACCENT_PATH.read_text(encoding="utf-8").strip()
    block = '<style id="cm-accent">\n' + css + "\n</style>\n"
    html = ACCENT_RE.sub("", html)
    # ?v=<hash of the file>: a change in config.js reaches visitors at once
    # instead of waiting for their browser cache to expire.
    ver = hashlib.md5((ROOT / "config.js").read_bytes()).hexdigest()[:8]
    html = CONFIG_TAG_RE.sub("", html)
    block = '<script src="/config.js?v=' + ver + '"></script>\n' + block
    ever = hashlib.md5((ROOT / "cm-events.js").read_bytes()).hexdigest()[:8]
    html = EVENTS_TAG_RE.sub("", html)
    block = block + '<script src="/cm-events.js?v=' + ever + '" defer></script>\n'
    return html.replace("</head>", block + "</head>", 1)


def get_build_id():
    try:
        out = subprocess.run(
            ["git", "rev-parse", "--short", "HEAD"],
            cwd=ROOT, capture_output=True, text=True, check=True,
        )
        return out.stdout.strip() or "unknown"
    except Exception:
        return "unknown"


def stamp_static_page(path, build_id, content=None):
    if not path.exists():
        return
    text = path.read_text(encoding="utf-8")
    tag = '<meta name="confirmad-build" content="{0}">'.format(build_id)
    if BUILD_META_RE.search(text):
        new_text = BUILD_META_RE.sub(tag, text, count=1)
    else:
        marker = '<meta name="viewport" content="width=device-width, initial-scale=1.0">'
        if marker not in text:
            marker = '<meta name="viewport" content="width=device-width, initial-scale=1">'
        if marker not in text:
            return
        new_text = text.replace(marker, marker + "\n" + tag, 1)

    if content and ALL_PLANS_RE.search(new_text):
        all_plans = {lang: data.get("plans") for lang, data in content.items()}
        replacement = (
            "/*ALL_PLANS_JSON_START*/"
            + json.dumps(all_plans, ensure_ascii=False)
            + "/*ALL_PLANS_JSON_END*/"
        )
        new_text = ALL_PLANS_RE.sub(lambda m: replacement, new_text, count=1)

    new_text = inject_accent(new_text)

    # Keep the LocalBusiness block on hand-maintained pages identical to
    # the one the templates get, so prices and profiles never drift.
    if content:
        rel = path.relative_to(ROOT).as_posix()
        lang = rel.split("/", 1)[0] if "/" in rel else "en"
        if lang in content:
            block = org_jsonld(content[lang])
            new_text = ORG_BLOCK_RE.sub(lambda m: block, new_text, count=1)

    if new_text != text:
        path.write_text(new_text, encoding="utf-8")
        print("Stamped {0}".format(path.relative_to(ROOT)))

LANGS = ["en", "es", "it", "fr"]
LANG_NAMES = {"en": "EN", "es": "ES", "it": "IT", "fr": "FR"}

PAGES = ["index", "comprobar-piso", "check", "solicitar", "empresas", "busqueda", "encuentra-piso", "verificar"]

PAGE_URLS = {
    "index": {
        "en": "https://confirmad.es/",
        "es": "https://confirmad.es/es/",
        "it": "https://confirmad.es/it/",
        "fr": "https://confirmad.es/fr/",
    },
    # Everything about checking a flat you have already found.
    "comprobar-piso": {
        "en": "https://confirmad.es/comprobar-piso.html",
        "es": "https://confirmad.es/es/comprobar-piso.html",
        "it": "https://confirmad.es/it/comprobar-piso.html",
        "fr": "https://confirmad.es/fr/comprobar-piso.html",
    },
    "check": {
        "en": "https://confirmad.es/check.html",
        "es": "https://confirmad.es/es/check.html",
        "it": "https://confirmad.es/it/check.html",
        "fr": "https://confirmad.es/fr/check.html",
    },
    "solicitar": {
        "en": "https://confirmad.es/solicitar.html",
        "es": "https://confirmad.es/es/solicitar.html",
        "it": "https://confirmad.es/it/solicitar.html",
        "fr": "https://confirmad.es/fr/solicitar.html",
    },
    "empresas": {
        "en": "https://confirmad.es/empresas.html",
        "es": "https://confirmad.es/es/empresas.html",
        "it": "https://confirmad.es/it/empresas.html",
        "fr": "https://confirmad.es/fr/empresas.html",
    },
    "busqueda": {
        "en": "https://confirmad.es/busqueda.html",
        "es": "https://confirmad.es/es/busqueda.html",
        "it": "https://confirmad.es/it/busqueda.html",
        "fr": "https://confirmad.es/fr/busqueda.html",
    },
    "encuentra-piso": {
        "en": "https://confirmad.es/encuentra-piso.html",
        "es": "https://confirmad.es/es/encuentra-piso.html",
        "it": "https://confirmad.es/it/encuentra-piso.html",
        "fr": "https://confirmad.es/fr/encuentra-piso.html",
    },
    # Online check for any flat in Spain: slug in each page's own language.
    "verificar": {
        "en": "https://confirmad.es/verify-a-rental-online.html",
        "es": "https://confirmad.es/es/verificar-piso-online.html",
        "it": "https://confirmad.es/it/verificare-appartamento-online.html",
        "fr": "https://confirmad.es/fr/verifier-logement-en-ligne.html",
    },
}

OUTPUT_PATHS = {
    ("index", "en"): "index.html",
    ("index", "es"): "es/index.html",
    ("index", "it"): "it/index.html",
    ("index", "fr"): "fr/index.html",
    ("comprobar-piso", "en"): "comprobar-piso.html",
    ("comprobar-piso", "es"): "es/comprobar-piso.html",
    ("comprobar-piso", "it"): "it/comprobar-piso.html",
    ("comprobar-piso", "fr"): "fr/comprobar-piso.html",
    ("check", "en"): "check.html",
    ("check", "es"): "es/check.html",
    ("check", "it"): "it/check.html",
    ("check", "fr"): "fr/check.html",
    ("solicitar", "en"): "solicitar.html",
    ("solicitar", "es"): "es/solicitar.html",
    ("solicitar", "it"): "it/solicitar.html",
    ("solicitar", "fr"): "fr/solicitar.html",
    ("empresas", "en"): "empresas.html",
    ("empresas", "es"): "es/empresas.html",
    ("empresas", "it"): "it/empresas.html",
    ("empresas", "fr"): "fr/empresas.html",
    ("busqueda", "en"): "busqueda.html",
    ("busqueda", "es"): "es/busqueda.html",
    ("busqueda", "it"): "it/busqueda.html",
    ("busqueda", "fr"): "fr/busqueda.html",
    ("encuentra-piso", "en"): "encuentra-piso.html",
    ("encuentra-piso", "es"): "es/encuentra-piso.html",
    ("encuentra-piso", "it"): "it/encuentra-piso.html",
    ("encuentra-piso", "fr"): "fr/encuentra-piso.html",
    ("verificar", "en"): "verify-a-rental-online.html",
    ("verificar", "es"): "es/verificar-piso-online.html",
    ("verificar", "it"): "it/verificare-appartamento-online.html",
    ("verificar", "fr"): "fr/verifier-logement-en-ligne.html",
}

PLACEHOLDER_RE = re.compile(r"\[\[([\w.\-]+)\]\]")

SITE = "https://confirmad.es"
GUIDES_SRC = ROOT / "i18n" / "guides"
LASTMOD_PATH = ROOT / "i18n" / "lastmod.json"
SITEMAP_PATH = ROOT / "sitemap.xml"

# Where each language's guides live. English stays at the root like the
# rest of the site; each guide also gets a slug in its own language.
GUIDES_DIRS = {"en": "guides", "es": "es/guias", "it": "it/guide", "fr": "fr/guides"}

# Translated pages that search engines should index (the rest are noindex
# checkout/thank-you pages). Used to build sitemap.xml.
INDEXABLE_PAGES = ["index", "comprobar-piso", "encuentra-piso", "verificar", "check", "empresas"]
# Hand-maintained pages that are indexable but exist in English only.
INDEXABLE_STATIC = {
    "sample-report.html": SITE + "/sample-report.html",
    "es/sample-report.html": SITE + "/es/sample-report.html",
    "it/sample-report.html": SITE + "/it/sample-report.html",
    "fr/sample-report.html": SITE + "/fr/sample-report.html",
}

HEAD_ICONS = (
    '<link rel="icon" href="/favicon.ico" sizes="48x48">\n'
    '<link rel="icon" href="/favicon.svg" type="image/svg+xml">\n'
    '<link rel="icon" href="/icon-192.png" type="image/png" sizes="192x192">\n'
    '<link rel="apple-touch-icon" href="/apple-touch-icon.png">'
)

# Fonts are self-hosted (variable WOFF2, Latin subset) instead of loaded
# from Google Fonts: one fewer third-party connection before first paint,
# and visitors' IP addresses are not sent to Google.
_LATIN_RANGE = ("U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,"
                "U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,"
                "U+2212,U+2215,U+FEFF,U+FFFD")
HEAD_FONTS = (
    '<link rel="preload" href="/fonts/figtree-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>\n'
    "<style>\n"
    "@font-face{font-family:'Figtree';font-style:normal;font-display:swap;font-weight:300 900;"
    "src:url(/fonts/figtree-latin-wght-normal.woff2) format('woff2');unicode-range:" + _LATIN_RANGE + "}\n"
    "@font-face{font-family:'JetBrains Mono';font-style:normal;font-display:swap;font-weight:100 800;"
    "src:url(/fonts/jetbrains-mono-latin-wght-normal.woff2) format('woff2');unicode-range:" + _LATIN_RANGE + "}\n"
    "</style>"
)

BUSINESS_ID = SITE + "/#business"

# The date shown under the home pricing ("prices updated on ...") and used
# as the offers' validity anchor. Bump it whenever a price or condition changes.
PRICES_UPDATED = "2026-12-31"

# Public profiles that are the same entity as ConfirMad (schema.org sameAs).
SAME_AS = [
    "https://www.instagram.com/confirmad.es/",
    "https://www.tiktok.com/@confirmad.es",
    "https://www.youtube.com/@Confirmad",
    "https://share.google/iVWYb3LArSc0N4lJ0",
]

# (key, price, area, name source, description source). Prices must match
# what the pages show; the visit uses the launch price while it is on.
_SPAIN = {"@type": "Country", "name": "España"}
_MADRID = {"@type": "City", "name": "Madrid"}
OFFERS = [
    ("online", "21", _SPAIN, ("plans", "online"), ("meta", "jsonld_offer_online")),
    ("visit", "59.99", _MADRID, ("plans", "visit"), ("meta", "jsonld_offer_visit")),
    ("sprint", "149", _MADRID, ("plans", "sprint"), ("meta", "jsonld_offer_sprint")),
]


def _offer(spec, plans, meta):
    key, price, area, name_src, desc_src = spec
    name = plans.get(name_src[1], {}).get("name", "")
    service = {"@type": "Service", "name": name, "areaServed": area,
               "provider": {"@id": BUSINESS_ID}}
    if desc_src:
        service["description"] = meta.get(desc_src[1], "")
    return {"@type": "Offer", "price": price, "priceCurrency": "EUR",
            "url": SITE + ("/encuentra-piso.html" if key == "sprint" else "/comprobar-piso.html"),
            "itemOffered": service}


def org_jsonld(lang_data):
    """The one LocalBusiness entity every page describes, with a stable @id."""
    meta = lang_data.get("meta", {})
    plans = lang_data.get("plans", {})
    data = {
        "@context": "https://schema.org",
        "@type": "LocalBusiness",
        "@id": BUSINESS_ID,
        "name": "ConfirMad",
        "url": SITE + "/",
        "logo": SITE + "/confirmad-logo-horizontal.png",
        "image": SITE + "/og-image.png",
        "description": meta.get("jsonld_description", ""),
        "email": "contacto@confirmad.es",
        "telephone": "+34698994764",
        "address": {"@type": "PostalAddress", "addressLocality": "Madrid", "addressCountry": "ES"},
        "areaServed": [
            {"@type": "City", "name": "Madrid"},
            {"@type": "Country", "name": "España"},
        ],
        "knowsLanguage": ["es", "en", "it", "fr"],
        "priceRange": "€21–€169",
        "founder": {
            "@type": "Person",
            "name": "Santiago Antonio Platas Rengel",
            "jobTitle": "Founder",
            "image": SITE + "/confirmad-founder-santiago.jpg",
            "sameAs": ["https://www.linkedin.com/in/santiagoplatas/"],
        },
        "sameAs": SAME_AS,
        "makesOffer": [_offer(p, plans, meta) for p in OFFERS],
    }
    return ('<script type="application/ld+json">\n'
            + json.dumps(data, ensure_ascii=False, indent=1) + "\n</script>")


REVIEWS_PATH = ROOT / "i18n" / "reviews.json"
CONFIG_JS_PATH = ROOT / "config.js"


def read_sprint_config():
    """Early-bird places from /config.js, so the HTML ships with the right
    numbers even before the page's own script runs."""
    text = CONFIG_JS_PATH.read_text(encoding="utf-8") if CONFIG_JS_PATH.exists() else ""

    def num(name, default):
        m = re.search(name + r"\s*:\s*(\d+)", text)
        return int(m.group(1)) if m else default
    return {"left": num("sprintPlazasLibres", 10), "total": num("sprintPlazasTotales", 10)}


SPRINT_CFG = read_sprint_config()


def reviews_section(lang, lang_data):
    """Google reviews block for the home page. Always rendered hidden; the
    page shows it only when /config.js has showReviews: true and there are
    at least 3 reviews. Texts are copied word for word, never edited."""
    try:
        data = json.loads(REVIEWS_PATH.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        data = {}
    ui = lang_data.get("reviews", {})
    cards = []
    for item in data.get("items", []):
        stars = max(0, min(5, int(item.get("stars", 5))))
        date_txt = human_date(item["date"], lang) if item.get("date") else ""
        cards.append(
            '        <figure class="review-card">'
            '<div class="review-stars" role="img" aria-label="{label}">{full}{empty}</div>'
            '<blockquote>{text}</blockquote>'
            '<figcaption>{name}{sep}{date}</figcaption></figure>'.format(
                label=htmllib.escape(ui.get("stars_label", "{n}/5").replace("{n}", str(stars))),
                full="★" * stars, empty="☆" * (5 - stars),
                text=htmllib.escape(item.get("text", "")),
                name=htmllib.escape(item.get("name", "")),
                sep=" · " if date_txt else "", date=htmllib.escape(date_txt)))
    link = ""
    if data.get("google_url"):
        link = ' <a href="{0}" target="_blank" rel="noopener">{1}</a>'.format(
            htmllib.escape(data["google_url"]), htmllib.escape(ui.get("link", "")))
    return (
        '  <section id="reviews" class="reviews-section" hidden>\n'
        '    <div class="wrap">\n'
        '      <div class="section-head"><h2>{h2}</h2></div>\n'
        '      <div class="reviews-grid">\n{cards}\n      </div>\n'
        '      <p class="reviews-note">{note}{link}</p>\n'
        '    </div>\n'
        '  </section>'
    ).format(h2=htmllib.escape(ui.get("h2", "")), cards="\n".join(cards),
             note=htmllib.escape(ui.get("note", "")), link=link)


TAG_RE = re.compile(r"<[^>]+>")


def plain_text(fragment):
    text = TAG_RE.sub(" ", fragment)
    text = htmllib.unescape(text)
    return re.sub(r"\s+", " ", text).strip()


FAQ_ITEM_RE = re.compile(
    r"<details[^>]*>\s*<summary[^>]*>(.*?)</summary>(.*?)</details>", re.S
)


def sprint_fieldset(lang_data):
    """Sprint sign-up questions for solicitar.html (shown only for
    ?plan=sprint). Built here because the options are lists."""
    t = get_path(lang_data, "request.sprint") or {}
    esc = htmllib.escape

    def text(fid, label, ph="", req=False, kind="text", extra=""):
        return ('<div class="field"><label for="{0}">{1}</label>'
                '<input id="{0}" type="{2}" placeholder="{3}"{4}{5}></div>').format(
            fid, esc(t[label]), kind, esc(t.get(ph, "")) if ph else "",
            ' data-sprint-required' if req else "", extra)

    def area(fid, label, ph):
        return ('<div class="field"><label for="{0}">{1}</label>'
                '<textarea id="{0}" placeholder="{2}"></textarea></div>').format(fid, esc(t[label]), esc(t[ph]))

    def select(fid, label, opts, req=False):
        o = '<option value="">{0}</option>'.format(esc(t["choose"])) + "".join(
            '<option value="{0}">{0}</option>'.format(esc(x)) for x in t[opts])
        return ('<div class="field"><label for="{0}">{1}</label>'
                '<select id="{0}"{3}>{2}</select></div>').format(
            fid, esc(t[label]), o, ' data-sprint-required' if req else "")

    def checks(name, label, opts):
        boxes = "".join(
            '<label class="check"><input type="checkbox" name="{0}" value="{1}"><span>{1}</span></label>'.format(name, esc(x))
            for x in t[opts])
        return '<div class="field"><span class="field-label">{0}</span><div class="check-grid">{1}</div></div>'.format(esc(t[label]), boxes)

    def group(title, inner):
        return '<fieldset class="sprint-group"><legend>{0}</legend>{1}</fieldset>'.format(esc(t[title]), inner)

    row = lambda *xs: '<div class="field-row">' + "".join(xs) + "</div>"
    parts = [
        text("sZone", "zone_label", "zone_ph", True),
        row(text("sBudget", "budget_label", "budget_ph", True, "number", ' min="0" inputmode="numeric"'),
            text("sMoveIn", "move_in_label", "", True, "date")),
        '<div class="consent-field"><label><input type="checkbox" id="sAuthContact" data-sprint-required>'
        '<span>{0}</span></label></div>'.format(esc(t["auth_contact"])),
    ]
    return '<div id="sprintFields" hidden>\n' + "\n".join(parts) + "\n</div>"


# Early-bird text is shown or hidden in the browser from /config.js, so it is
# kept out of machine-readable data that would go stale when it ends.
EB_ONLY_RE = re.compile(r'<span class="eb-only">.*?</span><!--/eb-->', re.S)


def faq_jsonld_from_html(page_html):
    """FAQPage markup built from the visible FAQ, so the two never drift."""
    blocks = re.findall(r'<div class="faq-list">(.*?)</div>\s*</div>\s*</section>', page_html, re.S)
    if not blocks:
        blocks = re.findall(r'<section class="guide-faq"[^>]*>(.*?)</section>', page_html, re.S)
    items = []
    for block in blocks:
        block = EB_ONLY_RE.sub("", block)
        for q, a in FAQ_ITEM_RE.findall(block):
            q_text = plain_text(re.sub(r'<span class="ind"></span>', "", q))
            a_text = plain_text(a)
            if q_text and a_text:
                items.append({"@type": "Question", "name": q_text,
                              "acceptedAnswer": {"@type": "Answer", "text": a_text}})
    if not items:
        return ""
    data = {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": items}
    return ('<script type="application/ld+json">\n'
            + json.dumps(data, ensure_ascii=False, indent=1) + "\n</script>")


MONTHS = {
    "es": ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto",
           "septiembre", "octubre", "noviembre", "diciembre"],
    "en": ["January", "February", "March", "April", "May", "June", "July", "August",
           "September", "October", "November", "December"],
    "it": ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio", "agosto",
           "settembre", "ottobre", "novembre", "dicembre"],
    "fr": ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août",
           "septembre", "octobre", "novembre", "décembre"],
}


def human_date(iso, lang):
    d = datetime.date.fromisoformat(iso)
    month = MONTHS[lang][d.month - 1]
    if lang == "en":
        return "{0} {1}, {2}".format(month, d.day, d.year)
    if lang == "es":
        return "{0} de {1} de {2}".format(d.day, month, d.year)
    return "{0} {1} {2}".format(d.day, month, d.year)


def slugify(text):
    import unicodedata
    text = unicodedata.normalize("NFKD", plain_text(text)).encode("ascii", "ignore").decode()
    text = re.sub(r"[^a-zA-Z0-9]+", "-", text).strip("-").lower()
    return text[:60].strip("-") or "section"


def get_path(data, dotted_path):
    node = data
    for part in dotted_path.split("."):
        if not isinstance(node, dict) or part not in node:
            return None
        node = node[part]
    return node


def hreflang_block_for(urls):
    lines = []
    for lang in LANGS:
        if lang in urls:
            lines.append(
                '<link rel="alternate" hreflang="{0}" href="{1}">'.format(lang, urls[lang])
            )
    default = urls.get("en") or next(iter(urls.values()))
    lines.append(
        '<link rel="alternate" hreflang="x-default" href="{0}">'.format(default)
    )
    return "\n".join(lines)


def lang_selector_for(urls, current_lang, fallbacks=None):
    parts = []
    for lang in LANGS:
        href = urls.get(lang) or (fallbacks or {}).get(lang)
        if not href:
            continue
        cls = ' class="lang-current"' if lang == current_lang else ""
        parts.append('<a href="{0}"{1}>{2}</a>'.format(href, cls, LANG_NAMES[lang]))
    return '<div class="lang-switch">' + " · ".join(parts) + "</div>"


def hreflang_block(page):
    return hreflang_block_for(PAGE_URLS[page])


def lang_selector(page, current_lang):
    return lang_selector_for(PAGE_URLS[page], current_lang)


def nav_items(page, lang, lang_data):
    """The site menu, the same on every page: the two services, then guides.
    The language links repeat inside it for the phone menu."""
    nav = lang_data["nav"]
    prefix = "" if lang == "en" else "/" + lang
    items = []
    for key, label in (("comprobar-piso", nav["svc_check"]), ("encuentra-piso", nav["svc_find"])):
        cur = ' aria-current="page"' if page == key else ""
        items.append('<li><a class="nav-svc" href="{0}/{1}.html"{2}>{3}</a></li>'.format(prefix, key, cur, label))
    items.append('<li><a href="/{0}/">{1}</a></li>'.format(GUIDES_DIRS[lang], nav["guides"]))
    return "\n      ".join(items)


def render(page, lang, template_text, lang_data, build_id, urls=None, extra=None):
    urls = urls or PAGE_URLS[page]
    special = {
        "HTML_LANG": lang,
        "LANG_PREFIX": "" if lang == "en" else "/" + lang,
        "BUILD_META": build_id,
        "CANONICAL_URL": urls[lang],
        "OG_URL": urls[lang],
        "HREFLANG_LINKS": hreflang_block_for(urls),
        "LANG_SELECTOR": lang_selector_for(urls, lang),
        "HEAD_ICONS": HEAD_ICONS,
        "HEAD_FONTS": HEAD_FONTS,
        "ORG_JSONLD": org_jsonld(lang_data),
        "PRICES_UPDATED": PRICES_UPDATED,
        "GUIDES_URL": "/" + GUIDES_DIRS[lang] + "/",
        "HOME_URL": "/" if lang == "en" else "/" + lang + "/",
        "OG_IMAGE": "{0}/og-image-{1}.png".format(SITE, lang),
        "REVIEWS_SECTION": reviews_section(lang, lang_data),
        "JSON_I18N_FORM": json.dumps(
            {
                "sending": get_path(lang_data, "request.sending"),
                "submit": get_path(lang_data, "request.submit"),
            },
            ensure_ascii=False,
        ),
        "JSON_I18N_CHECKJS": json.dumps(
            get_path(lang_data, "check_js"), ensure_ascii=False
        ),
        "WA_FLOAT_TEXT": quote(get_path(lang_data, "whatsapp.float_message") or ""),
        "WA_EARLY_TEXT": quote(get_path(lang_data, "whatsapp.early_message") or ""),
        "WA_LEGAL_TEXT": quote(get_path(lang_data, "whatsapp.legal_message") or ""),
        "EMAIL_LEGAL_SUBJECT": quote(get_path(lang_data, "legal_banner.email_subject") or ""),
        "WA_SHARE_TEXT": quote(get_path(lang_data, "whatsapp.share_message") or ""),
        "EMAIL_SHARE_SUBJECT": quote(get_path(lang_data, "whatsapp.share_email_subject") or ""),
        "WA_BUSINESS_TEXT": quote(get_path(lang_data, "whatsapp.business_message") or ""),
        "WA_CUSTOM_PACK_TEXT": quote(get_path(lang_data, "whatsapp.custom_pack_message") or ""),
        "JSON_I18N_BUSINESS": json.dumps(
            {
                "sending": get_path(lang_data, "business.sending"),
                "submit": get_path(lang_data, "business.submit"),
                "success_strong": get_path(lang_data, "business.success_strong"),
                "success_rest": get_path(lang_data, "business.success_rest"),
                "error_strong": get_path(lang_data, "business.error_strong"),
                "error_rest_pre": get_path(lang_data, "business.error_rest_pre"),
                "error_rest_post": get_path(lang_data, "business.error_rest_post"),
            },
            ensure_ascii=False,
        ),
        "JSON_I18N_PLANS": json.dumps(
            get_path(lang_data, "plans"), ensure_ascii=False
        ),
        "JSON_I18N_REQUEST": json.dumps(
            {
                "submitting_button": get_path(lang_data, "request.submitting_button"),
                "submit_button": get_path(lang_data, "request.submit_button"),
                "error_prefix": get_path(lang_data, "request.error_prefix"),
                "error_fallback": get_path(lang_data, "request.error_fallback"),
                "reference_label": get_path(lang_data, "request.reference_label"),
                "pending_whatsapp_text": get_path(lang_data, "request.pending_whatsapp_text"),
                "sprint_whatsapp_text": get_path(lang_data, "request.sprint_whatsapp_text"),
                "sprint_title": get_path(lang_data, "request.sprint.title"),
                "sprint_step1": get_path(lang_data, "request.sprint.step1"),
                "addon_hint_total": get_path(lang_data, "request.addon_hint_total"),
                "sum_separate": get_path(lang_data, "request.sum_separate"),
                "sum_medla": get_path(lang_data, "request.sum_medla"),
                "back_check": path_of(PAGE_URLS["comprobar-piso"][lang]) + "#pricing",
                "back_sprint": path_of(PAGE_URLS["encuentra-piso"][lang]) + "#pricing",
                "sprint_guarantee": get_path(lang_data, "request.pre_refund"),
                "sprint_lede": get_path(lang_data, "request.sprint.lede"),
                "sprint_whatsapp_label": get_path(lang_data, "request.sprint.whatsapp_label"),
                "sprint_whatsapp_ph": get_path(lang_data, "request.sprint.whatsapp_ph"),
                "pre_price": get_path(lang_data, "request.pre_price"),
                "plan_desc": {
                    "online": get_path(lang_data, "meta.jsonld_offer_online"),
                    "visit": get_path(lang_data, "meta.jsonld_offer_visit"),
                    "sprint": get_path(lang_data, "meta.jsonld_offer_sprint"),
                },
                "sprint_old_price": get_path(lang_data, "plans.sprint.price"),
            },
            ensure_ascii=False,
        ),
        "STRIPE_LOCALE": lang,
        "SAMPLE_REPORT_URL": "/sample-report.html" if lang == "en" else "/{0}/sample-report.html".format(lang),
        "SPRINT_FIELDSET": sprint_fieldset(lang_data),
        "SPRINT_LEFT": str(SPRINT_CFG["left"]),
        "SPRINT_TOTAL": str(SPRINT_CFG["total"]),
        "WA_SPRINT_TEXT": quote(get_path(lang_data, "whatsapp.sprint_message") or ""),
        "WA_SPRINT_START_TEXT": quote(get_path(lang_data, "whatsapp.sprint_start") or ""),
        "NAV_ITEMS": nav_items(page, lang, lang_data),
        "CHECK_URL": path_of(PAGE_URLS["comprobar-piso"][lang]),
        "FIND_URL": path_of(PAGE_URLS["encuentra-piso"][lang]),
        "WA_SPRINT_Q_TEXT": quote(get_path(lang_data, "whatsapp.sprint_question") or ""),
        "CONFI_FLOAT": '<confi-mascota modo="acompanante" lado="izquierda" lang="{0}" saludo="{1}"></confi-mascota>\n<script src="/confi-loader.js" defer></script>'.format(get_path(lang_data, "confi.lang"), htmllib.escape(get_path(lang_data, "confi.saludo_acompa"))),
        "JSON_CONFI_RECIBIDO": json.dumps(get_path(lang_data, "confi.recibido"), ensure_ascii=False),
        "CONFI_INLINE": '<confi-mascota modo="inline" scroll="no" lang="{0}" saludo="{1}"></confi-mascota>'.format(get_path(lang_data, "confi.lang"), htmllib.escape(get_path(lang_data, "confi.saludo"))),
    }
    for gid, gpath in GUIDE_PATHS.get(lang, {}).items():
        special["guideurl." + gid] = gpath
    for pname, purls in PAGE_URLS.items():
        special["pageurl." + pname] = path_of(purls[lang])
    if extra:
        special.update(extra)

    missing = []

    def replace(m):
        key = m.group(1)
        if key in special:
            return special[key]
        value = get_path(lang_data, key)
        if value is None:
            missing.append(key)
            return m.group(0)
        return value

    out = PLACEHOLDER_RE.sub(replace, template_text)
    if "<!--FAQ_JSONLD-->" in out:
        out = out.replace("<!--FAQ_JSONLD-->", faq_jsonld_from_html(out), 1)
    # Early-bird state at build time, so the right price and places also show
    # with JavaScript off; /config.js corrects it at load if the value changed.
    if SPRINT_CFG["left"] > 0:
        out = re.sub(r'<html lang="([^"]*)">', r'<html lang="\1" class="sprint-eb">', out, count=1)
    out = out.replace("{sprint_left}", '<b data-sprint-left>{0}</b>'.format(SPRINT_CFG["left"]))
    out = out.replace("{sprint_total}", '<b data-sprint-total>{0}</b>'.format(SPRINT_CFG["total"]))
    out = inject_accent(out)
    if missing:
        raise SystemExit(
            "Missing content keys for page={0} lang={1}: {2}".format(
                page, lang, ", ".join(sorted(set(missing)))
            )
        )
    return out


# ---------------------------------------------------------------------------
# Guides: i18n/guides/<id>/meta.json + i18n/guides/<id>/<lang>.html
# ---------------------------------------------------------------------------
HUB_URLS = {lang: "{0}/{1}/".format(SITE, GUIDES_DIRS[lang]) for lang in LANGS}
# lang -> guide id -> site-relative URL, so any template can link a guide
# with [[guideurl.<id>]] (falls back to the guides hub if that language
# has no translation yet).
GUIDE_PATHS = {}
CTA_RE = re.compile(r"\{\{cta:(\w+)\}\}")
GUIDE_LINK_RE = re.compile(r"\{\{guide:([\w\-]+)\}\}")
H2_NO_ID_RE = re.compile(r"<h2(?![^>]*\bid=)([^>]*)>(.*?)</h2>", re.S)
H2_ID_RE = re.compile(r'<h2([^>]*)\bid="([^"]+)"([^>]*)>(.*?)</h2>', re.S)


def path_of(url):
    return url[len(SITE):] if url.startswith(SITE) else url


def load_guides():
    guides = []
    if not GUIDES_SRC.exists():
        return guides
    for d in sorted(GUIDES_SRC.iterdir()):
        meta_path = d / "meta.json"
        if not d.is_dir() or not meta_path.exists():
            continue
        meta = json.loads(meta_path.read_text(encoding="utf-8"))
        meta["id"] = d.name
        meta["bodies"] = {}
        for lang in LANGS:
            body = d / "{0}.html".format(lang)
            if body.exists() and lang in meta.get("langs", {}):
                meta["bodies"][lang] = body.read_text(encoding="utf-8")
        if meta["bodies"]:
            guides.append(meta)
    guides.sort(key=lambda g: g.get("order", 99))
    return guides


def guide_urls(guide):
    return {
        lang: "{0}/{1}/{2}.html".format(SITE, GUIDES_DIRS[lang], guide["langs"][lang]["slug"])
        for lang in LANGS if lang in guide["bodies"]
    }


def sub_placeholders(text, lang, lang_data, where):
    missing = []
    prefix = "" if lang == "en" else "/" + lang

    def rep(m):
        key = m.group(1)
        if key == "LANG_PREFIX":
            return prefix
        if key.startswith("pageurl.") and key[8:] in PAGE_URLS:
            return path_of(PAGE_URLS[key[8:]][lang])
        if key.startswith("guideurl.") and key[9:] in GUIDE_PATHS.get(lang, {}):
            return GUIDE_PATHS[lang][key[9:]]
        value = get_path(lang_data, key)
        if value is None:
            missing.append(key)
            return m.group(0)
        return value
    out = PLACEHOLDER_RE.sub(rep, text)
    if missing:
        raise SystemExit("Missing content keys in {0} ({1}): {2}".format(where, lang, ", ".join(sorted(set(missing)))))
    return out


def cta_box(kind, lang, lang_data):
    ui = lang_data["guides_ui"]
    prefix = "" if lang == "en" else "/" + lang
    hrefs = {
        "check": prefix + "/check.html",
        "online": prefix + "/solicitar.html?plan=online",
        "visit": prefix + "/solicitar.html?plan=visit",
        "pack": prefix + "/solicitar.html?plan=pack",
        "pilot": prefix + "/encuentra-piso.html",
    }
    if kind not in hrefs:
        raise SystemExit("Unknown CTA kind: " + kind)
    attrs = ' data-position="guide"'
    if kind in ("online", "visit", "pack"):
        attrs = ' data-plan="{0}" data-position="guide"'.format(kind)
    else:
        attrs = ' data-guide-cta="{0}"'.format(kind)
    return (
        '<aside class="guide-cta guide-cta-{k}">'
        '<div class="guide-cta-text"><p class="guide-cta-title">{t}</p><p>{x}</p></div>'
        '<a class="btn btn-primary" href="{h}"{a}>{b}</a></aside>'
    ).format(k=kind, t=ui["cta_" + kind + "_title"], x=ui["cta_" + kind + "_text"],
             h=hrefs[kind], a=attrs, b=ui["cta_" + kind + "_btn"])


def process_guide_body(guide, lang, lang_data, all_guides):
    body = guide["bodies"][lang]
    body = sub_placeholders(body, lang, lang_data, "guide " + guide["id"])
    by_id = {g["id"]: g for g in all_guides}

    def link(m):
        target = by_id.get(m.group(1))
        if target is None:
            raise SystemExit("Unknown guide link {0} in {1}".format(m.group(1), guide["id"]))
        urls = guide_urls(target)
        return path_of(urls.get(lang) or HUB_URLS[lang])
    body = GUIDE_LINK_RE.sub(link, body)
    body = CTA_RE.sub(lambda m: cta_box(m.group(1), lang, lang_data), body)

    used = set()

    def add_id(m):
        sid = slugify(m.group(2))
        base, n = sid, 2
        while sid in used:
            sid = "{0}-{1}".format(base, n)
            n += 1
        used.add(sid)
        return '<h2{0} id="{1}">{2}</h2>'.format(m.group(1), sid, m.group(2))
    body = H2_NO_ID_RE.sub(add_id, body)

    toc = []
    for pre, sid, post, inner in H2_ID_RE.findall(body):
        if "no-toc" in pre + post:
            continue
        toc.append('<li><a href="#{0}">{1}</a></li>'.format(sid, plain_text(inner)))
    return body, "\n".join(toc)


def guide_card(guide, lang, ui):
    info = guide["langs"][lang]
    url = path_of(guide_urls(guide)[lang])
    return (
        '<a class="guide-card" href="{u}"><span class="guide-card-kicker">{k}</span>'
        '<span class="guide-card-title">{t}</span><span class="guide-card-text">{c}</span>'
        '<span class="guide-card-more">{m}</span></a>'
    ).format(u=url, k=info.get("kicker", ui["kicker"]), t=info["title"], c=info["card"], m=ui["read_more"])


def render_guides(guides, content, build_id, written):
    tmpl = (TEMPLATES_DIR / "guide.html.tmpl").read_text(encoding="utf-8")
    hub_tmpl = (TEMPLATES_DIR / "guides-hub.html.tmpl").read_text(encoding="utf-8")
    for guide in guides:
        urls = guide_urls(guide)
        for lang in urls:
            lang_data = content[lang]
            ui = lang_data["guides_ui"]
            info = guide["langs"][lang]
            body, toc = process_guide_body(guide, lang, lang_data, guides)
            words = len(plain_text(body).split()) + len(plain_text(info["summary"]).split())
            minutes = max(1, int(round(words / 220.0)))
            related_ids = guide.get("related") or [g["id"] for g in guides if g["id"] != guide["id"]]
            related = [g for gid in related_ids for g in guides if g["id"] == gid and lang in g["bodies"]]
            related_html = "\n".join(guide_card(g, lang, ui) for g in related[:3])
            if related_html:
                related_html = (
                    '<section class="related">\n    <div class="wrap">\n      <h2>{0}</h2>\n'
                    '      <div class="guide-grid three">\n{1}\n      </div>\n    </div>\n  </section>'
                ).format(ui["related_label"], related_html)
            home = SITE + ("/" if lang == "en" else "/" + lang + "/")
            article = {
                "@context": "https://schema.org",
                "@graph": [
                    {
                        "@type": "Article",
                        "@id": urls[lang] + "#article",
                        "headline": info["title"],
                        "description": info["meta_description"],
                        "inLanguage": lang,
                        "datePublished": guide["published"],
                        "dateModified": guide["updated"],
                        "mainEntityOfPage": urls[lang],
                        "image": SITE + "/og-image.png",
                        "author": {"@type": "Organization", "name": ui["author_name"], "url": home},
                        "publisher": {"@id": BUSINESS_ID},
                    },
                    {
                        "@type": "BreadcrumbList",
                        "itemListElement": [
                            {"@type": "ListItem", "position": 1, "name": ui["crumb_home"], "item": home},
                            {"@type": "ListItem", "position": 2, "name": ui["crumb_guides"], "item": HUB_URLS[lang]},
                            {"@type": "ListItem", "position": 3, "name": info["title"]},
                        ],
                    },
                ],
            }
            extra = {
                "LANG_SELECTOR": lang_selector_for(urls, lang, HUB_URLS),
                "GUIDE_TITLE": info["title"],
                "GUIDE_META_TITLE": info["meta_title"],
                "GUIDE_META_DESCRIPTION": info["meta_description"],
                "GUIDE_KICKER": info.get("kicker", ui["kicker"]),
                "GUIDE_SUMMARY": info["summary"],
                "GUIDE_TOC": toc,
                "GUIDE_BODY": body,
                "GUIDE_UPDATED_ISO": guide["updated"],
                "GUIDE_UPDATED_HUMAN": human_date(guide["updated"], lang),
                "GUIDE_READ_MIN": str(minutes),
                "GUIDE_RELATED": related_html,
                "GUIDE_JSONLD": '<script type="application/ld+json">\n'
                                + json.dumps(article, ensure_ascii=False, indent=1) + "\n</script>",
            }
            out_text = render("guide", lang, tmpl, lang_data, build_id, urls=urls, extra=extra)
            out_path = ROOT / GUIDES_DIRS[lang] / (info["slug"] + ".html")
            out_path.parent.mkdir(parents=True, exist_ok=True)
            out_path.write_text(out_text, encoding="utf-8")
            written.append((urls[lang], urls, out_text))
            print("Wrote {0}".format(out_path.relative_to(ROOT)))

    for lang in LANGS:
        if lang not in content:
            continue
        lang_data = content[lang]
        ui = lang_data["guides_ui"]
        cards = "\n".join(guide_card(g, lang, ui) for g in guides if lang in g["bodies"])
        home = SITE + ("/" if lang == "en" else "/" + lang + "/")
        hub_ld = {
            "@context": "https://schema.org",
            "@graph": [
                {"@type": "CollectionPage", "@id": HUB_URLS[lang] + "#page", "name": ui["hub_title"],
                 "description": ui["hub_meta_description"], "inLanguage": lang, "url": HUB_URLS[lang],
                 "publisher": {"@id": BUSINESS_ID}},
                {"@type": "BreadcrumbList", "itemListElement": [
                    {"@type": "ListItem", "position": 1, "name": ui["crumb_home"], "item": home},
                    {"@type": "ListItem", "position": 2, "name": ui["crumb_guides"]}]},
            ],
        }
        extra = {
            "HUB_CARDS": cards,
            "HUB_TOOL_CTA": cta_box("check", lang, lang_data),
            "HUB_JSONLD": '<script type="application/ld+json">\n'
                          + json.dumps(hub_ld, ensure_ascii=False, indent=1) + "\n</script>",
        }
        out_text = render("guides-hub", lang, hub_tmpl, lang_data, build_id, urls=HUB_URLS, extra=extra)
        out_path = ROOT / GUIDES_DIRS[lang] / "index.html"
        out_path.parent.mkdir(parents=True, exist_ok=True)
        out_path.write_text(out_text, encoding="utf-8")
        written.append((HUB_URLS[lang], HUB_URLS, out_text))
        print("Wrote {0}".format(out_path.relative_to(ROOT)))


# ---------------------------------------------------------------------------
# Sitemap with real lastmod dates: a URL's date only moves when its HTML
# actually changes (ignoring the per-build stamp).
# ---------------------------------------------------------------------------
def content_hash(text):
    text = BUILD_META_RE.sub("", text)
    return hashlib.sha1(text.encode("utf-8")).hexdigest()


def write_sitemap(entries):
    today = datetime.date.today().isoformat()
    try:
        manifest = json.loads(LASTMOD_PATH.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        manifest = {}
    new_manifest = {}
    for url, _alts, text in entries:
        h = content_hash(text)
        rec = manifest.get(url)
        if rec and rec.get("hash") == h:
            new_manifest[url] = rec
        else:
            new_manifest[url] = {"hash": h, "date": today}
    LASTMOD_PATH.write_text(json.dumps(new_manifest, indent=1, sort_keys=True) + "\n", encoding="utf-8")

    lines = ['<?xml version="1.0" encoding="UTF-8"?>',
             '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" '
             'xmlns:xhtml="http://www.w3.org/1999/xhtml">']
    for url, alts, _text in entries:
        lines.append("  <url>")
        lines.append("    <loc>{0}</loc>".format(url))
        lines.append("    <lastmod>{0}</lastmod>".format(new_manifest[url]["date"]))
        if alts and len(alts) > 1:
            for lang in LANGS:
                if lang in alts:
                    lines.append('    <xhtml:link rel="alternate" hreflang="{0}" href="{1}"/>'.format(lang, alts[lang]))
            default = alts.get("en") or next(iter(alts.values()))
            lines.append('    <xhtml:link rel="alternate" hreflang="x-default" href="{0}"/>'.format(default))
        lines.append("  </url>")
    lines.append("</urlset>")
    SITEMAP_PATH.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print("Wrote sitemap.xml ({0} URLs)".format(len(entries)))


def main():
    build_id = get_build_id()
    print("Build id: {0}".format(build_id))

    content = {}
    for lang in LANGS:
        path = CONTENT_DIR / "{0}.json".format(lang)
        if not path.exists():
            print("Skipping {0}: no content file at {1}".format(lang, path))
            continue
        content[lang] = json.loads(path.read_text(encoding="utf-8"))

    guides = load_guides()
    for lang in LANGS:
        GUIDE_PATHS[lang] = {}
        for g in guides:
            urls = guide_urls(g)
            GUIDE_PATHS[lang][g["id"]] = path_of(urls.get(lang) or HUB_URLS[lang])

    written = []
    for page in PAGES:
        tmpl_path = TEMPLATES_DIR / "{0}.html.tmpl".format(page)
        template_text = tmpl_path.read_text(encoding="utf-8")
        for lang in LANGS:
            if lang not in content:
                continue
            out_text = render(page, lang, template_text, content[lang], build_id)
            out_path = ROOT / OUTPUT_PATHS[(page, lang)]
            out_path.parent.mkdir(parents=True, exist_ok=True)
            out_path.write_text(out_text, encoding="utf-8")
            print("Wrote {0}".format(out_path.relative_to(ROOT)))
            if page in INDEXABLE_PAGES:
                written.append((PAGE_URLS[page][lang], PAGE_URLS[page], out_text))

    guide_entries = []
    render_guides(guides, content, build_id, guide_entries)

    for rel in STATIC_PAGES:
        stamp_static_page(ROOT / rel, build_id, content=content)

    # Sitemap order: homes, the find-a-flat page, guides hub + guides, tools.
    by_url = {e[0]: e for e in written}
    ordered = []
    for page in ["index", "comprobar-piso", "encuentra-piso", "verificar"]:
        for lang in LANGS:
            ordered.append(by_url[PAGE_URLS[page][lang]])
    ordered.extend(guide_entries[-len(LANGS):])
    ordered.extend(guide_entries[:-len(LANGS)])
    for page in ["check", "empresas"]:
        for lang in LANGS:
            ordered.append(by_url[PAGE_URLS[page][lang]])
    for rel, url in INDEXABLE_STATIC.items():
        ordered.append((url, None, (ROOT / rel).read_text(encoding="utf-8")))
    write_sitemap(ordered)


if __name__ == "__main__":
    main()
