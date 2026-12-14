#!/usr/bin/env python3
"""Builds one page per blog post from content/posts.json.

    python3 tools/build_posts.py

Writes post-<slug>.dc.html in the site root. vercel.json serves each one at /post/<slug>,
the same address the post had on Wix, so old links and Google results keep working.
To add or edit a post: change content/posts.json, run this script, commit, push.
"""
import html, json, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
SITE = 'https://www.varsityhype.com'
posts = json.loads((ROOT / 'content' / 'posts.json').read_text())
e = lambda s: html.escape(s, quote=True)

def block(b):
    tag, val = b
    if tag == 'ul':
        return '<ul>' + ''.join('<li>' + x + '</li>' for x in val) + '</ul>'
    return f'<{tag}>{val}</{tag}>'

def card(p):
    return f'''<a class="more" href="post/{p['slug']}">
          <img src="{p['img']}" alt="" loading="lazy">
          <span class="mc">{e(p['cat'])} · {e(p['date'])}</span>
          <span class="mt">{e(p['title'])}</span>
        </a>'''

PAGE = '''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<base href="/">
<title>{title} — Varsity Hype</title>
<meta name="description" content="{excerpt}">
<link rel="canonical" href="{url}">
<meta property="og:type" content="article">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{excerpt}">
<meta property="og:image" content="{site}/{img}">
<meta property="og:url" content="{url}">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">{ld}</script>
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="icon" type="image/png" sizes="32x32" href="/assets/favicon-32.png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<script>window.va = window.va || function () {{ (window.vaq = window.vaq || []).push(arguments); }};</script>
<script defer src="/_vercel/insights/script.js"></script>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link href="https://fonts.googleapis.com/css2?family=Archivo:wght@400;500;600;700;800&family=Space+Mono:wght@400;700&display=swap" rel="stylesheet">
<style>
  *{{box-sizing:border-box;}}
  html,body{{margin:0;padding:0;}}
  body{{background:#fff;font-family:'Archivo',sans-serif;-webkit-font-smoothing:antialiased;color:#0B1A2B;}}
  a{{color:inherit;}}
  ::selection{{background:#23A8E0;color:#051F3D;}}
  .vh-post{{max-width:740px;margin:0 auto;font-size:18px;line-height:1.7;color:#22313F;}}
  .vh-post p{{margin:0 0 22px;}}
  .vh-post h2{{font-weight:800;font-size:clamp(23px,2.6vw,28px);line-height:1.2;color:#051F3D;margin:44px 0 14px;}}
  .vh-post h3{{font-weight:800;font-size:20px;line-height:1.3;color:#051F3D;margin:36px 0 10px;}}
  .vh-post ul{{margin:0 0 24px;padding-left:22px;}}
  .vh-post li{{margin:0 0 8px;padding-left:4px;}}
  .vh-post li::marker{{color:#1175BC;}}
  .vh-post a{{color:#1175BC;font-weight:600;text-decoration:underline;text-underline-offset:3px;}}
  .vh-post strong{{color:#0B1A2B;}}
  .vh-post blockquote{{margin:32px 0;padding:6px 0 6px 24px;border-left:4px solid #23A8E0;font-size:20px;line-height:1.6;color:#051F3D;font-weight:500;}}
  .more{{display:flex;flex-direction:column;gap:8px;text-decoration:none;border:1px solid #E4EAF1;border-radius:16px;overflow:hidden;background:#fff;padding-bottom:18px;}}
  .more:hover{{border-color:#1175BC;}}
  .more img{{width:100%;aspect-ratio:16/9;object-fit:cover;display:block;background:#0d2c52;}}
  .more .mc{{font-family:'Space Mono',monospace;font-size:11px;letter-spacing:0.1em;text-transform:uppercase;color:#1175BC;padding:6px 18px 0;}}
  .more .mt{{font-weight:800;font-size:17px;line-height:1.3;color:#051F3D;padding:0 18px;}}
</style>
</helmet>

<div data-screen-label="Blog post" style="font-family:'Archivo',sans-serif;background:#fff;overflow-x:hidden;">
  <dc-import name="Nav" active="resources" hint-size="100%,72px" style="position:sticky;top:0;z-index:50;"></dc-import>

  <section style="background:linear-gradient(180deg,#051F3D 0%,#082a51 100%);color:#fff;padding:clamp(40px,6vw,72px) clamp(18px,5vw,64px) clamp(120px,14vw,180px);">
    <div style="max-width:900px;margin:0 auto;">
      <a href="/blog" style="display:inline-block;font-weight:600;font-size:14px;color:#84CDEE;text-decoration:none;margin-bottom:22px;">← All articles</a>
      <div style="display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin-bottom:18px;">
        <span style="font-family:'Space Mono',monospace;font-size:11px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#051F3D;background:#23A8E0;border-radius:999px;padding:5px 11px;">{cat}</span>
        <span style="font-family:'Space Mono',monospace;font-size:12px;color:#B9CCE0;">{date} · {read}</span>
      </div>
      <h1 style="font-weight:800;font-size:clamp(32px,4.6vw,54px);line-height:1.05;letter-spacing:-0.01em;margin:0;">{title}</h1>
    </div>
  </section>

  <section style="padding:0 clamp(18px,5vw,64px);margin-top:clamp(-150px,-11vw,-90px);">
    <figure style="max-width:900px;margin:0 auto;">
      <img src="{img}" alt="{alt}" style="width:100%;display:block;border-radius:20px;aspect-ratio:16/9;object-fit:cover;background:#0d2c52;box-shadow:0 30px 60px -30px rgba(5,31,61,0.45);">
      {caption}
    </figure>
  </section>

  <article class="vh-post" style="padding:clamp(36px,5vw,56px) clamp(18px,5vw,0px) clamp(40px,6vw,72px);">
    {body}
  </article>

  <section style="padding:clamp(48px,6vw,72px) clamp(18px,5vw,64px);background:#F4F7FA;border-top:1px solid #E4EAF1;">
    <div style="max-width:1180px;margin:0 auto;">
      <div style="display:flex;justify-content:space-between;align-items:baseline;flex-wrap:wrap;gap:12px;margin-bottom:22px;">
        <h2 style="font-weight:800;font-size:clamp(24px,3vw,32px);color:#051F3D;margin:0;text-transform:uppercase;">Keep reading</h2>
        <a href="/blog" style="font-weight:700;font-size:15px;color:#1175BC;text-decoration:none;">All articles →</a>
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:20px;">
        {more}
      </div>
    </div>
  </section>

  <dc-import name="Footer" hint-size="100%,460px"></dc-import>
</div>
</x-dc>
</body>
</html>
'''

for i, p in enumerate(posts):
    others = [q for q in posts if q is not p][:3]
    url = f"{SITE}/post/{p['slug']}"
    ld = json.dumps({'@context': 'https://schema.org', '@type': 'BlogPosting', 'headline': p['title'],
                     'datePublished': p['iso'], 'image': f"{SITE}/{p['img']}", 'mainEntityOfPage': url,
                     'author': {'@type': 'Organization', 'name': 'Varsity Hype'},
                     'publisher': {'@type': 'Organization', 'name': 'Varsity Hype'}}, ensure_ascii=False).replace('</', '<\\/')
    cap = p.get('caption')
    out = PAGE.format(
        title=e(p['title']), excerpt=e(p['excerpt']), url=url, site=SITE, img=p['img'], ld=ld,
        cat=e(p['cat']), date=e(p['date']), read=e(p['read']), alt=e(cap or ''),
        caption=f'<figcaption style="font-size:14px;line-height:1.5;color:#51606F;margin-top:12px;text-align:center;">{e(cap)}</figcaption>' if cap else '',
        body='\n    '.join(block(b) for b in p['body']),
        more='\n        '.join(card(q) for q in others))
    assert '{{' not in out, p['slug']  # the page template engine would treat {{ }} as code
    (ROOT / f"post-{p['slug']}.dc.html").write_text(out)
    print('wrote', f"post-{p['slug']}.dc.html")
