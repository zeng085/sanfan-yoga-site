import qrcode from './qr.js'
// Keep the session in the HttpOnly cookie and work data in memory.
const $=id=>document.getElementById(id)
const safe=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c])
export async function request(route,data={}){
 const res=await fetch('./api/'+route,{method:'POST',credentials:'same-origin',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(16000),
  headers:{'Content-Type':'application/json','X-SANFAN-Desk':'1'},body:JSON.stringify(data)})
 if(!res.ok)throw Error(String(res.status))
 return res.json()
}
export function role(key,L){
 return ({admin:L('管理员','Admin','Yönetici'),manager:L('销售主管','Manager','Satış müdürü'),sales:L('销售','Sales','Satış')})[key]
}
export function failure(e,L){
 return ({
  400:L('请检查输入内容或员工状态。','Check the fields and employee status.','Bilgileri ve personel durumunu kontrol edin.'),
  401:L('账号或登录码无效，或账号已停用。','Invalid credentials or inactive account.','Hesap veya giriş kodu geçersiz.'),
  403:L('当前账号无此权限。','Access denied.','Erişim reddedildi.'),
  404:L('该记录已移交，列表已刷新。','Record reassigned. List updated.','Kayıt devredildi. Liste yenilendi.'),
  409:L('记录已被更新或账号已存在，请核对后重试。','Changed record or existing account. Check and retry.','Kayıt değişti veya hesap mevcut. Yeniden kontrol edin.'),
  429:L('尝试过于频繁，请稍后登录。','Too many attempts. Try later.','Çok fazla deneme. Daha sonra tekrar deneyin.')
 })[e.message]||L('未能确认结果，请刷新后核对。','Could not confirm. Refresh and check.','İşlem doğrulanamadı. Yenileyip kontrol edin.')
}
export function login(L,setLanguage,enter,expired=false){
 document.body.classList.add('locked')
 document.querySelectorAll('dialog').forEach(d=>{d.close();d.replaceChildren()})
 for(const id of ['list','tabs','bar','metrics','insights','heading','detail','filters','footer'])$(id).replaceChildren()
 document.querySelector('.login')?.remove()
 document.title=L('员工登录','Staff sign in','Personel girişi')+' · SANFAN'
 document.documentElement.lang=L('zh-CN','en','tr')
 const wrap=document.createElement('div')
 wrap.className='login'
 wrap.innerHTML=`<div class="door">
 <section class="factory"><div class="loginbrand">SANFAN</div>
 <div><small>SANFAN　 /　 SALES</small><h1>${L('询盘协作工作台','Sales workspace','Satış çalışma alanı')}</h1>
 <p>${L('中、英、土三语询盘统一跟进','Follow inquiries in Chinese, English and Turkish.','Çince, İngilizce ve Türkçe talepleri birlikte takip edin.')}</p></div></section>
 <section class="credentials"><div><span class="demo">${L('本机私有库','Private','Özel')}</span>
 <select aria-label="Language" id="entryLanguage"><option value="0">简体中文</option><option value="1">English</option><option value="2">Türkçe</option></select></div>
 <form id="signin" method="post" action="./api/login"><h2>${L('员工登录','Staff sign in','Personel girişi')}</h2>
 <label>${L('员工账号','Username','Kullanıcı adı')}<input required name="username" autocomplete="username" autocapitalize="none" maxlength="25" placeholder="${L('输入员工账号','Username','Kullanıcı adı')}"></label>
 <label>${L('登录码','Access code','Giriş kodu')}<input required type="password" autocomplete="current-password" name="code" maxlength="64" placeholder="${L('输入个人登录码','Enter your code','Giriş kodunuz')}"></label>
 <p role="alert" id="loginError">${expired?L('登录已失效，请重新登录。','Session expired. Sign in again.','Oturum sona erdi. Tekrar giriş yapın.'):''}</p>
 <button class="primary wide">${L('下一步 · 验证身份','Continue to verification','Doğrulamaya devam et')}</button></form>
 <small>${L('仅供三梵授权员工使用，联系方式查看会记录在操作日志中。','Authorized staff only. Contact access is logged.','Yalnızca yetkili personel. Erişim kaydedilir.')}</small></section></div>`
 document.body.append(wrap)
 $('entryLanguage').value=L('0','1','2')
 $('entryLanguage').onchange=e=>{setLanguage(+e.target.value);login(L,setLanguage,enter,expired)}
 $('signin').onsubmit=async e=>{
  e.preventDefault()
  const f=e.target,button=f.querySelector('button')
  if(button.disabled)return
  button.disabled=true
  $('entryLanguage').disabled=true
  $('loginError').textContent=''
  try{
   const id=f.elements.username.value.trim().toLowerCase(),code=f.elements.code.value.trim()
   const {setup}=await request('begin',{id,code})
   f.reset()
   const next=document.createElement('form')
   next.id='verify'
   next.method='post'
   next.innerHTML=`<h2>${setup?L('绑定验证器','Set up authenticator','Doğrulayıcı ekle'):L('两步验证','Two-step verification','İki adımlı doğrulama')}</h2>
   <p>${safe(id)} · ${setup?L('用手机验证器扫码并输入动态码。','Scan in an authenticator app and enter your code.','Uygulamayla tarayıp kodu girin.'):L('请输入验证器当前显示的动态码。','Enter the current code from your app.','Uygulamadaki güncel kodu girin.')}</p>
   <div id="enroll"></div>
   <label>${L('六位动态码','6-digit code','6 haneli kod')}<input name="otp" required autocomplete="one-time-code" inputmode="numeric" maxlength="6" pattern="[0-9]{6}" placeholder="000000"></label>
   <p id="loginError" role="alert"></p>
   <button class="primary wide">${L('验证并登录','Verify and sign in','Doğrula ve giriş yap')}</button>
   <button type="button" id="backLogin" class="link">${L('换个账号','Switch account','Hesap değiştir')}</button>`
   if(setup){
    const qr=qrcode(0,'M')
    qr.addData('otpauth://totp/SANFAN%20Desk:'+encodeURIComponent(id)+'?secret='+setup+'&issuer=SANFAN%20Desk&digits=6&period=30&algorithm=SHA1')
    qr.make()
    next.querySelector('#enroll').innerHTML=qr.createSvgTag(4,16)+'<details><summary>'+L('手动输入密钥','Manual setup key','Kurulum anahtarı')+'</summary><code>'+safe(setup)+'</code></details>'
   }
   f.replaceWith(next)
   $('backLogin').onclick=()=>login(L,setLanguage,enter)
   next.onsubmit=async ev=>{
    ev.preventDefault()
    const submit=next.querySelector('.primary')
    if(submit.disabled)return
    submit.disabled=$('entryLanguage').disabled=$('backLogin').disabled=true
    try{
     await request('login',{id,code,otp:next.elements.otp.value,setup})
     next.reset()
     await enter()
    }catch(err){
     next.reset()
     $('loginError').textContent=err.message==='401'?L('动态码错误或已使用，请等待新码。','Invalid or used code. Wait for the next code.','Geçersiz veya kullanılmış kod. Yeni kodu bekleyin.'):failure(err,L)
    }finally{
     if($('entryLanguage'))submit.disabled=$('entryLanguage').disabled=$('backLogin').disabled=false
    }
   }
   next.elements.otp.focus()
  }catch(error){if($('loginError'))$('loginError').textContent=failure(error,L)}
  finally{button.disabled=false;if($('entryLanguage'))$('entryLanguage').disabled=false}
 }
}
export function people({L,team,actor,refresh,expired,showAudit=false}){
 const box=$('modal')
 const label=L('员工权限','Team access','Personel yetkileri')
 const close=L('关闭','Close','Kapat')
 const title=`<div class="modalTitle"><h2>${label}</h2><button type="button" id="exitTeam" class="icon" aria-label="${close}">✕</button></div>`
 const options=value=>['sales','manager'].map(k=>`<option ${value===k?'selected':''} value="${k}">${role(k,L)}</option>`).join('')
 const button=(action,text)=>`<button type="button" class="link" data-staff="${action}">${text}</button>`
 box.classList.add('teamPanel')
 box.setAttribute('aria-label',label)
 box.innerHTML=`<div class="staffPanel">${title}<div class="staffBar"><span>${L('仅管理员可管理账号','Admin access only','Sadece yöneticiler')}</span>${button(showAudit?'back':'audit',showAudit?L('返回','Back','Geri'):L('操作日志','Activity log','İşlem geçmişi'))}</div>
 <div role="status" id="teamError"></div><div id="directory"></div></div>`
 if(!box.open)box.showModal()
 box.onclose=()=>{box.classList.remove('teamPanel');box.onclick=null;box.onclose=null;if(box.querySelector('.staffPanel'))box.replaceChildren()}
 $('exitTeam').onclick=()=>box.close()
 function error(e){if(e.message==='401')expired();else if($('teamError'))$('teamError').textContent=failure(e,L)}
 if(showAudit){
  const labels={enroll:L('绑定验证器','Enrolled MFA','MFA kuruldu'),contact:L('查看联系方式','Contact viewed','İletişim görüntülendi'),backup:L('手动备份','Backup','Yedekleme'),archives:L('备份记录','Archives','Yedekler'),download:L('下载加密备份','Download','İndir'),login:L('登录','Sign in','Giriş'),logout:L('退出','Sign out','Çıkış'),rotate:L('重置登录码','Rotate code','Kod yenilendi'),create:L('创建账号','Created','Eklendi'),disable:L('停用','Disabled','Devre dışı'),enable:L('启用','Enabled','Etkin'),sales:role('sales',L),manager:role('manager',L)}
  request('audit',{actor}).then(events=>{
   if($('directory')&&box.open&&box.querySelector('[data-staff=back]'))$('directory').innerHTML=events.map(e=>`<div class="audit"><time>${new Date(e.created*1000).toLocaleString()}</time><b>${safe(e.actor)}</b><span>${safe(labels[e.action]||e.action)} → ${safe(e.target)}</span></div>`).join('')
  }).catch(error)
 }else{
  $('directory').innerHTML=team.map(t=>`<div class="staffRow" data-id="${safe(t.id)}"><div><b>${safe(t.name)}</b><small>${safe(t.id)} · MFA ${t.mfa?'✓':'—'} · ${t.enabled?L('启用中','Active','Etkin'):L('已停用','Inactive','Pasif')}</small></div>
  ${t.role==='admin'?'<strong>'+role(t.role,L)+'</strong>':`<select aria-label="${safe(t.id)}">${options(t.role)}</select>${button('role',L('保存角色','Save role','Kaydet'))}${button('rotate',L('重置双因素','Reset MFA + code','Sıfırla'))}${button(t.enabled?'disable':'enable',t.enabled?L('停用','Disable','Kapat'):L('启用','Enable','Etkinleştir'))}`}</div>`).join('')+
  `<form id="newStaff"><h3>${L('新增员工','Add user','Kullanıcı ekle')}</h3><input name="user" pattern="[a-z][a-z0-9_\\-]{1,24}" maxlength="25" required aria-label="ID" placeholder="${L('账号（小写字母开头）','Username (lowercase)','Kullanıcı adı')}"><input name="display" required maxlength="32" aria-label="Name" placeholder="${L('显示名称','Display name','Görünen ad')}"><select name="level" aria-label="Role">${options('sales')}</select><button class="primary">${L('创建','Create','Oluştur')}</button></form>`
  $('newStaff').onsubmit=e=>{
   e.preventDefault()
   const f=e.target.elements
   submit({id:f.user.value.trim(),name:f.display.value.trim(),role:f.level.value,action:'create'})
  }
 }
 let busy=false
 async function submit(data){
  if(busy)return
  if(!data.confirmOtp&&(data.action==='rotate'||(['create','role'].includes(data.action)&&data.role==='manager'))){
   $('directory').innerHTML=`<form id="stepUp"><h3>${L('管理员再次验证','Verify admin identity','Yönetici doğrulaması')} · ${safe(data.id)}</h3>
    <p>${L('请输入自己的登录码和新的动态码。重置会使对方的登录码和验证器一并失效。','Use your own access code and a fresh authenticator code. A reset invalidates both factors for the target account.','Kendi giriş kodunuzu ve yeni doğrulama kodunuzu girin. Sıfırlama iki faktörü de iptal eder.')}</p>
    <label>${L('管理员登录码','Admin access code','Yönetici giriş kodu')}<input type="password" name="adminCode" autocomplete="off" required></label>
    <label>${L('新动态码','Fresh code','Yeni kod')}<input name="adminOtp" autocomplete="one-time-code" required inputmode="numeric" pattern="[0-9]{6}" maxlength="6"></label>
    <button class="primary">${L('验证并确认','Verify and confirm','Doğrula ve onayla')}</button></form>`
   $('stepUp').onsubmit=e=>{
    e.preventDefault()
    const f=e.target.elements
    const args={...data,confirmCode:f.adminCode.value.trim(),confirmOtp:f.adminOtp.value}
    e.target.reset()
    submit(args)
   }
   return
  }
  busy=true
  box.querySelectorAll('button').forEach(b=>b.disabled=true)
  box.oncancel=e=>e.preventDefault()
  try{
   const result=await request('staff',{...data,actor})
   if(result.code){
    $('directory').innerHTML=`<h3>${safe(data.id)}</h3><p>${L('新登录码只显示一次，请单独交给对应员工。','Shown once. Share only with this user.','Bir kez gösterilir. Yalnızca bu kullanıcıyla paylaşın.')}</p><code>${safe(result.code)}</code>`
    box.querySelector('.staffBar').remove()
    $('teamError').textContent=''
   }
   await refresh()
   if(!result.code&&box.open)people({L,team,actor,refresh,expired})
  }catch(e){error(e)}
  finally{box.oncancel=null;box.querySelectorAll('button').forEach(b=>b.disabled=false);busy=false}
 }
 box.onclick=e=>{
  const action=e.target.dataset.staff
  if(!action||busy)return
  if(['audit','back'].includes(action))return people({L,team,actor,refresh,expired,showAudit:action==='audit'})
  const row=e.target.closest('.staffRow'),employee=team.find(t=>t.id===row.dataset.id)
  if(!employee)return
  const value=row.querySelector('select').value
  if(action==='role'&&value===employee.role)return
  if(confirm(employee.name+' · '+e.target.textContent+(action==='role'?' → '+role(value,L):'')+'\n'+L('将使对方原会话失效，确认继续？','Current sessions will end. Continue?','Oturumları sonlandırılsın mı?')))
   submit({id:employee.id,action,revision:employee.revision,role:value})
 }
}

export async function archives(L,actor,expired){
 const box=$('modal')
 const title=L('加密备份','Encrypted backups','Şifreli yedekler')
 box.classList.add('teamPanel')
 box.setAttribute('aria-label',title)
 box.innerHTML=`<div class="staffPanel"><div class="modalTitle"><h2>${title}</h2><button id="exitBackups" class="icon" aria-label="${L('关闭','Close','Kapat')}">✕</button></div>
 <div class="staffBar"><span>${L('服务运行期间每日备份 · 保留 30 天','While running · Daily · 30 days','Günlük · 30 gün')}</span>
 <button id="makeBackup" class="primary">${L('立即备份','Back up now','Şimdi yedekle')}</button></div>
 <p class="privacyHint">${L('保留最近两份自动备份。5 分钟内手动备份合并。恢复需本机私钥，只能写入新库。','The last two daily copies are retained. Manual copies share a 5-minute slot. Restore to a new database using the offline private key.','Son iki günlük kopya saklanır. 5 dakikada bir manuel kopya oluşturulur. Yeni veritabanına çevrimdışı özel anahtarla yükleyin.')}</p>
 <div id="teamError" role="alert"></div><div id="copies"></div></div>`
 const panel=$('copies'),error=$('teamError'),make=$('makeBackup')
 box.onclose=()=>{box.classList.remove('teamPanel');box.replaceChildren();box.onclose=null}
 $('exitBackups').onclick=()=>box.close()
 box.showModal()
 async function call(route,id){
  make.disabled=true
  error.textContent=''
  try{
   const result=await request(route,{actor,id})
   if(!panel.isConnected||!box.open)return
   if(route==='download'){
    const sum=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(result.body)))
    if(btoa(String.fromCharCode(...sum))!==result.checksum)throw Error('checksum')
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob([result.body],{type:'application/json'}))
    a.download='sanfan-'+id+'.json'
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),30000)
    return
   }
   if(!result.some(r=>r.kind==='auto'&&Date.now()/1000-r.created<90000))error.textContent=L('近 25 小时暂无自动备份，请检查定时任务。','No daily copy in 25h. Check scheduler.','25 saattir otomatik yedek yok.')
   panel.innerHTML=result.map(r=>`<div class="audit"><b>${r.kind==='auto'?L('自动','Auto','Otomatik'):L('手动','Manual','Manuel')}</b><time>${new Date(r.created*1000).toLocaleString()}</time><span>${r.records} ${L('询盘','inquiries','talep')} · ${r.events} ${L('跟进','events','kayıt')}</span><button class="link" data-copyid="${safe(r.id)}">${L('下载密文','Download','İndir')}</button><small>SHA-256　${safe(r.checksum)}</small></div>`).join('')
  }catch(e){if(e.message==='401')expired();else error.textContent=failure(e,L)}
  finally{make.disabled=false}
 }
 make.onclick=()=>call('backup')
 panel.onclick=e=>{if(e.target.dataset.copyid)call('download',e.target.dataset.copyid)}
 await call('archives')
}
