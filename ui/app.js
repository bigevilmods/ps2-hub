const $=s=>document.querySelector(s), invoke=window.__TAURI__?.core.invoke
const cats=['Mods','Texturas','Ferramentas','Código','Modelos','Áudio','Recomps','Tutoriais']
const menu=['Início','Mods','Recomps','Ferramentas','Recursos','Tutoriais','Comunidade','Favoritos','Meus Downloads']
const subResources=['Texturas','Código','Modelos','Áudio']
const navPaths=[
 'M3 10 12 3l9 7v11h-6v-7H9v7H3Z',
 'M8 6h8q4 0 5 5l1 6q0 4-3 3l-4-4H9l-4 4q-3 1-3-3l1-6q1-5 5-5ZM6 11h4M8 9v4m7-1h.2m2.8-2h.2',
 'M8 3v3m8-3v3M8 18v3m8-3v3M3 8h3m-3 8h3m12-8h3m-3 8h3M6 6h12v12H6ZM10 10h4v4h-4Z',
 'M14 4a6 6 0 0 0-2 7L3 19l2 2 9-8a6 6 0 0 0 7-8l-4 4-3-3 3-3q-2 0-3 1Z',
 'M12 2 3 7v10l9 5 9-5V7ZM3 7l9 5 9-5M12 12v10',
 'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1Zm0 0v14',
 'M14 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM2 21v-2q0-5 8-5t8 5v2M17 5q5 3 0 6m2 4q3 1 3 5',
 'M12 2l3 6.5 7 1-5 5 1.2 7-6.2-3.3-6.2 3.3 1.2-7-5-5 7-1Z',
 'M12 3v12m-5-5 5 5 5-5M3 16v5h18v-5'
]
function navigation(){
 const activePage=items.find(x=>x.id===itemId)?.category||page
 const selected=subResources.includes(activePage)?'Recursos':activePage
 $('nav').innerHTML=menu.map((m,i)=>
  '<button data-act="go:'+m+'"'+(selected===m?' aria-current="page"':'')+'>'+
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+navPaths[i]+'"/></svg>'+t(m)+'</button>'
 ).join('')
}
const demos=[
 ['Final Fantasy X HD Mod',0,292,'3,4 mil'],['PCSX2 Tools Pack',2,533,'6,8 mil'],['Resident Evil 4 Texturas HD',1,772,'5,1 mil'],['Plugin de Depuração PS2',3,1010,'1,9 mil'],
 ['God of War II HD Textures',1,290,'7,2 mil','Pack de texturas em alta definição para PS2 com melhor qualidade visual.'],
 ['Gran Turismo 4 Visual Upgrade',0,1266,'7 mil','Melhorias visuais, texturas e ajustes de desempenho.'],
 ['PS2 ISO Patcher',2,0,'12,6 mil'],['OPL Theme Pack',0,0,'9,8 mil'],['HD Textures Collection',1,0,'8,1 mil']
].map(([title,c,x,count,description],id)=>({title,category:cats[c],x,count,id,description:description||'Exemplo de conteúdo do catálogo PS2 HUB.'}))
let loading=true,failed=false, url='',key='',session,items=invoke?[]:demos,page='Início',slide=0,timer
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const art=(x,y,scale=1)=>'url(art.png) '+(-x*scale/16.72)+'vw '+(-y*scale/16.72)+'vw / '+100*scale+'vw'
function icon(x,y,w,h,scale=1){
 return '<i style="width:'+w*scale/16.72+'vw;height:'+h*scale/16.72+'vw;background:'+art(x,y,scale)+'"></i>'
}
const symbol=(c,k=1)=>c==='Recomps'
 ? '<i class="chip" style="width:'+3.71*k+'vw;height:'+2.81*k+'vw"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+navPaths[2]+'"/></svg></i>'
 :icon([337,506,667,826,983,1134,667,667][cats.indexOf(c)]||667,574,62,47,k)
const emptyText=text=>'<p class="quiet">'+t(text)+'</p>'
const categoryOptions=selected=>cats.map(c=>'<option value="'+c+'"'+(selected===c?' selected':'')+'>'+t(c)+'</option>').join('')
const projectFields=rows=>'<input name="title" maxlength="80" required placeholder="'+t('Nome do projeto')+'"><select name="category">'+categoryOptions(page)+'</select><textarea name="description" rows="'+rows+'" maxlength="2000" required placeholder="'+t('Descrição e instruções de instalação')+'"></textarea>'+photoInput('cover','Capa')
const toggled=(ids,id)=>ids.includes(id)?ids.filter(i=>i!==id):[id,...ids]
const unsized=p=>p.github_repo&&!p.asset?.size
const packageTypes=['exe','zip','rar','7z','pdf','txt']
const btn=(act,label,cls='')=>'<button class="'+cls+'" data-act="'+act+'">'+label+'</button>'
const size=p=>unsized(p)?'GitHub':p.count||(((p.asset?.size??p.bytes)/1048576).toLocaleString(lang,{maximumFractionDigits:2})+(lang==='fr'?' Mo':lang==='ar'?' م.ب':' MB'))
const list=name=>JSON.parse(localStorage.getItem(privateKey(name))||'[]')
function save(name,ids){localStorage.setItem(privateKey(name),JSON.stringify(ids))}
function toast(msg){$('output').textContent=msg;$('output').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('output').hidden=true,5500)}
function modal(title,content){
 $('dialog').innerHTML='<div class="line"><h2>'+esc(title)+'</h2>'+btn('close','✕')+'</div>'+content+'<div id="error" role="alert"></div>'
 $('dialog').showModal()
}
function card(p){
 let bg=p.x?art(p.x,p.id===4?250:p.id===5?310:745):''
 return btn('show:'+p.id,'<div class="thumb" style="--art:'+bg+'">'+(bg?'':symbol(p.category)+(url?'<img src="'+objectPath('covers',p.id)+'" alt="">':''))+'</div><strong>'+esc(p.title)+'</strong><small>'+(p.github_repo?'GitHub · '+esc(p.release?.tag||p.github_tag)+' · ':'')+esc(t(p.category))+' · ↓ '+size(p)+'</small>','card')
}
function categoryBar(){
 return '<h2>'+t('Categorias')+'</h2><div class="cats">'+cats.filter(c=>c!=='Tutoriais').map((c,i)=>btn('go:'+c,symbol(c)+t(c)+'<br><small>('+t(['Jogos','HD/Remaster','Dev/Extração','Scripts','3D','Trilhas/FX','Recompilação'][i])+')</small>')).join('')+'</div>'
}
function home(arrow){
 if(!items.length)return loading||failed?'':categoryBar()+'<h2>'+t('Comunidade')+'</h2><p>'+t('O catálogo está vazio. Publique o primeiro projeto!')+'</p>'
 const featured=url?items.slice(0,3):[items[4],items[5],items[0]]
 slide%=featured.length
 const p=featured[slide],q=url?items[1]||items[0]:items[5]
 const bg=url?'radial-gradient(ellipse at 30% 55%,#07539a,transparent 65%)':p.id===4?art(290,246):p.id===5?art(1265,300,1.7):art(292,745,3)
 return '<div class="layout"><div><div class="hero" style="--art:'+bg+'">'+(url?'<div class="hero-cover">'+symbol(p.category,2)+'<img src="'+objectPath('covers',p.id)+'" alt=""></div>':'')+'<article><em>'+esc(t(p.category).toUpperCase())+'</em><h1>'+esc(p.title)+'</h1><p>'+esc(p.description)+'</p>'+btn('show:'+p.id,'↓ '+t('Ver detalhes'),'primary')+'</article>'+
 (featured.length>1?'<button class="arrow" style="left:1%" data-act="slide:'+((slide+featured.length-1)%featured.length)+'">‹</button><button class="arrow" style="right:1%" data-act="slide:'+((slide+1)%featured.length)+'">›</button><div class="dots">'+featured.map((_,i)=>btn('slide:'+i,'',slide===i?'on':'')).join('')+'</div>':'')+
 '</div>'+categoryBar()+'<div class="line"><h2>'+t('Últimos envios')+'</h2>'+btn('go:Comunidade',t('Ver todos')+arrow,'link')+'</div><div class="grid">'+items.slice(0,4).map(card).join('')+'</div></div>'+
 '<aside><div class="panel"><h2>⭐ '+t('Destaque da semana')+'</h2>'+(url?symbol(q.category,1.5)+' <strong>'+esc(q.title)+'</strong>':'<div class="feature"></div>')+'<p>'+esc(q.description.slice(0,120))+'</p>'+btn('show:'+q.id,'↓ '+t('Ver detalhes'),'primary')+'</div><div class="panel"><h2>🔥 '+(url?t('Na comunidade'):t('Mais baixados'))+'</h2>'+(url?items.slice(0,3):items.slice(6)).map((r,i)=>btn('show:'+r.id,'<b>'+(i+1)+'</b>'+symbol(r.category,.7)+esc(r.title)+'<small>↓ '+size(r)+'</small>','row')).join('')+'</div></aside></div>'
}
function render(){
 const arrow=lang==='ar'?' ←':' →'
 for(const p of demos){
  p.source??={title:p.title,description:p.description,count:parseFloat(p.count.replace(',','.'))*1000}
  p.title=t(p.source.title);p.description=t(p.source.description)
  p.count=p.source.count.toLocaleString(lang,{notation:'compact',maximumFractionDigits:1})
 }
 navigation()
 adminVisibility();socialBadge()
 $('#update').hidden=!updateVersion
 $('#update').textContent='↻ '+t('Reiniciar para atualizar')
 $('#update').title=updateVersion
 $('#account').textContent=session?t('Minha conta')+(unread?' 🔔 '+unread:''):t('Entrar')
 $('#status').innerHTML=loading?t('Conectando…'): (failed?t('Sem conexão')+' · ':'')+btn('refresh',t('Atualizar')+' ↻','link')
 $('#publish').disabled=$('#account').disabled=!url||restoring
 if(!url&&invoke){$('#body').innerHTML='';return}
 const selected=items.find(x=>x.id===itemId)
 if(selected){
 const draft=$('#comment textarea')?.value
 $('#body').innerHTML=itemPage(selected)
 if(draft&&$('#comment textarea'))$('#comment textarea').value=draft
 return
 }
 itemId=null
 const term=$('input[type=search]').value.toLowerCase().trim()
 if(!term&&page==='Início'){$('#body').innerHTML=home(arrow);return}
 const rows=items.filter(p=>term?['ps2hub:'+p.id,p.tags,p.title,p.description,t(p.category),p.category==='Recomps'?'Recomps '+t('Recompilação'):''].join(' ').toLowerCase().includes(term):
 page==='Comunidade'||page===p.category||page==='Recursos'&&subResources.includes(p.category)||list(page).includes(p.id))
 if(page==='Comunidade'&&!term){const followed=list('following');rows.sort((a,b)=>Number(followed.includes(b.owner_id))-Number(followed.includes(a.owner_id)));return showCommunity(rows)}
 $('#body').innerHTML='<h2>'+esc(term?t('Resultados da busca'):t(page))+'</h2>'+(rows.length?'<div class="grid">'+rows.map(card).join('')+'</div>':'<p>'+t('Nenhum item encontrado.')+'</p>'+btn('go:Início',t('Voltar ao início'),'primary'))
}
let updateVersion='',updateFailed=false
// The Rust side downloads and installs. The new version runs after a restart.
async function checkUpdate(){
 if(!invoke||updateVersion)return
 try{
  updateVersion=await invoke('update_check')||''
  if(!updateVersion)return
  render();toast(t('Atualização instalada. Reinicie o PS2 HUB para usar a versão')+' '+updateVersion)
 }catch{
  if(!updateFailed)toast(t('Não foi possível instalar a atualização. Baixe a nova versão no GitHub.'))
  updateFailed=true
 }
}
async function connect(u,k){
 u=u.trim().replace(/\/$/,'');k=k.trim()
 const project=u.match(/^https:\/\/([a-z0-9-]+)\.supabase\.co$/)?.[1]
 if(!project||!k.startsWith('sb_publishable_'))throw Error(t('Confira a URL e a chave sb_publishable_.'))
 if(!invoke)throw Error(t('Abra o aplicativo Windows para conectar.'))
 url=u;key=k
 if(!session){
  restoring=true;render()
  try{await refreshLogin()}catch{toast(t('Sem conexão'))}
  finally{restoring=false}
 }else await ensureLogin()
 render();const data=await invoke('catalog',{project,key:k})
 items=data;render();live();void syncMods();await syncCommunity()
}
// Reloads the catalog so the saved change shows, then opens the item.
async function reopen(id){
 await connect(url,key)
 return action('show:'+id)
}
const authHeaders=()=>({apikey:key,...(session?{Authorization:'Bearer '+session.access_token}:{})})
async function api(path,body,method='POST',extraHeaders={}){
 if(!path.startsWith('/auth/'))await ensureLogin()
 const file=body instanceof File
 const res=await fetch(url+path,{method,headers:{...extraHeaders,...authHeaders(),'Content-Type':file?'application/octet-stream':'application/json'},body:file?body:JSON.stringify(body)})
 const data=await res.json().catch(()=>null)
 if(!res.ok)throw Error(data?.msg||data?.message||data?.error_description||t('Erro')+' '+res.status)
 return data
}
async function action(act){
 const [a,v]=act.split(':'),p=items.find(r=>String(r.id)===v)
 if(['social','private','invite','accept','withdraw','unfriend','older'].includes(a))return socialAction(a,v)
 if(a.startsWith('admin'))return adminAction(act)
 if(['member','filterRole','roomRefresh','removeMsg','deleteMsg'].includes(a))return lobbyAction(a,v)
 if(['back','tab','step','photo','zoom','copyItem','video','share','editItem','like','follow'].includes(a))return itemAction(a,v)
 switch(a){
 case 'close':$('dialog').close();return
 case 'go':itemId=null;page=v; $('input[type=search]').value='';window.scrollTo(0,0);break
 case 'slide':slide=Number(v);break
 case 'updateRestart':return invoke('update_restart')
 case 'refresh':return startup()
 case 'github':return githubEditor()
 case 'ghConnect':case 'ghDisconnect':case 'ghOpen':return githubAction(a)
 case 'previewRepo':return previewRepo()
 case 'editRepo':return githubEditor(p)
 case 'unlink':await patchSource(v,{github_repo:null,github_asset:null,github_tag:null});return reopen(v)
 case 'syncRepo':await updateMod(p,true);render();return details(p)
 case 'show':if(!p)return;if(p.github_repo){await updateMod(p);render()}return details(p)
 case 'fav':{
 const ids=list('Favoritos')
 if(session){
 if(ids.includes(v))await writeRow('favorites?post_id=eq.'+v,undefined,'DELETE')
 else await writeRow('favorites',{post_id:v})
 }
 save('Favoritos',toggled(ids,p.id));render();return action('show:'+v)}
 case 'download':
 if((p.asset?.ext||p.ext)==='exe')return modal(t('Baixar programa executável?'),'<p><strong>'+esc(p.asset?.name||p.title)+'</strong></p><p>'+t('Este arquivo .exe pode alterar seu computador. O PS2 HUB não verifica vírus. Baixe apenas se confiar no autor.')+'</p>'+btn('close',t('Cancelar'))+btn('downloadNow:'+v,t('Baixar'),'primary'))
 // falls through
 case 'downloadNow':{
 const current=session,host=url;const path=p.github_repo?await invoke('download_mod',{repo:p.github_repo,id:v,tag:p.release.tag,name:p.asset.name,bytes:p.asset.size??null}):await invoke('download',{project:new URL(url).hostname.split('.')[0],id:v,ext:p.ext})
 if(current!==session||host!==url)return toast(path)
 if(session&&!list('Meus Downloads').includes(v))await writeRow('downloads',{post_id:v}).catch(e=>toast(String(e)))
 save('Meus Downloads',[...new Set([...list('Meus Downloads'),v])]);$('dialog').close();toast(t('Salvo em')+' '+path);break}
 case 'account':
 if(url&&!session&&invoke)await invoke('confirmation_page')
 if(!url){await startup();if(!url)return}
 return modal(t('Minha conta'),(session?'<p>'+esc(session.user.email)+'</p>'+btn('profile',t('Perfil'))+btn('inbox','🔔 '+t('Notificações'))+(isAdmin()?btn('admin:0',t('Painel de administração'),'primary'):session.hubRole==='moderator'?btn('moderation',t('Moderação')):'')+btn('logout',t('Sair')):'<form id="auth"><input required type="email" name="email" placeholder="'+t('E-mail')+'"><input required minlength="6" type="password" name="password" placeholder="'+t('Senha')+'"><button class="primary">'+t('Entrar')+'</button><button value="signup">'+t('Criar conta')+'</button><button class="link" value="resend" formnovalidate>'+t('Reenviar confirmação')+'</button><p id="confirmInfo" role="status"></p></form>'))
 case 'logout':await signOut();$('dialog').close();break
 default:if(session)return communityAction(act);return
 case 'publish':
 if(!session)return action('account')
 return modal(t('Publicar projeto'),btn('github',t('Publicar pelo GitHub'),'primary')+'<form id="post">'+projectFields(5)+'<small>'+t('Arquivo público · EXE, ZIP, RAR, 7Z, PDF ou TXT até 50 MB')+'</small><input type="file" required name="file" accept="'+packageTypes.map(x=>'.'+x)+'"><button class="primary">'+t('Publicar')+'</button></form>')
 }
 render()
}
async function submit(form,mode){
 const d=Object.fromEntries(new FormData(form))
 if(form.id==='dmForm')return sendDM(form,d)
 if(form.id==='chatForm')return sendChat(form,d)
 if(['profile','report','comment'].includes(form.id))return communitySubmit(form,d)
 if(form.id==='itemForm')return saveItem(form,d)
 if(form.id==='github')return saveGithub(form,d)
 if(form.id==='auth'){
 const sending=mode==='signup'||mode==='resend'
 if(sending){
 if(!d.email?.trim()||form.elements?.email.validity.typeMismatch)throw Error(t('Informe seu e-mail.'))
 if(invoke&&!(await invoke('confirmation_page')))throw Error(t('A porta 3000 está ocupada. Feche o aplicativo que a utiliza e tente novamente.'))
 }
 const result=mode==='resend'?await api('/auth/v1/resend',{type:'signup',email:d.email.trim()}):await api('/auth/v1/'+(mode==='signup'?'signup':'token?grant_type=password'),d)
 if(result.access_token){await rememberLogin(result);live();await syncCommunity()}
 else {
 $('#error').textContent=''
 const loginHint=t('Se você já confirmou o e-mail, clique em Entrar com a senha original. Repetir o cadastro não altera a senha nem envia outra confirmação.')
 const repeated=mode==='signup'&&Array.isArray(result?.identities)&&result.identities.length===0
 $('#confirmInfo').textContent=repeated?loginHint:loginHint+' '+t('Se a confirmação estiver pendente, confira sua caixa de entrada e o spam.')+' '+t('Abra o link neste computador em até 30 minutos, com o PS2 HUB aberto. Depois, volte e clique em Entrar.')
 return
 }
 }
 if(form.id==='post'){
 const {file,cover,...post}=d,ext=file.name.split('.').pop().toLowerCase(),id=crypto.randomUUID()
 if(!post.title.trim()||!post.description.trim()||!file.size||file.size>52428800||!packageTypes.includes(ext))throw Error(t('Confira o título, a descrição, o tamanho e a extensão.'))
 const path='/storage/v1/object/packages/'+id+'.'+ext
 await api(path,file)
 try{await api('/rest/v1/posts',{...post,id,ext,bytes:file.size})}
 catch(e){await api(path,undefined,'DELETE').catch(()=>{});throw e}
 let coverError
 try{await uploadImage('covers',id,cover)}catch(e){coverError=e}
 $('dialog').close();toast(t('Projeto publicado!')+(coverError?' '+t('Capa')+' — '+coverError:''));await action('go:Início');await reopen(id)
 }
 $('dialog').close();render()
}
async function run(button,task){
 button.disabled=true
 try{await task()}catch(e){if($('dialog').open)$('#error').textContent=localError(e);else toast(localError(e))}finally{button.disabled=false}
}
document.onclick=e=>{const b=e.target.closest('[data-act]');if(b)run(b,()=>action(b.dataset.act))}
document.onsubmit=e=>{e.preventDefault();run(e.submitter,()=>submit(e.target,e.submitter.value))}
function localError(e){
 if(String(e).startsWith('GitHub'))return githubError(e)
 return t(String(e)).replace('Confira a configuração do catálogo.',t('Confira a configuração do catálogo.'))
}
chooseLanguage(localStorage.language)
$('input').oninput=()=>{itemId=null;render()}
render()
async function startup(){
 if(!invoke){loading=false;render();return}
 loading=true;failed=false;render()
 try{
  const [u,k]=await invoke('settings')
  await connect(u,k)
 }catch{
  failed=true
  toast(t('Sem conexão'))
 }finally{
  loading=false;render()
 }
}
window.addEventListener?.('online',()=>{if(!loading&&(failed||!session))startup();else if(session)ensureLogin().catch(()=>{})})
const ready=startup()
ready.then(checkUpdate)
window.setInterval?.(checkUpdate,6*60*60*1000)
if(invoke)invoke('system_language').then(locale=>{
 if(locale){systemLocale=locale;chooseLanguage(localStorage.language);render()}
}).catch(()=>{})
