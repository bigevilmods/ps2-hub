addTranslations(`
Publicar pelo GitHub|Publish from GitHub|Publicar desde GitHub|Publier depuis GitHub|النشر من GitHub
Vincular repositório|Link repository|Vincular repositorio|Associer un dépôt|ربط المستودع
Editar vínculo|Edit link|Editar vínculo|Modifier le lien|تعديل الربط
Conectar GitHub|Connect GitHub|Conectar GitHub|Connecter GitHub|ربط GitHub
Desconectar|Disconnect|Desconectar|Déconnecter|قطع الاتصال
Escolha um dos seus repositórios sem colar link. O acesso é só de leitura a dados públicos.|Pick one of your repositories without pasting a link. Access is read-only and limited to public data.|Elige uno de tus repositorios sin pegar un enlace. El acceso es solo de lectura a datos públicos.|Choisissez l’un de vos dépôts sans coller de lien. L’accès est en lecture seule et limité aux données publiques.|اختر أحد مستودعاتك دون لصق رابط. الوصول للقراءة فقط ويقتصر على البيانات العامة.
Digite este código no GitHub e autorize:|Enter this code on GitHub and authorize:|Introduce este código en GitHub y autoriza:|Saisissez ce code sur GitHub et autorisez :|أدخل هذا الرمز في GitHub ثم وافق:
Copiar código e abrir GitHub|Copy code and open GitHub|Copiar código y abrir GitHub|Copier le code et ouvrir GitHub|انسخ الرمز وافتح GitHub
Aguardando autorização…|Waiting for authorization…|Esperando autorización…|En attente d’autorisation…|في انتظار الموافقة…
O código expirou. Tente novamente.|The code expired. Try again.|El código caducó. Inténtalo de nuevo.|Le code a expiré. Réessayez.|انتهت صلاحية الرمز. حاول مجددًا.
A autorização foi recusada.|Authorization was denied.|Se denegó la autorización.|L’autorisation a été refusée.|تم رفض الموافقة.
Escolha o repositório|Choose the repository|Elige el repositorio|Choisir le dépôt|اختر المستودع
Nenhum repositório público encontrado.|No public repositories found.|No se encontraron repositorios públicos.|Aucun dépôt public trouvé.|لم يتم العثور على مستودعات عامة.
Voltar ao arquivo original|Restore original file|Volver al archivo original|Rétablir le fichier initial|استعادة الملف الأصلي
Buscar versão estável|Find stable release|Buscar versión estable|Chercher la version stable|البحث عن الإصدار المستقر
Escolha o arquivo do mod|Choose the mod file|Elige el archivo del mod|Choisir le fichier du mod|اختر ملف التعديل
Repositório ou link direto do arquivo da release|Repository or direct release asset link|Repositorio o enlace directo al archivo de la versión|Dépôt ou lien direct du fichier de version|المستودع أو رابط ملف الإصدار المباشر
Verificar arquivo|Check file|Comprobar archivo|Vérifier le fichier|فحص الملف
Nenhum arquivo compatível|No compatible file|Ningún archivo compatible|Aucun fichier compatible|لا يوجد ملف متوافق
Confira o repositório e a versão estável.|Check the repository and stable release.|Comprueba el repositorio y la versión estable.|Vérifiez le dépôt et la version stable.|تحقق من المستودع والإصدار المستقر.
Arquivo alterado. O autor precisa revisar o vínculo.|File changed. The publisher must review the link.|Archivo modificado. El autor debe revisar el vínculo.|Fichier modifié. L’auteur doit vérifier le lien.|تغير الملف. يجب على الناشر مراجعة الربط.
Sincronização pausada até|Sync paused until|Sincronización pausada hasta|Synchronisation suspendue jusqu’à|تم تعليق المزامنة حتى
Versão salva|Saved version|Versión guardada|Version enregistrée|الإصدار المحفوظ
Acesso negado pelo GitHub.|GitHub denied access.|GitHub denegó el acceso.|Accès refusé par GitHub.|رفض GitHub الوصول.
Notas da versão|Release notes|Notas de versión|Notes de version|ملاحظات الإصدار
`)
const cacheKey=repo=>'github:release:'+repo.toLowerCase()
const githubCache=new Map(),pendingRepos=new Map()
const ttl=30*60*1000
function repoName(value){
 const repo=value.trim().replace(/^https:\/\/github\.com\//i,'').replace(/\/$/,'').replace(/\.git$/i,'')
 if(!/^[\w-]+\/[\w.-]+$/.test(repo)||['.','..'].includes(repo.split('/')[1]))throw Error(t('Confira o repositório e a versão estável.'))
 return repo
}
let pauseUntil=Number(localStorage.getItem('github:pause'))||0
let retryTask
function resumeLater(){
 clearTimeout(retryTask)
 if(pauseUntil>Date.now())retryTask=setTimeout(()=>syncMods(),Math.min(2147483647,pauseUntil-Date.now()+1500))
}
resumeLater()
const isLimit=e=>String(e).startsWith('GitHub limit ')
function githubError(e){
 const text=String(e)
 if(isLimit(text)){
  const time=new Date(Number(text.split(' ')[2])*1000)
  return t('Sincronização pausada até')+' '+time.toLocaleTimeString(lang)
 }
 if(text==='GitHub expired')return t('O código expirou. Tente novamente.')
 if(text==='GitHub denied')return t('A autorização foi recusada.')
 if(text==='GitHub 403')return t('Acesso negado pelo GitHub.')
 if(text==='GitHub 409')return t('Arquivo alterado. O autor precisa revisar o vínculo.')
 if(text==='GitHub')return t('Sem conexão')
 return t('Confira o repositório e a versão estável.')
}
function cachedRelease(repo){
 const key=repo.toLowerCase()
 if(!githubCache.has(key)){
  try{
   const entry=JSON.parse(localStorage.getItem(cacheKey(repo)))
   if(entry&&typeof entry.tag==='string'&&Array.isArray(entry.assets))githubCache.set(key,entry)
  }catch{}
 }
 return githubCache.get(key)
}
async function release(repo,force=false){
 const key=repo.toLowerCase(),cached=cachedRelease(repo)
 if(!force&&cached&&Date.now()-cached.at<ttl)return cached
 if(pauseUntil>Date.now())throw 'GitHub limit '+Math.ceil(pauseUntil/1000)
 if(!pendingRepos.has(key)){
 const task=invoke('github_release',{repo}).then(data=>{
 const entry={...data,at:Date.now()}
 githubCache.set(key,entry)
 try{localStorage.setItem(cacheKey(repo),JSON.stringify(entry))}catch{}
 return entry
 }).catch(e=>{
 const limit=/^GitHub limit (\d+)$/.exec(String(e))
 if(limit){
 pauseUntil=Math.max(pauseUntil,Number(limit[1])*1000)
 try{localStorage.setItem('github:pause',String(pauseUntil))}catch{}
 resumeLater()
 }
 throw e
 }).finally(()=>pendingRepos.delete(key))
 pendingRepos.set(key,task)
 }
 return pendingRepos.get(key)
}

function matchingAsset(p,current){
 const exact=current.assets.find(a=>a.name===p.github_asset)
 if(exact)return exact
 // Only follow a renamed package when just the release tag changed.
 const from=p.github_tag,to=current.tag
 if(!from||from===to)return
 const pairs=[[from,to],[from.replace(/^v/i,''),to.replace(/^v/i,'')]]
 for(const [oldTag,newTag] of pairs){
 if(!oldTag||!newTag||!p.github_asset.includes(oldTag))continue
 const index=p.github_asset.indexOf(oldTag)
 if(index!==p.github_asset.lastIndexOf(oldTag))continue
 if(/^\d/.test(oldTag)&&index>0&&/[a-z0-9]/i.test(p.github_asset[index-1]))continue
 if(/\d/.test(p.github_asset[index+oldTag.length]||''))continue
 const candidate=p.github_asset.replace(oldTag,()=>newTag)
 const match=current.assets.find(a=>a.name===candidate)
 if(match)return match
 }
}
const assetError=p=>p.asset?'':githubError('GitHub 409')
async function updateMod(p,force=false){
 try{
 const current=await release(p.github_repo,force)
 p.syncWarning=''
 p.release=current
 p.asset=matchingAsset(p,current)
 p.syncError=assetError(p)
 }catch(e){
 if(!isLimit(e)&&String(e)!=='GitHub'){
  p.asset=null;p.syncWarning='';p.syncError=githubError(e);return
 }
 const saved=cachedRelease(p.github_repo)
 p.release=saved||{tag:p.github_tag,assets:[]}
 p.asset=saved?matchingAsset(p,saved):{name:p.github_asset,ext:p.github_asset.split('.').pop(),size:null}
 p.syncError=assetError(p)
 p.syncWarning=githubError(e)+' · '+t('Versão salva')
 }
}
let startAt=0
async function syncMods(force=false){
 const linked=items.filter(p=>p.github_repo)
 if(!linked.length)return
 const repos=[...new Set(linked.map(p=>p.github_repo))]
 const batch=[...repos.slice(startAt),...repos.slice(0,startAt)].slice(0,20)
 startAt=(startAt+batch.length)%repos.length
 for(const repo of batch){
 await Promise.all(linked.filter(p=>p.github_repo===repo).map(p=>updateMod(p,force)))
 }
 render()
}
window.setInterval?.(()=>syncMods(),ttl)
let githubUser=null,githubCode='',loginSeq=0
const typeButton=(act,label,cls='')=>btn(act,label,cls).replace('<button','<button type="button"')
const editing=form=>$('dialog').open&&$('#github')===form
function paintGithub(message=''){
 const box=$('#githubLogin')
 if(!box)return
 const note=message?'<p role="status">'+esc(message)+'</p>':''
 if(githubCode){
  box.innerHTML='<p>'+t('Digite este código no GitHub e autorize:')+'</p><p class="deviceCode" dir="ltr">'+esc(githubCode)+'</p>'+typeButton('ghOpen',t('Copiar código e abrir GitHub'),'primary')+'<p role="status">'+t('Aguardando autorização…')+'</p>'
 }else if(!githubUser){
  box.innerHTML=typeButton('ghConnect',t('Conectar GitHub'),'primary')+'<p><small>'+t('Escolha um dos seus repositórios sem colar link. O acesso é só de leitura a dados públicos.')+'</small></p>'+note
 }else{
  box.innerHTML='<div class="line"><strong dir="ltr">GitHub · '+esc(githubUser.login)+'</strong>'+typeButton('ghDisconnect',t('Desconectar'),'link')+'</div>'+
  (githubUser.repos.length?'<select id="githubRepo" dir="ltr" aria-label="'+t('Escolha o repositório')+'"><option value="">'+t('Escolha o repositório')+'</option>'+githubUser.repos.map(r=>'<option>'+esc(r.repo)+'</option>').join('')+'</select>':'<p>'+t('Nenhum repositório público encontrado.')+'</p>')+note
  if(githubUser.repos.length)$('#githubRepo').onchange=e=>chooseRepo(e.target.value).catch(e=>toast(githubError(e)))
 }
}
async function loadGithub(form){
 try{
  const user=await invoke('github_account')
  githubUser=user||null
  if(editing(form))paintGithub()
 }catch(e){if(editing(form))paintGithub(githubError(e))}
}
// Fills only empty fields or values that a previous choice filled in.
async function chooseRepo(repo){
 const form=$('#github'),chosen=githubUser?.repos.find(r=>r.repo===repo)
 if(!chosen)return
 const filled=form.filled||{},next={title:chosen.name.replace(/[-_]+/g,' ').trim().slice(0,80),description:chosen.description.slice(0,2000)}
 for(const name in next){
  const field=form.elements[name]
  if(field&&(!field.value.trim()||field.value===filled[name]))field.value=next[name]
 }
 form.filled=next
 form.elements.repo.value=repo
 form.elements.repo.oninput()
 await previewRepo()
}
async function connectGithub(){
 const form=$('#github'),seq=++loginSeq
 const {code,interval}=await invoke('github_connect')
 if(seq!==loginSeq||!editing(form))return
 githubCode=code;paintGithub()
 let wait=interval+1
 const next=()=>setTimeout(async()=>{
  if(seq!==loginSeq)return
  if(!editing(form)){githubCode='';return}
  const extra=await pollGithub(form)
  if(extra!==null){wait+=extra;next()}
 },wait*1000)
 next()
}
// Returns null when the sign-in finished, or the seconds to add to the interval.
async function pollGithub(form){
 try{
  const extra=await invoke('github_poll')
  if(extra!=null)return extra
 }catch(e){
  if(String(e)==='GitHub')return 0
  githubCode='';paintGithub(githubError(e))
  return null
 }
 githubCode='';resetPause()
 await loadGithub(form)
 return null
}
// The quota of a connection and of an account are separate.
function resetPause(){
 pauseUntil=0;clearTimeout(retryTask)
 try{localStorage.setItem('github:pause','0')}catch{}
}
async function disconnectGithub(){
 ++loginSeq;githubCode='';githubUser=null;resetPause()
 await invoke('github_disconnect')
 paintGithub()
}
async function githubAction(a){
 if(a==='ghConnect')return connectGithub()
 if(a==='ghDisconnect')return disconnectGithub()
 try{await navigator.clipboard.writeText(githubCode)}catch{}
 return invoke('github_verify_page')
}
function githubEditor(p){
 const fields=p?'':projectFields(4)
 modal(p?p.title:t('Publicar pelo GitHub'),'<form id="github" data-id="'+(p?.id||'')+'"><div id="githubLogin" class="repo"></div>'+fields+
 '<label>'+t('Repositório ou link direto do arquivo da release')+'<input name="repo" dir="ltr" required placeholder="https://github.com/owner/mod" value="'+esc(p?.github_repo||'')+'"></label>'+
 '<button type="button" data-act="previewRepo">'+t('Buscar versão estável')+'</button><small> EXE · ZIP · 7Z · RAR · TXT · PDF ≤ 2 GiB</small><div id="assets"></div></form>'+
 (p?.github_repo&&p.ext?btn('unlink:'+p.id,t('Voltar ao arquivo original'),'link'):''))
 const form=$('#github')
 form.elements.repo.oninput=()=>{form.querySelector('[data-act="previewRepo"]').textContent=t(form.elements.repo.value.includes('/releases/download/')?'Verificar arquivo':'Buscar versão estável');form.preview=null;$('#assets').innerHTML=''}
 paintGithub()
 void loadGithub(form)
}
async function previewRepo(){
 const form=$('#github'),input=form.elements.repo.value.trim()
 $('#error').textContent=''
 $('#assets').textContent=t('Conectando…')
 form.preview=null
 try{
 const direct=input.includes('/releases/download/')
 const data=direct?await invoke('github_file',{link:input}):await release(repoName(input))
 const repo=direct?data.repo:repoName(input)
 if(form!==$('#github')||input!==form.elements.repo.value.trim())return
 if(direct)form.elements.repo.value=repo
 if(!data.assets.length)throw Error('empty')
 form.preview={repo,data,direct}
 $('#assets').innerHTML='<p dir="ltr">'+esc(repo)+' · '+esc(data.tag)+'</p><select required name="asset"><option value="">'+t('Escolha o arquivo do mod')+'</option>'+data.assets.map(a=>'<option value="'+a.id+'"'+(data.assets.length===1?' selected':'')+'>'+esc(a.name)+' · '+size({bytes:a.size})+'</option>').join('')+'</select><button class="primary">'+t(form.dataset.id?'Salvar':'Publicar')+'</button>'
 }catch(e){$('#assets').textContent=e.message==='empty'?t('Nenhum arquivo compatível'):githubError(e)}
}
async function saveGithub(form,d){
 const preview=form.preview
 if(!preview||preview.repo!==repoName(d.repo))return previewRepo()
 const selected=preview.data.assets.find(a=>String(a.id)===d.asset)
 if(!selected)throw Error(t('Escolha o arquivo do mod'))
 const source={github_repo:preview.repo,github_tag:preview.data.tag,github_asset:selected.name}
 if(preview.direct){
 githubCache.delete(preview.repo.toLowerCase())
 localStorage.removeItem?.(cacheKey(preview.repo))
 }
 let id=form.dataset.id
 if(id)await patchSource(id,source)
 else{
 id=crypto.randomUUID()
 await writeRow('posts',{...source,id,title:d.title,description:d.description,category:d.category})
 try{await uploadImage('covers',id,d.cover)}catch(e){toast(t('Capa')+' · '+String(e))}
 }
 $('dialog').close()
 await action('go:Início')
 await reopen(id)
}
async function patchSource(id,source){
 if(!owns(items.find(p=>p.id===id)))throw Error('403')
 await writeRow('posts?id=eq.'+id,source,'PATCH')
}
function modControls(p){
 const edit=owns(p)?btn('editRepo:'+p.id,'GitHub · '+t(p.github_repo?'Editar vínculo':'Vincular repositório'),'link'):''
 if(!p.github_repo)return edit
 return '<div class="repo"><strong dir="ltr">GitHub · '+esc(p.github_repo)+'</strong>'+btn('syncRepo:'+p.id,'↻ '+t('Atualizar'),'link')+
 '<p dir="ltr">'+esc(p.release?.tag||p.github_tag)+' · '+esc(p.asset?.name||p.github_asset)+'</p>'+
 (p.release?.notes?'<details><summary>'+t('Notas da versão')+'</summary><p>'+esc(p.release.notes)+'</p></details>':'')+
 (p.syncWarning?'<p>'+esc(p.syncWarning)+'</p>':'')+
 (p.syncError?'<p>'+esc(p.syncError)+'</p>':'')+edit+'</div>'
}
