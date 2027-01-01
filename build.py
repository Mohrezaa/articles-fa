#!/usr/bin/env python3
"""سازنده‌ی سایت مقالات — بدون هیچ وابستگی خارجی.
مقاله‌ها در پوشه‌ی articles/ به صورت Markdown هستند؛
این اسکریپت صفحه‌ی اصلی، صفحه‌ی هر مقاله، sitemap و 404 را می‌سازد.
"""
import hashlib
import html
import os
import re
import sys

ROOT = os.path.dirname(os.path.abspath(__file__))
SITE_TITLE = "مقالات محمدرضا جلالی"
TAGLINE = "آموزش، هوش مصنوعی، برنامه‌ریزی و توسعه‌ی فردی"
AUTHOR = "سید محمدرضا جلالی خیرآبادی"
BASE_URL = "https://mohrezaa.github.io/articles-fa"

FA_DIGITS = str.maketrans("0123456789", "۰۱۲۳۴۵۶۷۸۹")


def fa_num(n):
    return str(n).translate(FA_DIGITS)


def parse_frontmatter(text):
    meta, body = {}, text
    if text.startswith("---"):
        end = text.find("\n---", 3)
        if end != -1:
            head = text[3:end]
            body = text[end + 4:].lstrip("\n")
            for line in head.splitlines():
                if ":" in line:
                    k, v = line.split(":", 1)
                    meta[k.strip()] = v.strip().strip('"').strip("'")
    meta["tags"] = [t.strip() for t in meta.get("tags", "").split(",") if t.strip()]
    meta["featured"] = meta.get("featured", "").lower() in ("true", "yes", "1")
    return meta, body


def inline(s):
    s = html.escape(s)
    s = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", s)
    s = re.sub(r"(?<!\*)\*([^*]+)\*(?!\*)", r"<em>\1</em>", s)
    s = re.sub(r"`([^`]+)`", r"<code>\1</code>", s)
    s = re.sub(r"\[([^\]]+)\]\(([^)]+)\)", r'<a href="\2">\1</a>', s)
    return s


def md_to_html(body):
    """تبدیل زیرمجموعه‌ی ساده‌ی Markdown به HTML + ساخت فهرست مطالب."""
    lines = body.splitlines()
    out, toc = [], []
    i, heading_no = 0, 0
    while i < len(lines):
        line = lines[i].rstrip()
        if not line.strip():
            i += 1
            continue
        if line.strip().startswith("<"):
            out.append(line.strip())
            i += 1
            continue
        img = re.match(r"^!\[([^\]]*)\]\(([^)]+)\)\s*$", line.strip())
        if img:
            alt, src = img.group(1).strip(), img.group(2).strip()
            out.append(
                f'<figure><img src="{html.escape(src)}" alt="{html.escape(alt)}" loading="lazy">'
                + (f"<figcaption>{inline(alt)}</figcaption>" if alt else "")
                + "</figure>"
            )
            i += 1
            continue
        if line.strip().startswith("|") and i + 1 < len(lines) and re.match(
            r"^\|[\s:|-]+\|$", lines[i + 1].strip()
        ):
            def cells(row):
                return [c.strip() for c in row.strip().strip("|").split("|")]
            head_cells = cells(line)
            i += 2
            rows = []
            while i < len(lines) and lines[i].strip().startswith("|"):
                rows.append(cells(lines[i]))
                i += 1
            thead = "".join(f"<th>{inline(c)}</th>" for c in head_cells)
            tbody = "".join(
                "<tr>" + "".join(f"<td>{inline(c)}</td>" for c in r) + "</tr>" for r in rows
            )
            out.append(f"<div class='table-wrap'><table><thead><tr>{thead}</tr></thead><tbody>{tbody}</tbody></table></div>")
            continue
        m = re.match(r"^(#{2,3})\s+(.*)$", line)
        if m:
            level, text = len(m.group(1)), m.group(2).strip()
            heading_no += 1
            hid = f"h{heading_no}"
            toc.append((level, hid, text))
            out.append(f'<h{level} id="{hid}">{inline(text)}</h{level}>')
            i += 1
            continue
        if line.strip() in ("---", "***"):
            out.append("<hr>")
            i += 1
            continue
        if line.lstrip().startswith(">"):
            quote = []
            while i < len(lines) and lines[i].lstrip().startswith(">"):
                quote.append(lines[i].lstrip()[1:].strip())
                i += 1
            inner = "<br>".join(inline(q) for q in quote if q)
            out.append(f"<blockquote>{inner}</blockquote>")
            continue
        if re.match(r"^\s*[-*]\s+", line):
            items = []
            while i < len(lines) and re.match(r"^\s*[-*]\s+", lines[i]):
                items.append(re.sub(r"^\s*[-*]\s+", "", lines[i]))
                i += 1
            out.append("<ul>" + "".join(f"<li>{inline(x)}</li>" for x in items) + "</ul>")
            continue
        if re.match(r"^\s*\d+[.)]\s+", line):
            items = []
            while i < len(lines) and re.match(r"^\s*\d+[.)]\s+", lines[i]):
                items.append(re.sub(r"^\s*\d+[.)]\s+", "", lines[i]))
                i += 1
            out.append("<ol>" + "".join(f"<li>{inline(x)}</li>" for x in items) + "</ol>")
            continue
        para = [line]
        i += 1
        while i < len(lines) and lines[i].strip() and not re.match(
            r"^(#{2,3}\s|>|[-*]\s|\d+[.)]\s|!\[|\|)", lines[i].strip()
        ):
            para.append(lines[i].rstrip())
            i += 1
        out.append(f"<p>{inline(' '.join(para))}</p>")
    return "\n".join(out), toc


COVER_PALETTES = [
    ("#0f766e", "#134e4a", "#f59e0b"),
    ("#6d28d9", "#312e81", "#38bdf8"),
    ("#b45309", "#7c2d12", "#fde68a"),
    ("#1d4ed8", "#172554", "#34d399"),
    ("#be123c", "#4c0519", "#fda4af"),
]


def cover_svg(slug):
    h = int(hashlib.md5(slug.encode()).hexdigest(), 16)
    c1, c2, accent = COVER_PALETTES[h % len(COVER_PALETTES)]
    circles = []
    for k in range(7):
        cx = (h >> (k * 5)) % 1100 + 50
        cy = (h >> (k * 3 + 2)) % 480 + 60
        r = 30 + (h >> k) % 110
        op = 0.08 + (k % 4) * 0.05
        circles.append(f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{accent}" opacity="{op:.2f}"/>')
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
<stop offset="0" stop-color="{c1}"/><stop offset="1" stop-color="{c2}"/></linearGradient></defs>
<rect width="1200" height="630" fill="url(#g)"/>
{''.join(circles)}
<path d="M0 520 Q 300 430 600 500 T 1200 470 V630 H0 Z" fill="#000" opacity="0.18"/>
<path d="M0 565 Q 350 490 700 545 T 1200 525 V630 H0 Z" fill="#fff" opacity="0.10"/>
</svg>
'''


ASSET_V = "20270102a"


def head(title, desc, url, og_image, prefix, rich=False, og_desc=None, author=None, jsonld=None):
    font = ('<link rel="preconnect" href="https://fonts.googleapis.com">\n'
            '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n'
            '<link href="https://fonts.googleapis.com/css2?family=Vazirmatn:wght@400;500;600;700;800&display=swap" rel="stylesheet">')
    css = f"rich-article.css?v={ASSET_V}" if rich else f"style.css?v={ASSET_V}"
    header = "" if rich else f'''<a class="skip-link" href="#main">پرش به محتوای اصلی</a>
<header class="site-header">
  <a class="brand" href="{prefix}index.html"><span class="brand-mark" aria-hidden="true">م</span><span>{SITE_TITLE}</span></a>
  <button id="menu-toggle" type="button" aria-label="باز و بسته کردن منوی ناوبری" aria-expanded="false" aria-controls="site-nav">☰</button>
  <nav id="site-nav" aria-label="ناوبری اصلی">
    <a href="{prefix}index.html#articles">مقالات</a>
    <a href="{prefix}index.html#topics">دسته‌بندی‌ها</a>
    <a href="{prefix}index.html#about">درباره‌ی نویسنده</a>
    <a class="nav-search" href="{prefix}index.html#search" aria-label="جستجو در مقالات">🔍 جستجو</a>
    <button id="theme-toggle" type="button" aria-label="تغییر حالت تاریک و روشن">🌙</button>
  </nav>
</header>
'''
    ld = ""
    if jsonld:
        import json as _json
        ld = '<script type="application/ld+json">' + _json.dumps(jsonld, ensure_ascii=False, separators=(',', ':')) + "</script>\n"
    return f'''<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{html.escape(title)}</title>
<meta name="description" content="{html.escape(desc)}">
<meta name="author" content="{html.escape(author or AUTHOR)}">
<meta name="theme-color" content="#0e6b62">
<link rel="canonical" href="{url}">
<meta property="og:type" content="article">
<meta property="og:title" content="{html.escape(title)}">
<meta property="og:description" content="{html.escape(og_desc or desc)}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{og_image}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{html.escape(title)}">
<meta name="twitter:description" content="{html.escape(og_desc or desc)}">
<meta name="twitter:image" content="{og_image}">
<link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><rect width='100' height='100' rx='22' fill='%230e6b62'/><text x='50' y='68' font-size='52' text-anchor='middle' fill='white'>م</text></svg>">
{font}
<link rel="stylesheet" href="{prefix}assets/{css}">
{ld}<script>try{{var t=localStorage.getItem('theme');if(t==='dark'||(!t&&window.matchMedia('(prefers-color-scheme: dark)').matches))document.documentElement.dataset.theme='dark'}}catch(e){{}}</script>
</head>
<body>
{header}'''


def footer(prefix):
    return f'''<footer class="site-footer">
  <div class="footer-inner">
    <a class="footer-logo" href="{prefix}index.html"><span class="brand-mark">م</span><span>{SITE_TITLE}</span></a>
    <p class="footer-tagline">{TAGLINE}</p>
    <nav class="footer-nav" aria-label="پیوندهای پایین صفحه">
      <a href="{prefix}index.html">خانه</a>
      <a href="{prefix}index.html#articles">مقالات</a>
      <a href="{prefix}index.html#topics">دسته‌بندی‌ها</a>
      <a href="{prefix}index.html#about">درباره‌ی نویسنده</a>
    </nav>
    <a class="footer-star" target="_blank" rel="noopener" href="https://github.com/Mohrezaa/articles-fa">⭐ اگر مفید بود، در گیت‌هاب Star بدهید</a>
    <p class="footer-credit muted">نوشته‌ها از {AUTHOR} · منتشرشده روی GitHub Pages</p>
  </div>
</footer>
<script src="{prefix}assets/app.js?v={ASSET_V}"></script>
</body>
</html>
'''

def counters_html(slug):
    return (f'<span class="article-counters" data-counter-slug="{html.escape(slug)}">'
            '<span data-counter="views">👁 — بازدید</span>'
            '<span data-counter="shares">↗ — اشتراک‌گذاری</span></span>')




def order_value(a):
    value = str(a.get("order", "99")).strip()
    return int(value) if value.isdigit() else 99


def pagination_html(total, per_page=6):
    pages = (total + per_page - 1) // per_page
    if pages <= 1:
        return '<nav class="pagination" id="pagination" aria-label="صفحه‌بندی مقالات" hidden></nav>'
    buttons = [
        '<button type="button" class="page-btn page-prev" data-page-action="prev" '
        'disabled aria-disabled="true" aria-label="صفحه‌ی قبلی">→ قبلی</button>'
    ]
    for page in range(1, pages + 1):
        current = ' class="page-btn active" aria-current="page"' if page == 1 else ' class="page-btn"'
        buttons.append(
            f'<button type="button"{current} data-page="{page}" '
            f'aria-label="صفحه‌ی {fa_num(page)}">{fa_num(page)}</button>'
        )
    buttons.append(
        '<button type="button" class="page-btn page-next" data-page-action="next" '
        'aria-label="صفحه‌ی بعدی">بعدی ←</button>'
    )
    return ('<nav class="pagination" id="pagination" aria-label="صفحه‌بندی مقالات">'
            + "".join(buttons) + "</nav>")


def card(a, prefix="", is_featured=False, in_list=False):
    external = (f'<a class="external-link" target="_blank" rel="noopener" href="{a["external_url"]}">متن کامل در منبع اصلی ↗</a>'
                if a.get("external_url") else "")
    list_attrs = f' data-order="{order_value(a)}" data-slug="{html.escape(a["slug"])}"' if in_list else ""
    return f'''<article class="card" data-category="{html.escape(a['category'])}"{list_attrs}
  data-search="{html.escape(a['title'] + ' ' + a['excerpt'] + ' ' + ' '.join(a['tags']))}">
  <a class="card-cover" href="{prefix}articles/{a['slug']}/index.html">
    <img src="{prefix}articles/{a['slug']}/{a.get('cover', 'cover.svg')}" alt="تصویر کاور مقاله‌ی {html.escape(a['title'])}" loading="lazy">
  </a>
  <div class="card-body">
    <div class="card-meta"><span class="chip">{html.escape(a['category'])}</span>{'<span class="chip featured-chip">⭐ برگزیده</span>' if is_featured else ''}
    <span>{fa_num(a['reading'])} دقیقه مطالعه</span>{counters_html(a['slug'])}</div>
    <h3><a href="{prefix}articles/{a['slug']}/index.html">{html.escape(a['title'])}</a></h3>
    <p>{html.escape(a['excerpt'])}</p>
    <div class="card-foot"><span>نویسنده: {html.escape(a['author'])}</span><span>{html.escape(a['date'])}</span></div>
    <span class="card-actions"><a class="read-more" href="{prefix}articles/{a['slug']}/index.html">مطالعه‌ی مقاله ←</a>{external}</span>
  </div>
</article>'''


def article_jsonld(a, url):
    return {"@context": "https://schema.org", "@type": "Article",
            "headline": a["title"], "description": a["excerpt"],
            "inLanguage": "fa", "url": url,
            "image": f"{BASE_URL}/articles/{a['slug']}/{a.get('og_image') or a.get('cover', 'cover.svg')}",
            "author": {"@type": "Person", "name": a["author"]},
            **({"translator": {"@type": "Person", "name": a["translator"]}} if a.get("translator") else {})}


def end_matter(articles, idx):
    """پایان‌بندی مقاله‌های غنی: قبلی/بعدی + مقاله‌های دیگر (بدنه‌ی مقاله دست نمی‌خورد)."""
    a = articles[idx]
    related = [x for x in articles if x["slug"] != a["slug"]][:2]
    related_html = "".join(card(x, "../../") for x in related)
    prev_a = articles[idx - 1] if idx > 0 else None
    next_a = articles[idx + 1] if idx + 1 < len(articles) else None
    nav = ""
    if prev_a:
        nav += f'<a class="pn" href="../{prev_a["slug"]}/index.html">→ مقاله‌ی قبلی<br><strong>{html.escape(prev_a["title"])}</strong></a>'
    if next_a:
        nav += f'<a class="pn" href="../{next_a["slug"]}/index.html">مقاله‌ی بعدی ←<br><strong>{html.escape(next_a["title"])}</strong></a>'
    return f'''<section class="end-matter" aria-label="ادامه‌ی خواندن">
  <nav class="prev-next">{nav}</nav>
  <h2 class="section-title">مقاله‌های دیگر</h2>
  <div class="grid">{related_html}</div>
</section>
'''


def build():
    src_dir = os.path.join(ROOT, "articles")
    articles = []
    for name in sorted(os.listdir(src_dir)):
        if not name.endswith(".md"):
            continue
        with open(os.path.join(src_dir, name), encoding="utf-8") as f:
            meta, body = parse_frontmatter(f.read())
        meta.setdefault("slug", name[:-3])
        meta.setdefault("category", "عمومی")
        meta.setdefault("date", "")
        meta.setdefault("excerpt", "")
        meta.setdefault("title", meta["slug"])
        plain = re.sub(r"<[^>]+>", " ", body)
        plain = re.sub(r"!\[[^\]]*\]\([^)]*\)", " ", plain)
        plain = re.sub(r"\[([^\]]*)\]\([^)]*\)", r"\1", plain)
        words = len(re.findall(r"\S+", re.sub(r"[#>*`\-]", " ", plain)))
        meta["reading"] = int(meta["reading"]) if meta.get("reading","").isdigit() else max(1, round(words / 170))
        meta.setdefault("author", AUTHOR)
        if meta.get("format") == "html":
            # بدنه‌ی آماده‌ی HTML (مقاله‌ی غنی با باکس‌ها و کارت‌ها) — عیناً استفاده می‌شود
            meta["html"] = body
            meta["toc"] = [(2, m.group(1), re.sub(r"<[^>]+>", "", m.group(2)))
                           for m in re.finditer(r'<h2 id="([^"]+)">(.*?)</h2>', body, re.S)]
        else:
            meta["html"], meta["toc"] = md_to_html(body)
        meta["words"] = words
        articles.append(meta)
    if not articles:
        sys.exit("هیچ مقاله‌ای در پوشه‌ی articles پیدا نشد.")
    articles.sort(key=lambda a: a.get("order", "99"))
    featured = next((a for a in articles if a["featured"]), articles[0])
    # مقاله‌ی برگزیده بخش جداگانه دارد و در فهرست/صفحه‌بندی شمرده نمی‌شود.
    list_articles = [a for a in articles if a["slug"] != featured["slug"]]
    newest_articles = sorted(list_articles, key=order_value, reverse=True)
    categories = []
    for a in list_articles:
        if a["category"] not in categories:
            categories.append(a["category"])

    # ---------- صفحه‌ی اصلی ----------
    cat_counts = {c: sum(1 for a in list_articles if a["category"] == c) for c in categories}
    chips = (f'<button class="filter-chip active" data-filter="all" type="button" aria-pressed="true">همه '
             f'<span class="chip-count">{fa_num(len(list_articles))}</span></button>') + "".join(
        f'<button class="filter-chip" data-filter="{html.escape(c)}" type="button" aria-pressed="false">'
        f'{html.escape(c)} <span class="chip-count">{fa_num(cat_counts[c])}</span></button>'
        for c in categories
    )
    index = head(f"{SITE_TITLE} | {TAGLINE}", f"{TAGLINE} — مقاله‌های خواندنی و کاربردی از {AUTHOR}",
                 BASE_URL + "/", BASE_URL + f"/articles/{featured['slug']}/{featured.get('cover', 'cover.svg')}", "",
                 jsonld={"@context": "https://schema.org", "@type": "WebSite", "name": SITE_TITLE,
                         "url": BASE_URL + "/", "inLanguage": "fa",
                         "author": {"@type": "Person", "name": AUTHOR}})
    index += f'''<main id="main">
<section class="hero">
  <h1>مقاله‌های خواندنی، کاربردی و <span class="hero-accent">ماندگار</span></h1>
  <p class="hero-sub">آموزش، هوش مصنوعی، برنامه‌ریزی و توسعه‌ی فردی، روان‌شناسی و عادت‌ها</p>
  <p class="hero-star"><a class="hero-star-link" target="_blank" rel="noopener" href="https://github.com/Mohrezaa/articles-fa">⭐ اگر مفید بود، در گیت‌هاب Star بدهید</a></p>
</section>
<section class="featured" aria-label="مقاله‌ی برگزیده">
  <h2 class="section-title">⭐ مقاله‌ی برگزیده</h2>
  <div class="featured-card">
    <a href="articles/{featured['slug']}/index.html">
      <img src="articles/{featured['slug']}/{featured.get('cover', 'cover.svg')}" alt="تصویر کاور مقاله‌ی {html.escape(featured['title'])}"></a>
    <div>
      <div class="card-meta"><span class="chip">{html.escape(featured['category'])}</span>
      <span>{fa_num(featured['reading'])} دقیقه مطالعه</span><span>{html.escape(featured['date'])}</span>{counters_html(featured['slug'])}</div>
      <h3><a href="articles/{featured['slug']}/index.html">{html.escape(featured['title'])}</a></h3>
      <p>{html.escape(featured['excerpt'])}</p>
      <p class="muted">نویسنده: {html.escape(featured['author'])}</p>
      <a class="btn" href="{featured.get('external_url') or 'articles/' + featured['slug'] + '/index.html'}"{(' target="_blank" rel="noopener"' if featured.get('external_url') else '')}>مطالعه‌ی مقاله ←</a>
      {('<a class="btn ghost" href="articles/' + featured['slug'] + '/index.html">خلاصه و برداشت من</a>') if featured.get('external_url') else ''}
    </div>
  </div>
</section>
<section id="articles" aria-label="فهرست مقالات">
  <h2 class="section-title">فهرست مقالات منتشرشده</h2>
  <div class="toolbar" id="topics">
    <label class="search-box"><span class="visually-hidden">جستجو در مقالات</span>
    <input id="search" type="search" placeholder="جستجو در مقالات…" aria-label="جستجو در مقالات"></label>
    <label class="sort-box"><span>مرتب‌سازی</span>
      <select id="sort" aria-label="مرتب‌سازی مقالات">
        <option value="newest" selected>جدیدترین</option>
        <option value="oldest">قدیمی‌ترین</option>
      </select>
    </label>
    <button id="filter-reset" type="button" hidden>✕ پاک کردن جستجو، فیلتر و مرتب‌سازی</button>
    <div class="filters" role="group" aria-label="فیلتر دسته‌بندی">{chips}</div>
  </div>
  <p class="count muted" id="results-count" role="status" aria-live="polite">{f"نمایش {fa_num(1)} تا {fa_num(min(6, len(list_articles)))} از {fa_num(len(list_articles))} مقاله" if list_articles else f"{fa_num(0)} مقاله"}</p>
  <div class="grid" id="cards">
{''.join(card(a, in_list=True) for a in newest_articles)}
  </div>
  {pagination_html(len(list_articles))}
  <p id="no-results" class="muted center" hidden>مقاله‌ای با این جستجو پیدا نشد. <button id="no-results-reset" type="button">نمایش همه‌ی مقالات</button></p>
</section>
<section id="about" class="about-band" aria-label="درباره‌ی نویسنده">
  <h2 class="section-title">درباره‌ی نویسنده</h2>
  <p>این مجله‌ی شخصی {AUTHOR} است؛ جایی برای مقاله‌های خواندنی و کاربردی درباره‌ی آموزش، هوش مصنوعی، برنامه‌ریزی و توسعه‌ی فردی، روان‌شناسی و عادت‌ها — برای همه‌ی خوانندگان، از دانشجو و کارمند تا فریلنسر و صاحب کسب‌وکار.</p>
  <p><a class="read-more" href="articles/khosh-amadid/index.html">از «خوش آمدید» شروع کنید ←</a></p>
</section>
</main>
'''
    index += footer("")
    with open(os.path.join(ROOT, "index.html"), "w", encoding="utf-8") as f:
        f.write(index)

    # ---------- صفحه‌ی هر مقاله ----------
    for idx, a in enumerate(articles):
        out_dir = os.path.join(ROOT, "articles", a["slug"])
        os.makedirs(out_dir, exist_ok=True)
        if not a.get("cover"):
            with open(os.path.join(out_dir, "cover.svg"), "w", encoding="utf-8") as f:
                f.write(cover_svg(a["slug"]))
        url = f"{BASE_URL}/articles/{a['slug']}/"
        if a.get("layout") == "rich":
            page = head(a.get("seo_title") or f"{a['title']} | {SITE_TITLE}", a["excerpt"], url,
                        f"{BASE_URL}/articles/{a['slug']}/{a.get('og_image') or a.get('cover', 'cover.svg')}",
                        "../../", rich=True, og_desc=a.get("og_description"), author=a["author"],
                        jsonld=article_jsonld(a, url))
            page += a["html"]
            page += end_matter(articles, idx)
            page += footer("../../")
            with open(os.path.join(out_dir, "index.html"), "w", encoding="utf-8") as f:
                f.write(page)
            continue
        toc_items = "".join(
            f'<li class="toc-l{level}"><a href="#{hid}">{html.escape(text)}</a></li>'
            for level, hid, text in a["toc"] if level == 2
        )
        tags = "".join(f'<span class="chip soft">#{html.escape(t)}</span>' for t in a["tags"])
        related = [x for x in articles if x["slug"] != a["slug"]][:2]
        related_html = "".join(card(x, "../../") for x in related)
        prev_a = articles[idx - 1] if idx > 0 else None
        next_a = articles[idx + 1] if idx + 1 < len(articles) else None
        nav = ""
        if prev_a:
            nav += f'<a class="pn" href="../{prev_a["slug"]}/index.html">→ مقاله‌ی قبلی<br><strong>{html.escape(prev_a["title"])}</strong></a>'
        if next_a:
            nav += f'<a class="pn" href="../{next_a["slug"]}/index.html">مقاله‌ی بعدی ←<br><strong>{html.escape(next_a["title"])}</strong></a>'
        page = head(f"{a['title']} | {SITE_TITLE}", a["excerpt"], url,
                    f"{BASE_URL}/articles/{a['slug']}/{a.get('cover', 'cover.svg')}", "../../",
                    author=a["author"], jsonld=article_jsonld(a, url))
        handle = (a.get("author_handle") or "").lstrip("@")
        byline_parts = [
            "<span>"
            + (f'<img class="author-avatar" src="{html.escape(a["author_avatar"])}" alt="">'
               if a.get("author_avatar") else "")
            + f"✍️ نویسنده: <strong>{html.escape(a['author'])}</strong>"
            + (f' (<a class="ltr" href="https://x.com/{html.escape(handle)}" target="_blank" '
               f'rel="noopener">@{html.escape(handle)}</a>)' if handle else "")
            + "</span>"
        ]
        if a.get("translator"):
            byline_parts.append(
                f"<span>🌐 مترجم: <strong>{html.escape(a['translator'])}</strong></span>")
        if a["date"]:
            byline_parts.append(f"<span>🗓️ {html.escape(a['date'])}</span>")
        byline_parts.append(
            f"<span>⏱️ حدود {fa_num(a['reading'])} دقیقه مطالعه</span>")
        byline_parts.append(counters_html(a["slug"]))
        byline = "\n    ".join(byline_parts)
        page += f'''<div id="progress"></div>
<main class="article-wrap" id="main">
<article class="article">
  <div class="card-meta center"><span class="chip">{html.escape(a['category'])}</span></div>
  <h1>{html.escape(a['title'])}</h1>
  <p class="lede">{html.escape(a['excerpt'])}</p>
  <img class="cover" src="{a.get('cover', 'cover.svg')}" alt="تصویر کاور مقاله‌ی {html.escape(a['title'])}">
  <div class="byline">
    {byline}
  </div>
  <div class="reading-controls" role="group" aria-label="ابزارهای خواندن">
    <button type="button" data-reading="share">اشتراک‌گذاری</button>
    <button type="button" data-reading="print">چاپ / PDF</button>
    <button type="button" data-reading="font-down" aria-label="کوچک‌تر کردن متن">الف−</button>
    <button type="button" data-reading="font-up" aria-label="بزرگ‌تر کردن متن">الف+</button>
    <button type="button" data-reading="width" aria-pressed="false">عرض بیشتر</button>
    <button type="button" data-reading="toc" aria-pressed="true">فهرست مطالب</button>
    {f'<a class="reading-original" target="_blank" rel="noopener" href="{html.escape(a["source_url"])}">نسخه‌ی اصلی <span aria-hidden="true">↗</span></a>' if a.get("source_url") else ""}
  </div>
  <details class="toc" id="article-toc" open>
    <summary>فهرست مطالب</summary>
    <ul>{toc_items}</ul>
  </details>
  <div class="content">
{a['html']}
  </div>
  <div class="tags">{tags}</div>
  <div class="share">
    <span>به اشتراک بگذارید:</span>
    <button type="button" id="copy-link">🔗 کپی لینک</button>
    <a target="_blank" rel="noopener" href="https://t.me/share/url?url={url}&text={html.escape(a['title'])}">تلگرام</a>
    <a target="_blank" rel="noopener" href="https://wa.me/?text={html.escape(a['title'])}%20{url}">واتس‌اپ</a>
    <a target="_blank" rel="noopener" href="https://twitter.com/intent/tweet?text={html.escape(a['title'])}&url={url}">X</a>
    <button type="button" data-reading="print">🖨️ چاپ / PDF</button>
  </div>
  <nav class="prev-next">{nav}</nav>
</article>
<section class="related">
  <h2 class="section-title">مقاله‌های دیگر</h2>
  <div class="grid">{related_html}</div>
</section>
</main>
'''
        page += footer("../../")
        with open(os.path.join(out_dir, "index.html"), "w", encoding="utf-8") as f:
            f.write(page)

    # ---------- فایل‌های جانبی ----------
    urls = [BASE_URL + "/"] + [f"{BASE_URL}/articles/{a['slug']}/" for a in articles]
    sitemap = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    sitemap += "".join(f"  <url><loc>{u}</loc></url>\n" for u in urls) + "</urlset>\n"
    with open(os.path.join(ROOT, "sitemap.xml"), "w", encoding="utf-8") as f:
        f.write(sitemap)
    with open(os.path.join(ROOT, "robots.txt"), "w", encoding="utf-8") as f:
        f.write(f"User-agent: *\nAllow: /\nDisallow: /articles-fa/admin/\nSitemap: {BASE_URL}/sitemap.xml\n")
    # پاک‌سازی خروجی مقاله‌هایی که فایلشان حذف شده است
    live_slugs = {a["slug"] for a in articles}
    for name in os.listdir(src_dir):
        folder = os.path.join(src_dir, name)
        if os.path.isdir(folder) and name not in live_slugs:
            stale = os.path.join(folder, "index.html")
            if os.path.exists(stale):
                os.remove(stale)
            if not os.listdir(folder):
                os.rmdir(folder)
    nf = head(f"صفحه پیدا نشد | {SITE_TITLE}", "این صفحه وجود ندارد.", BASE_URL + "/404.html",
              BASE_URL + f"/articles/{featured['slug']}/{featured.get('cover', 'cover.svg')}", "/articles-fa/")
    nf += '''<main class="center not-found">
<h1>۴۰۴</h1><p>این صفحه پیدا نشد؛ شاید آدرسش عوض شده باشد.</p>
<p><a class="btn" href="/articles-fa/index.html">بازگشت به صفحه‌ی اصلی ←</a></p></main>
'''
    nf += footer("/articles-fa/")
    with open(os.path.join(ROOT, "404.html"), "w", encoding="utf-8") as f:
        f.write(nf)

    print(f"✅ ساخته شد: {len(articles)} مقاله")
    for a in articles:
        print(f"   - {a['title']} ({a['words']} کلمه، {a['reading']} دقیقه)")


if __name__ == "__main__":
    build()
