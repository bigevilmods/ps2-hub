const vm = require('node:vm')
const assert = require('node:assert/strict')
const elements = {}
const document = {addEventListener(){},documentElement:{},querySelector(id){
  return elements[id] ??= {dataset:{},focus(){},setAttribute(){},value:'',showModal(){this.open=true},close(){this.open=false}}
}}
const store = new Map()
const localStorage = {config:'obsolete',getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)}
const posts = []
const requests = []
let storedToken=null
const window = {addEventListener(name,fn){this[name]=fn},scrollTo(){},__TAURI__:{core:{invoke: async (cmd,args)=>cmd==='session_read'?storedToken:cmd==='session_write'?(storedToken=args.token):cmd==='github_account'?(window.ghAccount||null):cmd==='github_connect'?{code:'ABCD-1234',interval:5}:cmd==='github_poll'?(typeof window.ghPoll==='string'?Promise.reject(window.ghPoll):window.ghPoll):cmd==='github_disconnect'?(window.ghAccount=null):cmd==='github_verify_page'?(window.ghOpened=true,undefined):cmd==='github_file'?{repo:'other/project',tag:'v1.0',assets:[{id:1,name:'Mod.zip',size:20}]}:cmd==='github_release'?(window.ghError?Promise.reject(window.ghError):window.release):cmd==='download_mod'?(window.downloaded=args,'saved'):cmd==='settings'?['https://test.supabase.co','sb_publishable_example']:cmd==='catalog'?(window.offline?Promise.reject(Error('offline')):posts):cmd==='confirmation_page'?true:cmd==='update_check'?(window.updateError?Promise.reject(window.updateError):window.update):cmd==='update_restart'?(window.restarted=true):undefined}}}
const fetch=async(path,opts)=>{
 if(path.endsWith('grant_type=refresh_token')){
  assert.equal(JSON.parse(opts.body).refresh_token,storedToken)
  window.refreshes=(window.refreshes||0)+1
  if(window.offline)throw Error('offline')
  if(window.revoked)return {ok:false,json:async()=>({error_code:'refresh_token_not_found'})}
  return {ok:true,json:async()=>({access_token:'next',refresh_token:'rotated',expires_in:3600,user:{id:'tester'}})}
 }
 if(path.endsWith('/rpc/hub_heartbeat'))return {ok:true,json:async()=>null}
 if(path.includes('/rpc/online_members'))return {ok:true,json:async()=>[{user_id:'boss'}]}
 if(path.includes('/friendships')){
  if(opts.method==='POST')window.link={id:'connection',recipient:JSON.parse(opts.body).recipient,sender:'tester',accepted:false}
  if(opts.method==='PATCH')window.link.accepted=true
  if(opts.method==='DELETE')window.link=null
  return {ok:true,json:async()=>window.link?[window.link]:[]}
 }
 if(path.includes('/direct_messages')){
  if(opts.method==='POST')window.privateMessage=JSON.parse(opts.body)
  return {ok:true,json:async()=>window.privateMessage?[{...window.privateMessage,sender:'tester',created_at:new Date()}]:[]}
 }
 if(path.endsWith('/rpc/my_hub_role'))return {ok:true,json:async()=>window.role||'member'}
 if(path.endsWith('/rpc/admin_set_role')){window.roleUpdate=JSON.parse(opts.body);return {ok:true,json:async()=>null}}
 if(path.includes('/rpc/community_members'))return {ok:true,json:async()=>[{user_id:'tester',display_name:'Maker',team_role:window.role||'member',is_modder:true},{user_id:'boss',display_name:'Team',team_role:'moderator'},{user_id:'helper',display_name:'Staff',team_role:'staff'}]}
 if(path.includes('/chat_messages')){
  if(opts.method==='POST')window.chat=[{id:'a',user_id:'tester',body:JSON.parse(opts.body).body,created_at:new Date()}]
  if(opts.method==='DELETE')window.chat=[]
  return {ok:true,json:async()=>[...(window.chat||[])]}
 }
 if(opts.method==='GET')return {ok:true,json:async()=>[]};requests.push(path)
 if(path.endsWith('/resend')||path.endsWith('/signup')){
 if(path.endsWith('/resend'))assert.ok(!('password' in JSON.parse(opts.body)))
 return {ok:true,json:async()=>path.endsWith('/signup')?{identities:[]}:{}}
 }
 if(opts.method==='PATCH'&&path.includes('/posts?')){
  assert.equal(opts.headers.Prefer,'return=representation')
  const post=posts.find(p=>path.includes('id=eq.'+p.id)&&path.includes('owner_id=eq.'+p.owner_id))
  return {ok:true,json:async()=>post?[{...post,...JSON.parse(opts.body)}]:[]}
 }
 if(path.endsWith('/posts')) posts.push({...JSON.parse(opts.body),owner_id:'tester'})
 return {ok:true,json:async()=>({access_token:'test',refresh_token:'mock-refresh',expires_in:3600,user:{id:'tester',email:'test@example.com'}})}
}
const ctx=vm.createContext({window,document,localStorage,fetch,AbortSignal,URL,File,crypto,assert,requests,
 setTimeout:()=>0,clearTimeout(){},FormData:class{constructor(data){return Object.entries(data)}}})
vm.runInContext(require('node:fs').readFileSync('ui/language.js','utf8'),ctx)
vm.runInContext(require('node:fs').readFileSync('ui/community.js','utf8'),ctx)
vm.runInContext(require('node:fs').readFileSync('ui/github.js','utf8'),ctx)
vm.runInContext(require('node:fs').readFileSync('ui/item.js','utf8'),ctx)
vm.runInContext(require('node:fs').readFileSync('ui/session.js','utf8'),ctx)
vm.runInContext(require('node:fs').readFileSync('ui/lobby.js','utf8'),ctx)
vm.runInContext(require('node:fs').readFileSync('ui/admin.js','utf8'),ctx)
vm.runInContext(require('node:fs').readFileSync('ui/social.js','utf8'),ctx)
vm.runInContext(require('node:fs').readFileSync('ui/app.js','utf8'),ctx)
vm.runInContext(`(async()=>{
 await ready
 assert.equal(url,'https://test.supabase.co')
 assert.equal(failed,false)
 await checkUpdate()
 render()
 assert.equal($('#update').hidden,true)
 window.updateError='denied'
 await checkUpdate()
 assert.equal($('#update').hidden,true)
 window.updateError=null;window.update='1.2.0'
 await checkUpdate()
 assert.equal($('#update').hidden,false)
 assert.match($('output').textContent,/1[.]2[.]0/)
 await action('updateRestart')
 assert.equal(window.restarted,true)
 window.offline=true
 await startup()
 assert.equal(failed,true)
 assert.equal($('#account').disabled,false)
 window.offline=false
 window.online()
 assert.equal(loading,true)
 while(loading)await Promise.resolve()
 assert.equal(failed,false)
 assert.doesNotMatch($('#status').innerHTML,/setup/i)
 await action('account')
 assert.match($('dialog').innerHTML,/id="auth"/)
 assert.doesNotMatch($('dialog').innerHTML,/setup/i)
 $('dialog').close()
 items=demos.map(p=>({...p,id:String(p.id),owner_id:'tester'}));render()
 assert.match($('#body').innerHTML,/Final Fantasy/)
 for(const [locale,home] of [['pt-BR','Início'],['en-US','Home'],['fr-CA','Accueil'],['es-MX','Inicio'],['ar-SA','الرئيسية'],['ja-JP','Home']]){
  systemLocale=locale;chooseLanguage('auto');render()
  assert.ok($('nav').innerHTML.includes(home))
  for(const section of menu){
   await action('go:'+section)
   const html=$('nav').innerHTML
   assert.equal(html.match(/<button /g).length,9)
   assert.equal(html.match(/aria-current="page"/g).length,1)
   assert.ok(html.includes('data-act="go:'+section+'" aria-current="page"'))
   assert.ok(html.includes('</svg>'+t(section)+'</button>'))
  }
  await action('go:Início')
  assert.equal(document.documentElement.dir,locale==='ar-SA'?'rtl':'ltr')
  await action('account');$('dialog').close()
 }
 for(const row of translations.values())assert.equal(row.length,5)
 $('#language').value='fr';$('#language').onchange()
 assert.equal(localStorage.language,'fr')
 assert.equal(lang,'fr')
 await action('slide:1')
 assert.equal(slide,1)
 await action('fav:2')
 await action('go:Favoritos')
 assert.match($('#body').innerHTML,/Resident Evil/)
 assert.doesNotMatch($('#body').innerHTML,/Final Fantasy/)
 $('input[type=search]').value='pcsx2'
 render()
 assert.match($('#body').innerHTML,/PCSX2/)
 await action('refresh')
 for(const mode of ['signup','resend']){
 await submit({id:'auth',email:'test@example.com',password:'mock-password'},mode)
 assert.ok($('#confirmInfo').textContent.includes('mot de passe initial'));assert.equal($('#confirmInfo').textContent.includes('30'),mode==='resend')
 }
 await submit({id:'auth'})
 await submit({id:'post',title:'<img>',description:'Teste',category:'Mods',file:new File(['abc'],'mod.zip')})
 assert.equal(requests.length,5)
 assert.match($('#body').innerHTML,/&lt;img&gt;/)
 await action('show:'+items[0].id)
 assert.match($('#body').innerHTML,/Commentaires/)
 assert.equal($('dialog').open,false)
 assert.equal(videoId('https://youtu.be/1234567890A?t=4'),'1234567890A')
 assert.throws(()=>videoId('https://invalid.invalid/1234567890A'))
 const fixture=items[0]
 Object.assign(fixture,{gallery_count:8,version:'1.1',installation:'STEP ONE',requirements:'PS2',video_id:'1234567890A',tags:'One,<script>'})
 await action('tab:0')
 assert.match($('#body').innerHTML,/&lt;script&gt;/)
 await action('step:1')
 assert.equal(photo,0)
 await action('step:-1')
 assert.equal(photo,7)
 await action('tab:1')
 assert.match($('#body').innerHTML,/STEP ONE/)
 await action('tab:2')
 assert.match($('#body').innerHTML,/8[.]webp/)
 await action('tab:3')
 assert.match($('#body').innerHTML,/youtube-nocookie/)
 await action('tab:4')
 assert.match($('#body').innerHTML,/id="comment"/)
 await action('editItem:'+fixture.id)
 assert.match($('dialog').innerHTML,/itemForm/)
 assert.match($('dialog').innerHTML,/name="title" value="&lt;img&gt;"/)
 assert.match($('dialog').innerHTML,/value="Mods" selected/)
 assert.match($('dialog').innerHTML,/name="description"/)
 const editor=$('#itemForm')
 editor.dataset.id=fixture.id
 editor.elements={photos:{files:[]}}
 const fields={title:'New title',description:'Updated',category:'Texturas',video_id:''}
 const savedId=fixture.id
 session.user.id='other'
 render()
 assert.doesNotMatch($('#body').innerHTML,/data-act="editItem:/)
 await assert.rejects(action('editItem:'+fixture.id),/403/)
 await assert.rejects(saveItem(editor,fields),/403/)
 session.user.id='tester'
 await saveItem(editor,fields)
 assert.equal(fixture.id,savedId)
 assert.equal(fixture.category,'Texturas')
 assert.match($('#body').innerHTML,/New title/)
 await action('close')
 await action('back')
 assert.equal(itemId,null)
 $('input[type=search]').value='PS2HUB:'+fixture.id;render()
 assert.match($('#body').innerHTML,/New title/)
 await action('show:'+fixture.id)
 await action('back')
 assert.equal($('input[type=search]').value,'PS2HUB:'+fixture.id)
 await action('show:'+fixture.id)
 await action('fav:'+items[0].id)
 assert.equal(list('Favoritos').length,1)
 await action('profile')
 assert.match($('dialog').innerHTML,/display_name/)
 await action('inbox')
 await action('download:'+items[0].id)
 assert.equal(list('Meus Downloads').length,1)
 assert.equal(repoName('https://github.com/dev/mod.git'),'dev/mod')
 assert.throws(()=>repoName('https://example.com/dev/mod'))
 const ghForm=$('#github')
 ghForm.elements={repo:{value:''},title:{value:''},description:{value:'My text'}}
 ghForm.querySelector=()=>({})
 await action('github')
 assert.match($('#githubLogin').innerHTML,/type="button"[^>]*data-act="ghConnect"/)
 await action('ghConnect')
 assert.match($('#githubLogin').innerHTML,/ABCD-1234/)
 await action('ghOpen')
 assert.equal(window.ghOpened,true)
 window.ghPoll=5
 assert.equal(await pollGithub(ghForm),5)
 window.ghPoll='GitHub'
 assert.equal(await pollGithub(ghForm),0)
 assert.match($('#githubLogin').innerHTML,/ABCD-1234/)
 window.ghPoll='GitHub denied'
 assert.equal(await pollGithub(ghForm),null)
 assert.ok($('#githubLogin').innerHTML.includes(esc(t('A autorização foi recusada.'))))
 await action('ghConnect')
 window.ghPoll=null
 window.ghAccount={login:'dev',repos:[{repo:'dev/cool-mod',name:'cool-mod',description:'Repo text'},{repo:'dev/<b>',name:'<b>',description:''}]}
 pauseUntil=Date.now()+99999
 assert.equal(await pollGithub(ghForm),null)
 assert.equal(pauseUntil,0)
 assert.match($('#githubLogin').innerHTML,/dev[/]cool-mod/)
 assert.match($('#githubLogin').innerHTML,/dev[/]&lt;b&gt;/)
 window.release={tag:'v1.0',assets:[{name:'cool.zip',size:9,id:7}]}
 await chooseRepo('dev/cool-mod')
 assert.equal(ghForm.elements.repo.value,'dev/cool-mod')
 assert.equal(ghForm.elements.title.value,'cool mod')
 assert.equal(ghForm.elements.description.value,'My text')
 assert.equal(ghForm.preview.repo,'dev/cool-mod')
 assert.match($('#assets').innerHTML,/value="7" selected/)
 await action('ghDisconnect')
 assert.equal(githubUser,null)
 assert.match($('#githubLogin').innerHTML,/ghConnect/)
 await action('close')
 const mod={github_tag:'v1.0',github_asset:'mod-1.0-PS2.zip'}
 const latest={tag:'v2.0',assets:[{name:'mod-2.0-PC.zip'},{name:'mod-2.0-PS2.zip'}]}
 assert.equal(matchingAsset(mod,latest).name,'mod-2.0-PS2.zip')
 latest.assets.pop()
 assert.equal(matchingAsset(mod,latest),undefined)
 await action('go:Recomps')
 assert.doesNotMatch($('#body').innerHTML,/New title/)
 await action('publish')
 assert.match($('dialog').innerHTML,/value="Recomps" selected/)
 assert.match($('dialog').innerHTML,/GitHub/)
 const first={tag:'v1.0',assets:[{name:'mod-1.0-PS2.zip',size:320,id:40}]}
 window.release=first
 await saveGithub({dataset:{},preview:{repo:'dev/mod',data:first}},{title:'PS2 Mod',description:'Demo',category:'Recomps',repo:'dev/mod',asset:'40'})
 const published=items.find(p=>p.github_repo==='dev/mod')
 assert.equal(published.asset.id,40)
 await action('go:Recomps')
 assert.match($('#body').innerHTML,/PS2 Mod/)
 assert.doesNotMatch($('#body').innerHTML,/New title/)
 window.release={tag:'v2.0',assets:[{name:'mod-2.0-PS2.zip',size:600,id:42}]}
 await action('syncRepo:'+published.id)
 assert.match($('#body').innerHTML,/mod-2.0-PS2.zip/)
 await action('download:'+published.id)
 assert.equal(window.downloaded.name,'mod-2.0-PS2.zip')
 assert.equal(window.downloaded.tag,'v2.0')
 githubCache.clear()
 window.ghError='GitHub limit '+(Math.floor(Date.now()/1000)+300)
 await updateMod(published,true)
 assert.equal(published.asset.id,42)
 assert.equal(published.syncError,'')
 assert.ok(published.syncWarning)
 const fresh={github_repo:'a/b',github_asset:'file.zip',github_tag:'v1'}
 await updateMod(fresh)
 assert.equal(fresh.asset.name,'file.zip')
 assert.equal(fresh.release.tag,'v1')
 assert.equal(fresh.syncError,'')
 assert.notEqual(githubError('GitHub 403'),githubError(window.ghError))
 $('#github').elements={repo:{value:'https://github.com/other/project/releases/download/v1.0/Mod.zip'}}
 await previewRepo()
 assert.equal($('#github').preview.repo,'other/project')
 assert.equal($('#github').preview.direct,true)
 assert.match($('#assets').innerHTML,/Mod.zip/)
 window.ghError=null;pauseUntil=0
 window.downloaded=null
 published.asset={name:'Setup.exe',ext:'exe',size:5}
 await action('download:'+published.id)
 assert.equal(window.downloaded,null)
 assert.match($('dialog').innerHTML,/Setup[.]exe/)
 assert.match($('dialog').innerHTML,/data-act="downloadNow:/)
 await action('downloadNow:'+published.id)
 assert.equal(window.downloaded.name,'Setup.exe')
 assert.equal($('dialog').open,false)
 await action('publish')
 assert.match($('dialog').innerHTML,/accept="[.]exe,[.]zip/)
 assert.match($('dialog').innerHTML,/Fichier public · EXE/)
 await action('close')
 await action('show:'+published.id)
 assert.equal(window.downloaded.repo,'dev/mod')
 window.release={tag:'v3.0',assets:[]}
 await action('syncRepo:'+published.id)
 assert.doesNotMatch($('#body').innerHTML,/data-act="download:/)
 await action('go:Comunidade')
 await refreshDirectory()
 assert.equal(directory.size,3)
 await socialRefresh()
 assert.ok(online.has('boss'))
 assert.match(identity('boss'),/presence online/)
 await action('invite:boss')
 assert.equal(accepted('boss'),false)
 await action('withdraw:boss')
 window.link={id:'connection',recipient:'tester',sender:'boss',accepted:false}
 await socialRefresh()
 assert.equal(newRequests(),1)
 document.getElementById=id=>id==='social'?{}:null
 await action('accept:boss')
 assert.equal(accepted('boss'),true)
 await sendDM({dataset:{peer:'boss'},elements:{body:{value:'',focus(){}}}},{body:'Hello <script>'})
 assert.equal(window.privateMessage.recipient,'boss')
 assert.match($('#dmLog').innerHTML,/&lt;script&gt;/)
 await action('unfriend:boss')
 await action('withdraw:boss')
 assert.equal(accepted('boss'),false)
 await action('close')
 document.getElementById=()=>null
 assert.match($('#body').innerHTML,/chatForm/)
 assert.ok(memberRows().indexOf('boss')<memberRows().indexOf('tester'))
 await action('filterRole:modder')
 assert.match(memberRows(),/Maker/)
 assert.doesNotMatch(memberRows(),/Team/)
 await sendChat({dataset:{}},{body:' <script> '})
 assert.match(chatRows(),/&lt;script&gt;/)
 await action('removeMsg:a')
 await action('deleteMsg:a')
 assert.equal(historyRows.length,0)
 await sendChat({dataset:{}},{body:'  '})
 assert.equal(window.chat.length,0)
 window.WebSocket=globalThis.WebSocket=class {
  send(message){this.payload=JSON.parse(message)}
  close(){}
 }
 globalThis.setInterval=()=>0
 live()
 socket.onopen()
 assert.ok(socket.payload.payload.config.postgres_changes.some(c=>c.table==='chat_messages'))
 const original=chatEvent
 let events=0
 chatEvent=()=>events++
 socket.onmessage({data:JSON.stringify({event:'postgres_changes',payload:{data:{table:'chat_messages'}}})})
 assert.equal(events,1)
 chatEvent=original
 window.WebSocket=undefined
 await sendChat({dataset:{}},{body:'Private history'})
 assert.equal(historyRows.length,1)
 await action('go:Início')
 assert.equal(await invoke('session_read'),'mock-refresh')
 clearLogin()
 await startup()
 assert.equal(session.user.id,'tester')
 assert.equal(await invoke('session_read'),'rotated')
 assert.equal(session.refresh_token,undefined)
 session.expires=0
 await Promise.all([ensureLogin(),ensureLogin()])
 assert.equal(window.refreshes,2)
 window.offline=true
 await assert.rejects(refreshLogin())
 assert.equal(await invoke('session_read'),'rotated')
 window.offline=false
 assert.equal($('#admin').hidden,true)
 await assert.rejects(action('admin:0'),/403/)
 window.role='admin'
 await syncCommunity()
 assert.equal($('#admin').hidden,false)
 await action('admin:0')
 assert.match($('dialog').innerHTML,/adminPanel/)
 const target=panelRows.findIndex(x=>x.user_id==='helper')
 await action('adminConfirm:'+target+':moderator')
 assert.equal(window.roleUpdate,undefined)
 await action('adminApply:'+target+':moderator')
 assert.equal(window.roleUpdate.target,'helper')
 assert.equal(window.roleUpdate.new_role,'moderator')
 githubUser={login:'dev',repos:[]}
 await action('logout')
 assert.equal($('#admin').hidden,true)
 assert.equal(githubUser,null)
 assert.equal(historyRows.length,0)
 assert.equal(await invoke('session_read'),null)
 await startup()
 assert.equal(session,null)
 await action('go:Comunidade')
 assert.doesNotMatch($('#body').innerHTML,/chatForm/)
 await invoke('session_write',{token:'revoked'})
 window.revoked=true
 await startup()
 assert.equal(await invoke('session_read'),null)
 assert.equal(session,null)
})()`,ctx).then(()=>console.log('OK')).catch(e=>{console.error(e);process.exitCode=1})





