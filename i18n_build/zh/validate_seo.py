"""Validate published URLs and reciprocal hreflang in the generated site."""
from pathlib import Path
from html.parser import HTMLParser
import xml.etree.ElementTree as ET
import sys

HOST = 'https://fjsanfan.com/'
NS = '{http://www.w3.org/1999/xhtml}'

class Head(HTMLParser):
    def __init__(self):
        super().__init__()
        self.active = False
        self.links = []
    def handle_starttag(self, tag, attrs):
        if tag == 'head':
            self.active = True
        if self.active and tag == 'link':
            self.links.append(dict(attrs))
    def handle_endtag(self, tag):
        if tag == 'head':
            self.active = False

def read_sitemap(path):
    nodes = ET.parse(path).getroot()
    urls = [n.findtext('{*}loc') for n in nodes]
    assert len(urls) == len(set(urls)), 'Duplicate sitemap URLs'
    return dict(zip(urls, nodes))

def main():
    nodes = read_sitemap('sitemap.xml')
    if len(sys.argv) > 1:
        assert set(read_sitemap(sys.argv[1])) <= set(nodes), 'Published URL removed'
    errors = []
    for url, node in nodes.items():
        if not url.startswith(HOST):
            errors.append((url, 'Unexpected host'))
            continue
        path = url[len(HOST):]
        file = Path(path + 'index.html' if not path or path.endswith('/') else path)
        if not file.is_file():
            errors.append((url, 'Missing file'))
            continue
        parser = Head()
        parser.feed(file.read_text(encoding='utf-8'))
        canonical = [x.get('href') for x in parser.links if x.get('rel') == 'canonical']
        if canonical != [url]:
            errors.append((url, 'Canonical mismatch', canonical))
        pairs = [(x.get('hreflang'), x.get('href')) for x in parser.links if x.get('rel') == 'alternate' and 'hreflang' in x]
        html = dict(pairs)
        xml = {x.get('hreflang'): x.get('href') for x in node.findall(NS+'link')}
        if len(pairs) != len(html):
            errors.append((url, 'Duplicate HTML hreflang'))
        if html != xml:
            errors.append((url, 'HTML/Sitemap mismatch'))
        for code, target in xml.items():
            if target not in nodes:
                errors.append((url, 'Missing alternate', target))
                continue
            reverse = {x.get('hreflang'): x.get('href') for x in nodes[target].findall(NS+'link')}
            if reverse != xml:
                errors.append((url, 'Nonreciprocal cluster', target))
    for error in errors:
        print(error)
    print(f'{len(nodes)} URLs checked; {len(errors)} errors')
    return bool(errors)

if __name__ == '__main__':
    sys.exit(main())
