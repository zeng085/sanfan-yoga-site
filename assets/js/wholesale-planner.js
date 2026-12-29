(() => {

const el=id=>document.getElementById(id), rows=el('rows');
let demo=true;
const labels=['SKU / colour','Weekly sales','On hand','Due in time','Committed','Safety stock'];
function add(values=[]){
 const row=document.createElement('article');row.className='sku';
 labels.forEach((name,i)=>{
 const label=document.createElement('label'),input=document.createElement('input');
 label.textContent=name;
 if(i){input.type='number';input.min=0;input.max=10000000;input.step=i===1?'0.01':'1'}
 input.required=true;input.value=values[i]??'';label.append(input);row.append(label);
 });
 const button=document.createElement('button');button.className='alt';button.textContent='Remove';button.onclick=()=>{row.remove();changed()};row.append(button,document.createElement('p'));rows.append(row)
}
function line(values,w,min){
 const [name,sales,stock,due,reserved,safety]=values;
 const need=Math.max(0,Math.ceil(sales*w+safety-stock-due+reserved-1e-8));
 const gap=need>0?Math.max(0,min-need):0;
 return {name,need,gap,summary:!need?'No net need':!min?'Confirm minimum':gap?gap+(gap===1?' unit':' units')+' below starting quantity':'Meets indicative quantity'};
}
function changed(){demo=false;refresh()}
function refresh(){
 const week=el('weeks'),w=Number(week.value),min=Number(el('kind').value);
 el('state').textContent='';
 el('mode').textContent=demo?'Illustrative TPE example · 3 colours':'Working draft · check all example values before use';
 el('rule').textContent=({'300':'TPE starts at 300 per design and colour.','100':'Bulk PU rubber starts at 100 per design and colour. Check colour splits and production route separately.','500':'Foam rollers start at 500. Verify by model and specification.','0':'Starting quantity to be confirmed.'})[min]+' Each row is screened separately. Final acceptance requires a factory quote.';
 let valid=w>0&&week.checkValidity()&&rows.children.length>0,count=0,total=0,lines=[],names=new Set();
 for(const row of rows.children){
 const inputs=[...row.querySelectorAll('input')],out=row.querySelector('p'),name=inputs[0].value.trim(),key=name.toLowerCase();
 if(!w||!week.checkValidity()||!name||!inputs.every(i=>i.checkValidity())||names.has(key)){valid=false;out.textContent='Check coverage, unique SKU name and all six required values.';continue}
 names.add(key);
 const r=line([name,...inputs.slice(1).map(i=>Number(i.value))],w,min);
 out.textContent=r.need+(r.need===1?' unit':' units')+' needed · '+r.summary;out.style.color=r.gap?'#994411':'#143e37';
 total+=r.need;if(r.gap)count++;
 lines.push(name+' | '+r.need+' units | '+r.summary);
 }
 el('total').textContent=valid?total.toLocaleString('en-US')+(total===1?' unit':' units')+' needed · '+(min?count+(count===1?' line':' lines')+' below starting quantity':'Minimum pending review'):'Complete the inputs for at least one valid SKU.';
 const field=id=>el(id).value.trim()||'To confirm';
 el('brief').value=valid?[demo?'EXAMPLE ONLY — replace with actual figures':'Draft for review','Please quote the following replenishment plan by SKU.',el('kind').selectedOptions[0].text,'Specification / packing — '+field('spec'),'Channel — '+field('channel'),'Destination — '+field('dest'),'Requested warehouse date — '+field('date'),'Coverage — '+w+' weeks',...lines,'Total projected need — '+total+' units','Please flag any short runs and quote alternatives separately. Please confirm the sample revision, packing dimensions, gross weight, units per carton, terms and estimated factory dispatch.'].join('\n'):'';
 el('copy').disabled=!valid;
}
function loadDemo(on){
 demo=on;rows.replaceChildren();el('kind').value='300';el('weeks').value=on?8:'';
 for(const id of ['date','spec','dest','channel'])el(id).value='';
 if(on){add(['Navy',75,120,0,0,120]);add(['Sage',45,80,0,0,60]);add(['Sand',40,80,0,0,20])}else add();
 refresh();
}
el('add').onclick=()=>{add();changed()};el('clear').onclick=()=>loadDemo(false);el('demo').onclick=()=>loadDemo(true);
el('reorder').addEventListener('input',changed);
el('copy').onclick=async()=>{try{await navigator.clipboard.writeText(el('brief').value);el('state').textContent='Copied'}catch{el('brief').select();el('state').textContent='Selected. Use your device’s Copy command.'}};
loadDemo(true);
const trackOnce=new Set();
function track(key){
 if(!trackOnce.has(key)&&typeof window.gtag==='function'){
   window.gtag('event',key,{page_path:location.pathname});trackOnce.add(key);
 }
}
el('reorder').addEventListener('input',()=>{if(!el('copy').disabled)track('reorder_calc')});
function inputs(id,n){
 const fields=Array.from({length:n},(_,i)=>el(id+i));
 return fields.every(input=>input.validity.valid)?fields.map(field=>Number(field.value)):null;
}
function carton(){
 const data=inputs('box',6);
 const out=el('vol');
 if(!data){out.textContent='Enter all six values to calculate.';return}
 const [qty,units,l,w,h,kg]=data;
 const boxes=Math.floor(qty/units),left=qty%units;
 out.textContent=boxes+' full cartons · '+(l*w*h*boxes/1000000).toFixed(3)+' m³ · '+(boxes*kg).toFixed(2)+' kg gross for full cartons.'+(left?' Excludes '+left+' remaining units. Measure their partial carton separately.':'');
 track('carton_calc');
}
function tiers(){
 for(let i=0;i<3;i++){
  const v=inputs('tier'+i,4),out=el('sum'+i);
  if(!v){out.textContent='Complete the row';continue}
  const [qty,price,setup,extra]=v,amount=qty*price+setup+extra;
  out.textContent=amount.toFixed(2)+' total · '+(amount/qty).toFixed(3)+' per unit';track('quote_comparison');
 }
}
[500,1000,3000].forEach((v,i)=>el('tier'+i+'0').value=v);
el('cartons').addEventListener('input',carton);el('quotes').addEventListener('input',tiers);
carton();tiers();

})();
