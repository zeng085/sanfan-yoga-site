"""Run python3 i18n_build/zh/build.py at the repository root. No network or translation API."""
import csv
import html
import json
import re
import xml.etree.ElementTree as ET
from html import escape as e
from pathlib import Path
from urllib.parse import urlencode

from content import guides, categories, uses, apparatus, questions, details, services, trade_questions

HOST = 'https://fjsanfan.com'
COMPANY = '福建三梵体育用品实业有限公司'
BRAND = '福建三梵 SANFAN'
PRINT = 'custom-printed-pu-yoga-mat.html'
CONTACT = 'contact.html'
CATALOG = 'products.html'
ORG = HOST + '/#organization'
NAV = json.loads(Path('assets/data/navdata.js').read_text().split('=', 1)[1].strip().rstrip(';'))
products = [row for row in NAV['idx'] if row['y'] == 'product']
categories_by_name = {row['zh']: row['k'] for row in NAV['cats']}
models = list(csv.DictReader(Path('pilates/model-specifications.csv').read_text(encoding='utf-8-sig').splitlines()))
languages = {'en': 'English', 'de': 'Deutsch', 'ja': '日本語', 'ko': '한국어',
             'fr': 'Français', 'it': 'Italiano', 'es': 'Español'}
sitemap = Path('sitemap.xml').read_text()
published = {item.findtext('{*}loc').removeprefix(HOST + '/') for item in ET.fromstring(sitemap)}
english = {path for path in published if not re.match(r'^[a-z]{2}/', path)}
# Published separately in English. Its URL and sitemap cluster must stay independent.
english_only = {
    'blog/pilates-reformer-maintenance-checklist-studios.html',
    'blog/pilates-mat-vs-yoga-mat-for-studios.html',
}
pages = {}
ADDRESS = '福建省泉州市晋江市西滨镇跃进工业区海光路 8 号'
FACTS = (f'{COMPANY}成立于 2013 年，位于{ADDRESS}。'
         '三座自有工厂的厂房总面积为 10,690 平方米，员工 85 人。两座工厂专做 TPE 垫，一座生产 PU 和橡胶垫。'
         '三座工厂共配备 6 台发泡机、10 条生产线，瑜伽垫年产能 100 万张以上。')
FACTORY_QA = [('三梵在哪里生产瑜伽垫？', FACTS)]
TERMS = ('常规批量贴牌按每款每色计算，TPE 瑜伽垫 100 张起，PU 橡胶垫 300 张起。'
         '标准 PU 橡胶垫来图印刷 1 张起，常规项目实物打样约 7 天，具体以图稿、材料及工艺确认为准。')
FEATURED = {'ym1', 'ym2', 'ym3', 'ym4', 'ym5', 'ym6', 'ym7', 'rb1',
            'oil-painting-style-yoga-mat', 'pu-rubber-yoga-mat-with-alignment-lines',
            'marble-print-pu-rubber-yoga-mat', 'dual-color-tpe-yoga-mat'}

directory = Path(__file__).parent


def filename(path):
    return path + 'index.html' if not path or path.endswith('/') else path


def link(path, label, css=''):
    return f'<a href="/zh/{e(path)}" class="{css}">{e(label)}</a>'


def quote(item='', group='yoga', model=''):
    query = {'product': group, 'item': item}
    if model:
        query['model'] = model
    return link(CONTACT + '?' + urlencode(query), '微信询价' if item else '微信获取报价', 'btn btn-primary')


def image(src, title, lazy=True):
    assert Path(src).is_file(), src
    load = 'loading="lazy"' if lazy else 'fetchpriority="high"'
    return f'<img src="/{src}" alt="{e(title)}" {load} decoding="async">'


def picture(path):
    text = Path(filename(path)).read_text()
    return re.search(r'property="og:image" content="https://fjsanfan.com/([^"]+)"', text)[1]


def card(path, title, img, subtitle=''):
    copy = f'<small>{e(subtitle)}</small>' if subtitle else ''
    return (f'<a class="cn-card" href="/zh/{path}">{image(img, title)}'
            f'<strong>{e(title)}</strong>{copy}</a>')


def section(title, content, anchor=''):
    key = f' id="{anchor}"' if anchor else ''
    return f'<section class="cn-section"{key}><h2>{e(title)}</h2>\n{content}</section>'


def grid(items):
    return '<div class="cn-grid">\n' + '\n'.join(items) + '\n</div>'


def intro(title, desc):
    return f'<div class="cn-intro"><h1>{e(title)}</h1><p>{e(desc)}</p></div>'


def feature(title, desc, img, actions='', extra=''):
    return (f'<div class="cn-feature"><div>{intro(title, desc)}{extra}'
            f'<div class="cn-actions">{actions}</div></div>{image(img, title, False)}</div>')


def nav(path):
    langs = []
    for code, label in languages.items():
        dest = path if code == 'en' else code + '/' + path
        if dest in published or (path in services and code=='en'):
            if path in services:
                dest = 'products.html'
            langs.append(f'<a href="/{dest}" hreflang="{code}" title="{label}">{label}</a>')
    header = '''<header class="site-header">
  <div class="container nav">
    <a href="/zh/" class="nav-brand"><span class="cn-symbol"><img src="/assets/img/logo.webp" width="500" height="500" alt=""></span>
      <span class="cn-wordmark"><b>SANFAN</b> 三梵</span></a>
    <nav class="nav-links" aria-label="主导航">
      <a href="/zh/">首页</a><a href="/zh/products.html">产品目录</a><a href="/zh/dropshipping.html">一件代发</a>
      <a href="/zh/wholesale.html">批量采购</a><a href="/zh/export-supply.html">外贸供货</a>
      <a href="/zh/pilates/">普拉提器械</a>
      <a href="/zh/custom-printed-pu-yoga-mat.html">来图定制</a>
    </nav>
    <div class="nav-actions">
      <div class="lang-switch">
        <button type="button" class="lang-current" aria-haspopup="true" aria-expanded="false">中文 <span class="lang-caret">▾</span></button>
        <div class="lang-menu">''' + ''.join(langs) + '''</div>
      </div>
      <a href="/zh/contact.html" class="btn btn-primary">微信询价</a>
    </div>
    <button class="menu-toggle" aria-label="主菜单">☰</button>
  </div>
</header>'''
    active = CATALOG if path.startswith('products/') else 'pilates/' if path.startswith('pilates/') else path
    return header.replace(f'<a href="/zh/{active}">', f'<a aria-current="page" href="/zh/{active}">')


FOOT = '''<footer class="cn-footer">
  <div class="container">
    <strong>福建三梵体育用品实业有限公司</strong>
    <nav aria-label="网站信息">
      <a href="/zh/about.html">工厂介绍</a><a href="/zh/blog.html">采购指南</a><a href="/zh/faq.html">常见问题</a>
      <a href="/zh/factory-capabilities.html">生产能力</a><a href="/zh/materials.html">材质对比</a>
      <a href="/zh/applications/">采购场景</a><a href="/zh/contact.html">联系我们</a>
      <a href="/zh/privacy.html">隐私政策</a><a href="/zh/impressum.html">企业信息</a>
    </nav>
    <a href="/zh/contact.html">微信咨询　sanfan_999</a>
    <template lang="en"><a href="mailto:sales@fjsanfan.com">Email</a><a href="tel:+8615959029082">Phone</a></template>
  </div>
</footer>'''


def page(path, title, desc, body, img='assets/img/home/hero-v4.webp', parent=None, entity=None):
    assert (path in english or path in services) and path not in pages and title not in pages.values(), path
    pages[path] = title
    layout = 'cn-home' if not path else 'cn-page'
    if path in services:
        layout += ' cn-service'
    elif path.startswith('products/'):
        layout += ' cn-product'
    elif path == CATALOG:
        layout += ' cn-catalog'
    url = HOST + '/zh/' + path
    display = e(title + ' | ' + BRAND)
    crumbs = [('', '首页')]
    if parent:
        crumbs.append(parent)
    if path:
        trail = ' / '.join(link(*item) for item in crumbs)
        body = f'<nav class="cn-crumb" aria-label="当前位置">{trail} / {e(title)}</nav>\n' + body
        crumbs.append((path, title))
    company = {'@type': 'Organization', '@id': ORG, 'name': COMPANY,
               'alternateName': ['SANFAN', 'FUJIAN SANFAN Sports Products Co., Ltd.'],
               'url': HOST+'/', 'logo': HOST+'/assets/img/logo.webp', 'foundingDate': '2013',
               'numberOfEmployees': {'@type': 'QuantitativeValue', 'value': 85, 'minValue': 85},
               'email': 'sales@fjsanfan.com', 'telephone': '+8615959029082',
               'address': {'@type': 'PostalAddress', 'addressLocality': '晋江市',
                           'streetAddress': '西滨镇跃进工业区海光路 8 号',
                           'addressRegion': '福建省', 'addressCountry': 'CN'}}
    current = {'@type': 'WebPage', 'name': title, 'url': url, 'inLanguage': 'zh-Hans',
               'description': desc, 'publisher': {'@id': ORG}, 'image': HOST+'/'+img}
    if entity:
        current['mainEntity'] = dict(entity, url=url, name=title, description=desc, image=HOST+'/'+img)
    trail = {'@type': 'BreadcrumbList', 'itemListElement': [
        {'@type': 'ListItem', 'position': i, 'name': name, 'item': HOST + '/zh/' + ref}
        for i, (ref, name) in enumerate(crumbs, 1)]}
    # Only mark up questions rendered by faq() in this page's HTML.
    graph = [company, current, trail]
    items = re.findall(r'<details><summary>(.*?)</summary><p>(.*?)</p></details>', body)
    if items:
        graph.append({'@type': 'FAQPage', 'mainEntity': [
            {'@type': 'Question', 'name': plain(q),
             'acceptedAnswer': {'@type': 'Answer', 'text': plain(a)}} for q, a in items]})
    schema = json.dumps({'@context': 'https://schema.org', '@graph': graph},
                        ensure_ascii=False, indent=2).replace('</', '<\\/')
    styles = ''
    if not path:
        styles = '<link rel="stylesheet" href="/assets/css/home-v2.css"><link rel="stylesheet" href="/assets/css/buyers.css">'
    pairs = '' if path in services else f'<link rel="alternate" hreflang="en" href="{HOST}/{path}">\n  <link rel="alternate" hreflang="x-default" href="{HOST}/{path}">'
    markup = f'''<!doctype html>
<html lang="zh-Hans" class="show-zh">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>{display}</title>
  <meta name="description" content="{e(desc)}">
  <link rel="canonical" href="{url}">
  <link rel="alternate" hreflang="zh-Hans" href="{url}">
{pairs}
  <meta property="og:locale" content="zh_CN">
  <meta property="og:type" content="website">
  <meta property="og:url" content="{url}">
  <meta property="og:title" content="{display}">
  <meta property="og:description" content="{e(desc)}">
  <meta property="og:image" content="{HOST}/{img}">
  <link rel="icon" href="/assets/img/logo.webp">
  <link rel="stylesheet" href="/assets/css/styles.css?v20261221">
{styles}
  <!-- The CDN caches assets for seven days. Keep the stable paths as fallbacks. -->
  <template id="cn-css-fallback">
    <link rel="stylesheet" href="/assets/css/zh.css">
    <link rel="stylesheet" href="/assets/css/zh-business.css">
  </template>
  <link rel="stylesheet" href="/assets/css/zh.css?v=20261222" onerror="this.onerror=null;this.href=document.getElementById('cn-css-fallback').content.firstElementChild.href">
  <link rel="stylesheet" href="/assets/css/zh-business.css?v=20261222" onerror="this.onerror=null;this.href=document.getElementById('cn-css-fallback').content.lastElementChild.href">
  <script type="application/ld+json">{schema}</script>
</head>
<body class="{layout}">
<a href="#main" class="cn-skip">跳至正文</a>
{nav(path)}
<main id="main" class="{'cn-landing' if not path else 'container cn-main'}">
{body}
</main>
{FOOT}
<div class="cn-bar">
  <a href="/zh/products.html">产品目录</a>
  <a class="cn-talk" href="/zh/contact.html" data-cn-open>微信咨询</a>
</div>
<dialog id="cn-wx" aria-labelledby="cn-wx-label">
  <button type="button" class="cn-close" aria-label="关闭">×</button>
  <h2 id="cn-wx-label">加微信聊采购</h2>
  <div class="cn-code"><img src="/assets/img/wechat-qr.webp" width="261" height="312" alt="三梵业务微信二维码"></div>
  <p>微信扫一扫，或长按保存二维码<br>微信号　<b>sanfan_999</b></p>
  <button class="btn btn-primary" type="button" data-cn-copy="wx">复制微信号</button>
  <a href="/zh/contact.html" data-cn-summary>单独查看二维码 →</a>
</dialog>
<script type="module" src="/assets/js/zh-business.js?v=20261222"></script>
<script nomodule src="/assets/js/zh-business.js"></script>
<script src="/assets/js/main.js?v20261221zh"></script>
</body>
</html>
'''
    out = Path('zh') / filename(path)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(markup)



def catalog_grid():
    return grid(card(c['k']+'.html', c['zh'], next(p['img'] for p in products if p['cz']==c['zh']),
                     f"{c['n']} 款产品") for c in NAV['cats'])


def video(file, title):
    return (f'<figure><video controls playsinline preload="none" poster="/assets/video/{file}-poster.webp" '
            f'aria-label="{title}" src="/assets/video/{file}.mp4"></video><figcaption>{title}</figcaption></figure>')


def faq(pairs):
    return '\n'.join(f'<details><summary>{q}</summary><p>{a}</p></details>' for q, a in pairs)


def home():
    desc = '福建三梵瑜伽垫工厂使用聚水潭对接多平台订单，云仓备货，为抖音小店、私域团购提供无需囤货的一件代发，为品牌商、外贸公司、亚马逊卖家、海外批发商、经销商和商超提供批量采购、贴牌定制与出口供货。'
    hero, more = (directory/'home.html').read_text().split('<nav class="cn-choices"', 1)
    body = section('按品类选产品', '<p>目录展示工厂可供产品，具体云仓代发款式和可发数量请先咨询。</p>'+catalog_grid())
    body += '<nav class="cn-choices"' + more
    body += section('走进晋江生产车间', '<div class="cn-pair"><div><p>看师傅整理垫片、加工标识、卷垫备货。</p>'+
                    '<p>批量采购可先看样确认颜色、手感和包装。做一件代发，可通过微信核对云仓现货款式和可发数量。</p>'+
                    link('factory-capabilities.html', '查看工厂与产线 →')+'　'+link('contact.html', '微信询价 →')+'</div>'+
                    video('sanfan-workshop-reel','福建三梵 · 瑜伽垫生产实拍，约 14 秒')+'</div>')
    body += section('从图稿到成品', '<div class="cn-pair">'+video('pu-yoga-mat-latex-printing','车间实拍 · PU 瑜伽垫乳胶印')+
                    '<div><p>从照片、插画到品牌标志和体位线，标准 PU 橡胶瑜伽垫一张起印。</p><p>先看成品构图，再比较工艺和起订量。准备好尺寸、图案和收货地，就可以向工厂询价。</p>'+
                    link(PRINT, '查看定制流程 →')+'　'+link('factory-capabilities.html', '走进工厂 →')+'</div></div>')
    body += section('采购常见问题', faq(FACTORY_QA+trade_questions+questions[:4])+link('blog.html', '查看采购指南 →'))
    page('', '瑜伽垫云仓一件代发、批量采购与外贸供货工厂', desc, hero+'<div class="container cn-main">'+body+'</div>', 'assets/img/home/step-stock-v2.webp')


def printed():
    title = 'PU 橡胶瑜伽垫，来图一件起印'
    desc = '照片、插画、姓名、品牌标志和体位线都可以印在哑光 PU 面层上，底层为天然橡胶。三梵的印刷工艺保留垫面的防滑性能，可先做一张实样看效果。'
    img = 'assets/img/oil-painting-style-yoga-mat-1.webp'
    body = feature(title, desc, img, link(PRINT+'#printed-sample-quote','提交图稿需求','btn btn-primary')+
                   link(PRINT+'#print-gallery-title','查看成品 ↓')+link(PRINT+'#latex-printing-title','看乳胶印实拍 ↓'))
    body += section('UV 平板印刷的三个步骤',
                    '<ol><li>提供原图与垫面尺寸，确认图案方向、比例和边距。</li><li>将 PU 橡胶垫平放在 UV 平板印刷设备上，检查位置。</li><li>把确认过的图案印到垫面，检查细线、圆角和色彩。</li></ol>')
    body += section('从 UV 印刷到升级乳胶印',
                    '<p>第一段为 UV 平板印刷，另一段是乳胶印车间实拍。不同图稿的覆盖面积和细节各有差异，询价时可以注明偏好的工艺，由工厂确认实样采用的方式。</p><div class="cn-pair">'+
                    video('uv-printing-loop','UV 平板印刷')+video('pu-yoga-mat-latex-printing','升级乳胶印 · 花卉图案')+'</div>', 'latex-printing-title')
    samples = {'sunflower-illustration':'向日葵油画 · 边缘裁切','rainbow-alignment':'白底体位线 · 细线间距',
               'black-gold-abstract':'黑金抽象 · 明暗过渡','mountain-sunrise':'山间日出 · 渐变层次',
               'winter-lake':'冬日湖面 · 照片构图','painted-night-sky':'星夜 · 深色细节',
               'yellow-meadow':'花田 · 标志留白','rose-alignment':'玫瑰粉 · 中轴定位',
               'orange-alignment':'橙色曼陀罗 · 图案对称','plum-alignment':'梅紫色 · 线条反差'}
    body += section('成品实拍',grid(f'<figure><a href="/assets/img/custom-print/{key}.webp">{image("assets/img/custom-print/"+key+".webp",caption)}</a><figcaption>{caption}</figcaption></figure>' for key,caption in samples.items()),'print-gallery-title')
    body += section('一件定制与批量贴牌怎样报价？','<p>一件起印适用于标准 PU 橡胶垫。批量贴牌通常每款每色 300 件起。报价前请注明尺寸、数量、印刷范围及收货城市。可先加微信发送原图，注明图案方向和印刷范围。</p><div class="cn-actions">'+
                    link(CONTACT+'?product=yoga&item=PU印花瑜伽垫','微信定制询价','btn btn-primary')+
                    '<template lang="en"><a href="mailto:sales@fjsanfan.com">Email</a></template>'+link('blog/one-piece-custom-printed-pu-yoga-mats.html','实样验收指南 →')+'</div>', 'printed-sample-quote')
    body += section('印花常见问题',faq(questions[:3]))
    page(PRINT,title,desc,body,img,entity={'@type':'Service','provider':{'@id':ORG}})


def information():
    factory = 'assets/img/home/factory-building-sign.webp'
    desc = '三梵于 2013 年在福建晋江成立，提供瑜伽垫、瑜伽辅具、泡沫轴、弹力带及健身器材的 OEM、ODM 和自有品牌定制服务。'
    body = feature(COMPANY, desc, factory, link('factory-capabilities.html','查看生产与打样流程','btn btn-primary'))
    body += section('晋江生产基地','<p>'+FACTS+'</p><p>三梵提供 TPE、PU、天然橡胶、软木、麂皮绒瑜伽垫的 OEM、ODM 与贴牌定制。'+TERMS+'</p><p>品牌可提供图稿和规格，馆店也可从现有垫型开始，逐步确定材质、配色和包装。</p>'+video('sanfan-promo-30s','福建三梵 · 工厂与产品实拍'))
    body += section('从哪一步开始？',faq(questions[1:5])+link(CONTACT,'联系工厂 →'))
    page('about.html',COMPANY,desc,body,factory)
    title = '瑜伽垫生产与打样流程'
    desc = '从发泡、切片和表面纹理到印刷、包装，各类垫的生产路线不同。三梵以确认过的材料、工艺和样品作为量产核对依据。'
    steps = [('foaming','发泡 · 核对材料与密度'),('slicing','切片 · 检查厚度'),('embossing','压纹 · 确认表面纹理'),('printing-v2','印刷 · 对照图稿'),('stock-v2','备货 · 按规格分批')]
    body = intro(title,desc)+'<p>'+FACTS+'</p>'+grid(f'<figure>{image("assets/img/home/step-"+slug+".webp",label)}<figcaption>{label}</figcaption></figure>' for slug,label in steps)
    body += section('跟着镜头看工厂', video('sanfan-factory-tour', '工厂实拍 · 从图稿、片材加工到卷垫包装，2 分 55 秒'))
    body += section('如何验样', '<p>先看电子稿的图案位置，再在实物上核对厚度、尺寸和手感。标记通过的样品、日期和图稿版本，批量下单时同时核对包装方式及出货安排。</p>'+link('blog/vet-factory.html','查看验厂要点 →'))
    body += section('生产与打样常见问题', faq([('瑜伽垫如何起订，打样需要多久？', TERMS), questions[5]]))
    page('factory-capabilities.html',title,desc,body,'assets/img/home/step-slicing.webp')
    title = '瑜伽垫与器材采购常见问题'
    desc = '了解三梵来图定制、批量起订、打样周期、图稿要求、检测资料与普拉提器械配置。'
    page('faq.html',title,desc,intro(title,desc)+faq(FACTORY_QA+trade_questions+questions)+section('还有具体问题？',link(CONTACT,'咨询工厂','btn btn-primary')))
    title = '瑜伽垫材质对比'
    desc = '根据练习环境、重量和印花需求，比较 TPE、PU 橡胶、麂皮绒与软木垫，再选择尺寸与厚度。'
    body = intro(title,desc)
    for cat in NAV['cats'][:4]:
        body += section(cat['zh'],'<p>'+categories[cat['k']][1]+'</p>'+link(cat['k']+'.html','查看'+cat['zh']+' →'))
    page('materials.html',title,desc,body)
    title = '隐私政策'
    desc = '福建三梵体育用品实业有限公司负责本网站的运营与询价信息处理。如需查询或处理个人信息，请通过微信 sanfan_999 联系我们。'
    body = intro(title,desc)
    body += section('询价信息','<p>中文版通过微信直接沟通。请勿发送终端买家的姓名、电话和详细地址。你在微信中主动发来的需求用于答复咨询及准备报价。我们不出售、出租或交易个人信息，也不与广告网络分享这些信息。</p>')
    body += section('访问统计和本地存储','<p>只有选择接受后才加载 Google Analytics 4，以了解页面使用情况。拒绝统计仍可正常使用网站。本地存储保存统计选择，语言偏好保存在本地及 Cookie 中。可通过浏览器清除网站数据。</p>')
    body += section('托管与数据请求','<p>美国 Vercel 提供静态网站托管，为页面交付、安全及排错处理访问时间、请求文件和 IP 地址。在 GDPR 适用时，可联系公司申请访问、更正、删除、限制处理、反对处理或转移数据，也可向所在地监管机构投诉。</p>'+link('impressum.html','企业信息与联系方式 →'))
    page('privacy.html',title,desc,body)
    title = '网站运营与企业信息'
    desc = COMPANY+'（FUJIAN SANFAN Sports Products Co., Ltd.）运营本网站，提供企业采购和产品定制信息。'
    body = intro(title,desc)+section('联系地址','<p>No. 8 Haiguang Road, Yuejin Industrial Zone, Xibin Town, Jinjiang, Quanzhou, Fujian, China</p>'+link(CONTACT,'联系我们 →'))
    body += section('采购说明','<p>供应情况、规格、交期和价格以具体询价和双方书面确认为准。</p>')
    page('impressum.html',title,desc,body)
    page(CONTACT,'微信联系三梵工厂','扫码添加福建三梵业务微信 sanfan_999，直接咨询一件代发、批量采购、外贸供货和来图定制。',
         (directory/'contact.html').read_text(),factory)


# Translate published table values, keeping dimensions and units intact.
terms = {
    '500 pcs, in line with our eva yoga blocks · confirmed per size at quotation': '参考 500 件，按尺寸核实',
    'tpe: 100 pcs per design and colour · nbr / eva: on request': 'TPE 每款每色 100 件，NBR / EVA 另询',
    'tpe: 100 pcs per design per colour; pvc: confirmed at quote': 'TPE 每款每色 100 件，PVC 另询',
    'per design and colour':'每款每色', 'pcs':'件', 'confirmed at quote':'询价确认', 'on request':'另询',
    'natural rubber base, pu top':'天然橡胶底，PU 面层', 'natural rubber':'天然橡胶', 'rubber':'橡胶',
    'polyester cotton':'涤棉','polyester-cotton':'涤棉','polyester':'涤纶','sponge':'海绵','nylon taffeta':'尼丝纺',
    'anti-burst':'防爆','electronic components':'电子元件','cast iron':'铸铁','neoprene':'氯丁橡胶',
    'cork':'软木','wolf-tooth surface':'狼牙纹','foam blocks; knee pad and stretching strap supplied with the set':'泡沫砖，含护膝垫与拉伸带',
    'closed-cell':'闭孔','density chosen per order':'密度按订单确认','high-density':'高密度',
    'natural cork, solid block':'天然实心软木','latex thread':'乳胶丝','latex':'乳胶','matte':'磨砂',
    'meditation mat':'冥想垫','bolster':'抱枕','chosen per order':'按订单选择','foam':'泡棉',
    'fiberglass':'玻璃纤维','stainless steel pipe':'不锈钢管','soft rubber':'软橡胶',
    'solid / gradient / colourful':'纯色 / 渐变 / 彩色','with handles':'带手柄',
    'silicone coating':'硅胶包覆','silicone':'硅胶','iron':'铁','core':'内芯',
    'hook-and-loop (velcro) strap':'粘扣带','solid':'实心','steel wire':'钢丝','steel':'钢',
    'hydraulic':'液压','plastic':'塑料','aluminium alloy':'铝合金','pvc-coated wire':'PVC 包胶绳',
    'suede':'麂皮绒','camouflage print':'迷彩印花','double layer':'双层','eco double-layer':'双层',
    'single layer':'单层','customizable':'可定制','customized':'可定制','adjustable':'可调',
    'custom length':'定制长度','reference options':'参考规格',' and ':' 和 ','other thicknesses on request':'其他厚度另询','final spec confirmed at quote':'规格以报价为准',
    'folded size':'折叠尺寸','folded':'折叠后','dumbbells':'哑铃','barbell':'杠铃','bag':'包',
    'rect.':'矩形','round':'圆形','custom on request · reference:':'参考尺寸，可定制：','approx.':'约',
    'about':'约','common market sizes, confirmed at quote':'常见规格，询价确认',
    'diameter':'直径','wide for the large wheel':'大号轮宽','inner diameter':'内径','handles':'手柄','handle':'手柄',
    'rope':'绳长','standard':'标准','other sizes on request':'其他尺寸另询','mini':'迷你',
    'per ball':'每球','per set':'每套','silicone bag kettlebell':'硅胶袋壶铃',' or ':' 或 ','or ':'或 ','per pair':'每对',
    'large wheel':'大号轮','wide':'宽','set per order':'按订单确认','thick':'厚','pair':'对',
}
matcher = re.compile('|'.join(re.escape(word) for word in sorted(terms,key=len,reverse=True)),re.I)
labels = {'Material':'材质','Size':'规格','Thickness':'厚度','Weight':'重量','Diameter':'直径',
          'Rope length':'绳长','Ball diameter':'球径','Size 1':'规格一','Size 2':'规格二',
          'Light':'轻阻力','Medium':'中阻力','Heavy':'高阻力','MOQ':'批量起订量'}


def plain(text):
    return html.unescape(re.sub('<[^>]+>', '', text)).strip()


def specs(product):
    src = Path(product['u']).read_text()
    table = src.split('<table class="spec-table">',1)[-1].split('</table>',1)[0]
    values = {}
    for left,right in re.findall(r'<th>(.*?)</th>\s*<td[^>]*>(.*?)</td>',table,re.S):
        key,value = plain(left),plain(right)
        if key not in labels or value.lower() == 'customizable':
            continue
        value = matcher.sub(lambda m:terms[m[0].lower()],value)
        values[labels[key]] = re.sub(r'(?<=\d)[x*](?=\d)', '×', value)
    return values


def catalog():
    desc = f'按材质、用途与批量起订量筛选三梵的 {len(products)} 款瑜伽垫、辅助用品和健身器材，查看实物图片与询价规格。'
    page(CATALOG,'瑜伽垫与健身用品目录',desc,intro('瑜伽垫与健身用品目录',desc)+catalog_grid()+
         section('采购常见问题',faq([questions[0], questions[1], questions[3]]))+
         section('按使用场景选购',link('applications/','品牌、馆店、酒店与健身房采购方案 →')))
    for cat in NAV['cats']:
        name,slug = cat['zh'],cat['k']
        group,desc,tip = categories[slug]
        items = [p for p in products if p['cz']==name]
        cards = []
        for p in items:
            title = p['z']
            advice = details.get(Path(p['u']).stem, tip)
            fields = specs(p)
            subtitle = ' · '.join(fields.get(k,'') for k in ['材质','规格'] if fields.get(k))
            cards.append(card(p['u'],title,p['img'],subtitle if len(subtitle)<=55 else '查看详细规格'))
            rows = ''.join(f'<tr><th scope="row">{k}</th><td>{e(v)}</td></tr>' for k,v in fields.items())
            label = '，'.join(k+' '+v for k,v in list(fields.items())[:4])
            summary = title+'（'+p['t']+'）'+('，'+label if label else '')+'。'+advice
            table = '<table class="spec-table"><tbody>'+rows+'</tbody></table>' if rows else ''
            text = '<p class="cn-ref" lang="en">'+e(p['t'])+'</p>'+table
            actions = quote(title,group)+link(slug+'.html','比较同类产品 →')
            body = feature(title,advice,p['img'],actions,text)
            if slug == 'pu-rubber-yoga-mats':
                body += section('想先印一张看看？','<p>上方起订条件用于批量项目。可先选标准 PU 橡胶垫做一张来图印刷样，特殊尺寸和轮廓另行核实。</p>'+link(PRINT,'查看一件定制 →'))
            source = Path(p['u']).read_text()
            photos = list(dict.fromkeys(re.findall(r'<img [^>]*src="(?:\.\./|/)(assets/img/[^"]+\.webp)"',source)))
            series = re.sub(r'-\d+\.webp$', '',p['img'])
            other = [img for img in photos if img!=p['img'] and img.startswith(series+'-') and Path(img).exists()]
            if other:
                body += section('产品细节',grid(image(img,title+'细节') for img in other))
            if Path(p['u']).stem in FEATURED:
                if group == 'bands':
                    qty = '常规弹力带通常 1,000 件起，具体按材质、阻力档位和每套条数另询。'
                elif slug == 'pu-rubber-yoga-mats':
                    qty = '常规批量贴牌每款每色 300 张起。标准 PU 橡胶垫来图印刷 1 张起，特殊尺寸或开模需单独确认。'
                else:
                    assert slug == 'tpe-yoga-mats'
                    qty = '常规 TPE 瑜伽垫每款每色 100 张起。特殊规格和混色订单需另行核实。'
                body += section('采购常见问题', faq([
                    (e(title) + '批量贴牌多少件起订？', qty),
                    ('这款产品询价时要核对什么？', e(advice))]))
            if p['u'] == 'products/eva-yoga-block.html':
                body += section('瑜伽砖如何修整？', video('eva-blocks', '车间实拍 · 瑜伽砖加工与边角修整，约 10 秒'))
            body += section('相关采购资料',link('blog/yoga-mat-spec-guide.html' if group=='yoga' else 'blog/7day-sampling.html','准备打样资料 →')+'　'+link('faq.html','起订与交付 →'))
            page(p['u'],title,summary,body,p['img'],(slug+'.html',name),
                 {'@type':'Product','alternateName':p['t'],'manufacturer':{'@id':ORG},
                  'additionalProperty':[{'@type':'PropertyValue','name':k,'value':v} for k,v in fields.items()]})
        body = intro(name,desc)
        if group=='yoga':
            body += '<div class="cn-actions">'+link(PRINT,'标准 PU 垫一件定制 →')+link('materials.html','比较垫面材质 →')+'</div>'
        body += grid(cards)
        if slug == 'tpe-yoga-mats':
            body += section('看看垫面加工细节', video('mat-production', '瑜伽垫车间实拍 · 片材加工、裁边与配色，13 秒'))
        page(slug+'.html',name+'选型目录',desc,body,items[0]['img'],(CATALOG,'产品目录'))


def applications():
    lookup = {c['k']:(c['zh'],next(p['img'] for p in products if p['cz']==c['zh'])) for c in NAV['cats']}
    lookup['pilates/'] = ('普拉提器械',picture('pilates/'))
    lookup[PRINT[:-5]] = ('PU 垫来图定制',picture(PRINT))
    cards = []
    for app in NAV['apps']:
        desc,*refs = uses[app['k']]
        name = app['zh']+'采购方案'
        url = 'applications/'+app['k']+'.html'
        cards.append(card(url,name,lookup[refs[0]][1]))
        body = intro(name,desc)+grid(card(r if r.endswith('/') else r+'.html',*lookup[r]) for r in refs)
        body += section('按项目核价',quote(name,'other'))
        if app['k'] in ('home-online-sellers','retail-private-label'):
            body += section('按销售渠道供货',link('dropshipping.html','抖音与私域代发 →')+'　'+link('export-supply.html','外贸与商超供货 →'))
        page(url,name,desc,body,lookup[refs[0]][1],('applications/','采购场景'))
    title = '按采购场景选产品'
    desc = '从场馆配置、会员礼赠到品牌零售，按使用人数、场地与交付方式整理采购清单。'
    page('applications/',title,desc,intro(title,desc)+grid(cards))


def pilates():
    names = {'Aluminum':'铝','Maple':'枫木','Oak':'橡木','Metal':'金属','Carbon steel':'碳钢','':'待确认'}
    hub = 'pilates/'
    cards = []
    note = '下表为目录包装尺寸和毛重。房间布局请另取器械展开图，搬运前按实际箱数核对。'
    for key,(name,desc) in apparatus.items():
        path = hub+'pilates-'+key+'.html'
        img = picture(path)
        cards.append(card(path,name,img))
        selected = [m for m in models if m['Catalogue family']==key]
        body = feature(name,desc,img,quote(name,'pilates')+link('blog/pilates-studio-layout-guide.html','查看场地规划 →'))
        if selected:
            rows = []
            for m in selected:
                code = m['Model']
                anchor = m['Model in comparison'].split('#')[1]
                material = names[m['Catalogue material']]
                pack = ' / '.join(x for x in (m['Catalogue packing A'],m['Catalogue packing B']) if x) or '待确认'
                weight = m['Catalogue gross weight'] or '待确认'
                photo = m['Catalogue image'].removeprefix(HOST)
                detail = hub+anchor+'.html'
                label = link(detail,code) if detail in english else e(code)
                inquiry = CONTACT+'?'+urlencode({'product':'pilates','model':code,'source':'/zh/'+path})
                rows.append(f'<tr id="{anchor}"><th scope="row">{label}</th><td>{material}</td><td>{e(pack)}</td><td>{e(weight)}</td><td><a href="{photo}">看原图</a> · {link(inquiry,"微信询价")}</td></tr>')
                if detail in english:
                    summary = f'{code}，目录材质为{material}，包装规格 {pack}，毛重 {weight}。'+desc
                    copy = feature(code+' · '+name,summary,photo.lstrip('/'),quote(name,'pilates',code)+link(path+'#'+anchor,'比较同系列 →'))
                    copy += section('确认场地与搬运条件','<p>请提供收货城市、楼层、最窄门宽和电梯轿厢尺寸。请按展开尺寸规划使用空间，目录包装数据仅供物流核对。</p>'+link('blog/ship-and-assemble-pilates-reformer-from-china.html','运输与组装指南 →'))
                    page(detail,code+' · '+name,summary,copy,photo.lstrip('/'),(path,name),
                         {'@type':'Product','model':code,'manufacturer':{'@id':ORG}})
            table = '<div class="cn-scroll" tabindex="0" role="region" aria-label="型号对比"><table class="spec-table"><thead><tr><th>型号</th><th>材料</th><th>包装尺寸</th><th>毛重</th><th>资料</th></tr></thead><tbody>' + '\n'.join(rows)+'</tbody></table></div>'
            body += section(f'{len(selected)} 款型号对比','<p>'+note+'</p>'+table,'models-compared')
        else:
            body += section('配套选型',link('pilates/pilates-reformer.html#models-compared','查看核心床规格表 →')+'　'+link('blog/pilates-studio-equipment-list.html','查看整馆清单 →'))
        page(path,name,desc,body,img,(hub,'普拉提器械'))
    title = '普拉提器械与整馆配置'
    desc = f'三梵普拉提器械目录包含 {len(models)} 条型号记录。按课程选择核心床、凯迪拉克床、稳踏椅和梯桶，再按型号确认材质、包装和运输要求。'
    body = intro(title,desc)+grid(cards)+section('准备开馆资料','<p>提供平面图、班额、预计交货地和偏好的器械型号，逐项核对安装与通行空间。</p>'+link('blog/pilates-studio-equipment-list.html','查看配置清单 →')+'　<a href="/pilates/model-specifications.csv" download>下载原始型号表（CSV）</a>')
    page(hub,title,desc,body,picture(hub))


def articles():
    entries = []
    for key,(title,desc,example,step) in guides.items():
        path = 'blog/'+key+'.html'
        equipment = 'pilates' in key or 'reformer' in key
        img = picture('pilates/') if equipment else 'assets/img/factory/audit-sample-showroom.webp'
        body = intro(title,desc)
        if key=='one-piece-custom-printed-pu-yoga-mats':
            img = 'assets/img/custom-print/sunflower-illustration.webp'
            body += section('工厂实样对照','<div class="cn-pair">'+image(img,'向日葵边缘裁切')+
                            image('assets/img/custom-print/rainbow-alignment.webp','白底体位线')+'</div>','workshop-sample-case')
        body += section('核对方法','<p>'+example+'</p>')+section('询价前准备','<p>'+step+'</p>')
        if equipment:
            nextlink = link('pilates/','对照器械与型号 →')
        elif key in ('one-piece-custom-printed-pu-yoga-mats','yoga-mat-printing-methods-uv-laser-embossing'):
            nextlink = link(PRINT,'查看印刷实拍与成品 →')
        else:
            nextlink = link('materials.html','比较垫面材质 →')
        body += '<div class="cn-actions">'+nextlink+link(CONTACT,'联系三梵','btn btn-primary')+'</div>'
        page(path,title,desc,'<article class="cn-article">'+body+'</article>',img,('blog.html','采购指南'),
             {'@type':'Article','headline':title,'inLanguage':'zh-Hans','author':{'@id':ORG}})
        entries.append(f'<li>{link(path,title)}<p>{desc}</p></li>')
    title = '瑜伽垫与普拉提器械采购指南'
    desc = '从第一张印花实样到批量贴牌，从场地测量到器械装箱，按采购问题查看核对方法。'
    page('blog.html',title,desc,intro(title,desc)+'<ul class="cn-guides">'+'\n'.join(entries)+'</ul>')


def business():
    for path, (title, desc, img, mode, sections) in services.items():
        ask = link(CONTACT+'?service='+mode+'#inquiry-form','微信咨询'+{'dropship':'代发','bulk':'批量报价','export':'外贸供货'}[mode],'btn btn-primary')
        body = feature(title,desc,img,ask+link(CATALOG,'先看产品目录 →'))
        for anchor, question, copy in sections:
            if anchor=='cost':
                copy += (directory/'calculator.html').read_text()
            body += section(question,copy,anchor)
        if mode == 'bulk':
            body += section('从图稿到品牌包装', video('logo-packaging', '定制实拍 · 图稿、垫面标识与包装腰封，12 秒'))
        elif mode == 'export':
            body += section('批量备货实拍', video('warehouse', '仓库实拍 · 不同配色的片材与卷垫，约 9 秒'))
        body += section('选款参考',grid([
            card('tpe-yoga-mats.html','TPE 瑜伽垫','assets/img/ym1-1.webp','比较厚度、宽度与配色'),
            card('pu-rubber-yoga-mats.html','PU 橡胶瑜伽垫','assets/img/oil-painting-style-yoga-mat-1.webp','查看印花与体位线'),
            card('custom-printed-pu-yoga-mat.html','来图定制','assets/img/custom-print/sunflower-illustration.webp','标准 PU 垫一张起印')]))
        other = link('wholesale.html','比较批量采购 →') if mode=='dropship' else link('dropshipping.html','了解一件代发 →')
        body += '<div class="cn-actions">'+ask+other+'</div>'
        page(path,title,desc,body,img,entity={'@type':'Service','provider':{'@id':ORG}})


def discovery():
    expected = (english - english_only) | set(services)
    assert set(pages) == expected, (expected - pages.keys(), pages.keys() - expected)
    # Publish additional URLs without altering any existing sitemap cluster.
    fresh = []
    for path in sorted(pages):
        url = HOST+'/zh/'+path
        if 'zh/'+path not in published:
            fresh.append(f'  <url><loc>{url}</loc></url>')
        if path in services:
            continue
        # English entry points remain usable when JS is disabled.
        file = Path(filename(path))
        text = file.read_text()
        menu = '<div class="lang-menu">'
        if 'hreflang="zh-Hans"' not in text:
            if menu not in text:
                menu = '<div class="nav-actions">'
            assert menu in text
            anchor = f'<a href="/zh/{path}" hreflang="zh-Hans" title="简体中文">中文</a>'
            file.write_text(text.replace(menu,menu+anchor,1))
    if fresh:
        Path('sitemap.xml').write_text(sitemap.replace('</urlset>', '\n'.join(fresh)+'\n</urlset>'))
    # The shared catalog has Chinese product names. Add the remaining Chinese
    # pages and searchable model anchors without changing any other locale.
    data = dict(NAV, idx=NAV['idx'].copy())
    known = {row['u'] for row in data['idx']}
    keywords = {'dropshipping.html':'抖音 私域 直播带货 团长 社群 团购 代发 货源 运费 发货 聚水潭 云仓 无需囤货 多平台对接',
                'wholesale.html':'批发 采购 贴牌 logo 定制 起订量 经销商',
                'export-supply.html':'亚马逊 amazon FBA 出口 外贸 跨境 商超 经销商 贴标 批发',
                PRINT: '来图 印花 印刷 乳胶印 UV 体位线 照片 标志 logo 一件定制',
                'pilates/': '普拉提床 器械 塔架 梯桶 凯迪拉克床 稳踏椅',
                'pilates/pilates-reformer.html': '普拉提床 滑床 铝合金 木制'}
    for path, title in pages.items():
        if path and path not in known:
            data['idx'].append({'y':'page', 'u':path, 'z':title, 'k':keywords.get(path,'')})
    for m in models:
        url = m['Model in comparison'].removeprefix(HOST+'/')
        path, anchor = url.split('#')
        assert f'id="{anchor}"' in Path('zh',path).read_text()
        if 'pilates/'+anchor+'.html' not in pages:
            data['idx'].append({'y':'page', 'u':url, 'z':m['Model']+' · '+pages[path],
                                'k': anchor+' '+re.sub(r'[- ]', '', anchor)})
        else:
            next(row for row in data['idx'] if row['u']=='pilates/'+anchor+'.html')['k'] = anchor+' '+anchor.replace('-', '')
    payload = json.dumps(data,ensure_ascii=False,separators=(',',':'))
    Path('assets/data/navdata.zh.js').write_text('window.SANFAN_NAV_ZH = '+payload+';\n')

    # Keep a compact machine-readable list of native Chinese entry points.
    index = [{'name': title, 'url': HOST+'/zh/'+path} for path,title in pages.items()]
    Path('ai/zh.json').write_text(json.dumps({
        'language':'zh-Hans','name':COMPANY,'brand':'SANFAN',
        'address': ADDRESS, 'factory': FACTS, 'customization': TERMS,
        'contact':HOST+'/zh/contact.html','pages':index
    },ensure_ascii=False,indent=2)+'\n')



def sync_language_clusters():
    """Extend existing published language clusters with paired Chinese pages."""
    sitemap_path = Path('sitemap.xml')
    source = sitemap_path.read_text()
    blocks = re.findall(r'<url>[\s\S]*?</url>', source)
    by_url = {ET.fromstring('<root xmlns:xhtml="http://www.w3.org/1999/xhtml">'+b+'</root>')[0].findtext('loc'): b for b in blocks}
    replacements = {}
    pending = {}
    for path in sorted(pages):
        if path in services:
            url = HOST + '/zh/' + path
            block = by_url[url]
            clean_block = re.sub(r'[ \t]*<xhtml:link\b[^>]*/>[ \t]*\n?', '', block)
            tag = f'    <xhtml:link rel="alternate" hreflang="zh-Hans" href="{e(url)}"/>'
            replacements[block] = clean_block.rstrip().removesuffix('</url>').rstrip() + '\n'+tag+'\n  </url>'
            continue
        en_url = HOST + '/' + path
        zh_url = HOST + '/zh/' + path
        assert en_url in by_url and zh_url in by_url, path
        original = by_url[en_url]
        node = ET.fromstring('<root xmlns:xhtml="http://www.w3.org/1999/xhtml">'+original+'</root>')[0]
        cluster = {x.attrib['hreflang']: x.attrib['href'] for x in node.findall('{http://www.w3.org/1999/xhtml}link')}
        cluster.setdefault('en', en_url)
        cluster.setdefault('x-default', en_url)
        cluster['zh-Hans'] = zh_url
        assert all(u in by_url for u in cluster.values()), path
        for url in set(cluster.values()):
            file = Path(filename(url.removeprefix(HOST+'/')))
            assert file.is_file(), file
            raw = file.read_text()
            head = re.search(r'<head\b[^>]*>[\s\S]*?</head>', raw, re.I)
            assert head, file
            tags = '\n'.join(f'  <link rel="alternate" hreflang="{code}" href="{e(target)}" />' for code,target in cluster.items())
            clean = re.sub(r'[ \t]*<link\b(?=[^>]*\bhreflang\s*=)[^>]*>[ \t]*\n?', '', head.group(), flags=re.I)
            updated = re.sub(r'\s*</head>', '\n'+tags+'\n</head>', clean, flags=re.I)
            pending[file] = raw[:head.start()] + updated + raw[head.end():]
            block = by_url[url]
            xml_tags = '\n'.join(f'    <xhtml:link rel="alternate" hreflang="{code}" href="{e(target)}"/>' for code,target in cluster.items())
            clean_block = re.sub(r'[ \t]*<xhtml:link\b[^>]*/>[ \t]*\n?', '', block)
            replacements[block] = clean_block.rstrip().removesuffix('</url>').rstrip() + '\n'+xml_tags+'\n  </url>'
    updated_sitemap = re.sub(r'<url>[\s\S]*?</url>', lambda m: replacements.get(m.group(), m.group()), source)
    assert {x.findtext('{*}loc') for x in ET.fromstring(updated_sitemap)} == {x.findtext('{*}loc') for x in ET.fromstring(source)}
    for file, content in pending.items():
        file.write_text(content)
    sitemap_path.write_text(updated_sitemap)


if __name__ == '__main__':
    home()
    business()
    printed()
    information()
    catalog()
    applications()
    pilates()
    articles()
    discovery()
    sync_language_clusters()
    print(f'Generated {len(pages)} Chinese pages, {len(products)} products, {len(models)} Pilates records.')
