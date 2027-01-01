import {day,change,completed} from './model.js'
export const team=[
 {id:'lin',name:'林晓',initial:'林',color:'coral'},
 {id:'chen',name:'陈宇',initial:'陈',color:'blue'},
 {id:'ay',name:'Ayşe',initial:'A',color:'lilac'},
 {id:'leo',name:'Leo',initial:'L',color:'mint'}
]
const products=[
 ['PU','PU 橡胶瑜伽垫','PU rubber mat','PU kauçuk mat'],
 ['TPE','TPE 瑜伽垫','TPE mat','TPE matı'],
 ['Pilates','普拉提圈','Pilates ring','Pilates çemberi'],
 ['Rollers','泡沫轴','Foam roller','Masaj rulosu'],
 ['Bands','弹力带','Resistance bands','Direnç bantları'],
 ['Print','PU 来图定制','Printed PU mat','Baskılı PU mat']
]
const samples=[
 ['zh','周女士','禾风电商','杭州',0,-1,'new',0,'抖音店铺计划首批 100 条，想了解 PU 瑜伽垫的云仓补货与贴牌。'],
 ['en','Mia','Wellnest','UK',1,1,'working',0,'Can you quote 300 TPE mats with Amazon FBA labels?','300 条 TPE 垫，需亚马逊标签。','确认仓库地址'],
 ['tr','Deniz','D Studio','Türkiye',5,2,'quoted',-1,'Tek bir baskılı mat sipariş edebilir miyiz?','想定制一条印花垫。','等待图稿'],
 ['zh','陈经理','东屿贸易','厦门',3,1,'quoted',2,'能否提供 500 支泡沫轴的装箱资料？'],
 ['en','Ari','Flow Studio','USA',2,3,'working',1,'We need Pilates rings for 12 studios.','12 家门店采购普拉提圈。'],
 ['tr','Emre','Atlas Fit','Türkiye',4,2,'working',0,'Direnç bantları için katalog alabilir miyim?','需要弹力带目录。'],
 ['zh','徐经理','觅瑜馆','成都',5,0,'won',0,'来图定制的样品已经确认。'],
 ['en','Ivy','Sky Retail','Canada',0,1,'quoted',-2,'Please quote 100 PU mats per colour.','PU 垫每色 100 条询价。'],
 ['tr','Ece','Zen Studio','Türkiye',1,-1,'new',0,'300 adet mat için fiyat nedir?','询价 300 条瑜伽垫。'],
 ['zh','方女士','微动私域','深圳',4,3,'working',0,'弹力带能通过聚水潭一件代发吗？'],
 ['en','Max','Motion Co','Germany',3,3,'won',0,'We approved the foam roller order.','确认泡沫轴订单。'],
 ['tr','Ada','Ada Yoga','Türkiye',0,2,'quoted',3,'100 adet kauçuk mat istiyoruz.','采购 100 条橡胶垫。'],
 ['zh','许老师','向心工作室','上海',2,1,'closed',0,'开业延期，暂缓采购。'],
 ['en','June','Lake Gym','USA',5,-1,'new',0,'Can we print our illustration on a single PU mat?','咨询一件定制。'],
 ['tr','Elif','Pera','Türkiye',2,2,'working',2,'Pilates çemberi numunesi istiyoruz.','想要普拉提圈样品。'],
 ['zh','何先生','轻动运动','宁波',1,0,'working',1,'德国经销商需要 300 条 TPE 瑜伽垫。'],
 ['en','Ben','Oak Sports','UK',4,3,'quoted',0,'Please confirm the band set packaging.','确认弹力带套装包装。'],
 ['tr','Can','Fit Bay','Türkiye',3,2,'closed',0,'Sipariş ertelendi.','采购推迟。']
]
export function seed(){
 const now=Date.now()
 return samples.map(([locale,name,company,market,p,person,stage,offset,message,summary='',note=''],i)=>{
  const created=now-[85,110,195,310,380,460,630,835,1520,1820,2500,3240,4180,5300,6250,7590,8430,10290][i]*60000
  const owner=team[person]?.id||''
  const [source,...items]=products[p]
  const id='SF00'+(120018-i).toString().padStart(12,'0')
  let row={id,created,locale,name,company,market,source,items,item:items[['zh','en','tr'].indexOf(locale)],
   email:'demo'+(18-i)+'@example.invalid',phone:({zh:'+86',tr:'+90',en:'+'})[locale]+' ••• ••• '+(3080+i),message,summary,
   stage:'new',owner:'',due:'',events:[],version:0}
  if(owner){
   const ids=team.map(t=>t.id)
   row=change(row,{owner},'lin',ids,created+600000)
   row=change(row,{stage,due:completed(stage)?'':day(offset),note,channel:['call','chat','email'][i%3]},owner,ids,created+3000000)
  }
  return row
 })
}
