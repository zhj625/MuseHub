async function portableKey(password,salt){
 if(!globalThis.crypto?.subtle)throw Error('当前浏览器不支持本地加密，请改用新版 Edge 或 Chrome 打开。');
 const enc=new TextEncoder();
 const source=await crypto.subtle.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveKey']);
 return crypto.subtle.deriveKey({name:'PBKDF2',salt,hash:'SHA-256',iterations:600000},source,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
}
async function packText(text,password){
 const plain=new TextEncoder().encode(text);
 if(plain.length>3000000)throw Error('所选内容过大，请缩短后重试。');
 const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));
 const key=await portableKey(password,salt);
 const cipher=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,plain));
 const packet=new Uint8Array(cipher.length+28);
 packet.set(salt);packet.set(iv,16);packet.set(cipher,28);
 let s='';for(let i=0;i<packet.length;i+=8192)s+=String.fromCharCode(...packet.subarray(i,i+8192));
 return 'MH01.'+btoa(s)
}
async function unpackText(packet,password){
 if(packet.length>4000200||!/^MH01\.[A-Za-z0-9+/]{60,}={0,2}$/.test(packet))throw Error('交接文件的格式无效。');
 const b=Uint8Array.from(atob(packet.slice(5)),c=>c.charCodeAt(0));
 const key=await portableKey(password,b.slice(0,16));
 try{
   const clear=await crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(16,28)},key,b.slice(28));
   return new TextDecoder('utf-8',{fatal:true}).decode(clear)
 }catch{throw Error('口令不正确或文件已损坏。')}
}
