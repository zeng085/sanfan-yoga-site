"""Generate a local analysis snapshot. Never include identifiers from the mailbox or mail text."""
from collections import Counter
from datetime import datetime, timezone, timedelta
from html import escape
from pathlib import Path
import json, os, sqlite3

root=Path(os.getenv('SANFAN_DESK_HOME','.local')).resolve()
db=sqlite3.connect((root/'sanfan.sqlite').as_uri()+'?mode=ro',uri=True)
assert db.execute('pragma application_id').fetchone()[0]==1397113921
rows=[dict(id=k[-6:],date=t*1000,item=item,source=src,**json.loads(details))
      for k,t,item,src,details in db.execute('select id,created,item,source,details from inquiries order by created desc')]
if not rows:raise SystemExit('没有已导入的询盘')
def date(ms):
 return datetime.fromtimestamp(ms/1000,timezone(timedelta(hours=8))).strftime('%Y-%m-%d')
def status(r):
 if not r['lastStaff']:return '未匹配到回复'
 return '客户最后发信' if r['lastBuyer']>r['lastStaff'] else '我方最后发信'
def bars(groups):
 return ''.join(f'<p>{escape(name)} <b>{n}</b></p><meter max="{len(rows)}" value="{n}"></meter>' for name,n in groups)
counts=Counter(r['segment'] for r in rows)
months=Counter(date(r['date'])[:7] for r in rows)
form=sum(r['source'].startswith('Formspree') for r in rows)
focus=[r for r in rows if r['segment'] in ('批量需求','阶梯询价')]
priority=sum(r['segment']=='批量需求' and r['lastBuyer']>r['lastStaff'] for r in rows)
body=f"""<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">
<title>三梵体育 · 询盘分析</title>
<style>
*{{box-sizing:border-box}}body{{margin:auto;max-width:1140px;padding:5vw 4vw;color:#153539;background:#f5f6f2;font:15px/1.65 system-ui,sans-serif}}
header{{background:#103d3c;color:white;border-radius:20px;padding:4vw}}h1{{font-size:clamp(26px,4vw,44px);margin:12px 0}}small{{letter-spacing:1px;color:#a4dfce}}
h2{{font-size:21px;margin:24px 0 12px}}p{{margin:8px 0}}header strong{{color:#acf5cc}}section{{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(240px,100%),1fr));gap:16px;margin:20px 0}}
article,details{{background:white;border-radius:16px;padding:20px}}article h2{{margin-top:0}}p b{{float:right}}meter{{width:100%;height:12px;display:block}}meter::-webkit-meter-optimum-value{{background:#118671}}
summary{{cursor:pointer;font-size:18px;font-weight:650}}details{{margin:14px 0}}.row{{display:grid;grid-template-columns:1fr 1.8fr 1.1fr;gap:16px;padding:15px 0;border-top:1px solid #e0e8e6}}.row:first-of-type{{margin-top:14px}}em{{color:#a44620;font-style:normal}}span{{color:#506765;font-size:13px;display:block}}@media(max-width:660px){{.row{{grid-template-columns:1fr;gap:4px}}}}
</style><header><small>SANFAN　/　内部销售分析　·　{date(rows[-1]['date'])} 至 {date(max(r['lastBuyer'] for r in rows))}</small>
<h1>{len(rows)} 个询盘项目中，有 {len(focus)} 个涉及批量或分档报价</h1>
<p>其中 <strong>{counts['批量需求']} 个</strong>有具体批量需求，<strong>{counts['阶梯询价']} 个</strong>在比较数量和价格。批量项目中有 <strong>{priority} 个</strong>最后一封是客户来信，建议优先核实进度。</p></header>
<section><article><h2>采购意向</h2>{bars(counts.most_common())}</article>
<article><h2>项目首次来信月份</h2>{bars(sorted(months.items()))}</article>
<article><h2>邮件往来</h2>{bars(Counter(map(status,rows)).most_common())}<p>匹配 {sum(r['inbound'] for r in rows)} 封来信与 {sum(r['staff'] for r in rows)} 条回复记录。{form} 个项目含网站表单。</p></article></section>
<h2>跟进清单</h2><p>复制六位编号到工作台搜索即可查看原始需求。先核对客户的最新问题和既有承诺，再决定是否联系。回复记录按邮件地址和项目匹配，未覆盖微信或其他邮箱。</p>"""
def row_html(r,detail):
 tag=status(r)
 if r['lastStaff']<r['lastBuyer']:tag='<em>'+tag+'</em>'
 return '<div class="row"><div><b>'+escape(r['item'])+'</b><span>#'+r['id']+'　'+escape(r['qty'])+'</span></div><div>'+escape(detail)+'</div><div>'+tag+'<span>最近来信 '+date(r['lastBuyer'])+'</span></div></div>'
for queue in ('待我方回复','内部处理','核查首回'):
 items=[r for r in rows if r.get('action')==queue]
 body+='<details open><summary>'+queue+' · '+str(len(items))+'</summary>'
 for r in items:body+=row_html(r,r.get('advice') or r['summary'])
 body+='</details>'
body+='<h2>全部项目按采购意向分类</h2>'
for segment in ('批量需求','阶梯询价','一件代发','试样小单','待确认'):
 items=[r for r in rows if r['segment']==segment]
 items.sort(key=lambda r:(r['lastStaff']>=r['lastBuyer'],-r['lastBuyer']))
 body+='<details'+(' open' if segment=='批量需求' else '')+'><summary>'+segment+' · '+str(len(items))+'</summary>'
 for r in items:body+=row_html(r,r['summary'])
 body+='</details>'
body+='<h2>统计范围</h2><p>按客户和采购需求合并同一项目的往来，分开保留同一客户的不同产品项目。已剔除识别出的转发、推广、系统通知和内部测试。按邮件正文和表单人工归类，仅作商机筛选。项目数量包含试单意向和预计用量，成交、复购和最终采购量仍需业务核实。日期按北京时间。</p></html>'
os.umask(0o077)
(root/'三梵询盘分析.html').write_text(body,encoding='utf8')
print(len(rows),counts,Counter(map(status,rows)))
