// AES-GCM with purpose-bound AAD. MFA codes are server-generated 192-bit
// values, never user-chosen passwords. The stored login digest cannot unwrap a seed.
const encode=s=>new TextEncoder().encode(s)
export function b64(bytes){
 let s=''
 for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192))
 return btoa(s)
}
export const decode=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))
export async function derive(material,purpose){
 const key=await crypto.subtle.importKey('raw',encode(material),'HKDF',false,['deriveKey'])
 return crypto.subtle.deriveKey({name:'HKDF',hash:'SHA-256',salt:encode('SANFAN-v1'),info:encode(purpose)},key,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
}
export async function seal(key,text,context){
 const iv=crypto.getRandomValues(new Uint8Array(12))
 const data=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:encode(context)},key,encode(text))
 return 'v1.'+b64(iv)+'.'+b64(new Uint8Array(data))
}
export async function open(key,value,context){
 const [version,iv,data]=value.split('.')
 if(version!=='v1')throw Error('invalid version')
 const text=await crypto.subtle.decrypt({name:'AES-GCM',iv:decode(iv),additionalData:encode(context)},key,decode(data))
 return new TextDecoder().decode(text)
}
export async function protectInquiry(master,id,values){
 if(typeof master!=='string'||!/^[a-f0-9]{64}$/.test(master))throw Error('Missing protected intake key')
 const key=await derive(master,'intake')
 return Promise.all(values.map((v,i)=>seal(key,v,'intake:'+id+':'+i)))
}
