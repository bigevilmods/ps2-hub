addTranslations(`
Membros|Members|Miembros|Membres|الأعضاء
Moderador|Moderator|Moderador|Modérateur|مشرف
Staff|Staff|Equipo|Équipe|الإدارة
Modder|Modder|Modder|Moddeur|صانع تعديلات
Membro|Member|Miembro|Membre|عضو
Todos|All|Todos|Tous|الكل
Buscar membro|Find a member|Buscar miembro|Chercher un membre|البحث عن عضو
Chat geral|General chat|Chat general|Discussion générale|الدردشة العامة
Escreva uma mensagem|Write a message|Escribe un mensaje|Écrire un message|اكتب رسالة
Enviar|Send|Enviar|Envoyer|إرسال
Entrar para conversar|Sign in to chat|Iniciar sesión para conversar|Se connecter pour discuter|سجل الدخول للدردشة
Comece a conversa|Start the conversation|Inicia la conversación|Lancez la discussion|ابدأ المحادثة
Excluir mensagem|Delete message|Eliminar mensaje|Supprimer le message|حذف الرسالة
Cancelar|Cancel|Cancelar|Annuler|إلغاء
Não foi possível carregar.|Could not load.|No se pudo cargar.|Chargement impossible.|تعذر التحميل.
`)
const roles={admin:'Administrador',moderator:'Moderador',staff:'Staff',modder:'Modder',member:'Membro'}
let directory=new Map(),historyRows=[],roleFilter='',memberTerm='',roomUser=null
let chatRequest=0,directoryRequest=0,chatTimer,chatLoading=false,roomError=false,memberError=false
const inRoom=()=>page==='Comunidade'&&!itemId&&!$('input[type=search]').value.trim()
const isTeam=role=>['admin','moderator','staff'].includes(role)
const rolePriority=role=>Object.keys(roles).indexOf(role)
const shortDate=(date,day)=>new Date(date).toLocaleString(lang,{day,month:'short',hour:'2-digit',minute:'2-digit'})
const memberName=id=>directory.get(id)?.display_name||profiles.get(id)?.display_name||'Player '+id.slice(0,8)
const badges=u=>{
 const values=[]
 if(isTeam(u?.team_role))values.push(u.team_role)
 if(u?.is_modder)values.push('modder')
 return values.length?values:['member']
}
function identity(id){
 const name=memberName(id)
 return '<span class="face"><b>'+esc(name.slice(0,1).toUpperCase())+'</b><img alt="" loading="lazy" src="'+objectPath('avatars',id)+'"></span><span class="handle"><bdi>'+esc(name)+'</bdi><span class="badges">'+presence(id)+badges(directory.get(id)).map(r=>'<span class="rank '+r+'">'+t(roles[r])+'</span>').join('')+'</span></span>'
}
function memberRows(){
 const priority=u=>rolePriority(badges(u)[0])
 const users=[...directory.values()].filter(u=>(!roleFilter||badges(u).includes(roleFilter))&&u.display_name.toLowerCase().includes(memberTerm.trim().toLowerCase()))
 users.sort((a,b)=>priority(a)-priority(b)||a.display_name.localeCompare(b.display_name,lang))
 return users.map(u=>btn('member:'+u.user_id,identity(u.user_id),'person')).join('')||emptyText(memberError?'Não foi possível carregar.':'Nenhum item encontrado.')
}
function forgetChat(){
 chatRequest++
 clearTimeout(chatTimer)
 roomUser=null
 historyRows=[]
 roomError=false
 chatLoading=false
}
function chatRows(){
 const user=session?.user
 if(!user||roomUser!==user.id)return ''
 const team=isTeam(session.hubRole)
 if(roomError)return emptyText('Não foi possível carregar.')
 if(!historyRows.length)return emptyText(chatLoading?'Conectando…':'Comece a conversa')
 return historyRows.map(row=>{
 const mine=user.id===row.user_id
 return '<article class="bubble'+(mine?' mine':'')+'"><div class="who">'+identity(row.user_id)+'<time>'+esc(shortDate(row.created_at,'2-digit'))+'</time>'+
 (mine||team?'<button class="remove" data-act="removeMsg:'+row.id+'" aria-label="'+t('Excluir mensagem')+'" title="'+t('Excluir mensagem')+'">×</button>':'')+
 '</div><p dir="auto">'+esc(row.body)+'</p></article>'
 }).join('')
}
function paintChat(bottom=false){
 const log=$('#roomLog')
 if(!inRoom()||!session||!log)return
 const sticky=bottom||log.scrollHeight-log.scrollTop-log.clientHeight<70
 const old=log.scrollTop
 log.innerHTML=chatRows()
 log.scrollTop=sticky?log.scrollHeight:old
}
function paintMembers(){
 if(!inRoom()||!$('#members'))return
 $('#members').innerHTML=memberRows()
 $('#memberCount').textContent=memberCount()
}
async function refreshDirectory(){
 const request=++directoryRequest
 try{
 const users=await readAll('rpc/community_members?order=user_id')
 if(request!==directoryRequest)return
 directory=new Map(users.map(u=>[u.user_id,u]))
 memberError=false
 if(session&&directory.has(session.user.id)){session.hubRole=directory.get(session.user.id).team_role;adminVisibility()}
 }catch{if(request===directoryRequest)memberError=true}
 paintMembers()
 paintChat()
}
async function refreshChat(bottom=false){
 if(!session||!inRoom())return
 const request=++chatRequest,user=session.user.id
 try{
 const rows=await readRows('chat_messages?select=id,user_id,body,created_at&order=created_at.desc,id.desc&limit=80')
 if(request!==chatRequest||session?.user.id!==user||!inRoom())return
 historyRows=rows.reverse()
 roomError=false
 }catch{if(request===chatRequest)roomError=true}
 if(request===chatRequest){chatLoading=false;paintChat(bottom)}
}
function chatEvent(){
 if(!session||!inRoom())return
 clearTimeout(chatTimer)
 chatTimer=setTimeout(()=>refreshChat(),120)
}
function showCommunity(rows){
 const user=session?.user.id||null
 const old=$('#chatInput'),same=user===roomUser
 const draft=same?old?.value||'':'',focused=old&&document.activeElement===old
 const scroll=$('#roomLog')?.scrollTop
 if(!same){forgetChat();roomUser=user;chatLoading=!!user}
 $('#body').innerHTML='<h2>'+t('Comunidade')+'</h2><div class="lobby">'+
 '<div class="club"><h3>'+glyph('user')+t('Membros')+'<span id="memberCount">'+memberCount()+'</span></h3>'+
 '<input id="findMember" maxlength="40" placeholder="'+t('Buscar membro')+'" value="'+esc(memberTerm)+'">'+
 '<div class="filters">'+['','admin','moderator','staff','modder'].map(r=>btn('filterRole:'+r,t(roles[r]||'Todos'),roleFilter===r?'active':'')).join('')+'</div>'+
 '<div id="members">'+memberRows()+'</div></div>'+
 '<div class="club talk"><h3>'+glyph('chat')+t('Chat geral')+btn('roomRefresh','↻ '+t('Atualizar'),'link')+'</h3>'+
 (user?'<div id="roomLog" role="log" aria-live="polite" aria-relevant="additions">'+chatRows()+'</div><form id="chatForm"><input id="chatInput" name="body" autocomplete="off" required maxlength="800" placeholder="'+t('Escreva uma mensagem')+'"><button class="primary">'+t('Enviar')+' ↗</button></form>':
 '<div class="gate">'+btn('account',t('Entrar para conversar'),'primary')+'</div>')+
 '</div></div><h2>'+t('Publicações')+'</h2><div class="grid">'+rows.map(card).join('')+'</div>'
 $('#findMember').oninput=e=>{memberTerm=e.target.value;$('#members').innerHTML=memberRows()}
 if(user){
 socialEvent()
 $('#chatInput').value=draft
 if(focused)$('#chatInput').focus()
 if(same&&scroll!=null)$('#roomLog').scrollTop=scroll
 void refreshChat(!same||scroll==null)
 }
 void refreshDirectory()
}
async function sendChat(form,d){
 if(!session||form.dataset.sending||!d.body.trim())return
 form.dataset.sending='1'
 try{
 await writeRow('chat_messages',{body:d.body.trim()})
 if($('#chatInput')?.value===d.body)$('#chatInput').value=''
 $('#chatInput')?.focus()
 await refreshChat(true)
 }finally{delete form.dataset.sending}
}
async function lobbyAction(a,v){
 if(a==='filterRole'){roleFilter=v;render();return}
 if(a==='roomRefresh'){await Promise.all([refreshChat(),refreshDirectory()]);return}
 if(a==='member'){
 if(session)await socialRefresh()
 const user=directory.get(v)
 if(!user)return
 const posts=items.filter(p=>p.owner_id===v)
 modal(user.display_name,'<div class="person">'+identity(v)+'</div>'+friendshipButtons(v)+'<p>'+esc(profiles.get(v)?.bio||'')+'</p><h2>'+t('Publicações')+' ('+posts.length+')</h2>'+posts.map(p=>btn('show:'+p.id,esc(p.title),'row')).join(''))
 return
 }
 if(!session)return
 const row=historyRows.find(m=>m.id===v)
 if(!row)return
 if(a==='removeMsg')return modal(t('Excluir mensagem'),'<p>'+esc(row.body)+'</p>'+btn('close',t('Cancelar'))+btn('deleteMsg:'+v,t('Excluir mensagem'),'primary'))
 if(a==='deleteMsg'){
 await writeRow('chat_messages?id=eq.'+v,undefined,'DELETE')
 $('dialog').close()
 await refreshChat()
 }
}
window.setInterval?.(()=>{
 if(inRoom()&&!document.hidden){void refreshDirectory();if(session)void refreshChat()}
},45000)
