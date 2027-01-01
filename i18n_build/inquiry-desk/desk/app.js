const shared=document.body.classList.contains('shared')
const cloud=shared?await import('./team.js'):null
const {team,seed}=shared?{team:[]}:await import('./demo.js')
let me=null,busy=false,sequence=0,stampSync='',offline=false
const drafts=new Map()
let contactVersion=0,lastActivity=Date.now()
import {day,change,completed,stages,channels,matches} from './model.js'
const $=id=>document.getElementById(id)
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c])
const icons={
 box:'M4 5h16l2 9v5H2v-5z M2 14h6l2 3h4l2-3h6',
 user:'M15 21v-2a6 6 0 0 0-12 0v2 M13 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M19 7v7m-3.5-3.5h7',
 calendar:'M4 5h16v16H4z M8 3v4m8-4v4M4 10h16M8 15l3 3 5-5',
 clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M12 6v6l4 2',
 alert:'M12 3 1 21h22z M12 9v5m0 3v.2',
 search:'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0M16 16l6 6',
 down:'m6 9 6 6 6-6',next:'m9 6 6 6-6 6',prev:'m15 6-6 6 6 6',
 close:'M5 5l14 14M5 19 19 5',plus:'M12 4v16M4 12h16',
 mail:'M3 5h18v14H3zM3 6l9 7 9-7',
 phone:'M7 3 4 4Q2 5 4 11q3 7 10 10 6 2 7-2l-1-4-5-1-2 2q-4-2-5-5l2-2z',
 globe:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M2 12h20M12 2Q4 12 12 22Q20 12 12 2',
 reset:'M3 11a9 9 0 1 1 2 7M3 4v7h7',
 copy:'M9 9h12v12H9zM15 6V3H3v12h3',
 chat:'M4 4h16v13H9l-5 4zM8 9h8M8 13h5',
 pin:'M20 10q0 5-8 12Q4 15 4 10a8 8 0 1 1 16 0 M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 filter:'M3 6h10m4 0h4M3 12h5m4 0h9M3 18h11m4 0h3M13 4h4v4h-4zM8 10h4v4H8zM14 16h4v4h-4z',
 sort:'M7 3v18m-4-4 4 4 4-4M17 21V3m-4 4 4-4 4 4',
 history:'M3 11a9 9 0 1 1 3 8M3 5v6h6M12 7v5l3 2',
 check:'M4 12l5 5L20 6',
 product:'M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5m-9 5v10M8 4.5l9 5',
 text:'M5 3h10l4 4v14H5zM14 3v5h5M9 12h6M9 16h4',
 arrow:'M4 12h16m-6-6 6 6-6 6',
 translate:'M2 5h12m-6-3v3m3 0Q10 13 3 16m2-8q1 3 5 6m2 7 5-12 5 12m-8-4h6'
}
const ic=(key,n=16)=>`<svg aria-hidden="true" width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[key]}"/></svg>`
const key='sanfan.desk.demo.v1'
let lang=0,actor='lin',rows,volatile=false,saved='',tab='all',metric=0,q='',language='',stage='',owner='',sort=shared?'priority':'recent',page=0,active='',marked=new Set(),translation=false,filtered=[],visible=[],timer
const mobile=matchMedia('(max-width: 1099px)')
const perPage=8
const locales=['zh','en','tr']
const L=(...a)=>a[lang]
const T=s=>L(...s.split('|'))
const words={
 all:'全部询盘|All inquiries|Tüm talepler',mine:'我负责的|Assigned to me|Bana atanan',open:'处理中|Open|Açık',done:'已完结|Completed|Tamamlandı',
 new:shared?'待标注|Unmarked|İşaretsiz':'新询盘|New|Yeni',working:'跟进中|In progress|İşlemde',quoted:'已报价|Quoted|Teklif verildi',won:'已成交|Won|Kazanıldı',closed:'已关闭|Closed|Kapatıldı',
 pending:'待分配|Unassigned|Atanmamış',today:'今日跟进|Due today|Bugün',late:'已逾期|Overdue|Gecikmiş',none:'未分配|Unassigned|Atanmamış',
 note:'备注|Note|Not',call:'电话|Call|Telefon',email:'邮件|Email|E-posta',chat:'即时消息|Chat|Mesaj',meeting:'会议|Meeting|Toplantı',
 owner:'负责人|Owner|Sorumlu',status:'状态|Stage|Durum',due:'下次跟进|Next follow-up|Sonraki takip',assign:'分配负责人|Assign owner|Sorumlu ata',
 log:'添加跟进|Add follow-up|Takip ekle',reset:'重置演示|Reset demo|Demoyu sıfırla',cancel:'取消|Cancel|İptal',save:'保存跟进|Save follow-up|Kaydet',
 clear:'清除筛选|Clear filters|Filtreleri temizle',title:'询盘工作台|Inquiry desk|Talep yönetimi',close:'关闭|Close|Kapat',
 stale:'数据已变更，请重新操作|Data changed. Please try again.|Veriler değişti. Tekrar deneyin.',
 proof:'模拟数据|Demo data|Demo verileri',choose:'选择演示身份|Demo user|Demo kullanıcısı',search:'搜索客户、产品、编号或跟进内容|Search customers, products, IDs or notes|Müşteri, ürün, no. veya not ara',
 priority:'邮件优先级|Email priority|E-posta önceliği',sort:'排序|Sort|Sırala',recent:'最新收到|Newest first|En yeni',oldest:'最早收到|Oldest first|En eski',soon:'跟进日期优先|Next due|Takip tarihine göre',
 before:'上一页|Previous|Önceki',after:'下一页|Next|Sonraki',picked:'已选|Selected|Seçili',copied:'已复制|Copied|Kopyalandı',
 updated:'已保存|Saved|Kaydedildi',change:'更换负责人|Change owner|Sorumlu değiştir',received:'收到询盘|Inquiry received|Talep alındı',
 empty:'没有匹配的询盘|No matching inquiries|Eşleşen talep yok',history:'跟进记录|Activity|Takip geçmişi',date:'安排跟进时间|Set a follow-up|Takip tarihi',
 language:'语言|Language|Dil',any:'全部语言|All languages|Tüm diller',allst:'全部状态|All stages|Tüm durumlar',allowner:'全部负责人|All owners|Tüm sorumlular'
}
const tr=k=>T(words[k])
const name=id=>team.find(t=>t.id===id)?.name||tr('none')
const badge=locale=>({zh:'中文',tr:'TR',en:'EN'})[locale]||esc(locale.toUpperCase())
const stamp=(d,withTime=true)=>new Intl.DateTimeFormat(['zh-CN','en-GB','tr-TR'][lang],{month:'2-digit',day:'2-digit',...(withTime?{hour:'2-digit',minute:'2-digit',hourCycle:'h23'}:{})}).format(d)
const times=d=>new Date(d).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})
function store(next){
 if(shared)return
 const json=JSON.stringify({rows:next,actor,lang})
 try{localStorage.setItem(key,json);saved=json;volatile=false}catch{volatile=true}
 rows=next
}
function load(){
 if(shared)return
 let state
 try{saved=localStorage.getItem(key)||'';state=JSON.parse(saved)}catch{}
 if(state&&Array.isArray(state.rows)&&state.rows.length&&team.some(t=>t.id===state.actor)){
  rows=state.rows;actor=state.actor;lang=state.lang
 }else store(seed())
}
function toast(msg){
 const el=$('toast')
 if($('sheet').open)$('sheet').append(el)
 else document.body.append(el)
 el.textContent=msg;el.hidden=false;clearTimeout(timer);timer=setTimeout(()=>{el.hidden=true;document.body.append(el)},2600)
}
function btn(action,content,css='',label=''){
 return `<button type="button" data-do="${action}" class="${css}" ${label?'aria-label="'+esc(label)+'" title="'+esc(label)+'"':''}>${content}</button>`
}
function select(id,values,cur,label,css='',prefix=''){
 return `<span class="select ${css}">${prefix}<select id="${id}" aria-label="${esc(label)}">${values.map(([value,text])=>`<option value="${esc(value)}" ${value===cur?'selected':''}>${esc(text)}</option>`).join('')}</select>${ic('down',14)}</span>`
}
const owners=(include='')=>[['',tr('none')],...team.filter(t=>!shared||t.enabled||include==='*'||t.id===include).map(t=>[t.id,t.name+(shared&&!t.enabled?L('（已停用）',' (inactive)',' (pasif)'):'')])]
const picks=keys=>keys.map(k=>[k,tr(k)])
function face(id){
 const t=team.find(t=>t.id===id)
 return t?`<i class="face ${t.color}">${esc(t.initial)}</i>`:`<i class="face empty">${ic('user',14)}</i>`
}
function chip(s){if(shared&&s==='new')return '<span class="chip new">'+L('待标注','Unmarked','İşaretsiz')+'</span>';return `<span class="chip ${s}">${tr(s)}</span>`}
function dateLabel(r){
 if(!r.due)return '—'
 const label=r.due===day()?L('今天','Today','Bugün'):r.due===day(1)?L('明天','Tomorrow','Yarın'):stamp(new Date(r.due+'T12:00:00'),false)
 return `<span class="${r.due<day()?'late':r.due===day()?'today':''}" title="${r.due}">${r.due<day()?ic('clock',13):''}${label}</span>`
}
function syncLabel(){
 return offline?L('同步失败，请刷新','Refresh to retry','Tekrar yenileyin'):L('本机刷新','Local refresh','Yerel yenileme')+' · '+stampSync
}
function identity(){
 return '<span class="person">'+face(actor)+esc(name(actor))+' · '+cloud.role(me.role,L)+'</span>'+btn('logout',L('退出','Sign out','Çıkış'),'link')
}
function syncBar(){
 return '<div class="syncbar"><small id="sync" class="'+(offline?'warn':'live')+'">'+syncLabel()+'</small>'+
  btn('sync',ic('reset'),'icon',L('刷新本机数据库，不会联网拉取邮件','Refresh local data only','Yerel yenileme'))+
  (me.role==='admin'?btn('archives',ic('history')+L('备份','Backups','Yedekler'),'link')+btn('people',ic('user')+L('员工权限','Team access','Yetkiler'),'link'):'')+'</div>'
}
function overview(){
 document.documentElement.lang=L('zh-CN','en','tr')
 document.title=tr('title')+' · SANFAN'
 $('bar').innerHTML=`<div class="brand"><div>${L('三梵体育','SANFAN','SANFAN')}<small>${L('SANFAN','YOGA & FITNESS','YOGA & FITNESS')}</small></div></div>
 <span class="divider"></span><b class="suite">${L('销售管理','Sales','Satış')}</b>
 <div class="barend"><span class="demo">${shared?L('本机私有库','Private','Özel'):tr('proof')}</span>
 ${select('ui',[['0','简体中文'],['1','English'],['2','Türkçe']],String(lang),'界面语言 / Language / Dil','plain',ic('globe',17))}
 <span class="divider"></span>${shared?identity():select('actor',owners().slice(1),actor,tr('choose'),'plain account',face(actor))}</div>`
 $('heading').innerHTML=`<h1>${tr('title')}</h1><span class="when">${new Date().toLocaleDateString(L('zh-CN','en-GB','tr-TR'),{month:'long',day:'numeric',weekday:'long'})}</span>${shared?syncBar():btn('reset',ic('reset')+tr('reset'),'reset')}`
 $('footer').textContent=shared?L('三梵体育 · 本机私有库 · 邮件按导入时间更新','SANFAN · Local database · Imported mail','SANFAN · Yerel veritabanı'):volatile?L('浏览器存储不可用，关闭页面后更改会丢失。','Storage unavailable. Changes are temporary.','Depolama kullanılamıyor. Değişiklikler geçicidir.'):L('演示环境 · 更改仅保存在当前浏览器，请勿输入真实客户信息。','Demo · Changes stay in this browser. Do not enter real customer data.','Demo · Değişiklikler bu tarayıcıda kalır. Gerçek müşteri bilgisi girmeyin.')
}
function testMetric(r,i){
 if(i===0)return true
 if(completed(r.stage))return false
 return i===1?!r.owner:i===2?r.due===day():!!r.due&&r.due<day()
}
function testTab(r,k){
 return k==='all'||(k==='mine'&&r.owner===actor)||(k==='open'&&!completed(r.stage))||(k==='done'&&completed(r.stage))
}
let group='',category=''
const segmentNames=['批量需求','阶梯询价','试样小单','一件代发','待确认']
function lastMail(r){
 return !r.lastStaff?'未匹配到回复':r.lastBuyer>r.lastStaff?'客户最后发信':'我方最后回复'
}
function latest(r){return Math.max(r.lastBuyer||0,r.lastStaff||0,r.created)}
function action(r){
 if(completed(r.stage))return tr(r.stage)
 if(r.events.some(e=>e.at>latest(r)&&e.channel==='email'&&e.note))return '已记跟进'
 return r.action||lastMail(r)
}
function mailPanel(r){
 if(!r.timeline?.length)return ''
 const link=(m,title)=>m?.url?'<a href="'+esc(m.url)+'" target="_blank" rel="noopener noreferrer">'+esc(title)+' ↗</a>':''
 const entry=m=>'<div class="mailEntry"><b>'+(m.staff?'我方回复':'客户来信')+'</b> <time>'+stamp(m.date)+'</time> '+link(m,'原邮件')+
  '<p>'+esc(m.excerpt||m.subject)+'</p></div>'
 const buyer=r.timeline.find(m=>!m.staff)
 return '<section class="mailView"><strong>'+esc(action(r))+'</strong> '+link(buyer,'在 Gmail 查看客户来信')+
  '<p>'+esc(r.advice||r.summary)+'</p><details><summary>邮件时间线 · '+r.timeline.length+' 封</summary>'+
  r.timeline.map(entry).join('')+'</details></section>'
}
function inGroup(r,label){
 return !label||label===action(r)||r.segment===label||lastMail(r)===label||label==='站内表单'&&r.source.startsWith('Formspree')
}
function insights(){
 if(!shared)return
 const captions=[L('批量需求','Volume','Toplu'),L('阶梯询价','Price tiers','Kademeli fiyat'),
 L('试样小单','Small orders','Numune'),L('一件代发','Dropshipping','Stoksuz satış'),L('待确认','Unclear','Belirsiz'),
 L('站内表单','Website','Site'),L('未匹配到回复','No reply found','Yanıt bulunamadı'),L('客户最后发信','Buyer wrote last','Son ileti alıcıdan')]
 const imported=Math.max(0,...rows.map(r=>r.imported||0))
 const queues=['待我方回复','内部处理','核查首回','待客户回复','暂缓跟进','已知悉','已记跟进']
 const tags=(options,labels,mode='group')=>options.map((label,i)=>
  '<button data-do="'+mode+':'+label+'" aria-pressed="'+((mode==='group'?group:category)===label)+'">'+esc(labels[i])+' <b>'+rows.filter(r=>inGroup(r,label)).length+'</b></button>').join('')
 $('insights').innerHTML='<div><strong>邮件进展</strong>'+tags(queues,queues)+'</div><div><strong>采购意向</strong>'+tags([...segmentNames,'站内表单'],captions,'category')+'</div>'+(imported?'<small>邮件导入于 '+new Date(imported).toLocaleString()+' · 根据已导入的往来判断，回复前请核对 Gmail 最新记录。</small>':'')
}
function counts(){
 insights()
 $('metrics').innerHTML=['all','pending','today','late'].map((k,i)=>{
  const n=rows.filter(r=>testMetric(r,i)).length
  return `<button class="metric m${i}" data-do="metric:${i}" aria-pressed="${metric===i}"><i>${ic(['box','user','calendar','clock'][i],22)}</i><span>${tr(k)}<strong>${n}</strong></span>${ic('next',17)}</button>`
 }).join('')
 $('tabs').innerHTML=['all','mine','open','done'].map(k=>`<button type="button" data-do="tab:${k}" aria-pressed="${tab===k}">${tr(k)} <span>${rows.filter(r=>inGroup(r,group)&&inGroup(r,category)&&testMetric(r,metric)&&testTab(r,k)).length}</span></button>`).join('')
}
function filters(){
 $('filters').innerHTML=`<label class="search">${ic('search',17)}<input type="search" id="q" placeholder="${tr('search')}" aria-label="${tr('search')}" value="${esc(q)}"><kbd>/</kbd></label>
 ${select('language',[['',tr('any')],['zh','中文'],['en','English'],['tr','Türkçe'],...Array.from(new Set(rows.map(r=>r.locale))).filter(l=>!locales.includes(l)).map(l=>[l,badge(l)])],language,tr('language'))}
 ${select('stage',[['',tr('allst')],...picks(stages)],stage,tr('status'))}
 ${select('owner',[['',tr('allowner')],['none',tr('none')],...owners('*').slice(1)],owner,tr('owner'))}
 ${select('sort',picks(shared?['priority','recent','oldest','soon']:['recent','oldest','soon']),sort,tr('sort'),'iconselect',ic('sort',17))}`
}
function render(){
 counts()
 filtered=rows.filter(r=>inGroup(r,group)&&inGroup(r,category)&&testMetric(r,metric)&&testTab(r,tab)&&(!language||r.locale===language)&&(!stage||stage===r.stage)&&(!owner||r.owner===(owner==='none'?'':owner))&&(!q||matches(r,q)))
 const priority=r=>({'待我方回复':1,'内部处理':2,'核查首回':3,'待客户回复':4})[action(r)]||5
 filtered.sort((a,b)=>(sort==='priority'?priority(a)-priority(b):0)||(sort==='soon'?(a.due||'z').localeCompare(b.due||'z'):0)||(sort==='oldest'?a.created-b.created:latest(b)-latest(a)))
 const pages=Math.max(1,Math.ceil(filtered.length/perPage))
 page=Math.min(page,pages-1)
 visible=filtered.slice(page*perPage,(page+1)*perPage)
 if(!visible.some(r=>r.id===active)){active=visible[0]?.id||'';translation=false}
 const all=visible.length&&visible.every(r=>marked.has(r.id))
 const check=(id,checked,label)=>`<input aria-label="${esc(label)}" type="checkbox" data-mark="${id}" ${checked?'checked':''}>`
 const banner=marked.size?`<div class="batch">${tr('picked')} ${marked.size} ${btn('batch',ic('user')+tr('assign'),'redtext')}${btn('unmark',ic('close'),'icon',tr('cancel'))}</div>`:
 (category||group||metric||q||language||stage||owner||tab!=='all'||sort!==(shared?'priority':'recent'))?`<div class="batch">${metric?tr(['all','pending','today','late'][metric])+' · ':''}${filtered.length} ${L('条结果','results','sonuç')}${btn('clear',tr('clear'),'redtext')}</div>`:''
 const table=`<table><thead><tr>
 <th>${check('*',all,L('全选当前页','Select page','Sayfayı seç'))}</th>
 <th>${L('客户 / 询盘产品','Customer / Product','Müşteri / Ürün')}</th><th>${tr('language')}</th><th>${tr('status')}</th><th>${tr('owner')}</th><th>${tr('due')}</th><th>${shared?L('最近往来','Last mail','Son ileti'):L('收到时间','Received','Alındı')}</th>
 </tr></thead><tbody>${visible.map(r=>`<tr data-row="${r.id}" class="${active===r.id?'selected':''}">
 <td>${check(r.id,marked.has(r.id),r.name)}</td>
 <td><button class="client" data-do="open:${r.id}">${esc(r.name)}</button><span class="product" title="${esc(r.items[lang])}">${esc(r.items[lang])}${r.qty&&r.qty!=='—'?' · '+esc(r.qty):''}</span>${shared?'<small class="nextAction">'+esc(action(r))+'</small>':''}</td>
 <td><span class="locale ${r.locale}">${badge(r.locale)}</span></td>
 <td>${chip(r.stage)}</td><td><span class="person ${r.owner?'':'muted'}">${face(r.owner)}${esc(name(r.owner))}</span></td>
 <td class="due">${dateLabel(r)}</td><td class="time">${day()===dayOf(latest(r))?times(latest(r)):stamp(latest(r),false)}</td></tr>`).join('')}</tbody></table>`
 const paging=`<div class="paging"><span>${L('共 '+filtered.length+' 条询盘',filtered.length+' inquiries',filtered.length+' talep')}</span><div>${btn('page:'+Math.max(0,page-1),ic('prev'),'icon',tr('before'))}${Array.from({length:pages},(_,i)=>btn('page:'+i,i+1,'num '+(i===page?'here':''))).join('')}${btn('page:'+Math.min(pages-1,page+1),ic('next'),'icon',tr('after'))}</div></div>`
 $('list').innerHTML=banner+(visible.length?table+paging:`<div class="emptyState">${ic('search',30)}<b>${tr('empty')}</b>${btn('clear',tr('clear'),'link')}</div>`)
 if(visible.length){
  document.querySelector('[data-mark="*"]').indeterminate=!!marked.size&&!all
  const arrows=document.querySelectorAll('.paging .icon')
  arrows[0].disabled=page===0;arrows[1].disabled=page===pages-1
 }
 detail()
}
const dayOf=ts=>{const d=new Date(ts);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
const current=()=>rows.find(r=>r.id===active)
function eventHtml(e){
 const changes=[]
 if(e.owner!==e.previous.owner)changes.push(tr('owner')+' · '+name(e.owner))
 if(e.stage!==e.previous.stage)changes.push(tr(e.stage))
 if(e.due!==e.previous.due)changes.push(tr('due')+' · '+(e.due||'—'))
 return `<li><div><b>${esc(name(e.actor))}</b>${e.note?tr(e.channel):''}<time>${stamp(e.at)}</time></div>
 ${e.note?'<p>'+esc(e.note)+'</p>':''}${changes.length?'<small>'+esc(changes.join(' / '))+'</small>':''}</li>`
}
function detail(){
 ++contactVersion
 if($('sheet').contains($('toast')))document.body.append($('toast'))
 const r=current()
 $('detail').hidden=mobile.matches
 if(!mobile.matches&&$('sheet').open)$('sheet').close()
 if(!r){$('detail').innerHTML=`<div class="emptyState">${ic('box',32)}${tr('empty')}</div>`;if($('sheet').open)$('sheet').close();return}
 const initials=r.locale==='zh'?r.name[0]:r.name.split(' ').map(a=>a[0]).join('').slice(0,3)
 const html=`<div class="detailhead"><strong>${L('询盘详情','Inquiry details','Talep ayrıntıları')}</strong>
 ${btn('copy','#'+r.id.slice(-6)+ic('copy',14),'ref',r.id)}
 ${mobile.matches?btn('dismiss',ic('close',20),'icon',tr('close')):''}</div>
 <div class="detailbody">
 <div class="identity"><i class="initials ${r.locale}">${esc(initials)}</i><div><h2>${esc(r.name)}</h2><span>${esc(r.company)}</span></div>${chip(r.stage)}</div>
 <div class="contacts"><div>${ic('pin')}${esc(r.market)}<span class="locale ${r.locale}">${badge(r.locale)}</span></div>
 <div>${ic('mail')}${esc(r.email)}${shared?btn('reveal',L('查看联系方式','View contact','İletişimi göster'),'link'):btn('emailcopy',ic('copy',14),'icon',L('复制邮箱','Copy email','E-postayı kopyala'))}</div>
 <div>${ic('phone')}${esc(r.phone)}</div></div>
 ${shared?mailPanel(r):''}
 <div class="request"><div><b>${ic('product',17)}${esc(r.items[lang])}</b></div>
 ${shared?'<div class="buyerInfo">'+esc([r.segment,r.qty,r.advice?r.summary:''].filter(v=>v&&v!=='—').join(' · '))+'<br>'+esc(lastMail(r))+' · '+r.inbound+' 封来信 · '+new Date(r.lastBuyer).toLocaleDateString()+(r.lastStaff?'<br>最近回复 '+new Date(r.lastStaff).toLocaleDateString():'')+'</div>':''}
 ${shared?'<details><summary>查看客户需求摘录</summary>':''}<p lang="${translation?'zh':r.locale}">${esc(translation?r.summary:r.message)}</p>${shared?'</details>':''}
 <div class="footnote"><time>${stamp(r.created)}</time>${!shared&&r.summary?btn('translate',ic('translate',15)+(translation?L('查看原文','Original','Özgün metin'):L('中文摘要','Chinese summary','Çince özet')),'link'):''}</div></div>
 <div class="fields"><label>${tr('owner')}${select('assignee',owners(r.owner),r.owner,tr('assign'),'ownerpick',face(r.owner))}</label>
 <label>${tr('status')}${select('phase',picks(stages),r.stage,tr('status'))}</label></div>
 ${!completed(r.stage)?`<div class="schedule">${ic('calendar')}${tr('due')}${btn('schedule',r.due?esc(r.due):L('设置日期','Set date','Tarih seç'),r.due&&r.due<day()?'late':'link')}${r.due&&r.due<day()?'<small class="late">'+tr('late')+'</small>':''}</div>`:''}
 ${btn('log',ic('plus',18)+tr('log'),'primary wide')}
 <h3>${tr('history')} <span>${r.events.length}</span></h3>
 <ol>${r.events.map(eventHtml).join('')}<li><div><b>${tr('received')}</b><time>${stamp(r.created)}</time></div><small>${esc(r.source)}</small></li></ol></div>`
 if(mobile.matches){$('detail').replaceChildren();$('sheet').innerHTML=html}
 else{$('sheet').replaceChildren();$('detail').innerHTML=html}
 if(me?.role==='sales')$('assignee').disabled=true
}
function refresh(){
 marked.clear();page=0;render()
}
function clear(){
 category=group=q=language=stage=owner='';metric=0;sort=shared?'priority':'recent';tab='all';active='';translation=false
 overview();filters();refresh()
}
function update(ids,patch){
 if(!ids.length)return
 if(shared)return saveShared(ids,patch)
 const previous=active
 const next=rows.map(r=>ids.includes(r.id)?change(r,patch,actor,team.map(t=>t.id)):r)
 store(next)
 if(volatile)overview()
 marked.clear()
 render()
 if(previous!==active&&$('sheet').open)$('sheet').close()
 toast(volatile?$('footer').textContent:tr('updated'))
}
function popup(type){
 if(shared&&(busy||type==='reset'||(type==='batch'&&me.role==='sales')))return
 const r=current(),box=$('modal')
 const ids=type==='batch'?[...marked]:[active]
 const dateInput=`<label>${tr('due')}<input id="when" type="date" min="2000-01-01" max="2099-12-31" value="${r?.due||''}"></label>`
 const initial=r?.stage==='new'?'working':r?.stage
 let fields,title,submit
 if(type==='reset'){
  title=submit=tr('reset')
  fields='<p>'+L('此操作将清除当前浏览器中的演示分配和跟进记录，恢复 18 条样例。','Restore 18 examples and discard your local demo changes?','Bu tarayıcıdaki demo değişiklikleri silinip 18 örnek geri yüklensin mi?')+'</p>'
 }else if(type==='batch'){
  title=tr('assign')+' · '+ids.length
  fields=`<p>${esc(rows.filter(r=>ids.includes(r.id)).map(r=>r.name).join('、'))}</p><label>${tr('owner')}${select('batchOwner',owners(),actor,tr('owner'))}</label>`
  submit=tr('assign')
 }else if(type==='schedule'){
  title=tr('date');fields=dateInput;submit=L('保存日期','Save date','Tarihi kaydet')
 }else{
  title=tr('log');submit=tr('save')
  fields=`<p>${esc(r.name)} · ${esc(r.items[lang])}</p>
  <div class="fields"><label>${L('跟进方式','Channel','Kanal')}${select('method',picks(channels),'note','Channel')}</label>
  <label>${tr('owner')}${select('logOwner',owners(r.owner),r.owner||actor,tr('owner'))}</label></div>
  <label>${L('跟进内容','Notes','Notlar')}<textarea id="notes" required maxlength="2000" rows="4" placeholder="${L('记录沟通结果和下一步计划…','Conversation and next steps…','Görüşme ve sonraki adımlar…')}"></textarea></label>
  <div class="fields"><label>${tr('status')}${select('logStage',picks(stages),initial,tr('status'))}</label>${dateInput}</div>`
 }
 box.innerHTML=`<form><div class="modalTitle"><h2>${title}</h2>${btn('cancel',ic('close',20),'icon',tr('close'))}</div>${fields}
 <div class="modalFoot">${btn('cancel',tr('cancel'),'secondary')}<button class="primary">${submit}</button></div></form>`
 box.setAttribute('aria-label',title)
 if(type==='log'){
  if(me?.role==='sales')$('logOwner').disabled=true
  if(drafts.has(active))$('notes').value=drafts.get(active)
  const toggle=()=>$('when').disabled=completed($('logStage').value)
  $('logStage').onchange=toggle;toggle()
  $('notes').oninput=e=>e.target.setCustomValidity('')
 }
 box.querySelector('form').onsubmit=e=>{
  e.preventDefault()
  if(type==='log'&&!$('notes').value.trim()){
   $('notes').setCustomValidity(L('请填写跟进内容','Enter a note','Not girin'));$('notes').reportValidity();return
  }
  box.close()
  if(type==='reset'){store(seed());clear();$('sheet').close();toast(tr('updated'))}
  if(type==='batch')update(ids,{owner:$('batchOwner').value})
  if(type==='schedule')update(ids,{due:$('when').value})
  if(type==='log')update(ids,{owner:$('logOwner').value,stage:$('logStage').value,channel:$('method').value,note:$('notes').value,due:$('when').value})
 }
 box.showModal()
 if(type==='log')$('notes').focus()
}
function openRow(id){
 active=id;translation=false;render()
 if(mobile.matches&&!$('sheet').open)$('sheet').showModal()
 const panel=mobile.matches?$('sheet'):$('detail')
 panel.scrollTop=0
}
document.addEventListener('click',async e=>{
 const action=e.target.closest('[data-do]')?.dataset.do
 if(!action){
  const row=e.target.closest('[data-row]')
  if(row&&!e.target.closest('input,select,td:first-child'))openRow(row.dataset.row)
  return
 }
 const [key,arg]=action.split(':')
 if(shared){
  if(!me||busy)return
  if(key==='category'){category=category===arg?'':arg;active='';return refresh()}
  if(key==='group'){group=group===arg?'':arg;active='';return refresh()}
  if(key==='sync')return sync(true)
  if(key==='logout')return signOut()
  if(key==='archives'&&me.role==='admin')return cloud.archives(L,actor,()=>lock(true))
  if(key==='reveal'){
   const version=++contactVersion,id=active
   try{
    const c=await cloud.request('contact',{actor,id})
    if(!me||version!==contactVersion||active!==id||document.hidden)return
    const lines=document.querySelector('.contacts').children
    lines[1].innerHTML=ic('mail')+esc(c.email)
    lines[2].innerHTML=ic('phone')+esc(c.phone)
    setTimeout(()=>{if(me&&version===contactVersion)detail()},30000)
   }catch(err){
    if(err.message==='401')lock(true)
    else{await sync(true);if(me)toast(cloud.failure(err,L))}
   }
   return
  }
  if(key==='people'&&me.role==='admin')return cloud.people({L,team,actor,refresh:()=>sync(true),expired:()=>lock(true)})
 }
 if(key==='open')openRow(arg)
 if(key==='metric'){metric=Number(arg);refresh()}
 if(key==='tab'){tab=arg;refresh()}
 if(key==='clear')clear()
 if(key==='page'){page=+arg;marked.clear();render();if(mobile.matches)$('inbox').scrollIntoView()}
 if(key==='unmark'){marked.clear();render()}
 if(key==='dismiss')$('sheet').close()
 if(key==='cancel')$('modal').close()
 if(['schedule','log','reset','batch'].includes(key))popup(key)
 if(key==='translate'){translation=!translation;detail()}
 if(key==='copy'||key==='emailcopy'){
  const v=key==='copy'?current().id:current().email
  try{await navigator.clipboard.writeText(v);toast(tr('copied'))}catch{toast(v)}
 }
})
document.addEventListener('change',e=>{
 const el=e.target,value=el.value
 if(el.dataset.mark){
  const ids=el.dataset.mark==='*'?visible.map(r=>r.id):[el.dataset.mark]
  for(const id of ids)el.checked?marked.add(id):marked.delete(id)
  render();return
 }
 switch(el.id){
  case 'ui':lang=Number(value);store(rows);overview();filters();render();break
  case 'actor':if(shared)break;actor=value;store(rows);overview();refresh();break
  case 'language':language=value;refresh();break
  case 'stage':stage=value;refresh();break
  case 'owner':owner=value;refresh();break
  case 'sort':sort=value;refresh();break
  case 'assignee':update([active],{owner:value});break
  case 'phase':update([active],{stage:value});break
 }
})
document.addEventListener('input',e=>{if(e.target.id==='q'){q=e.target.value;refresh()}})
document.addEventListener('keydown',e=>{
 if(e.key==='/'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!$('modal').open&&!$('sheet').open&&!e.target.matches('input,select,textarea')){
  e.preventDefault();$('q')?.focus()
 }
})
window.addEventListener('storage',e=>{
 if(!shared&&e.key===key&&e.newValue!==saved){
  $('modal').close();$('sheet').close();load();clear();toast(tr('stale'))
 }
})
mobile.addEventListener('change',()=>{if((me||!shared)&&!$('modal').open)detail()})
$('modal').addEventListener('close',()=>{if((me||!shared)&&$('detail').hidden!==mobile.matches)detail()})

function lock(expired){
 ++sequence; ++contactVersion
 me=null;actor='';team.length=0;rows=[];filtered=[];visible=[];marked.clear();drafts.clear()
 q=active='';clearTimeout(timer)
 $('toast').hidden=true;$('toast').textContent='';document.body.append($('toast'))
 cloud.login(L,index=>lang=index,enter,expired)
}
function accept(data){
 me=data.me;actor=me.id;rows=data.rows;offline=false;stampSync=times(Date.now())
 team.splice(0,team.length,...data.people.map((t,i)=>({...t,initial:Array.from(t.name)[0],color:['blue','coral','mint','lilac'][i%4]})))
 for(const id of drafts.keys())if(!rows.some(r=>r.id===id))drafts.delete(id)
}
async function enter(){
 accept(await cloud.request('snapshot'))
 lastActivity=Date.now()
 document.querySelector('.login')?.remove()
 document.body.classList.remove('locked')
 document.body.classList.toggle('rep',me.role==='sales')
 clear()
}
function indicate(failed){
 offline=failed
 const indicator=$('sync')
 if(indicator){indicator.textContent=syncLabel();indicator.className=offline?'warn':'live'}
}
async function sync(force=false,afterSave=false){
 if(!me||(busy&&!afterSave))return
 const ticket=++sequence
 try{
  const data=await cloud.request('snapshot')
  if(ticket!==sequence)return
  if(data.me.id!==actor||data.me.role!==me.role)return lock(true)
  if(!force&&($('modal').open||marked.size||document.activeElement?.matches('select')))return
  const changed=force||JSON.stringify(rows)!==JSON.stringify(data.rows)||JSON.stringify(team.map(({initial,color,...p})=>p))!==JSON.stringify(data.people)
  const previous=active
  accept(data)
  if(changed){
   const input=document.activeElement===$('q'),pos=input?$('q').selectionStart:0
   marked.clear();overview();filters();render()
   if(input){$('q').focus();$('q').setSelectionRange(pos,pos)}
   if(previous!==active&&$('sheet').open)$('sheet').close()
  }else indicate(false)
 }catch(error){
  if(ticket!==sequence)return
  if(error.message==='401')return lock(true)
  indicate(true)
  if(force){toast(cloud.failure(error,L));if($('modal').open)throw error}
 }
}
function working(value){
 busy=value
 document.body.classList.toggle('busy',value)
 for(const el of [document.querySelector('main'),$('bar'),$('sheet')])el.inert=value
}
async function saveShared(ids,patch){
 if(busy||!me)return
 ++sequence
 working(true)
 let error
 try{
  const targets=ids.map(id=>({id,version:rows.find(r=>r.id===id).version}))
  await cloud.request('save',{actor,targets,patch})
  if(patch.note)drafts.delete(ids[0])
 }catch(e){
  if(e.message==='401')return lock(true)
  if(patch.note)drafts.set(ids[0],patch.note)
  error=e
 }finally{
  try{if(me)await sync(true,true)}finally{working(false)}
 }
 if(!me)return
 if(offline){render();toast(L('请刷新核对保存结果。','Refresh to confirm the change.','Sonucu kontrol etmek için yenileyin.'));return}
 const retained=error&&patch.note&&drafts.has(ids[0])
 toast(!error?tr('updated'):cloud.failure(error,L)+(retained?L(' 备注草稿已保留。',' Draft kept.',' Taslak saklandı.'):''))
}
async function signOut(){
 ++sequence
 working(true)
 try{await cloud.request('logout');lock(false)}
 catch(e){if(e.message==='401')lock(true);else toast(L('退出未完成，请重试。','Sign out failed. Retry.','Çıkış başarısız. Tekrar deneyin.'))}
 finally{working(false)}
}
if(shared){
 try{await enter()}catch(e){
  lock(false)
  if(e.message!=='401')$('loginError').textContent=cloud.failure(e,L)
 }
 for(const type of ['pointerdown','keydown','wheel'])document.addEventListener(type,()=>{if(me&&Date.now()-lastActivity<900000)lastActivity=Date.now()},{passive:true})
 function heartbeat(){
  if(!me)return
  if(Date.now()-lastActivity>=900000){
   cloud.request('logout').catch(()=>{})
   lock(true)
  }else if(!document.hidden)sync()
 }
 setInterval(heartbeat,20000)
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&me)detail();else heartbeat()})
 $('sheet').addEventListener('close',()=>{if(me&&mobile.matches)detail()})
 window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
}else{load();clear()}
