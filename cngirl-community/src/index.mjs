const API = 'https://discord.com/api/v10';
const enc = new TextEncoder();
const DAY = 86400;
const MAX_IMAGE = 8 * 1024 * 1024;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clean = s => String(s ?? '').replace(/[\x00-\x1f\x7f]/g,' ').replace(/@/g,'@\u200b').trim().slice(0,700);
const now = () => Math.floor(Date.now()/1000);
const b64 = a => btoa(String.fromCharCode(...new Uint8Array(a))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const unb64 = s => Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(s.length/4)*4,'=')), c=>c.charCodeAt(0));
const random = () => b64(crypto.getRandomValues(new Uint8Array(24)));
const hex = s => Uint8Array.from(s.match(/../g)||[], n=>parseInt(n,16));
const json = (v,status=200) => Response.json(v,{status});
function cookie(name,value,age) {return `${name}=${value}; Path=/; Max-Age=${age}; Secure; HttpOnly; SameSite=Lax`;}
function cookies(req) {return Object.fromEntries((req.headers.get('Cookie')||'').split(';').map(x=>x.trim().split(/=(.*)/s).slice(0,2)).filter(x=>x.length===2));}
async function key(secret) {if(typeof secret!=='string'||secret.length<32)throw Error('SESSION_SECRET not configured');return crypto.subtle.importKey('raw',enc.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign','verify']);}
async function sign(value,secret) {let data=b64(enc.encode(JSON.stringify(value)));return data+'.'+b64(await crypto.subtle.sign('HMAC',await key(secret),enc.encode(data)));}
async function unsign(token,secret) {try {let [data,sig,extra]=String(token).split('.');if(extra||!data||!sig||!await crypto.subtle.verify('HMAC',await key(secret),unb64(sig),enc.encode(data)))return null;let obj=JSON.parse(new TextDecoder().decode(unb64(data)));return obj.exp>=now()?obj:null;}catch{return null;}}
function redirect(url,headers={}) {return new Response(null,{status:303,headers:{Location:url,'Cache-Control':'no-store',...headers}});}
function page(body,title='Solicita un producto ♡',status=200) {
return new Response(`<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)} · CNgirl</title><style>
:root{color-scheme:dark;--bg:#100d12;--card:#1c151d;--pink:#f299c6;--ink:#f7edf3;--muted:#c4b2bf;--line:#4c3645}
*{box-sizing:border-box}body{margin:0;background:radial-gradient(ellipse at top,#2b172a 0,var(--bg) 60%);color:var(--ink);font:16px/1.5 system-ui,sans-serif;min-height:100vh;padding:30px 16px}.shell{max-width:620px;margin:auto}.brand{font-size:23px;font-weight:800;letter-spacing:-.7px;color:var(--pink);text-decoration:none}.card{margin-top:24px;padding:clamp(20px,5vw,36px);background:var(--card);border:1px solid var(--line);border-radius:24px;box-shadow:0 12px 40px #0005}h1{font-size:clamp(30px,6vw,42px);line-height:1.12;letter-spacing:-1.6px;margin:0 0 12px}p{margin:0 0 18px;color:var(--muted)}label{display:block;font-weight:650;margin-top:18px}small{display:block;color:var(--muted);font-weight:400;margin:5px 0 9px}textarea,input:not([type=checkbox]){width:100%;margin-top:8px;background:#100d12;border:1px solid var(--line);border-radius:12px;padding:12px;color:var(--ink);font:inherit}input[type=file]{padding:14px}textarea{resize:vertical;min-height:95px}.btn,button{display:inline-block;background:var(--pink);color:#27121f;font:inherit;font-weight:750;border:none;border-radius:999px;text-decoration:none;padding:13px 22px;cursor:pointer;margin-top:18px}button:hover,.btn:hover{background:#ffbcdd}.secondary{display:inline-block;margin-top:15px;color:var(--pink)}.checkbox{display:flex;align-items:flex-start;gap:10px;font-weight:400;color:var(--muted);font-size:14px}.checkbox input{flex:0 0 18px;margin-top:3px;accent-color:var(--pink)}.checkbox span{flex:1}.error{border:1px solid #e991a2;color:#ffc8cc;padding:10px 14px;border-radius:12px}a{color:var(--pink)}.foot{font-size:13px;color:var(--muted);margin:18px 5px}
</style><main class="shell"><a class="brand" href="/">CNgirl ♡</a><section class="card">${body}</section><p class="foot">CNgirl · Comunidad de moda</p></main></html>`,{status,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'"}});
}
const errPage=(message,status=400)=>page(`<h1>No se pudo continuar</h1><p class="error">${esc(message)}</p><a class="secondary" href="/">Volver</a>`,'Solicita un producto',status);
async function discord(env,path,opts={}) {
 const headers=new Headers(opts.headers||{});headers.set('Authorization','Bot '+env.DISCORD_BOT_TOKEN);
 if(opts.body && typeof opts.body==='string')headers.set('Content-Type','application/json');
 return fetch(API+path,{...opts,headers});
}
async function botJSON(env,path,opts={}) {const res=await discord(env,path,opts);if(!res.ok){const e=Error('Discord '+res.status+' '+path);e.discordStatus=res.status;throw e;}return res.status===204?null:res.json();}
function setupError(e,phase) {
 const status=e.discordStatus;
 const message=status===401?'Discord rechaza el token del bot (401).':status===403?'El bot no tiene acceso al servidor o los permisos necesarios (403).':status===404?'Discord no encuentra el servidor o el recurso solicitado (404).':status===429?'Discord está limitando temporalmente las peticiones (429).':status?'Discord respondió con un error ('+status+').':'No se pudo completar esta operación.';
 console.error('setup '+phase, e.message);
 return errPage(phase+': '+message+' Código de diagnóstico: '+(status||'SETUP-LOCAL')+'.',503);
}
async function member(env,id) {
 const r=await discord(env,`/guilds/${env.DISCORD_GUILD_ID}/members/${id}`);
 if(r.status===404)return false;if(!r.ok)throw Error('No se pudo verificar la comunidad');const m=await r.json();return !m.pending;
}
const getSetting=async (env,k)=>(await env.DB.prepare('SELECT value FROM settings WHERE key=?').bind(k).first())?.value;
const setSetting=(env,k,v)=>env.DB.prepare('INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').bind(k,v).run();
const session=async (req,env)=>unsign(cookies(req).cn_session,env.SESSION_SECRET);
const sameOrigin=(req)=>{const origin=req.headers.get('Origin');return origin===new URL(req.url).origin||((origin===null||origin==='null')&&req.headers.get('Sec-Fetch-Site')==='same-origin');};
const allowedLink=s=>{if(!s)return null;try{const u=new URL(s);return u.protocol==='https:'&&u.href.length<=1000?u.href:null;}catch{return null;}};
const imageType=async file=>{
 if(!file||typeof file.arrayBuffer!=='function'||file.size<12||file.size>MAX_IMAGE)return null;
 const a=new Uint8Array(await file.slice(0,12).arrayBuffer());
 if(a[0]===0xff&&a[1]===0xd8&&a[2]===0xff)return ['image/jpeg','jpg'];
 if(a[0]===137&&a[1]===80&&a[2]===78&&a[3]===71&&a[4]===13&&a[5]===10&&a[6]===26&&a[7]===10)return ['image/png','png'];
 if(String.fromCharCode(...a.slice(0,4))==='RIFF'&&String.fromCharCode(...a.slice(8,12))==='WEBP')return ['image/webp','webp'];
 return null;
};
function requestForm(s) {return page(`<h1>Solicita un producto ♡</h1><p>¡Hola, ${esc(s.name)}! Sube una foto del producto que no encuentras en el catálogo.</p><form method="post" action="/solicitar" enctype="multipart/form-data"><input type="hidden" name="csrf" value="${esc(s.csrf)}"><label for="photo">Foto del producto *</label><small>JPG, PNG o WebP · máximo 8 MB</small><input type="file" id="photo" name="photo" accept="image/jpeg,image/png,image/webp" required><label for="description">Enlace o descripción (opcional)</label><small>Si tienes un enlace de referencia, me ayudará a localizarlo más rápido.</small><textarea name="description" id="description" maxlength="700" placeholder="Pega un enlace o cuéntame qué buscas…"></textarea><label class="checkbox"><input type="checkbox" name="public" value="yes" required><span>Entiendo que mi usuario, foto y descripción se publicarán en la comunidad de Discord. No incluyo datos privados ni fotos de otras personas sin permiso.</span></label><button>Enviar solicitud</button></form><a class="secondary" href="/logout">Cerrar sesión</a>`);}
async function createRequest(env,userId,description,file) {
 const kind=await imageType(file);if(!kind)return {error:'Sube una imagen JPG, PNG o WebP de hasta 8 MB.'};
 const channel=await getSetting(env,'requests_channel');if(!channel)return {error:'Las solicitudes todavía no están activadas.'};
 const id=crypto.randomUUID().slice(0,8).toUpperCase();
 const text=clean(description);
 const inserted=await env.DB.prepare("INSERT INTO requests(id,user_id,description,status,created_at) SELECT ?,?,?,'posting',? WHERE (SELECT COUNT(*) FROM requests WHERE user_id=? AND created_at>=? AND status!='failed')<3").bind(id,userId,text,now(),userId,now()-DAY).run();
 if(inserted.meta.changes!==1)return {error:"Has alcanzado el límite de tres solicitudes diarias."};
 try {
  const payload={content:`♡ **Nueva solicitud #${id}**\nSolicitada por: <@${userId}>\n${text||'Foto de referencia'}\n**Estado:** Pendiente de búsqueda`,allowed_mentions:{parse:[]},attachments:[{id:0,filename:'referencia.'+kind[1]}],nonce:id,enforce_nonce:true};
  const form=new FormData();form.set('payload_json',JSON.stringify(payload));form.set('files[0]',new Blob([file],{type:kind[0]}),'referencia.'+kind[1]);
  const msg=await botJSON(env,`/channels/${channel}/messages`,{method:'POST',body:form});
  await env.DB.prepare("UPDATE requests SET status='pending',request_message_id=? WHERE id=?").bind(msg.id,id).run();
  return {id};
 }catch(e){console.error('request delivery',e.message);await env.DB.prepare("UPDATE requests SET status='needs_review' WHERE id=? AND status='posting'").bind(id).run();return {error:'No se pudo confirmar la publicación. No reenvíes enseguida: CNgirl revisará la solicitud.'};}
}
async function markFound(env,id,link,title) {
 const channel=await getSetting(env,'found_channel');if(!channel)return 'Configura los canales primero.';
 const row=await env.DB.prepare('SELECT * FROM requests WHERE id=?').bind(id).first();
 if(!row)return 'No existe esa solicitud.';if(row.status!=='pending')return 'Esta solicitud no está pendiente; revisa su estado.';
 const result=await env.DB.prepare("UPDATE requests SET status='notifying' WHERE id=? AND status='pending'").bind(id).run();
 if(result.meta.changes!==1)return 'Ya se está procesando.';
 const url=allowedLink(link);const product=clean(title);if(link&&!url){await env.DB.prepare("UPDATE requests SET status='pending' WHERE id=?").bind(id).run();return 'Usa un enlace HTTPS válido.';}
 try {
  const msg=await botJSON(env,`/channels/${channel}/messages`,{method:'POST',body:JSON.stringify({content:`♡ **¡Producto encontrado!**\n<@${row.user_id}>, CNgirl ya ha añadido el producto de tu solicitud #${id} a la web y la spreadsheet.\n${product||'¡Gracias por tu petición!'}${url?'\n'+url:''}`,allowed_mentions:{parse:[],users:[row.user_id]},nonce:'found-'+id,enforce_nonce:true,flags:4})});
  await env.DB.prepare("UPDATE requests SET status='found',found_message_id=?,found_at=? WHERE id=?").bind(msg.id,now(),id).run();
  return 'Aviso publicado en #productos-encontrados ♡';
 }catch(e){console.error('found delivery',e.message);await env.DB.prepare("UPDATE requests SET status='needs_review' WHERE id=? AND status='notifying'").bind(id).run();return 'No se pudo confirmar el aviso. Revisa el canal antes de repetir.';}
}
async function verifyDiscord(req,env,raw) {
 try{const timestamp=req.headers.get('X-Signature-Timestamp'),signature=req.headers.get('X-Signature-Ed25519');if(!timestamp||!signature||!/^\d+$/.test(timestamp)||Math.abs(now()-Number(timestamp))>300||! /^[0-9a-f]{128}$/i.test(signature))return false;
 const publicKey=await crypto.subtle.importKey('raw',hex(env.DISCORD_PUBLIC_KEY),{name:'Ed25519'},false,['verify']);return crypto.subtle.verify('Ed25519',publicKey,hex(signature),enc.encode(timestamp+raw));}catch{return false;}
}
const ephemeral=content=>json({type:4,data:{content,flags:64,allowed_mentions:{parse:[]}}});
const permission=(interaction)=>{try{return (BigInt(interaction.member?.permissions||0)&(8n|32n))!==0n;}catch{return false;}};
async function interaction(req,env,ctx){
 const raw=await req.text();if(!await verifyDiscord(req,env,raw))return new Response('Invalid signature',{status:401});
 const i=JSON.parse(raw);if(i.type===1)return json({type:1});
 if(i.type!==2||i.guild_id!==env.DISCORD_GUILD_ID)return ephemeral('Este comando es para la comunidad CNgirl.');
 if(i.data.name!=='encontrado'||!permission(i))return ephemeral('No tienes permiso para este comando.');
 const args=Object.fromEntries((i.data.options||[]).map(o=>[o.name,o.value]));
 const id=String(args.solicitud||'').replace(/^#/,'').toUpperCase();
 if(!/^[A-F0-9]{8}$/.test(id))return ephemeral('Introduce el código de ocho caracteres de la solicitud.');
 ctx.waitUntil((async()=>{let content;try{content=await markFound(env,id,args.enlace,args.producto);}catch(e){console.error(e.message);content='Ha ocurrido un error. Revisa la solicitud.';}
 await fetch(API+`/webhooks/${env.DISCORD_CLIENT_ID}/${i.token}/messages/@original`,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({content,allowed_mentions:{parse:[]}})});})());
 return json({type:5,data:{flags:64}});
}
const commands=[{name:'encontrado',description:'Marca una petición como añadida y avisa a su autor',type:1,default_member_permissions:'32',options:[{name:'solicitud',description:'Código de la solicitud',type:3,required:true},{name:'producto',description:'Nombre del producto añadido',type:3,required:false,max_length:150},{name:'enlace',description:'Enlace HTTPS a la ficha o catálogo',type:3,required:false,max_length:1000}]}];
const schemaStatements=["CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY,value TEXT NOT NULL)", "CREATE TABLE IF NOT EXISTS requests(\n id TEXT PRIMARY KEY,\n user_id TEXT NOT NULL,\n description TEXT NOT NULL DEFAULT '',\n status TEXT NOT NULL CHECK(status IN ('posting','pending','notifying','found','failed','needs_review')),\n created_at INTEGER NOT NULL,\n request_message_id TEXT,\n found_message_id TEXT,\n found_at INTEGER\n)", "CREATE INDEX IF NOT EXISTS requests_user_created ON requests(user_id,created_at)"];
const categoryStyle={'BIENVENIDA':'INFORMACIÓN','SOLICITUDES':'SOLICITUDES','COMUNIDAD':'COMUNIDAD'};
const channelStyle={'bienvenida':'👋・bienvenida','normas':'📋・normas','anuncios':'📢・anuncios','productos-solicitados':'🔎・productos-solicitados','productos-encontrados':'📦・productos-encontrados','general':'💬・general','qcs':'📸・quality-checks','hauls':'🛍️・hauls','hallazgos':'🔗・hallazgos','dudas':'❔・dudas'};
const styleAliases=(name,styled)=>[name,styled].filter(Boolean).map(n=>n.toLowerCase());
async function applyStyle(env){
 const channels=await botJSON(env,`/guilds/${env.DISCORD_GUILD_ID}/channels`);
 const out=[];
 const stored={ 'productos-solicitados':await getSetting(env,'requests_channel'),'productos-encontrados':await getSetting(env,'found_channel') };
 async function rename(type,old,name,storedId){
  const aliases=styleAliases(old,name);
  const candidates=channels.filter(c=>c.type===type&&(storedId?c.id===storedId:aliases.includes(c.name.toLowerCase())));
  if(candidates.length!==1){out.push(old+' · no se ha cambiado (no localizado de forma inequívoca)');return;}
  const c=candidates[0];
  if(c.name===name){out.push(name+' · ya actualizado');return;}
  if(channels.some(other=>other.id!==c.id&&other.type===type&&other.name.toLowerCase()===name.toLowerCase())){out.push(old+' · ya existe el nombre de destino');return;}
  await botJSON(env,`/channels/${c.id}`,{method:'PATCH',body:JSON.stringify({name})});
  c.name=name;out.push(name+' · actualizado');
 }
 for(const [old,name] of Object.entries(categoryStyle))await rename(4,old,name);
 for(const [old,name] of Object.entries(channelStyle)){
  if(Object.hasOwn(stored,old)&&!stored[old]){out.push(old+' · no configurado');continue;}
  await rename(0,old,name,stored[old]);
 }
 return out;
}
async function setup(env){
 const guild=env.DISCORD_GUILD_ID;
 await env.DB.batch(schemaStatements.map(sql=>env.DB.prepare(sql)));
 const bot=await botJSON(env,'/users/@me');
 const botMember=await botJSON(env,`/guilds/${guild}/members/${bot.id}`);
 const roles=await botJSON(env,`/guilds/${guild}/roles`);
 const perm=roles.filter(r=>r.id===guild||botMember.roles.includes(r.id)).reduce((a,r)=>a|BigInt(r.permissions),0n);
 const allowed=(perm&8n)?~0n:perm;
 const channels=await botJSON(env,`/guilds/${guild}/channels`);
 const out=[];
 const deny=(2048n|64n|34359738368n|68719476736n|274877906944n)&allowed;
 const allow=(1024n|65536n)&allowed;
 const botAllow=(1024n|2048n|16384n|32768n|65536n)&allowed;
 if((deny&2048n)===0n)throw Error('El bot necesita permiso para enviar mensajes.');
 const overwrites=[{id:guild,type:0,allow:allow.toString(),deny:deny.toString()},{id:bot.id,type:1,allow:botAllow.toString(),deny:'0'}];
 async function category(name){
  let c=channels.find(c=>c.type===4&&styleAliases(name,categoryStyle[name]).includes(c.name.toLowerCase()));
  if(!c){c=await botJSON(env,`/guilds/${guild}/channels`,{method:'POST',body:JSON.stringify({name,type:4})});channels.push(c);out.push(name+' creada');}
  return c.id;
 }
 async function channel(parent,name,topic,readOnly,setting){
  if(setting){const existing=await getSetting(env,setting);if(existing&&channels.some(c=>c.id===existing)){out.push(name+' ya configurado');return;}}
  const same=channels.find(c=>c.type===0&&styleAliases(name,channelStyle[name]).includes(c.name.toLowerCase()));
  if(same){if(setting)throw Error('Ya existe #'+name+'. Revisa sus permisos antes de continuar.');return;}
  const ch=await botJSON(env,`/guilds/${guild}/channels`,{method:'POST',body:JSON.stringify({name,type:0,parent_id:parent,topic,...(readOnly?{permission_overwrites:overwrites}:{})})});
  channels.push(ch);if(setting)await setSetting(env,setting,ch.id);out.push('#'+name+' creado');
 }
 const welcome=await category('BIENVENIDA');
 for(const [name,topic] of [['bienvenida','¡Bienvenida a CNgirl!'],['normas','Normas de la comunidad.'],['anuncios','Novedades de CNgirl.']])await channel(welcome,name,topic,true);
 const requests=await category('SOLICITUDES');
 await channel(requests,'productos-solicitados','Solicitudes de la comunidad; solo lectura.',true,'requests_channel');
 await channel(requests,'productos-encontrados','Avisos de prendas añadidas; solo lectura.',true,'found_channel');
 const community=await category('COMUNIDAD');
 for(const [name,topic] of [['qcs','Comparte y comenta fotos de control de calidad.'],['hauls','Comparte tus compras y experiencias.'],['hallazgos','Comparte tus descubrimientos.'],['dudas','Preguntas de la comunidad.']])await channel(community,name,topic,false);
 // Register only this command, without replacing unrelated commands.
 await botJSON(env,`/applications/${env.DISCORD_CLIENT_ID}/guilds/${guild}/commands`,{method:'POST',body:JSON.stringify(commands[0])});
 out.push('/encontrado registrado');return out;
}
async function handler(req,env,ctx){
 const url=new URL(req.url);const origin=url.origin;const path=url.pathname;
 if(path==='/interactions'&&req.method==='POST')return interaction(req,env,ctx);
 if(path==='/health')return json({ok:true});
 if((path==='/setup'||path==='/estilo')&&(req.method==='GET'||req.method==='POST')){
  const styling=path==='/estilo';
  const s=await session(req,env);
  if(!s)return req.method==='GET'?redirect('/login?next='+(styling?'style':'setup')):errPage('Vuelve a iniciar sesión con Discord.',403);
  if(typeof env.DISCORD_BOT_TOKEN!=='string'||!env.DISCORD_BOT_TOKEN.trim())return errPage('Falta el secreto DISCORD_BOT_TOKEN en las variables de producción.',503);
  if(!/^\d{17,20}$/.test(env.DISCORD_GUILD_ID||''))return errPage('El identificador del servidor de Discord no está configurado correctamente.',503);
  let guild;
  try{guild=await botJSON(env,`/guilds/${env.DISCORD_GUILD_ID}`);}catch(e){return setupError(e,'Verificación de propietaria');}
  if(!guild||typeof guild.owner_id!=='string')return errPage('Discord no devolvió la información de propiedad del servidor.',503);
  if(guild.owner_id!==s.id)return errPage('Solo la propietaria del servidor puede configurar la comunidad.',403);
  if(req.method==='GET'&&styling)return page(`<h1>Personalizar Discord</h1><p>Actualiza los nombres de los canales de CNgirl con emojis y puntitos, sin borrar mensajes ni cambiar permisos.</p><p>${Object.values(channelStyle).map(esc).join('<br>')}</p><form method="post"><input type="hidden" name="csrf" value="${esc(s.csrf)}"><button>Aplicar estilo</button></form>`,'Personalizar Discord');
  if(req.method==='GET')return page(`<h1>Configurar comunidad</h1><p>Identidad de propietaria verificada. Crea los canales de la comunidad y registra el comando.</p><form method="post"><input type="hidden" name="csrf" value="${esc(s.csrf)}"><button>Configurar</button></form>`,'Configuración');
  if(!sameOrigin(req))return errPage('Origen no válido.',403);
  const f=await req.formData();if(!s.csrf||f.get('csrf')!==s.csrf)return errPage('Sesión no válida. Vuelve a abrir la página.',403);
  if(styling){let out;try{out=await applyStyle(env);}catch(e){return setupError(e,'Personalización de canales (puedes volver a aplicar el estilo sin duplicarlos)');}return page(`<h1>Resultado de personalización</h1><p>${out.map(esc).join('<br>')}</p><a class="btn" href="${esc(env.DISCORD_INVITE_URL)}">Ir a Discord</a>`,'Personalizar Discord');}
  let out;try{out=await setup(env);}catch(e){return setupError(e,'Configuración de canales y comandos');}return page(`<h1>Configuración completada</h1><p>${out.map(esc).join('<br>')}</p><a class="btn" href="${esc(env.DISCORD_INVITE_URL)}">Ir a Discord</a>`,'Configuración');
 }
 if(path==='/login'&&req.method==='GET'){
  if(!env.SESSION_SECRET||env.SESSION_SECRET.length<32||!env.DISCORD_CLIENT_SECRET||!env.DISCORD_BOT_TOKEN)return errPage("La función de solicitudes todavía no está activada.",503);
  const state=random();const signed=await sign({state,next:['setup','style'].includes(url.searchParams.get('next'))?url.searchParams.get('next'):'home',exp:now()+600},env.SESSION_SECRET);
  const auth=new URL('https://discord.com/oauth2/authorize');auth.search=new URLSearchParams({client_id:env.DISCORD_CLIENT_ID,redirect_uri:origin+'/callback',response_type:'code',scope:'identify',state}).toString();
  return redirect(auth.toString(),{'Set-Cookie':cookie('cn_state',signed,600)});
 }
 if(path==='/callback'&&req.method==='GET'){
  const saved=await unsign(cookies(req).cn_state,env.SESSION_SECRET);
  if(!saved||saved.state!==url.searchParams.get('state')||!url.searchParams.get('code'))return errPage('La sesión de Discord ha caducado o no se autorizó. Vuelve a intentarlo.',403);
  const exchange=await fetch(API+'/oauth2/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({client_id:env.DISCORD_CLIENT_ID,client_secret:env.DISCORD_CLIENT_SECRET,grant_type:'authorization_code',code:url.searchParams.get('code'),redirect_uri:origin+'/callback'})});
  if(!exchange.ok)return errPage('Discord no autorizó el inicio de sesión.',403);
  const {access_token}=await exchange.json();const me=await fetch(API+'/users/@me',{headers:{Authorization:'Bearer '+access_token}});if(!me.ok)return errPage('No se pudo identificar tu cuenta.',403);
  const user=await me.json();if(!/^\d{17,20}$/.test(user.id))return errPage('Cuenta no válida.',403);
  const signed=await sign({id:user.id,name:user.global_name||user.username,csrf:random(),exp:now()+3600},env.SESSION_SECRET);
  const h=new Headers({Location:saved.next==='setup'?'/setup':saved.next==='style'?'/estilo':'/', 'Cache-Control':'no-store'});h.append('Set-Cookie',cookie('cn_session',signed,3600));h.append('Set-Cookie',cookie('cn_state','',0));return new Response(null,{status:303,headers:h});
 }
 if(path==='/logout')return redirect('/',{'Set-Cookie':cookie('cn_session','',0)});
 if(path==='/solicitar'&&req.method==='POST'){
  const s=await session(req,env);if(!s||!sameOrigin(req)||!await member(env,s.id))return errPage('Debes identificarte y pertenecer al servidor antes de solicitar.',403);
  const size=Number(req.headers.get('Content-Length')||0);if(size>MAX_IMAGE+16384)return errPage('La foto pesa demasiado.',413);
  const f=await req.formData();if(f.get('csrf')!==s.csrf||f.get('public')!=='yes')return errPage('Confirma que deseas publicar tu solicitud.',403);
  const result=await createRequest(env,s.id,f.get('description'),f.get('photo'));if(result.error)return errPage(result.error);
  return page(`<h1>¡Solicitud recibida! ♡</h1><p>Tu petición #${esc(result.id)} ya está publicada en Discord. Te avisaré cuando la encuentre y la añada.</p><a class="btn" href="${esc(env.DISCORD_INVITE_URL)}">Ir a la comunidad</a><br><a class="secondary" href="/">Enviar otra solicitud</a>`);
 }
 if(path==='/'&&req.method==='GET'){
  const s=await session(req,env);
  if(!s)return page(`<h1>Solicita un producto ♡</h1><p>¿No encuentras lo que buscas? Envíame una foto y buscaré el producto. Para solicitarlo, debes pertenecer a nuestra comunidad de Discord.</p><a class="btn" href="${esc(env.DISCORD_INVITE_URL)}" target="_blank" rel="noopener noreferrer">Unirme a la comunidad</a><br><a class="secondary" href="/login">Ya soy miembro · Continuar con Discord</a>`);
  if(!await member(env,s.id))return page(`<h1>Únete a CNgirl ♡</h1><p>Para enviar solicitudes y recibir los avisos necesitas pertenecer al servidor y completar sus reglas de acceso.</p><a class="btn" href="${esc(env.DISCORD_INVITE_URL)}" target="_blank" rel="noopener noreferrer">Unirme a Discord</a><br><a class="secondary" href="/">Ya me he unido · comprobar</a>`);
  return requestForm(s);
 }
 return errPage('Página no encontrada.',404);
}
export default {async fetch(req,env,ctx){try{return await handler(req,env,ctx);}catch(e){console.error(e.message);return errPage('Ha ocurrido un error. Inténtalo más tarde.',500);}}};
export {sign,unsign,imageType,clean,allowedLink,verifyDiscord,createRequest,markFound,commands};
