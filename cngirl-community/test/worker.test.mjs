import test from 'node:test';
import assert from 'node:assert/strict';
import worker,{sign,unsign,imageType,clean,allowedLink,verifyDiscord,createRequest,markFound} from '../src/index.mjs';
const secret='test-secret-'.repeat(8);
const base='https://cngirl.example';
const id='123456789012345678';
const guild='987654321012345678';
const env={SESSION_SECRET:secret,DISCORD_GUILD_ID:guild,DISCORD_INVITE_URL:'https://discord.gg/example',DISCORD_BOT_TOKEN:'test',DISCORD_CLIENT_ID:'111111111111111111'};
const ctx={waitUntil(){}};
const file=new File([Uint8Array.from([137,80,78,71,13,10,26,10,0,0,0,0,0])],'test.png',{type:'image/png'});
test('session signing and expiry',async()=>{
 const token=await sign({id,exp:Math.floor(Date.now()/1000)+60},secret);
 assert.equal((await unsign(token,secret)).id,id);
 assert.equal(await unsign(token+'x',secret),null);
 assert.equal(await unsign(await sign({exp:1},secret),secret),null);
});
test('photo limits and content validation',async()=>{
 assert.deepEqual(await imageType(file),['image/png','png']);
 assert.equal(await imageType(new File(['not a picture'],'x.png',{type:'image/png'})),null);
 assert.equal(await imageType(null),null);
 assert.equal(allowedLink('javascript:alert(1)'),null);
 assert.equal(allowedLink('https://example.com/product'),'https://example.com/product');
 assert.equal(clean('@everyone').includes('@everyone'),false);
});
test('Discord signature is verified, forged requests refused',async()=>{
 const {publicKey,privateKey}=await crypto.subtle.generateKey('Ed25519',true,['sign','verify']);
 const pk=Buffer.from(await crypto.subtle.exportKey('raw',publicKey)).toString('hex');
 const time=String(Math.floor(Date.now()/1000)), raw='{"type":1}';
 const sig=Buffer.from(await crypto.subtle.sign('Ed25519',privateKey,new TextEncoder().encode(time+raw))).toString('hex');
 const headers={'X-Signature-Ed25519':sig,'X-Signature-Timestamp':time};
 const r=new Request(base+'/interactions',{method:'POST',headers,body:raw});
 assert.equal(await verifyDiscord(r,{DISCORD_PUBLIC_KEY:pk},raw),true);
 assert.equal(await verifyDiscord(r,{DISCORD_PUBLIC_KEY:pk},raw+'x'),false);
 const res=await worker.fetch(r,{DISCORD_PUBLIC_KEY:pk},ctx);
 assert.equal((await res.json()).type,1);
});
test('anonymous form cannot be submitted and no login page exposes form',async()=>{
 let res=await worker.fetch(new Request(base+'/'),env,ctx);
 assert.match(await res.text(),/Continuar con Discord/);
 res=await worker.fetch(new Request(base+'/solicitar',{method:'POST',headers:{Origin:base},body:'a'}),env,ctx);
 assert.equal(res.status,403);
});
test('member gate and request form',async()=>{
 const old=globalThis.fetch;
 const token=await sign({id,name:'<test>',csrf:'abc',exp:Math.floor(Date.now()/1000)+60},secret);
 const req=()=>new Request(base+'/',{headers:{Cookie:'cn_session='+token}});
 try{
  globalThis.fetch=async()=>new Response(null,{status:404});
  let res=await worker.fetch(req(),env,ctx);assert.match(await res.text(),/Únete a CNgirl/);
  globalThis.fetch=async()=>Response.json({pending:false});
  res=await worker.fetch(req(),env,ctx);const html=await res.text();
  assert.match(html,/type="file"[^>]+required/);assert.match(html,/&lt;test&gt;/);
  assert.match(html,/Enlace o descripción \(opcional\)/);
  globalThis.fetch=async()=>Response.json({pending:true});
  res=await worker.fetch(req(),env,ctx);assert.match(await res.text(),/Únete a CNgirl/);
 }finally{globalThis.fetch=old;}
});
test('request and completion create distinct Discord messages with restricted mentions',async()=>{
 const old=globalThis.fetch,rows=new Map(),posts=[];
 const DB={prepare(sql){return{bind(...v){return {async first(){if(sql.startsWith('SELECT value'))return {value:v[0]==='requests_channel'?'requests':'found'};if(sql.startsWith('SELECT COUNT'))return {n:0};if(sql.startsWith('SELECT *'))return rows.get(v[0]);throw Error(sql)},async run(){if(sql.startsWith('INSERT INTO requests')){rows.set(v[0],{id:v[0],user_id:v[1],description:v[2],status:'posting'});}else if(sql.includes("status='pending',request_message_id")){rows.get(v[1]).status='pending'}else if(sql.includes("status='notifying'")){const r=rows.get(v[0]);if(r.status!=='pending')return {meta:{changes:0}};r.status='notifying'}else if(sql.includes("status='found'")){rows.get(v[2]).status='found'}else throw Error(sql);return {meta:{changes:1}}}}}}}};
 try{
  globalThis.fetch=async(url,opts)=>{const body=typeof opts.body==='string'?JSON.parse(opts.body):JSON.parse(opts.body.get('payload_json'));posts.push({url,body});return Response.json({id:'m'+posts.length})};
  const r=await createRequest({...env,DB},id,'@everyone chaqueta',file);assert.ok(r.id);
  assert.equal(rows.get(r.id).status,'pending');assert.deepEqual(posts[0].body.allowed_mentions,{parse:[]});
  assert.equal(await markFound({...env,DB},r.id,'https://example.com/item','Chaqueta'), 'Aviso publicado en #productos-encontrados ♡');
  assert.equal(rows.get(r.id).status,'found');assert.deepEqual(posts[1].body.allowed_mentions,{parse:[],users:[id]});
  assert.match(await markFound({...env,DB},r.id,null,null),/no está pendiente/);assert.equal(posts.length,2);
 }finally{globalThis.fetch=old;}
});
