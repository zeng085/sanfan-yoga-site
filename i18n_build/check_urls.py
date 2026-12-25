"""Compare the public URL contract to an immutable Git tree, never to a regenerated manifest.
Run from repository root: python3 i18n_build/check_urls.py origin/main
"""
import argparse
from collections import Counter
import csv
import hashlib
from html.parser import HTMLParser
import io
from pathlib import Path
import re
import subprocess
import sys
from urllib.parse import urljoin, urlsplit, unquote
import xml.etree.ElementTree as ET

DOMAIN = 'https://fjsanfan.com/'
ORIGINAL = 'bf59d71fae9848c057caee10a9a28499e13bd856'
def git(*args):
    return subprocess.check_output(['git', *args])

def is_public(name):
    return not name.startswith(('i18n_build/', 'outputs/', '.workbuddy/', '.github/')) and (
        name.startswith(('assets/', 'ai/', '.well-known/')) or
        name.endswith(('.html', '.xml', '.txt', '.csv', '.pdf')) or
        name in ('vercel.json', '.vercelignore'))

class Page(HTMLParser):
    def __init__(self, text):
        super().__init__()
        self.links = Counter()
        self.attrs = Counter()
        self.ids = Counter()
        self.policy = Counter()
        self.alternates = Counter()
        self.h1 = 0
        self.feed(text)
        self.close()

    def handle_starttag(self, tag, pairs):
        a = dict(pairs)
        if tag == 'h1':
            self.h1 += 1
        if a.get('id'):
            self.ids[a['id']] += 1
        if tag == 'a' and a.get('name'):
            self.ids[a['name']] += 1
        if tag == 'a' and 'href' in a:
            self.links[a['href']] += 1
        if tag == 'html':
            self.policy[('lang',a.get('lang'))] += 1
        if tag == 'link' and a.get('rel') == 'alternate' and a.get('hreflang'):
            self.alternates[(a['hreflang'], a.get('href'))] += 1
        elif tag == 'base' or tag == 'link' and a.get('rel') in ('canonical', 'alternate'):
            self.policy[tuple(sorted(a.items()))] += 1
        if tag == 'meta' and (str(a.get('name')).lower() in ('robots', 'googlebot', 'bingbot')
                or str(a.get('http-equiv')).lower() in ('refresh', 'x-robots-tag')
                or a.get('property') == 'og:url'):
            self.policy[tuple(sorted(a.items()))] += 1
        for key in ('action', 'src', 'srcset', 'data-src', 'poster', 'href', 'formaction'):
            if tag != 'a' and key in a:
                self.attrs[(tag, key, a[key])] += 1

def structured_urls(name, content):
    if name == 'pilates/model-specifications.csv':
        return Counter((r['Model'],r['Catalogue image'],r['Model in comparison'])
                       for r in csv.DictReader(io.StringIO(content.lstrip('\ufeff'))))
    if name == 'sitemap.xml':
        return Counter(row.findtext('{*}loc') for row in ET.fromstring(content)) + Counter((row.findtext('{*}loc'), el.get('hreflang'), el.get('href')) for row in ET.fromstring(content) for el in row.findall('{*}link'))
    if name == 'rss.xml':
        return Counter((el.tag,el.text or el.get('href')) for el in ET.fromstring(content).iter()
                       if el.tag.split('}')[-1] in ('link','guid'))
    return Counter(re.findall(r"""https?://[^\s<>"')\]]+""", content))

def check(base, root):
    ref = git('rev-parse','--verify',base+'^{commit}').decode().strip()
    previous = {}
    for entry in git('ls-tree','-rz',ref).split(b'\0'):
        if entry:
            info, name = entry.split(b'\t',1)
            if is_public(name.decode()):
                previous[name.decode()] = info.split()[-1]
    paths = {f.relative_to(root).as_posix() for f in root.rglob('*')
             if f.is_file() and is_public(f.relative_to(root).as_posix())}
    errors = [f'Missing public path: {path}' for path in sorted(set(previous)-paths)]
    pages = {}
    count = 0
    changed_links = []
    def fail(name, message):
        errors.append(f'{name}: {message}')
    def verify_removed(name, key, old, new):
        for item in old-new:
            fail(name, f'{key} removed or altered: {str(item)[:150]}')
    with subprocess.Popen(['git','cat-file','--batch'], stdin=subprocess.PIPE, stdout=subprocess.PIPE) as proc:
        for name in sorted(paths):
            f = root / name
            if f.is_symlink():
                fail(name,'public symlink requires review')
                continue
            if not f.stat().st_size and name in previous:
                fail(name,'empty public file')
            if name.startswith('assets/') and not name.endswith('.html'):
                continue
            if name.lower().endswith('.pdf'):
                continue
            raw = f.read_bytes()
            text = raw.decode('utf-8')
            sha = hashlib.sha1(b'blob %d\0'%len(raw)+raw).hexdigest().encode()
            if sha == previous.get(name):
                continue
            old_text = ''
            if name in previous:
                proc.stdin.write(previous[name]+b'\n')
                proc.stdin.flush()
                size = int(proc.stdout.readline().split()[-1])
                old_text = proc.stdout.read(size).decode('utf-8')
                proc.stdout.read(1)
            if name.endswith('.html'):
                count += 1
                new = pages[name] = Page(text)
                old = Page(old_text)
                if old_text:
                    if old.policy != new.policy or old.h1 != new.h1:
                        fail(name, 'changed canonical, language, indexing, redirect or heading count')
                    verify_removed(name,'language alternate',old.alternates,new.alternates)
                    verify_removed(name,'href',old.links,new.links)
                    verify_removed(name,'id',old.ids,new.ids)
                    verify_removed(name,'asset or form URL',old.attrs,new.attrs)
                for i, n in new.ids.items():
                    if n > max(1, old.ids[i]):
                        fail(name, f'duplicate anchor {i}')
                for link in new.links-old.links:
                    changed_links.append((name,link))
                for tag,k,v in new.attrs-old.attrs:
                    if v and k in ('src','href','poster','action','data-src'):
                        changed_links.append((name,v))
            elif old_text:
                if name in ('vercel.json','robots.txt','.well-known/ai.txt','.vercelignore'):
                    if name!='.vercelignore' or text.strip()!=old_text.strip()+'\n.github/':
                        fail(name,'redirect, deployment or crawler policy changed')
                else:
                    verify_removed(name, 'published URL', structured_urls(name,old_text), structured_urls(name,text))
        proc.stdin.close()
    for name,link in changed_links:
        u = urlsplit(urljoin(DOMAIN+name,link))
        if u.netloc != 'fjsanfan.com':
            continue
        dest = unquote(u.path[1:])+('index.html' if u.path.endswith('/') else '')
        if dest not in paths:
            fail(name, 'new link has no target '+link)
        elif dest.endswith('.html') and u.fragment:
            if dest not in pages:
                pages[dest] = Page((root/dest).read_text())
            if unquote(u.fragment) not in pages[dest].ids:
                fail(name, 'missing target ID '+link)
    print(f'{ref[:10]}: {len(previous)} public files, {sum(n.endswith(".html") for n in previous)} HTML, '
          f'{count} modified/new HTML, {len(changed_links)} added URLs, {len(errors)} failures')
    for item in errors[:30]:
        print(item)
    return len(errors)

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('base', nargs='?', default='origin/main')
    parser.add_argument('--tree', type=Path, default=Path('.'))
    args=parser.parse_args()
    refs = {git('rev-parse','--verify',r+'^{commit}').decode().strip() for r in (ORIGINAL,args.base)}
    sys.exit(int(sum(check(r,args.tree) for r in sorted(refs))>0))
