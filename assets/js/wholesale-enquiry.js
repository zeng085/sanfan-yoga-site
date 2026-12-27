(() => {
 const form=document.getElementById('inquiry-form');
 const panel=document.getElementById('wb-project');
 const bulk=document.querySelector('[data-plan="bulk"]');
 if(!form||!panel||!bulk)return;
 const input=name=>form.elements.namedItem(name);
 const events=new Set();
 function track(name){
  if(events.has(name)||typeof window.gtag!=='function')return;
  window.gtag('event',name,{page_path:location.pathname});events.add(name);
 }
 const qty=document.querySelector('label[for="inq-qty"]');
 const normal=qty.textContent;
 function sync(){
   const show=bulk.getAttribute('aria-pressed')==='true';
   panel.hidden=panel.disabled=!show;
   qty.textContent=show?'Quantity needed now (samples or production)':normal;
   if(show)track('bulk_brief_start');
 }
 new MutationObserver(sync).observe(bulk,{attributes:true,attributeFilter:['aria-pressed']});
 input('product').addEventListener('change',()=>{
   if(!panel.hidden&&!['pilates','other'].includes(input('product').value))bulk.click();
 });
 panel.addEventListener('change',()=>track('bulk_brief_edit'));
 form.addEventListener('reset',()=>{events.clear();queueMicrotask(sync)});
 const params=new URLSearchParams(location.search);
 const channel=params.get('channel');
 if(['amazon','distributor','trade','retail','sample','project','rollers','bulk'].includes(channel)
    &&!['product','model','use'].some(k=>params.has(k))&&input('requested_spec').disabled){
   if(channel==='project')input('product').value='fitness';
   if(channel==='rollers')input('product').value='rollers';
   bulk.click();
   if(location.hash==='#inquiry-form')window.addEventListener('load',()=>{
     requestAnimationFrame(()=>form.scrollIntoView({block:'start',behavior:'instant'}));
   },{once:true});
   if(channel==='sample')input('buying_stage').value='sample';
   if(['amazon','distributor','trade','retail','project'].includes(channel))input('buyer_channel').value=channel;
 }
 sync();
})();
