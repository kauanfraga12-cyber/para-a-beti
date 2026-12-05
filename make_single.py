import base64, os, re, sys

ROOT = os.path.dirname(os.path.abspath(__file__))
DIST = os.path.join(ROOT, 'dist')

html = open(os.path.join(DIST, 'index.html'), encoding='utf-8').read()

# collect project images and packaged voice clips
files = {}
for sub in ['src/assets/images', 'public/assets/aistudio', 'public/voice-assets']:
    base = os.path.join(ROOT, sub)
    if not os.path.isdir(base):
        continue
    for name in os.listdir(base):
        p = os.path.join(base, name)
        if os.path.isfile(p):
            url = '/' + sub.replace('public/', '') + '/' + name
            files[url] = p

def mime(path):
    ext = path.lower().rsplit('.', 1)[-1]
    return {'png': 'image/png', 'jpg': 'image/jpeg', 'jpeg': 'image/jpeg',
            'webp': 'image/webp', 'gif': 'image/gif', 'svg': 'image/svg+xml',
            'mp3': 'audio/mpeg', 'wav': 'audio/wav', 'ogg': 'audio/ogg'}.get(ext, 'application/octet-stream')

mapping = {}
for url, path in files.items():
    data = base64.b64encode(open(path, 'rb').read()).decode('ascii')
    mapping[url] = f'data:{mime(path)};base64,{data}'

# inline css
css_link = re.search(r'<link[^>]+rel="stylesheet"[^>]+href="([^"]+)"[^>]*>', html)
if css_link:
    href = css_link.group(1)
    css_path = os.path.join(DIST, href.lstrip('/'))
    css = open(css_path, encoding='utf-8').read()
    for url, data in mapping.items():
        css = css.replace(url, data)
    html = html.replace(css_link.group(0), '<style>\n' + css + '\n</style>')

# Keep the bundled typefaces local so file:// builds render consistently offline.
font_css_path = os.path.join(ROOT, 'embedded_fonts.css')
if os.path.isfile(font_css_path):
    font_css = open(font_css_path, encoding='utf-8').read()
    html = html.replace('</head>', '<style>\n' + font_css + '\n</style>\n</head>')
    html = re.sub(r'<link[^>]+href="https://fonts\.googleapis\.com[^"]*"[^>]*>', '', html)
    html = re.sub(r'<link[^>]+href="https://fonts\.gstatic\.com[^"]*"[^>]*>', '', html)

# inline js
js_tag = re.search(r'<script[^>]+src="([^"]+)"[^>]*></script>', html)
if js_tag:
    src = js_tag.group(1)
    js_path = os.path.join(DIST, src.lstrip('/'))
    js = open(js_path, encoding='utf-8').read()
    used = 0
    for url, data in mapping.items():
        for q in ('"', "'", '`'):
            needle = q + url + q
            if needle in js:
                used += 1
                js = js.replace(needle, q + data + q)
    print('assets embedded:', used, 'of', len(mapping))
    js = js.replace('</script', '<\\/script')
    html = html.replace(js_tag.group(0), '<script type="module">\n' + js + '\n</script>')

# replace any remaining asset URLs in html (e.g. icons)
for url, data in mapping.items():
    html = html.replace('"' + url + '"', '"' + data + '"')

out = os.path.join(ROOT, 'para-a-beti-original.html')
open(out, 'w', encoding='utf-8').write(html)
print('written', out, round(os.path.getsize(out) / 1024 / 1024, 2), 'MB')
left = [u for u in mapping if u in html]
print('leftover urls:', left[:5])
