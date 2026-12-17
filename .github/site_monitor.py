"""Read-only production checks. No credentials, customer data or analytics data."""
import os
import re
import sys
import time
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from html.parser import HTMLParser
from urllib import request, error
from urllib.parse import urlsplit, unquote
from urllib.robotparser import RobotFileParser
from xml.etree import ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
BASE = 'https://fjsanfan.com'
PRIORITY = """
/
/custom-printed-pu-yoga-mat.html
/contact.html
/foam-rollers.html
/pilates/
/pilates/pilates-reformer.html
/es/
/applications/yoga-pilates-studios.html
/yoga-props-accessories.html
/products/ym1.html
/products/arched-pu-rubber-yoga-mat.html
/products/foldable-travel-yoga-mat.html
/products/folding-exercise-gym-mat-2-inch-thick.html
/products/foldable-yoga-mat-multi-color.html
/products/stackable-eva-squat-wedge-slant-board-set.html
/blog/one-piece-custom-printed-pu-yoga-mats.html
/blog/top-12-china-yoga-mat-manufacturers.html
/blog/yoga-mat-oem-cost-drivers.html
""".split()


class NoRedirect(request.HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def get(url, expected=None):
    if urlsplit(url).netloc not in ('fjsanfan.com', 'www.fjsanfan.com') or urlsplit(url).scheme != 'https':
        return None, 'unapproved host'
    req = request.Request(url, headers={'User-Agent': 'SANFAN-SiteQA/1.0 (+https://fjsanfan.com/)'})
    try:
        with request.build_opener(NoRedirect).open(req, timeout=12) as res:
            if expected or res.status != 200:
                return None, 'unexpected HTTP %s' % res.status
            data = res.read(4_000_000)
            if not data:
                return None, 'empty response'
            return (data, res.headers.get('X-Robots-Tag', '')), ''
    except error.HTTPError as e:
        if expected and e.code == 301 and e.headers.get('Location') == expected:
            return None, ''
        return None, 'unexpected HTTP %s or redirect target' % e.code
    except (OSError, ValueError) as e:
        return None, 'connection failure: ' + type(e).__name__


class Document(HTMLParser):
    def __init__(self, data):
        super().__init__()
        self.h1 = []
        self.in_title = False
        self.canonical = []
        self.robots = []
        self.ids = set()
        self.forms = []
        self.mail = False
        self.feed(data.decode('utf-8', 'replace'))

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == 'h1':
            self.in_title = True
        if a.get('id'):
            self.ids.add(a['id'])
        if tag == 'link' and a.get('rel') == 'canonical':
            self.canonical.append(a.get('href'))
        if tag == 'meta' and (a.get('name') or '').lower() in ('robots', 'googlebot', 'oai-searchbot'):
            self.robots.append(a.get('content') or '')
        if tag == 'form':
            self.forms.append(a.get('action'))
        if tag == 'a' and (a.get('href') or '').startswith('mailto:'):
            self.mail = True

    def handle_endtag(self, tag):
        if tag == 'h1':
            self.in_title = False

    def handle_data(self, text):
        if self.in_title:
            self.h1.append(text)


def local_doc(url):
    path = unquote(urlsplit(url).path)
    file = (ROOT / path[1:] / 'index.html' if path.endswith('/') else ROOT / path[1:]).resolve()
    if ROOT not in file.parents or file.suffix != '.html' or not file.is_file():
        raise ValueError('Missing repository page')
    return Document(file.read_bytes())


def inspect(url, data, header):
    old, new = local_doc(url), Document(data)
    issues = []
    if new.canonical != [url]:
        issues.append('canonical changed')
    if re.search(r'\b(noindex|none|nosnippet)\b', ' '.join([header]+new.robots), re.I):
        issues.append('indexing or snippets blocked')
    if not new.h1 or ' '.join(''.join(new.h1).split()) != ' '.join(''.join(old.h1).split()):
        issues.append('H1 missing or changed')
    if old.ids - new.ids:
        issues.append('missing anchors')
    if url == BASE+'/contact.html' and (not new.forms or new.forms != old.forms):
        issues.append('enquiry form changed')
    if url == BASE+'/custom-printed-pu-yoga-mat.html' and not new.mail:
        issues.append('email link missing')
    return ', '.join(issues)


def locs(data):
    return {node.findtext('{*}loc') for node in ET.fromstring(data)}


def check(url):
    if url.startswith('https://www.'):
        return get(url, url.replace('https://www.', 'https://'))[1]
    result, reason = get(url)
    if reason:
        return reason
    data, header = result
    if url == BASE+'/sitemap.xml':
        missing = sorted(original - locs(data))
        if missing:
            return 'sitemap missing %d entries including %s' % (len(missing), missing[0])
        return ''
    if url == BASE+'/robots.txt':
        rules = RobotFileParser()
        rules.parse(data.decode().splitlines())
        for bot in ['Googlebot','OAI-SearchBot','ChatGPT-User']:
            for target in targets:
                if not rules.can_fetch(bot, target):
                    return bot + ' blocked on ' + target
        return ''
    if url.endswith('.js'):
        if b'<html' in data[:512].lower() or len(data)<300:
            return 'invalid script'
        return ''
    return inspect(url, data, header)


def scan(url):
    for delay in (0, 5, 20):
        time.sleep(delay)
        try:
            problem = check(url)
        except Exception as e:
            problem = type(e).__name__
        if not problem:
            break
    return url, problem


if __name__ == '__main__':
    original = locs((ROOT/'sitemap.xml').read_bytes())
    full = os.getenv('FULL', 'false').lower() == 'true'
    targets = {BASE+s for s in PRIORITY}
    if full:
        targets |= original
    checks = sorted(targets) + [BASE+p for p in ('/robots.txt', '/sitemap.xml', '/assets/js/main.js', '/assets/js/buyers.js')]
    checks += ['https://www.fjsanfan.com'+p for p in ('/', '/custom-printed-pu-yoga-mat.html?utm_source=chatgpt.com', '/contact.html')]
    with ThreadPoolExecutor(max_workers=6) as pool:
        failed = [(u, msg) for u, msg in pool.map(scan, checks) if msg]
    report = ['# SANFAN 网站巡检', '', '检查 %d 个页面及 %d 个附加入口，持续异常 %d 项。' %
              (len(targets), len(checks)-len(targets), len(failed)), '',
              '仅核验公开页面及抓取条件。搜索引擎的实际收录情况需另查。', '']
    for u, msg in failed:
        report.append('- %s — %s' % (u, msg))
    print('\n'.join(report))
    if os.getenv('GITHUB_STEP_SUMMARY'):
        with open(os.environ['GITHUB_STEP_SUMMARY'], 'a', encoding='utf8') as f:
            f.write('\n'.join(report)+'\n')
    sys.exit(int(bool(failed)))
