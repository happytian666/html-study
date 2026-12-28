from pathlib import Path
from urllib.parse import quote
import re, json, hashlib, html, shutil

root = Path(__file__).resolve().parent
src, out = root/'site', root/'dist'
if out.exists():
    if not (out/'.study-build').is_file():
        raise SystemExit('Unexpected dist directory')
    shutil.rmtree(out)
shutil.copytree(src, out)
(out/'.study-build').touch()
library = []
study = out/'study'
for f in sorted(study.rglob('*.html')):
    if any((p/'index.html').exists() and p/'index.html' != f
           for p in f.parents if p.is_relative_to(study) and p != study):
        continue
    s = f.read_text(encoding='utf-8-sig')
    def find(pattern, default=''):
        match = re.search(pattern, s, re.I)
        return match[1].strip() if match else default
    title = html.unescape(find(r'<title>([^<]+)</title>', f.stem)).split(' · 刷题')[0]
    key = find(r"const oldKey='([^']+)',db=oldKey\+'-ordered'")
    count = len(json.loads(find(r'const data=(\[.*\]);', '[]'))) if key else 0
    path = quote(f.relative_to(out).as_posix())
    category = f.relative_to(study).parts[0] if f.parent != study and f.name != 'index.html' else '学习'
    for prefix, label in [('ecg-', '心电图'), ('cardiac-', '体格检查'), ('pharm-', '药理学')]:
        if key.startswith(prefix):
            category = label
    library.append(dict(title=title, path=path, category=category, count=count,
                        key=key+'-ordered' if key else ''))
    if key:
        s = s.replace('<svg class="logo"', '<a href="../" aria-label="返回学习中心" style="color:#10766b;text-decoration:none;padding:8px 5px 8px 0;font-size:22px">‹</a><svg style="display:none" class="logo"',1)
    s = re.sub('<head>', '<head><meta name="robots" content="noindex">', s, count=1, flags=re.I)
    f.write_text(s,encoding='utf-8')
    print(title, count)
(out/'library.js').write_text('const library='+json.dumps(library,ensure_ascii=False),encoding='utf-8')
digest = hashlib.sha256()
files = ['./']
for f in sorted(out.rglob('*')):
    if f.is_file() and not f.name.startswith('.'):
        name = quote(f.relative_to(out).as_posix())
        digest.update(name.encode())
        digest.update(f.read_bytes())
        if name != 'sw.js':
            files.append(name)
sw = out/'sw.js'
sw.write_text("const version='"+digest.hexdigest()[:16]+"', files="+json.dumps(files)+";\n"+sw.read_text(encoding='utf8'),encoding='utf8')
