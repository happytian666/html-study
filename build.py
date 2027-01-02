from pathlib import Path
from urllib.parse import quote
import base64, re, json, hashlib, html, shutil

root = Path(__file__).resolve().parent
src, out = root/'site', root/'dist'
if out.exists():
    if not (out/'.study-build').is_file():
        raise SystemExit('Unexpected dist directory')
    shutil.rmtree(out)
shutil.copytree(src, out)
(out/'.study-build').touch()
library = []
subjects = ['外科学总论', '循环系统', '呼吸系统', '泌尿系统']
legacy = {'心电诊断刷题.html', '心脏与血管检查刷题.html', '药理学-抗心律失常药刷题.html'}
study = out/'study'
for f in sorted(study.rglob('*.html')):
    if any((p/'index.html').exists() and p/'index.html' != f
           for p in f.parents if p.is_relative_to(study) and p != study):
        continue
    s = f.read_text(encoding='utf-8-sig')
    # Keep the source usable as a single offline file. Publish the heavy
    # image bank separately so questions can start before any image loads.
    if f.relative_to(study).as_posix() == '呼吸系统/resp-quiz.html':
        match = re.search(r'^const pics=(\{.*\});', s, re.M)
        if not match:
            raise ValueError('Missing respiratory quiz image map')
        images = json.loads(match[1])
        assets = f.parent / 'resp-quiz-images'
        assets.mkdir(exist_ok=True)
        for image_id, uri in images.items():
            header, encoded = uri.split(',', 1)
            ext = {'data:image/webp;base64': 'webp', 'data:image/jpeg;base64': 'jpg'}[header]
            raw = base64.b64decode(encoded, validate=True)
            filename = hashlib.sha256(raw).hexdigest()[:24] + '.' + ext
            (assets / filename).write_bytes(raw)
            images[image_id] = assets.name + '/' + filename
        s = s[:match.start(1)] + json.dumps(images) + s[match.end(1):]
    def find(pattern, default=''):
        match = re.search(pattern, s, re.I)
        return match[1].strip() if match else default
    title = html.unescape(find(r'<title>([^<]+)</title>', f.stem)).split(' · 刷题')[0]
    key = find(r"const oldKey='([^']+)',db=oldKey\+'-ordered'")
    count = len(json.loads(find(r'const data=(\[.*\]);', '[]'))) if key else 0
    path = quote(f.relative_to(out).as_posix())
    rel = f.relative_to(study)
    subject = rel.parts[0] if rel.parts[0] in subjects else find(r'<meta\s+name="subject"\s+content="([^"]+)"')
    if rel.as_posix() in legacy:
        subject = '循环系统'
    if subject not in subjects:
        raise ValueError(f'{rel} 请指定学科目录或 subject 元数据，可选 {subjects}')
    category = subject
    for prefix, label in [('ecg-', '心电图'), ('cardiac-', '体格检查'), ('pharm-', '药理学')]:
        if key.startswith(prefix):
            category = label
    library.append(dict(title=title, path=path, subject=subject, category=category, count=count,
                        key=key+'-ordered' if key else ''))
    if key:
        home = '../' * len(rel.parts)
        s = s.replace('<svg class="logo"', f'<a href="{home}" aria-label="返回学习中心" style="color:#10766b;text-decoration:none;padding:8px 5px 8px 0;font-size:22px">‹</a><svg style="display:none" class="logo"',1)
    s = re.sub('<head>', '<head><meta name="robots" content="noindex">', s, count=1, flags=re.I)
    f.write_text(s,encoding='utf-8')
    print(title, count)
(out/'library.js').write_text('const library='+json.dumps(library,ensure_ascii=False)+';const subjects='+json.dumps(subjects,ensure_ascii=False),encoding='utf-8')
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
